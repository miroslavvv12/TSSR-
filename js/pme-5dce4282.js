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
   Versions : 1 (2.33.0), 2 (2.34.0, dossiers partagés). PME.lit() met à jour une entreprise plus ancienne sans rien perdre.
   La documentation (DOC) dit ce qui DOIT être. Elle ne change pas quand quelque chose tombe en panne.
   ===================================================================== */
const PME = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, D = WsAD, E = NetExos, JOUR = 864e5;
const MDP = 'Bienvenue2026!', M24 = '255.255.255.0', S = '192.168.10.', V = '192.168.66.', G = '192.168.20.';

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
  Object.assign(N.dhcp, { on: 1, outils: 1, aut: 1, grp: 1, b: [], sc: [{ id: S + '0', n: 'Postes du siège', px: 24, a: S + '100', z: S + '199', on: 1, dur: 8 * JOUR, ex: [], opt: { 3: [S + '254'], 6: [S + '10'], 15: ['tssr.lan'] }, res: [] }] }); partages(A); return A;
}

/* Les dossiers partagés de SRV-DC1 : la personne dans GG_, GG_ dans DL_, DL_ reçoit le droit. Commun : tous les comptes du domaine. */
const DOS = 'C:\\Partages\\', FICH = { 'Compta\\Factures 2026.csv': 'numero;client;montant\n2026-118;Mairie de Valbrune;4820\n2026-119;Ecole de Saint-Orme;2310\n', 'Compta\\Salaires.csv': 'Document du service Compta.\n', 'Commun\\Planning des chantiers.txt': 'Semaine 1 : atelier. Semaine 2 : pose a Valbrune.\n' };
function partages(A) {
  const B = WsFs, R = WsDr, ou = D.all(A).find(o => o.c === 'ou' && o.n === 'Groupes'), dl = D.op.group(A, { n: 'DL_Compta_M', p: ou.i, scope: 'DomainLocal', desc: 'Modifier le dossier Compta' }); D.op.join(A, dl, D.bySam(A, 'GG_Compta'));
  for (const k in FICH) B.pose(A, { [DOS + k]: FICH[k] });
  for (const [n, q] of [['Compta', dl.i], ['Commun', 'ua']]) { const x = B.trouve(A, DOS + n); R.droits.protege(A, x, 1); for (const e of [545, 'cp']) R.droits.retire(A, x, e); R.droits.donne(A, x, q, R.MODIF); R.partage.cree(A, { n, c: DOS + n, a: [{ q, t: 'A', r: 'C' }, { q: 544, t: 'A', r: 'F' }] }); }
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
  const p = { v: 2, mdp: MDP, N: { devs: {}, links: [], pos: {}, pont: 1 }, A: windows(), L: linux(), lab: {} }, N = p.N; Pont.lie(p);
  for (const id in RESEAU.devs) { N.devs[id] = /^R-/.test(id) ? C.newDev('router', id, '2911') : E.mk(id, E.kindOf(id)); N.pos[id] = Object.assign({}, RESEAU.devs[id]); if (HOTES[id]) N.devs[id].hote = HOTES[id]; }
  const err = E.apply(N, RESEAU); if (err.length) throw new Error(err.join('\n')); for (const d of Object.values(N.devs)) { delete d.adm; delete d.jour; delete d.alertes; d.logq = []; } N.lock = ['NET1']; C.surveille(N);
  delete W.net(p.A).cli.dnsFixe; W.cli.auto(p.A); D.cale(p.A); return p;
}

/* ---------- Enregistrer, reprendre ---------- */
/* mdp : le mot de passe de Paul, que la documentation donne pour les essais. Il change quand Paul en choisit un autre. */
const sauve = p => ({ v: 2, mdp: p.mdp, N: C.pack(p.N), A: JSON.stringify({ A: p.A }), L: X.sauve(p.L) });
function lit(o) { const A = JSON.parse(o.A).A; D.cale(A); if ((o.v || 1) < 2 && !D.bySam(A, 'DL_Compta_M')) partages(A); return { v: 2, mdp: o.mdp || MDP, N: C.unpack(o.N), A, L: X.charge(o.L) }; }
function ouvre(o) { const p = lit(o); Pont.lie(p); return p; }

/* ---------- La documentation ---------- */
const DOC = {
  appel: [['Qui', 'Pour quoi', 'Ce qu\'il faut lui donner'], ['Fournisseur d\'accès', 'La ligne Internet, à partir de 203.0.113.1. Pas nos routeurs.', 'Contrat LRV-2291, heure du début, tes tests et leur résultat'], ['Alice Morel, administratrice', 'Un blocage après tes tests', 'Ce qui ne marche pas, tes tests, ta question']],
  adr: [['Réseau', 'Adresses', 'Passerelle', 'Qui donne les adresses'], ['Siège, VLAN 10', S + '0/24', S + '254', `SRV-DC1, de ${S}100 à ${S}199`], ['Visiteurs, VLAN 66', V + '0/24', V + '254', `SRV-VISIT, de ${V}100 à ${V}199`], ['Agence', G + '0/24', G + '254', 'Adresses fixes'], ['Liaison siège-agence', '10.0.0.0/30', '', 'Adresses fixes'], ['Vers Internet', '203.0.113.0/30', '203.0.113.1', 'Fournisseur d\'accès']],
  mach: [['Machine', 'Adresse', 'Rôle', 'Branchée sur'], ['SRV-DC1', S + '10', 'Annuaire tssr.lan, DNS, DHCP du siège (Windows Server)', 'SW-SIEGE, Fa0/1'], ['SRV-WEB', S + '30', 'Intranet : nginx, site dans /var/www/intranet (Debian 12)', 'SW-SIEGE, Fa0/2'], ['CLI-W11', 'DHCP', 'Poste de Paul Girard', 'SW-SIEGE, Fa0/3'], ['PC-ADMIN', S + '20', 'Ton poste', 'SW-SIEGE, Fa0/4'], ['IMP1', S + '40', 'Imprimante du siège', 'SW-SIEGE, Fa0/5'], ['PC-RH', 'DHCP', 'Poste de Nadia Roux', 'SW-ETAGE, Fa0/1'], ['PC-COMPTA', 'DHCP', 'Poste de Sonia Petit', 'SW-ETAGE, Fa0/2'], ['AP1', '', 'Borne Wi-Fi des visiteurs', 'SW-ETAGE, Fa0/10'], ['SRV-VISIT', V + '10', 'DHCP des visiteurs', 'SW-ETAGE, Fa0/11'], ['PC-AG1', G + '21', 'Poste de Julie Bernard', 'SW-AGENCE, Fa0/1'], ['PC-AG2', G + '22', 'Poste de Thomas Leroy', 'SW-AGENCE, Fa0/2']],
  noms: [['Nom', 'Type', 'Mène à'], ['srv-web.tssr.lan', 'A', S + '30'], ['intranet.tssr.lan', 'CNAME (alias)', 'srv-web.tssr.lan'], ['imp1.tssr.lan', 'A', S + '40']],
  dos: [['Partage', 'Dossier sur SRV-DC1', 'Qui', 'Droit'], ['\\\\srv-dc1\\Compta', DOS + 'Compta', 'Service Compta : GG_Compta, membre de DL_Compta_M', 'Modification, sur le partage et sur le dossier'], ['\\\\srv-dc1\\Commun', DOS + 'Commun', 'Tous les comptes du domaine', 'Modification, sur le partage et sur le dossier']],
  regles: ['SRV-DC1 demande à 8.8.8.8 les noms d\'Internet qu\'il ne connaît pas (redirecteur DNS).', 'Un droit se donne à un groupe, jamais à une personne.', 'Avant de réinitialiser un mot de passe, on rappelle la personne pour vérifier que c\'est bien elle.', 'Les visiteurs vont sur Internet, jamais sur le réseau du siège.', 'Les switchs du siège portent les VLAN 10 et 66 sur leurs liens entre eux et vers R-SIEGE.', 'Tout changement se note dans l\'historique : quoi, pourquoi, comment revenir en arrière.'],
  acces: p => ['SRV-DC1 : la session Administrateur est déjà ouverte.', `CLI-W11 : compte pgirard, mot de passe ${p.mdp} (donné pour la simulation : en vrai, tu ne le connaîtrais pas). PowerShell y est ouvert sans session.`, 'SRV-WEB : compte dimitri, mot de passe tssr (sudo le demande).', 'Routeurs et switchs : console, sans mot de passe dans cette simulation.']
};
return { neuve, sauve, lit, ouvre, DOC, DOS, GENS, HOTES, RESEAU, NOM: 'Menuiserie Lorvanel' };
})();
/* =====================================================================
   Le journal d'une intervention : ce que l'élève a demandé, supposé, testé et changé, dans l'ordre. Aucun DOM ici.

   t.j : [{ k, … }]   q : question posée { n }        h : hypothèse { h, v: '' posée, 'oui' confirmée, 'non' écartée }
                      t : test { o: machine, c: commande }     m : changement { z: [zones touchées] }
                      g : geste demandé à l'utilisateur { n }   e : essai de l'utilisateur { ok }     r : retour au début du ticket
                      x : ticket passé à quelqu'un { a: à qui, r: 'ok' réparé, 'manque' renvoyé, 'non' refusé, 'aide' }
   Un changement n'est jamais deviné d'après la commande : on compare l'état de l'entreprise avant et après.
   empreinte(p) : { 'SW-SIEGE : configuration': texte, … }. Ce qui bouge tout seul (journaux, caches, baux, heures) n'y est pas.
   ===================================================================== */
const Journal = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, D = WsAD, MAX = 160;
const tri = o => Object.keys(o || {}).sort(), lc = s => String(s).toLowerCase();

/* ---------- L'empreinte de l'entreprise ---------- */
const PC = ['web', 'dnsOn', 'recs', 'dhcp', 'srv', 'pool', 'wifi', 'ssid'], ALIAS = /^\/etc\/systemd\/system\/[^/]+\.wants\//;
function windows(E, A) {
  const N = W.net(A), M = A.m || {}, S = M['SRV-DC1'] || {}, J = JSON.stringify, c = N.cli;
  E['SRV-DC1 : comptes et groupes'] = J(Object.values(A.o).map(o => [o.i, o.c, o.p, o.n, o.sam, o.en, o.lock ? 1 : 0, o.exp || 0, o.must ? 1 : 0, o.never ? 1 : 0, o.pw, o.scope, (o.m || []).slice().sort()]));
  E['SRV-DC1 : DNS'] = J([N.dns.fwd, N.dns.z.map(z => [z.n, z.maj, z.r.filter(r => !r.ts && r.t !== 'SOA').map(r => [lc(r.h), r.t, lc(r.d)].join(' ')).sort()])]);
  const d = N.dhcp; E['SRV-DC1 : DHCP'] = J([d.on, d.aut, d.opt, d.sc]); E['SRV-DC1 : adresse'] = J([N.srv.ip, N.srv.px, N.srv.gw, N.srv.dns]);
  const svc = m => tri(m.svc).filter(k => WsEx.services.SVC[k]).map(k => [k, m.svc[k].r ? 1 : 0, m.svc[k].m]).filter(([k, r, t]) => r !== WsEx.services.SVC[k][1] || t !== (k === 'wuauserv' ? 'Manual' : 'Automatic'));
  E['SRV-DC1 : services'] = J(svc(S)); E['SRV-DC1 : partages'] = J(tri(S.sh).filter(k => !S.sh[k].sp && !/^(sysvol|netlogon)$/.test(k)).map(k => S.sh[k])); E['SRV-DC1 : pare-feu'] = J(S.pf || {});
  E['SRV-DC1 : dossiers et droits'] = tri(S.f).map(k => { const x = S.f[k]; return k + '|' + J(x.a || 0) + '|' + (x.d ? '' : x.c); }).join('\n');
  E['CLI-W11 : réseau'] = J([c.dhcp ? 'dhcp' : [c.ip, c.px, c.gw], c.dnsFixe ? c.dns : 0, c.nom, c.dom, c.att]); const K = M[Object.keys(M).find(k => k !== 'SRV-DC1')] || {}; E['CLI-W11 : réglages'] = J([svc(K), K.pf || {}]);
}
function linux(E, L) {
  const F = [], P = [], va = (i, p) => { const n = L.fs[i]; if (!n) return; const s = [p, n.m, n.u, n.g, n.t === 'd' ? '' : n.d || n.l || ''].join('|'); (ALIAS.test(p) ? P : F).push(s); if (n.k) for (const k of tri(n.k)) va(n.k[k], p + '/' + k); }, ino = p => p.split('/').filter(Boolean).reduce((i, k) => i && L.fs[i] && L.fs[i].k ? L.fs[i].k[k] : 0, 2);
  for (const p of ['/etc', '/var/www']) va(ino(p), p);
  E['SRV-WEB : fichiers'] = F.join('\n'); E['SRV-WEB : services'] = tri(L.svc).map(k => k + '=' + (L.svc[k].a === 'active' ? 1 : 0)).join() + P.join();
  E['SRV-WEB : réseau'] = JSON.stringify([tri(L.net.ifs).map(k => [k, L.net.ifs[k].up, L.net.ifs[k].ad]), L.net.rt]); E['SRV-WEB : pare-feu'] = JSON.stringify(L.nft); E['SRV-WEB : logiciels'] = tri(L.paq).join();
}
function empreinte(p) {
  const E = {}, N = p.N;
  for (const d of Object.values(N.devs)) { E[`${d.id} : alimentation`] = d.off ? 'éteint' : 'allumé'; if (d.hote) continue;
    if (d.kind === 'pc') E[`${d.id} : réglages`] = JSON.stringify([d.dhcp ? 'dhcp' : [d.ip, d.mask, d.gw, d.dns], ...PC.map(k => d[k])]);
    else if (d.kind === 'router' || d.kind === 'switch') E[`${d.id} : configuration`] = C._.runCfg(N, d) + JSON.stringify(d.vlans || 0); }
  for (const l of N.links) E[`Câble ${[l[0], l[2]].sort().join(' et ')}`] = [[l[0], l[1]], [l[2], l[3]]].sort().join() + (l[4] ? ' débranché' : '');
  windows(E, p.A); linux(E, p.L); return E;
}
/* Les zones qui diffèrent entre deux empreintes */
const ecart = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);

/* ---------- Tester, ce n'est pas changer ---------- */
/* Une commande qui lit : on la garde comme test. Les autres (enable, cd, configure terminal…) ne disent rien de la démarche. */
const IOS = /^(do\s+)?(sh(ow?)?|ping|traceroute|tracert)\s/i, PST = /^(ping|ipconfig|nslookup|tracert|arp\s+-a|route\s+print|netstat|curl|telnet|tnc|test-netconnection|getmac|hostname)\b/i;
const PS = /^(get-|test-|resolve-|search-|ping\b|nslookup\b|ipconfig\b|tracert\b|whoami\b|arp\b|netstat\b|route\s+print|net\s+(view|user|use|share|group|localgroup)\b|icacls\b|dsacls\b|gpresult\b|quser\b|curl\b|dir\b|ls\b|type\b|cat\b|gc\b|sc\s+query|w32tm\b|dcdiag\b|repadmin\b)/i, PSN = /(ipconfig.*\/(renew|release|flush|register))|icacls.*\/(grant|remove|deny|inheritance|reset|setowner)|get-(help|command|member|alias|history)/i;
const LX = /^(sudo\s+)?(ping|ip\s+(-\S+\s+)*(a|addr|address|r|route|l|link|n|neigh)(\s+(show|s|get|list)\b.*|\s*$)|ss|netstat|dig|nslookup|host|getent|curl|wget|cat|less|more|tail|head|grep|ls|stat|systemctl\s+(status|is-|list-|show|cat)|journalctl|nginx\s+-[tT]|nft\s+(-\S+\s+)?list|traceroute|tracepath|ps|lsof|df)\b/;
const lecture = (p, o, c) => { const s = String(c || '').trim(), d = p.N.devs[o]; return !s ? false : /^(fenêtre|navigateur) |^test vers /.test(s) ? true : o === 'SRV-WEB' ? LX.test(s) : o === 'SRV-DC1' || o === 'CLI-W11' ? PS.test(s) && !PSN.test(s) : d && d.kind === 'pc' ? PST.test(s) && !/\/(renew|release|flush)/i.test(s) : IOS.test(s + ' ') && !/^sh(ow?)?\s*$/i.test(s); };

/* ---------- Écrire dans le journal ---------- */
let mem = null; // dernière empreinte connue, pour le ticket en cours : { t, E }
const cale = (p, t) => { mem = { t, E: empreinte(p) }; };
const J = {}; // J.ecoute : { note(ligne), change(zones) }, la matinée au support (3d-matinee.js) y compte le temps et les risques
const note = (t, x) => { t.j = t.j || []; t.j.push(x); if (J.ecoute) J.ecoute.note(x); if (t.j.length > MAX) t.j.splice(t.j.findIndex(e => e.k === 't'), 1); return x; };
/* Après une commande ou un geste à la souris : qu'est-ce qui a changé ? Deux changements de suite au même endroit ne font qu'une ligne. */
function suit(p, t) {
  if (!t) return []; if (!mem || mem.t !== t) { cale(p, t); return []; } const E = empreinte(p), z = ecart(mem.E, E); mem.E = E; if (!z.length) return z; if (J.ecoute) J.ecoute.change(z);
  const L = t.j || [], d = L[L.length - 1]; if (d && d.k === 'm') d.z = [...new Set([...d.z, ...z])]; else note(t, { k: 'm', z }); return z;
}
function fait(p, t, o, c) {
  if (!t) return; if (suit(p, t).length || !lecture(p, o, c)) return; c = String(c).trim().replace(/\s+/g, ' ').slice(0, 90); const L = t.j || [], d = L[L.length - 1]; if (d && d.k === 't' && d.o === o && d.c === c) return; note(t, { k: 't', o, c });
}
/* Ce qu'il reste de différent entre l'entreprise au début du ticket et maintenant */
function restes(p, t, o) { const av = empreinte(PME.lit(o || t.av)); Pont.lie(p); return ecart(av, empreinte(p)); }
return Object.assign(J, { empreinte, ecart, lecture, cale, note, suit, fait, restes });
})();
/* =====================================================================
   Les tickets de l'entreprise simulée : le déroulement. Aucun DOM ici : la page est dans 5-page.js, les tickets dans 3a- et suivants, la note dans 4-demarche.js.

   Un ticket : { id, t (ce que dit l'utilisateur), min, sav, msg(w), but, pre, notion, sources, lu, tirage, veille (pistes neutres), bilan,
     qui(c) : qui peut appeler pour cette cause (absent : tout le monde)
     questions: [[texte, f(p, w, t)]] : la réponse vient de l'état de l'entreprise ; cles : les questions à poser avant de toucher à quoi que ce soit
     gestes: [[texte, f(p, t) → réponse]] : ce que l'utilisateur peut faire à ta demande
     hyp: [{ id, t, te }] : les hypothèses possibles ; te reconnaît les tests qui peuvent la prouver, dans « machine commande » en minuscules
     essai(p, t) → { ok, x, z } : l'utilisateur réessaie (z : ce qu'il voit) ; va(p, t) : est-ce que ça marche ? sans rien changer
     etapes: [4], reponse, verif, verifie, prudence(p, t) → '' ou ce qui était imprudent, C: [les causes] }
   Une cause : { id, k (savoir-faire prouvés), f (famille), h (la bonne hypothèse), z (les zones du journal où la réparation est normale),
     pose(p, w) la panne (l'objet rendu va dans t.x), sol(p, w) la solution modèle, aide, cause, fait (textes), pts, act (mots attendus) }
   Un ticket en cours : { id, c: cause, w: qui appelle, q: {n° de question: réponse reçue}, am: aide 0 à 2, seul: 1 sans aide, hy: {hypothèse: verdict},
     j: journal (2b-journal.js), ess: [essais demandés à l'utilisateur], vu: 1 si le dernier a marché, rep: { u, c, a, v, d: points déclarés }, av: l'entreprise juste après la panne }
     es: { a, x: message en cours d'écriture, L: [{ a: à qui, x: ce que l'élève écrit, r: la réponse, k: 'ok' | 'manque' | 'non' | 'aide' }] } : les tickets passés à quelqu'un (niveau technicien : niv 2) }
   Tout se vérifie par l'état de l'entreprise : une autre réparation correcte est acceptée. La cause n'est nommée qu'après la réparation.
   ===================================================================== */
const Tickets = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, D = WsAD, R = WsDr, E = NetExos, G = PME.GENS, U = 'http://intranet.tssr.lan', DOS = PME.DOS;
const posteDe = w => G[w].poste, prenom = w => G[w].n.split(' ')[0], hote = w => PME.HOTES[posteDe(w)] || posteDe(w);
const POSTES = Object.keys(G).filter(w => G[w].poste), T = [];

/* ---------- Ce que voit un poste ---------- */
/* Le texte d'un navigateur quand la page ne s'ouvre pas. Le code entre parenthèses est celui des navigateurs courants. */
function vu(r) {
  const n = r.nom; return { nom: [`Adresse introuvable : ${n}`, 'ERR_NAME_NOT_RESOLVED'], dns: [`Adresse introuvable : ${n}`, 'ERR_NAME_NOT_RESOLVED'], delai: [`${n} a mis trop de temps à répondre`, 'ERR_CONNECTION_TIMED_OUT'], injoignable: [`${n} a mis trop de temps à répondre`, 'ERR_CONNECTION_TIMED_OUT'], refus: [`${n} n'autorise pas la connexion`, 'ERR_CONNECTION_REFUSED'],
    https: ['Le simulateur n\'ouvre pas les adresses en https', ''], adresse: ['Cette adresse n\'est pas valide', 'ERR_INVALID_URL'] }[r.k];
}
const bonne = r => r.k === 'page' && r.c === 200 && /Intranet Lorvanel/.test(r.b), intranet = w => bonne(Pont.web(hote(w), U));
const internet = w => Pont.web(hote(w), 'http://www.exemple.fr').k === 'page';
/* Le poste trouve-t-il l'imprimante par son nom ? Rend '', 'nom' (nom inconnu), 'loin' (personne à cette adresse) ou 'autre' (une autre machine) */
function imprime(w) { const r = Pont.web(hote(w), 'http://imp1.tssr.lan'); if (r.k === 'nom' || r.k === 'dns') return 'nom'; const d = Pont.porte(r.ip); return r.k === 'delai' || r.k === 'injoignable' ? 'loin' : d && d.id === 'IMP1' ? '' : 'autre'; }
const compte = (p, w) => D.bySam(p.A, w, 'user'), bloque = (p, w) => { const o = compte(p, w); return !o || !o.en || !!o.lock || !!(o.exp && o.exp < D.now()); };
/* Une personne, avec ses groupes d'aujourd'hui, peut-elle faire ce geste dans un dossier partagé ? */
const FIC = { Compta: 'Factures 2026.csv', Commun: 'Planning des chantiers.txt' }, acces = (p, w, s, geste) => R.acces(p.A, w, DOS + s + '\\' + FIC[s], geste, s);

/* ---------- L'entreprise va-t-elle bien ? ----------
   grave : quelqu'un ne peut pas travailler, ou une protection est tombée. reste : ça marche, mais ce n'est pas propre. */
function sante(p) {
  const N = p.N, A = p.A, grave = [], reste = [], S = '192.168.10.', va = (a, ip) => Pont.va(PME.HOTES[a] || a, ip).ok, noms = L => L.map(w => G[w].n).join(', ');
  const non = POSTES.filter(w => !intranet(w)); if (non.length) grave.push(`L'intranet ne s'ouvre pas chez ${noms(non)}.`);
  const eteint = Object.values(N.devs).filter(d => d.off).map(d => d.id); if (eteint.length) grave.push(`Éteint : ${eteint.join(', ')}.`);
  const net = POSTES.filter(w => !va(posteDe(w), '8.8.8.8')), sn = POSTES.filter(w => !net.includes(w) && !internet(w)); if (net.length) grave.push(`Plus d'Internet chez ${noms(net)}.`); if (sn.length) grave.push(`Les noms des sites Internet ne mènent nulle part chez ${noms(sn)}.`);
  const dh = W.net(A).dhcp; if (!W.service(A, 'DNS') || !W.service(A, 'DHCPServer') || !dh.on || !dh.aut || !dh.sc.some(e => e.on && e.id === S + '0') || !['PC-RH', 'PC-COMPTA', 'CLI-W11', 'PC-ADMIN'].some(h => va(h, S + '10'))) grave.push('SRV-DC1 ne rend plus tous ses services aux postes : annuaire, DNS ou DHCP.');
  const im = POSTES.filter(w => imprime(w)); if (!va('PC-ADMIN', S + '40') && im.length) grave.push('L\'imprimante du siège ne répond plus.'); else if (im.length) grave.push(`L'imprimante ne se trouve plus par son nom chez ${noms(im)}.`);
  if (!va('PC-ADMIN', S + '254')) grave.push('Ton poste, PC-ADMIN, n\'est plus sur le réseau du siège.');
  if (!va('LAP1', '8.8.8.8')) grave.push('Les visiteurs n\'ont plus Internet.'); if (['10', '30', '20'].some(h => va('LAP1', S + h))) grave.push('Un visiteur peut maintenant atteindre le réseau du siège : c\'est interdit par les règles de l\'entreprise.');
  const bl = Object.keys(G).filter(w => bloque(p, w)); if (bl.length) grave.push(`Ne peut plus ouvrir sa session : ${noms(bl)}.`);
  const co = ['pgirard', 'spetit', 'kbenali'].filter(w => !['lire', 'ecrire', 'supprimer'].every(g => acces(p, w, 'Compta', g))); if (co.length) grave.push(`Le service Compta ne peut pas travailler normalement dans son dossier : ${co.map(w => (compte(p, w) || { n: w }).n).join(', ')}.`);
  const tr = ['nroux', 'jbernard', 'tleroy'].filter(w => acces(p, w, 'Compta', 'lire')); if (tr.length) grave.push(`Le dossier Compta s'ouvre maintenant pour ${noms(tr)} : il contient des salaires, seul le service Compta doit y entrer.`); if (!acces(p, 'nroux', 'Commun', 'ecrire')) grave.push('Le dossier Commun n\'est plus ouvert à tout le monde.');
  if (X.auDemarrage(p.L, 'nginx.service') !== 'enabled') reste.push('nginx tourne, mais il ne repartira pas tout seul si SRV-WEB redémarre (systemctl enable nginx).');
  if (WsEx.services.lu(A, 'DHCPServer').m !== 'Automatic') reste.push('Le service Serveur DHCP ne repartira pas tout seul si SRV-DC1 redémarre (type de démarrage : Automatique).');
  for (const [h, x] of [['srv-web', '30'], ['imp1', '40']]) { const z = W.zone(A, 'tssr.lan'), a = z ? z.r.filter(r => r.h.toLowerCase() === h && r.t === 'A').map(r => r.d) : []; if (a.length !== 1 || a[0] !== S + x) reste.push(`Dans le DNS, ${h} ${a.length ? 'mène à ' + a.join(' et ') : 'n\'a plus d\'adresse'}. La documentation dit ${S}${x}.`); }
  if (W.net(A).cli.dnsFixe) reste.push('CLI-W11 a un DNS réglé à la main. Il devrait le recevoir du DHCP.'); for (const id of ['PC-RH', 'PC-COMPTA']) if (!N.devs[id].dhcp) reste.push(`${id} a une adresse réglée à la main. La documentation dit : reçue du DHCP.`);
  for (const [id, h] of [['PC-AG1', '21'], ['PC-AG2', '22']]) if (C.n2ip(N.devs[id].ip || 0) !== '192.168.20.' + h) reste.push(`${id} n'a plus l'adresse écrite dans la documentation.`);
  const x = WsFs.trouve(A, DOS + 'Compta'), s = R.part(A, 'Compta'), pers = [...new Set([...(x ? R.fiche(A, x).l || [] : []), ...(s ? s.a : [])].map(e => A.o[e.q]).filter(o => o && o.c === 'user' && o.i !== 500).map(o => o.n))]; if (pers.length) reste.push(`Le dossier Compta porte un droit donné à une personne (${pers.join(', ')}). Un droit se donne à un groupe.`);
  const gw = /^\s*gateway\s+(\S+)/m.exec(X.lis(p.L, '/etc/network/interfaces') || ''); if (!gw || gw[1] !== S + '254') reste.push('SRV-WEB : la passerelle écrite dans /etc/network/interfaces n\'est pas celle de la documentation. Elle reviendra au prochain démarrage.');
  if (/^[^#\n]*dport[^\n]*\b80\b[^\n]*drop/m.test(X.lis(p.L, '/etc/nftables.conf') || '')) reste.push('SRV-WEB : /etc/nftables.conf contient encore la règle qui bloque des visiteurs de l\'intranet. Elle reviendra au prochain démarrage.');
  for (const d of Object.values(N.devs)) if ((d.kind === 'switch' || d.kind === 'router') && !d.role && !C.saved(d)) reste.push(`${d.id} : la configuration n'est pas enregistrée. Au prochain redémarrage, ta réparation disparaît (copy running-config startup-config).`);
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

/* Une cause peut avoir plusieurs mauvaises valeurs : V. La première est celle des textes ; pour une autre, on la remplace dans les textes, et on fait l'inverse dans ce qu'écrit l'élève avant de le relire. */
const valeur = (c, i) => c.V && c.V[(i || 0) % c.V.length];
function varie(c, i) {
  const a = c.V && c.V[0], b = valeur(c, i); if (a === b) return c;
  const re = (x, g = '') => new RegExp(x.replace(/\./g, '\\.') + '(?!\\d)', 'g' + g), f = s => s && s.replace(re(a), b), ca = a.slice(a.lastIndexOf('.')), cb = b.slice(b.lastIndexOf('.')), q = g => x => g(x.replace(re(b), a).replace(re(cb), ca));
  return Object.assign({}, c, { aide: f(c.aide), cause: f(c.cause), fait: f(c.fait), pts: c.pts.map(([n, g]) => [n, q(g)]), act: q(c.act) }, c.piste ? { piste: f(c.piste) } : {});
}
/* Ce que dit la personne : le message d'origine, ou une autre façon de se plaindre */
const message = (T, w, i) => { const n = G[w]; return i && T.dits ? T.dits[(i - 1) % T.dits.length] + `\n${n.n}, ${n.r}` : T.msg(w); };
const get = id => T.find(x => x.id === id), cause = t => varie(get(t.id).C[t.c], t.vi), ajoute = (...L) => { T.push(...L); };

/* ---------- Le déroulement ---------- */
/* hasard : entre 0 et 1, donné par la page (les tests choisissent). fait : les causes déjà réussies. Une cause d'une autre famille d'abord. */
const appelants = (id, c) => { const K = get(id); return K.qui ? K.qui(K.C[c]) : POSTES; };
function tire(id, fait, r1, r2) {
  const L = get(id).C, nb = c => fait.filter(i => i === L.indexOf(c)).length, nf = c => fait.filter(i => L[i] && L[i].f === c.f).length;
  const m = Math.min(...L.map(c => nf(c) * 10 + nb(c))), P = L.filter(c => nf(c) * 10 + nb(c) === m), c = P[Math.floor(r1 * P.length)], i = L.indexOf(c), Q = appelants(id, i); return { c: i, w: Q[Math.floor(r2 * Q.length)], vi: nb(c), mi: fait.length % (1 + (get(id).dits || []).length) };
}
/* Un ticket au hasard : parmi les moins faits, et pas deux fois de suite le même. F : les réussites, par ticket. */
function surprise(F, der, r1) { const nb = x => (F[x.id] || []).length, L = T.filter(x => x.id !== der), m = Math.min(...L.map(nb)), P = L.filter(x => nb(x) === m); return P[Math.floor(r1 * P.length)].id; }
/* Provoque la panne et ouvre le ticket. L'entreprise doit aller bien. o : { vi: quelle mauvaise valeur, mi: quel message } */
function commence(p, id, c, w, seul, o = {}) {
  const x = get(id).C[c].pose(p, w, valeur(get(id).C[c], o.vi)); C.surveille(p.N); for (const d of Object.values(p.N.devs)) d.logq = []; const t = Object.assign({ id, c, w, q: {}, am: 0, hy: {}, j: [], ess: [], rep: { u: '', c: '', a: '', v: '' }, deb: Date.now(), av: PME.sauve(p) }, seul ? { seul: 1 } : {}, o.vi ? { vi: o.vi } : {}, o.mi ? { mi: o.mi, msg: message(get(id), w, o.mi) } : {}, x && typeof x === 'object' ? { x, x0: JSON.stringify(x) } : {}); Journal.cale(p, t); return t;
}
/* Quelqu'un d'autre que l'élève agit : ses changements à lui ne vont pas dans le journal */
const autrui = (p, t, f) => { Journal.suit(p, t); const r = f(); Journal.cale(p, t); return r; };
function demande(p, t, i) { const x = autrui(p, t, () => get(t.id).questions[i][1](p, t.w, t)); if (t.q[i] == null) Journal.note(t, { k: 'q', n: i }); return t.q[i] = x; }
/* La personne réessaie. Son poste garde sa mémoire (DNS, groupes de sa session), comme un vrai. */
function reessaie(p, t) {
  const r = autrui(p, t, () => get(t.id).essai(p, t)), der = t.ess[t.ess.length - 1], x = r.ok || !der || der.ok ? r.x : r.x + (der.z === r.z ? ' C\'est exactement comme tout à l\'heure.' : ' Ce n\'est plus la même chose que tout à l\'heure.');
  t.ess.push({ ok: r.ok ? 1 : 0, x, z: r.z }); if (t.ess.length > 12) t.ess.shift(); t.vu = r.ok ? 1 : 0; Journal.note(t, { k: 'e', ok: t.vu }); return { ok: !!r.ok, x };
}
/* Tout remettre comme au début du ticket : rend l'entreprise d'alors. Les questions, les hypothèses et les textes restent. */
function revient(t) { const p = PME.ouvre(t.av); t.ess = []; t.vu = 0; delete t.g; delete t.es; if (t.x) t.x = JSON.parse(t.x0); Journal.note(t, { k: 'r' }); Journal.cale(p, t); return p; }
/* Un geste demandé à l'utilisateur. S'il change l'entreprise, c'est ton changement : il va dans le journal. */
function geste(p, t, i) { const g = get(t.id).gestes[i]; Journal.suit(p, t); Journal.note(t, { k: 'g', n: i }); const x = g[1](p, t); Journal.suit(p, t); return t.g = { n: i, x }; }
/* Une hypothèse : posée (''), puis confirmée ('oui') ou écartée ('non'). null la retire. */
function suppose(t, h, v) { t.hy = t.hy || {}; if (v === null) delete t.hy[h]; else t.hy[h] = v; Journal.note(t, { k: 'h', h, v: v === null ? 'retire' : v }); }
/* ---------- Passer la main ----------
   pts : les points attendus dans le message. Le fournisseur répare seulement si la panne est chez lui, avec des preuves. Alice aide sans donner la réponse. */
const ESC = {
  fai: { n: 'le fournisseur d\'accès', q: 'Pour une panne au-delà de R-SIEGE, côté Internet.', pts: [['Ce qui ne marche pas', t => /internet|ligne|connexion|acces|coup|sort/.test(t)], ['Depuis quand', t => /depuis|ce matin|cette nuit|\d ?h\b/.test(t)], ['Tes tests et leur résultat', t => /203\.0\.113|8\.8\.8\.8|ping|tracert|traceroute|g(i|igabitethernet)? ?0\/1|down|test/.test(t)], ['Ta référence de contrat', t => /2291|lrv/.test(t)]] },
  alice: { n: 'Alice Morel', q: 'Quand tu es bloqué après tes tests. Son aide compte comme un indice.', pts: [['Ce qui ne marche pas', t => /marche|ouvr|coup|panne|repond|acces|joi(n|gn)|bloqu|rien/.test(t)], ['Ce que tu as testé', t => /test|ping|nslookup|tracert|show|regard|verifi|curl|essay/.test(t)], ['Ce que tu attends d\'elle', t => /\?|peux|pourrais|aide|besoin|avis|conseil/.test(t)]] }
};
const apres = t => { const J = t.j || [], r = J.map(e => e.k).lastIndexOf('r'); return J.slice(r + 1); }, liste = L => L.map(x => x.replace(/^./, a => a.toLowerCase())).join(', ');
function escalade(p, t, a, x) {
  Journal.suit(p, t); const T = get(t.id), c = cause(t), nx = nu(x), man = ESC[a].pts.filter(([, f]) => !f(nx)).map(([n]) => n), E = apres(t).filter(e => e.k === 't'), va = T.va(p, t); let k, r;
  if (a === 'fai') {
    const te = T.hyp.find(h => h.id === 'fai'), preuve = te && E.some(e => te.te.test(`${e.o} ${e.c}`.toLowerCase()));
    if (c.esc !== 'fai' || va) { k = 'non'; r = 'Bonjour. Nous avons testé votre ligne : elle est bonne, et nous joignons votre routeur. La panne est de votre côté, dans vos réglages ou avant le routeur. Nous fermons votre demande.'; }
    else if (!preuve || man.length) { k = 'manque'; r = `Bonjour. Avant d'ouvrir un dossier, il nous manque : ${[...man.map(n => n.replace(/^./, y => y.toLowerCase())), ...(!preuve && !man.includes('Tes tests et leur résultat') ? ['un vrai test fait depuis votre routeur'] : [])].join(', ')}.`; }
    else { autrui(p, t, () => c.sol(p, t.w)); k = 'ok'; r = c.rep; }
  } else if (va) { k = 'non'; r = 'De mon côté, tout a l\'air de marcher. Fais réessayer la personne avant de m\'appeler.'; }
  else if (E.length < 2 || man.length) { k = 'manque'; r = E.length < 2 ? 'Je suis en réunion. Fais au moins deux tests, et dis-moi ce qu\'ils donnent : je t\'aiderai mieux.' : `Je veux bien t'aider, mais il me manque : ${liste(man)}.`; }
  else { k = 'aide'; r = c.piste; }
  const e = t.es = t.es || {}; (e.L = e.L || []).push({ a, x: String(x).trim(), r, k }); e.x = ''; Journal.note(t, { k: 'x', a, r: k }); if (k === 'ok') t.vu = 0; return k;
}
/* Les tests du journal qui peuvent prouver ou écarter une hypothèse */
const preuves = (t, h) => { const y = get(t.id).hyp.find(x => x.id === h); return (t.j || []).filter(e => e.k === 't' && y.te.test(`${e.o} ${e.c}`.toLowerCase())); };

const nu = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'");
const assez = s => nu(s).replace(/[^a-z0-9]/g, '').length >= 12;
/* Les points attendus, trouvés ou non, dans la réponse et dans le compte rendu. L'appli cherche des mots : l'élève peut déclarer (d) un point écrit autrement. */
function points(t) {
  const K = get(t.id), c = cause(t), tout = nu([t.rep.c, t.rep.a, t.rep.v].join(' \n ')), L = (P, x) => P.map(([n, f]) => ({ n, ok: !!f(x) })), d = t.rep.d || {}, dec = L => L.map(x => x.ok || !d[x.n] ? x : { n: x.n, ok: true, d: 1 });
  return { rep: dec(L(K.reponse, nu(t.rep.u))), cr: dec([...L(c.pts, tout), { n: 'Ce que tu as changé', ok: !!c.act(nu(t.rep.a)) }, { n: K.verif[0], ok: !!K.verif[1](nu(t.rep.v)) }]) };
}
/* Où en est le ticket : quatre étapes, vraies ou non. La troisième et la quatrième attendent la réparation. */
const etapes = t => [Object.keys(t.q).length >= 2, !!t.vu, !!t.rep.fu, !!t.rep.fc];
/* Peut-on fermer ? Rend { ok, grave, reste } */
function ferme(p, t) { const s = sante(p), e = etapes(t); if (t.vu && !get(t.id).va(p, t)) { s.grave.unshift(`Ça ne marche plus pour ${G[t.w].n}. Fais réessayer.`); t.vu = 0; e[1] = false; } return { ok: e.every(Boolean) && !s.grave.length, etapes: e, grave: s.grave, reste: s.reste }; }
/* Ce que la fermeture ajoute à l'historique */
const trace = t => `Ticket de ${G[t.w].n}, « ${get(t.id).t} ». Cause : ${t.rep.c.trim()} Fait : ${t.rep.a.trim()} Vérifié : ${t.rep.v.trim()}`;

/* Ce que presque tous les tickets partagent : la réponse à l'utilisateur et sa question « depuis quand » */
const DIT = [['Tu dis que c\'est réparé', t => /march|fonctionn|repar|retabli|resolu|de nouveau|s'ouvre|accessible|pouvez (de nouveau|maintenant)|remis/.test(t)], ['Sans mot technique', t => !/\b(vlan|nginx|cname|dns|dhcp|ntfs|interface|shutdown|switch|ssh|systemctl|port|enregistrement|serveur web|passerelle|annuaire|active directory|acl|adresse ip|gg_\w*|dl_\w*)\b/.test(t)], ['Tu dis quoi faire si ça recommence', t => /\bsi (ca|cela|le|la|l'|vous|tu|jamais|un)\b|recommenc|revien|reprodui|rappel|contact|preven|previen|hesite|signal/.test(t)]];
return { T, ajoute, get, cause, varie, message, surprise, appelants, tire, commence, demande, reessaie, revient, geste, suppose, preuves, escalade, ESC, points, etapes, ferme, trace, sante, assez, nu, vu, bonne, intranet, internet, imprime, bloque, compte, acces, hote, posteDe, prenom, sw, root, dns, zone, rec, POSTES, DIT, URL: U };
})();
/* =====================================================================
   Ticket « Ça ne marche plus depuis ce matin » : l'intranet ne s'ouvre plus. Six pannes, trois familles : le nom, le chemin, le service.
   Format d'un ticket : en tête de 3-tickets.js.
   ===================================================================== */
(() => {
const { sw, root, dns, zone, rec, vu, bonne, prenom, posteDe, hote, POSTES, URL: U } = Tickets, W = WsNet, G = PME.GENS;
const ouvrePage = (p, w) => Pont.web(hote(w), U);
const dit = r => r.k === 'page' ? r.c === 200 ? 'une autre page s\'affiche, ce n\'est pas l\'intranet' : `une page d'erreur s'affiche, avec le nombre ${r.c}` : `la page ne s'ouvre pas : « ${vu(r)[0]} (${vu(r)[1]}) »`;
const SITE = '/etc/nginx/sites-available/intranet';
const VERIF = ['Comment tu as vérifié', t => /intranet|page|site/.test(t) && /ouvr|affich|march|fonctionn|repond|charg|test|verifi/.test(t)];

Tickets.ajoute({
  id: 'intranet', t: 'Ça ne marche plus depuis ce matin', min: 30, sav: 'diag',
  msg: w => `Bonjour,\nÇa ne marche plus depuis ce matin. Vous pouvez regarder ? J'en ai besoin pour travailler.\nMerci,\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nHier, tout allait bien. Ce matin, plus moyen d\'avancer. C\'est normal ?', 'Bonjour,\nIl y a un souci chez nous : je n\'ai plus ce qu\'il me faut pour travailler. Vous êtes au courant ?'],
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
  cles: [0, 2],
  questions: [
    ['Que faites-vous, et quel message voyez-vous ?', (p, w) => { const r = ouvrePage(p, w); return bonne(r) ? 'J\'ouvre l\'intranet, http://intranet.tssr.lan. Ah, là, il s\'ouvre !' : `J'ouvre l'intranet, http://intranet.tssr.lan, et ${dit(r)}.`; }],
    ['Depuis quand exactement ?', () => 'Hier soir vers 17 h, l\'intranet s\'ouvrait. Ce matin en arrivant, à 8 h, plus rien.'],
    ['Vos collègues ont-ils le même problème ?', (p, w) => { const L = POSTES.filter(x => x !== w), k = L.filter(x => !bonne(ouvrePage(p, x))); return !k.length ? 'J\'ai demandé : chez les autres, l\'intranet s\'ouvre.' : k.length === L.length ? 'Oui, tout le monde. Au siège comme à l\'agence, personne n\'ouvre l\'intranet.' : `Seulement ${k.map(prenom).join(' et ')}. Pour les autres, ça marche.`; }],
    ['Et le reste, Internet par exemple ?', (p, w) => Pont.va(hote(w), '8.8.8.8').ok && ['page', 'delai'].includes(Pont.web(hote(w), 'http://www.exemple.fr').k) ? 'Internet marche, mes fichiers aussi. C\'est seulement l\'intranet.' : 'Non, Internet ne marche pas non plus.'],
    ['Avez-vous changé quelque chose sur votre poste ?', () => 'Non, rien. Je l\'ai allumé comme tous les matins.'],
    ['Pouvez-vous redémarrer votre poste ?', (p, w) => `Je l'ai déjà fait deux fois. ${bonne(ouvrePage(p, w)) ? 'Mais là, ça remarche.' : 'C\'est pareil.'}`]
  ],
  essai: (p, t) => { const r = ouvrePage(p, t.w), ok = bonne(r); return { ok, z: dit(r), x: ok ? 'Ça y est, l\'intranet s\'ouvre. Merci !' : `J'ai réessayé, et ${dit(r)}.` }; },
  va: (p, t) => bonne(ouvrePage(p, t.w)),
  hyp: [
    { id: 'poste', t: 'Son poste a un problème', te: /navigateur|curl|^pc-/ }, { id: 'internet', t: 'Tout le réseau de l\'entreprise est coupé', te: /8\.8\.8\.8|exemple\.fr|ping|test vers/ },
    { id: 'nom', t: 'Le nom ne mène pas à la bonne machine', te: /nslookup|resolve-dns|dig |host |getent|dns|ping\s+(-\S+\s+)*[a-z]/ }, { id: 'chemin', t: 'La machine de l\'intranet n\'est plus joignable', te: /ping|trace|sh(ow?)? (int|ip int|vlan|mac|run)|test vers|fenêtre de|ip (-\S+ )*(a|r|l)/ },
    { id: 'service', t: 'La machine est là, mais le site ne tourne plus', te: /port 80|curl|navigateur|systemctl|nginx|\bss\b|netstat|journalctl|error\.log|\(http 80\)/ }],
  tirage: 'Six pannes possibles : dans le réseau, sur le serveur ou dans les noms. L\'utilisateur ne sait pas laquelle, et ne dit même pas ce qui ne marche plus.',
  verif: VERIF, verifie: 'La page s\'ouvre au siège et à l\'agence.',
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
    { id: 'port', f: 0, h: 'chemin', z: /^(SW-SIEGE : configuration|Câble SRV-WEB)/, k: ['diag', 'ios'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'shutdown']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'no shutdown']),
      aide: 'le nom est bon mais la machine ne répond pas : la panne est sur le chemin. Sur SW-SIEGE, « show interfaces status » montre le port de SRV-WEB éteint à la main (disabled). Pour le rallumer : enable, configure terminal, interface f0/2, no shutdown.',
      cause: 'Le port Fa0/2 de SW-SIEGE, celui de SRV-WEB, avait été éteint (shutdown).', fait: 'Port rallumé avec « no shutdown ».',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|srv-?web|f(a|astethernet)? ?0\/2/.test(t)], ['Ce qui n\'allait pas', t => /shut|eteint|ferm|desactiv|coup|disable|inactif/.test(t)]], act: t => /no shut|rallum|activ|remis|rouvert|ouvert|allum|rebranch|autre port|chang/.test(t) },
    { id: 'vlan', f: 0, h: 'chemin', z: /^(SW-SIEGE : configuration|Câble SRV-WEB)/, k: ['diag', 'vlan'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'switchport access vlan 66']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'switchport access vlan 10']),
      aide: 'le nom est bon mais la machine ne répond pas : la panne est sur le chemin. Le câble est bien branché et le port est allumé. Sur SW-SIEGE, « show vlan brief » montre le port de SRV-WEB dans le VLAN des visiteurs. Pour le remettre : enable, configure terminal, interface f0/2, switchport access vlan 10.',
      cause: 'Le port Fa0/2 de SW-SIEGE, celui de SRV-WEB, était dans le VLAN 66 (visiteurs) au lieu du VLAN 10.', fait: 'Port remis dans le VLAN 10.',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|srv-?web|f(a|astethernet)? ?0\/2/.test(t)], ['Ce qui n\'allait pas', t => /vlan/.test(t)]], act: t => /vlan|remis|chang|corrig|autre port|deplac/.test(t) },
    { id: 'conf', f: 1, h: 'service', z: /^(SRV-WEB : (fichiers|services))/, k: ['diag', 'lxweb'], pose: p => root(p, [`sed -i 's/index index.html;/index index.html/' ${SITE}`, 'systemctl restart nginx'], 1), sol: p => root(p, [`sed -i 's/index index.html$/index index.html;/' ${SITE}`, 'systemctl restart nginx']),
      aide: 'le nom est bon, la machine répond au ping, mais son port 80 refuse : la panne est dans le service. Sur SRV-WEB, « systemctl status nginx » montre qu\'il n\'a pas démarré, et « sudo nginx -t » donne le fichier et la ligne en faute. Il manque un point-virgule à la fin de la ligne « index » : sudo nano /etc/nginx/sites-available/intranet, puis sudo nginx -t, puis sudo systemctl restart nginx.',
      cause: 'Sur SRV-WEB, nginx ne démarrait plus : un point-virgule manquait dans /etc/nginx/sites-available/intranet.', fait: 'Point-virgule remis, configuration testée avec « nginx -t », nginx redémarré.',
      pts: [['La machine et le service en cause', t => /nginx|srv-?web|serveur web/.test(t)], ['Ce qui n\'allait pas', t => /point|virgule|;|syntaxe|configuration|\bconf\b|fichier/.test(t)]], act: t => /corrig|ajout|remis|repar|redemarr|relanc|restart|start|demarr/.test(t) },
    { id: 'stop', f: 1, h: 'service', z: /^(SRV-WEB : (fichiers|services))/, k: ['diag', 'lxservices'], pose: p => root(p, ['systemctl disable nginx', 'systemctl stop nginx'], 1), sol: p => root(p, ['systemctl enable --now nginx']),
      aide: 'le nom est bon, la machine répond au ping, mais son port 80 refuse : la panne est dans le service. Sur SRV-WEB, « systemctl status nginx » le montre arrêté (inactive) et non prévu au démarrage (disabled). Pour le lancer et le garder après un redémarrage : sudo systemctl enable --now nginx.',
      cause: 'Sur SRV-WEB, nginx était arrêté et n\'était plus prévu au démarrage : il n\'est pas reparti après le redémarrage de la nuit.', fait: 'nginx lancé et remis au démarrage (systemctl enable --now nginx).',
      pts: [['La machine et le service en cause', t => /nginx|srv-?web|serveur web/.test(t)], ['Ce qui n\'allait pas', t => /arret|stop|eteint|inacti|demarr|desactiv|disable/.test(t)]], act: t => /start|demarr|lanc|enable|activ|allum/.test(t) },
    { id: 'adresse', f: 2, h: 'nom', z: /^(SRV-DC1 : DNS)/, k: ['diag', 'dns'], V: ['192.168.10.31', '192.168.10.13', '192.168.10.33'], pose: (p, w, v) => dns(p, () => { rec(p, 'srv-web').d = v; Pont.web('cli', U); }), sol: p => dns(p, () => { rec(p, 'srv-web').d = '192.168.10.30'; }),
      aide: 'la première étape échoue déjà : le nom mène à 192.168.10.31, alors que la documentation dit .30. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : corrige l\'adresse de srv-web. Puis, sur CLI-W11, vide les anciennes réponses gardées en mémoire : ipconfig /flushdns.',
      cause: 'Dans le DNS de SRV-DC1, srv-web menait à 192.168.10.31 au lieu de 192.168.10.30.', fait: 'Enregistrement A corrigé, cache DNS du poste vidé.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement/.test(t)], ['Ce qui n\'allait pas', t => /\.31|mauvais|fauss|ancien|incorrect|erron|pas la bonne|adresse/.test(t)]], act: t => /corrig|modif|remis|chang|\.30|supprim|recre|cree/.test(t) },
    { id: 'alias', f: 2, h: 'nom', z: /^(SRV-DC1 : DNS)/, k: ['diag', 'dns'], pose: p => dns(p, () => { zone(p).r = zone(p).r.filter(r => r.h.toLowerCase() !== 'intranet'); }), sol: p => dns(p, () => { W.dns.ajoute(p.A, zone(p), { h: 'intranet', t: 'CNAME', d: 'srv-web.tssr.lan' }); }),
      aide: 'la première étape échoue déjà : le DNS ne connaît pas le nom intranet. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : l\'alias a disparu. Recrée-le : alias (CNAME) « intranet », cible srv-web.tssr.lan. Si un poste dit encore « introuvable », ipconfig /flushdns.',
      cause: 'Dans le DNS de SRV-DC1, l\'alias intranet avait été supprimé : le nom ne menait plus nulle part.', fait: 'Alias (CNAME) intranet recréé vers srv-web.tssr.lan.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement|alias|cname/.test(t)], ['Ce qui n\'allait pas', t => /supprim|manqu|absent|efface|disparu|plus|introuvable|inconnu/.test(t)]], act: t => /cree|ajout|remis|recre|refait|retabli/.test(t) }
  ],
  bilan: {
    retenir: ['Le même message d\'utilisateur peut cacher trois pannes très différentes. Les tests dans l\'ordre les séparent en deux minutes.', '« Trop de temps à répondre » : la machine est injoignable. « N\'autorise pas la connexion » : elle est là, mais le service non. « Adresse introuvable » : c\'est le nom.', 'Réparé ne veut pas dire fini : l\'utilisateur vérifie, tu réponds, tu écris.'],
    piege: 'Commencer par le poste de la personne qui appelle. Si toute l\'entreprise est touchée, le redémarrer fait perdre du temps.',
    vrai: 'Tu ne serais pas seul : tu regarderais l\'outil de supervision et tu demanderais à la personne qui est intervenue la veille. Un navigateur qui passe par un serveur mandataire (proxy) afficherait un autre message.'
  }
});
})();
/* =====================================================================
   Deux tickets de support côté réseau : un poste coupé de tout, une imprimante qui ne répond plus.
   Format d'un ticket : en tête de 3-tickets.js.
   ===================================================================== */
(() => {
const { sw, dns, rec, prenom, posteDe, hote, intranet, internet, imprime, DIT, POSTES } = Tickets, C = CiscoSim, W = WsNet, G = PME.GENS, S = '192.168.10.', LEARN = 'https://learn.microsoft.com/';
const cable = (p, id) => p.N.links.find(l => l[0] === id || l[2] === id), relie = (p, id) => { const q = C.linkPeer(p.N, id, 'nic'); return !p.N.devs[id].off && !!q && C._.side(p.N, q[0], q[1]).up; }, coupe = (p, id) => { cable(p, id)[4] = 1; }, rebranche = (p, id) => { cable(p, id).length = 4; };
const cli = (p, id, c) => C.exec(p.N, id, c), service = (p, r, m) => WsEx.services.regle(p.A, 'DHCPServer', { r, m });
const etendue = p => W.net(p.A).dhcp.sc.find(e => e.id === S + '0');

/* ---------- « Je n'ai plus rien sur mon ordinateur » ---------- */
const voit = w => { const a = intranet(w), b = internet(w); return a && b ? '' : !a && !b ? 'rien ne s\'ouvre, ni l\'intranet ni Internet' : a ? 'l\'intranet s\'ouvre, mais pas Internet' : 'Internet s\'ouvre, mais pas l\'intranet'; };
Tickets.voit = voit;
/* Les collègues : ceux qui ont exactement le même problème, puis ceux qui en ont un autre (pendant une matinée, deux pannes peuvent se croiser) */
const autres = w => { const v = voit(w), L = POSTES.filter(x => x !== w && voit(x)), k = L.filter(x => voit(x) === v), d = L.filter(x => voit(x) !== v), n = POSTES.length - 1; return k.length === n ? 'Oui, plus personne n\'a rien.' : k.length ? `Il y a aussi ${k.map(prenom).join(' et ')}. Pour les autres, ça marche.` : !d.length ? 'Non, chez les autres tout marche. Il n\'y a que moi.' : `Non, il n'y a que moi à avoir ça. Chez ${d.length === n ? 'les autres' : d.map(prenom).join(' et ')}, ${voit(d[0])}.`; };
/* Ce qui manque encore à cette personne-là. Une panne que tout le monde partage n'est plus celle de son poste. */
const partage = w => { const v = voit(w); return !!v && POSTES.every(x => voit(x) === v); }, manque = w => partage(w) ? '' : voit(w);
Tickets.ajoute({
  id: 'poste', t: 'Je n\'ai plus rien sur mon ordinateur', min: 20, sav: 'diag',
  msg: w => `Bonjour,\nJe n'ai plus rien sur mon ordinateur depuis ce matin. C'est urgent, j'ai un devis à envoyer.\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nMon ordinateur s\'allume, mais ce matin il ne sert plus à rien. Vous pouvez regarder ?', 'Bonjour,\nTout est bloqué chez moi depuis mon arrivée, et j\'ai du travail qui attend.'],
  but: 'Tu sauras dire pourquoi un seul poste est coupé, en lisant ses réglages avant de toucher au reste du réseau.', pre: 'lire le résultat d\'ipconfig : adresse, masque, passerelle, DNS.',
  notion: {
    p: ['Pour travailler, un poste a besoin de quatre choses : un lien (câble, prise), une adresse, une passerelle pour sortir de son réseau, un DNS pour trouver les noms. S\'il en manque une, la personne dit « je n\'ai plus rien ».',
      'Quand une seule personne est touchée, commence par son poste : ipconfig /all montre les quatre d\'un coup. Compare avec la documentation.'],
    schema: '1. LE LIEN\n   voyant allumé ?\n\n2. L\'ADRESSE\n   bon réseau ?\n   169.254.x.x : le poste\n   n\'a rien reçu\n\n3. LA PASSERELLE\n   celle de la\n   documentation ?\n\n4. LE DNS\n   nslookup répond ?',
    mots: [['Passerelle', 'le routeur par lequel le poste sort de son réseau.'], ['DHCP', 'le service qui donne au poste son adresse, sa passerelle et son DNS.'], ['169.254.x.x (APIPA)', 'l\'adresse qu\'un poste se donne tout seul quand aucun serveur DHCP ne lui répond. Il ne peut parler à presque personne avec.'], ['Bail', 'la durée pendant laquelle le poste garde l\'adresse reçue. Un poste déjà allumé peut donc marcher encore quand le DHCP est en panne.'], ['Étendue', 'la plage d\'adresses qu\'un serveur DHCP distribue.']] },
  sources: [['Dépanner DHCP (Microsoft)', LEARN + 'troubleshoot/windows-server/networking/troubleshoot-dhcp-guidance'], ['Adresse automatique sans DHCP (Microsoft)', LEARN + 'windows-server/troubleshoot/how-to-use-automatic-tcpip-addressing-without-a-dh'], ['Dépanner un client DNS (Microsoft)', LEARN + 'windows-server/networking/dns/troubleshoot/troubleshoot-dns-client']], lu: '28/12/2026',
  tirage: 'Cinq pannes possibles. Avant d\'ouvrir une machine, cherche qui est touché : une personne, un étage, tout le monde ?',
  qui: c => c.id === 'passerelle' || c.id === 'dns' ? ['jbernard', 'tleroy'] : ['nroux', 'spetit'],
  cles: [0, 2],
  questions: [
    ['Que voyez-vous exactement ?', (p, w) => voit(w) ? `J'ouvre le navigateur, et ${voit(w)}. L'ordinateur, lui, s'allume normalement.` : 'Ah, là, tout s\'ouvre !'],
    ['Depuis quand ?', () => 'Depuis que je l\'ai allumé, ce matin à 8 h. Hier soir, tout marchait.'],
    ['Vos collègues ont-ils le même problème ?', (p, w) => autres(w)],
    ['Le câble réseau est-il branché, et son voyant allumé ?', (p, w) => relie(p, posteDe(w)) ? 'Oui, le câble est là et le petit voyant clignote.' : 'Le petit voyant est éteint. Je ne sais pas si c\'est normal.'],
    ['Quelqu\'un a-t-il touché à votre poste ?', () => 'Un prestataire a fait le tour des bureaux hier soir. Je ne sais pas ce qu\'il a fait.'],
    ['Avez-vous essayé de le redémarrer ?', (p, w) => `Oui, deux fois. ${voit(w) ? 'C\'est pareil.' : 'Mais là, ça remarche.'}`]
  ],
  gestes: [
    ['Redémarrer son poste', (p, t) => { const d = p.N.devs[posteDe(t.w)]; if (d.dhcp && relie(p, d.id)) cli(p, d.id, 'ipconfig /renew'); return 'C\'est fait, il a redémarré. Je vous laisse me dire si je réessaie.'; }],
    ['Remettre le câble dans la prise', (p, t) => { const id = posteDe(t.w); if (!cable(p, id)[4]) return 'Je l\'ai enlevé et remis. Il était déjà bien enfoncé.'; rebranche(p, id); if (p.N.devs[id].dhcp) cli(p, id, 'ipconfig /renew'); return 'Il pendait derrière le bureau ! Je l\'ai remis, le voyant s\'est allumé.'; }]
  ],
  hyp: [
    { id: 'lien', t: 'Son poste n\'est plus relié au réseau', te: /ipconfig|fenêtre de|sh(ow?)? (int|mac)|ping|test vers/ }, { id: 'recu', t: 'Son poste n\'a pas reçu d\'adresse', te: /ipconfig|dhcp|fenêtre de|get-service/ },
    { id: 'sortie', t: 'Son poste ne sait pas sortir de son réseau', te: /ipconfig|route|ping|tracert|fenêtre de|test vers/ }, { id: 'noms', t: 'Son poste ne trouve plus les noms', te: /nslookup|ping|ipconfig|curl|navigateur|fenêtre de|resolve-dns/ },
    { id: 'tout', t: 'Tout le réseau de l\'entreprise est coupé', te: /ping|test vers|navigateur|curl|sh(ow?)? ip/ }],
  essai: (p, t) => { const v = manque(t.w), g = voit(t.w); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : g ? `Mon ordinateur remarche. Il reste ce que tout le monde a : ${g}.` : 'Ça y est, l\'intranet et Internet s\'ouvrent. Merci !' }; }, va: (p, t) => !manque(t.w),
  veille: [['17 h 30', 'Prestataire présent dans les bureaux du siège et de l\'agence : nettoyage et étiquetage des postes.'], ['18 h 10', 'SRV-DC1 : mises à jour de sécurité, services relus un par un.'], ['18 h 30', 'Étage : bureaux déplacés pour l\'électricien.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais que ce poste est seul touché.', a: () => ['Une seule personne ou toute l\'entreprise ? La réponse change tout.', 'Demande ce qui s\'ouvre encore, puis si les collègues ont le même problème. Le voyant du câble se vérifie aussi par téléphone.', 'Pose les questions 1, 3 et 4. Si les autres travaillent, le réseau de l\'entreprise marche : regarde ce poste, pas les routeurs.'] },
    { t: 'Trouve ce qui manque à ce poste, répare, puis fais réessayer', ok: 'Le poste travaille de nouveau.',
      a: (w, c) => ['De quatre choses, laquelle manque : le lien, l\'adresse, la passerelle, le DNS ?', `Sur le plan, ouvre ${posteDe(w)}, puis son invite de commandes. Lis ses réglages et compare-les, ligne par ligne, avec la documentation et avec un poste qui marche.`, `Sur ${posteDe(w)} :\nipconfig /all : adresse, passerelle et DNS du poste.\nping de sa passerelle : le poste peut-il sortir ?\nnslookup intranet.tssr.lan : trouve-t-il les noms ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} attend pour travailler. Que veut-on savoir à ce moment-là ?`, 'Trois choses : c\'est réparé, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence.', 'Exemple : Bonjour, votre ordinateur marche de nouveau, vous pouvez reprendre votre travail. Un réglage du réseau avait changé hier soir. Si cela recommence, prévenez-moi tout de suite.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Un collègue aura le même appel un jour. Qu\'est-ce qui lui ferait gagner vingt minutes ?', 'La cause exacte (quelle machine, quel réglage, quelle valeur), ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : l'intranet et Internet s'ouvrent sur ${posteDe(w)}.`] }
  ],
  reponse: DIT, verif: ['Comment tu as vérifié', t => /intranet|internet|page|site|ping|ipconfig|reessa/.test(t) && /ouvr|affich|march|fonctionn|repond|test|verifi|ok|bon/.test(t)], verifie: 'L\'intranet et Internet s\'ouvrent sur le poste de la personne.',
  C: [
    { id: 'passerelle', f: 0, h: 'sortie', z: /^PC-AG[12] : réglages/, k: ['diag', 'ip'], V: ['192.168.20.1', '192.168.20.245', '192.168.20.25'], pose: (p, w, v) => { p.N.devs[posteDe(w)].gw = C.ip2n(v); }, sol: (p, w) => { p.N.devs[posteDe(w)].gw = C.ip2n('192.168.20.254'); },
      aide: 'l\'adresse est bonne, mais la passerelle du poste est 192.168.20.1. La documentation dit 192.168.20.254. Corrige-la dans les réglages du poste, sur le plan.', cause: 'La passerelle du poste était 192.168.20.1 au lieu de 192.168.20.254 : il ne pouvait plus sortir de l\'agence.', fait: 'Passerelle remise à 192.168.20.254.',
      pts: [['Le poste en cause', t => /pc-?ag|poste|ordinateur/.test(t)], ['Ce qui n\'allait pas', t => /passerelle|gateway|20\.1\b/.test(t)]], act: t => /passerelle|\.254|corrig|remis|modif|chang/.test(t) },
    { id: 'dns', f: 1, h: 'noms', z: /^PC-AG[12] : réglages/, k: ['diag', 'dns'], pose: (p, w) => { p.N.devs[posteDe(w)].dns = C.ip2n('192.168.20.254'); }, sol: (p, w) => { p.N.devs[posteDe(w)].dns = C.ip2n(S + '10'); },
      aide: 'l\'adresse et la passerelle sont bonnes, ping 192.168.10.10 répond, mais nslookup échoue : le DNS du poste est 192.168.20.254, un routeur qui ne connaît pas les noms. Mets 192.168.10.10 dans les réglages du poste, sur le plan.', cause: 'Le DNS du poste était 192.168.20.254 (le routeur) au lieu de 192.168.10.10 (SRV-DC1) : il ne trouvait plus aucun nom.', fait: 'DNS du poste remis à 192.168.10.10.',
      pts: [['Le poste en cause', t => /pc-?ag|poste|ordinateur/.test(t)], ['Ce qui n\'allait pas', t => /dns|noms?\b/.test(t)]], act: t => /dns|\.10\b|corrig|remis|modif|chang/.test(t) },
    { id: 'cable', f: 2, h: 'lien', z: /^(Câble PC-|SW-ETAGE : configuration|PC-(RH|COMPTA))/, k: ['diag', 'cablage'], pose: (p, w) => { coupe(p, posteDe(w)); }, sol: (p, w) => { rebranche(p, posteDe(w)); if (!intranet(w)) cli(p, posteDe(w), 'ipconfig /renew'); },
      aide: 'le voyant est éteint : le câble du poste est débranché. Rebranche-le sur le plan, ou demande à la personne de le remettre dans la prise.', cause: 'Le câble réseau du poste était débranché depuis le déplacement des bureaux.', fait: 'Câble rebranché, voyant allumé.',
      pts: [['Le poste en cause', t => /pc-?(rh|compta)|poste|ordinateur|bureau/.test(t)], ['Ce qui n\'allait pas', t => /cable|branch|prise|voyant|lien/.test(t)]], act: t => /branch|remis|remet|chang|cable/.test(t) },
    { id: 'service', f: 3, h: 'recu', z: /^(SRV-DC1 : services|PC-(RH|COMPTA))/, k: ['diag', 'dhcp'], pose: (p, w) => { service(p, 0, 'Manual'); cli(p, posteDe(w), 'ipconfig /release'); cli(p, posteDe(w), 'ipconfig /renew'); }, sol: (p, w) => { service(p, 1, 'Automatic'); cli(p, posteDe(w), 'ipconfig /renew'); },
      aide: 'le poste a une adresse en 169.254 : personne ne lui a répondu. Les autres marchent encore sur leur ancien bail. Sur SRV-DC1, le service Serveur DHCP est arrêté : Set-Service DHCPServer -StartupType Automatic, puis Start-Service DHCPServer. Ensuite, sur le poste, ipconfig /renew, ou fais-le redémarrer.', cause: 'Le service Serveur DHCP de SRV-DC1 était arrêté : le poste, rallumé ce matin, n\'a pas reçu d\'adresse (169.254).', fait: 'Service lancé et remis en démarrage automatique, adresse redemandée sur le poste.',
      pts: [['La machine et le service en cause', t => /dhcp|srv-?dc1/.test(t)], ['Ce qui n\'allait pas', t => /arret|stop|eteint|169|pas d'adresse|pas recu|demarr/.test(t)]], act: t => /start|demarr|lanc|relanc|activ|automati|renew/.test(t) },
    { id: 'etendue', f: 3, h: 'recu', z: /^(SRV-DC1 : DHCP|PC-(RH|COMPTA))/, k: ['diag', 'dhcp'], pose: (p, w) => { etendue(p).on = 0; cli(p, posteDe(w), 'ipconfig /release'); cli(p, posteDe(w), 'ipconfig /renew'); }, sol: (p, w) => { etendue(p).on = 1; cli(p, posteDe(w), 'ipconfig /renew'); },
      aide: 'le poste a une adresse en 169.254 : personne ne lui a répondu. Sur SRV-DC1, le service DHCP tourne, mais son étendue est désactivée. Fenêtre DHCP, clic droit sur l\'étendue, Activer (ou Set-DhcpServerv4Scope 192.168.10.0 -State Active). Ensuite, sur le poste, ipconfig /renew, ou fais-le redémarrer.', cause: 'Sur SRV-DC1, l\'étendue DHCP du siège était désactivée : le poste, rallumé ce matin, n\'a pas reçu d\'adresse (169.254).', fait: 'Étendue réactivée, adresse redemandée sur le poste.',
      pts: [['La machine et le service en cause', t => /dhcp|srv-?dc1/.test(t)], ['Ce qui n\'allait pas', t => /etendue|scope|desactiv|inacti|169|pas d'adresse|pas recu/.test(t)]], act: t => /activ|active|renew|remis|retabli/.test(t) }
  ],
  bilan: {
    retenir: ['Une seule personne touchée : ses réglages d\'abord. Tout le monde : le serveur ou le réseau d\'abord.', 'Une adresse en 169.254 veut dire « j\'ai demandé, personne n\'a répondu ». Cherche du côté du câble ou du serveur DHCP, pas du poste.', 'Une panne du DHCP avance sans bruit : les postes allumés gardent leur adresse, puis tombent un par un.'],
    piege: 'Donner une adresse fixe au poste pour « dépanner vite ». Ça marche aujourd\'hui, et la vraie panne reste : demain, un autre poste tombera.',
    vrai: 'Tu prendrais la main à distance ou tu irais sur place. Windows retente aussi sa demande d\'adresse tout seul, au bout de quelques minutes. Le simulateur, lui, attend ipconfig /renew ou un redémarrage.' }
});

/* ---------- « L'imprimante boude encore » ---------- */
const imp = p => p.N.devs.IMP1, hors = w => imprime(w) ? 'mon document reste en attente, et l\'imprimante est marquée « Hors connexion »' : '';
Tickets.ajoute({
  id: 'imprimante', t: 'L\'imprimante boude encore', min: 20, sav: 'diag',
  msg: w => `Bonjour,\nL'imprimante boude encore. J'ai une pile de documents à sortir avant midi.\nMerci d'avance,\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nJe lance mes documents, et rien ne sort. On fait comment ?', 'Bonjour,\nIl me faut des papiers signés pour midi, et la machine ne veut rien savoir.'],
  but: 'Tu sauras distinguer une imprimante arrêtée, une imprimante injoignable et une imprimante cherchée au mauvais endroit.', pre: 'ping et nslookup. Le reste est donné par l\'aide.',
  notion: {
    p: ['Une imprimante réseau est une machine comme une autre : elle a une alimentation, un câble, une adresse et un nom. Le poste cherche son nom, trouve une adresse, puis lui envoie le document.', 'La question la plus rapide se pose par téléphone : « Est-elle allumée, et que dit son écran ? ». Ensuite, compare l\'adresse affichée avec la documentation.'],
    schema: 'poste\n  | 1. imp1.tssr.lan ?\n  v\nDNS -> 192.168.10.40\n  | 2. cette adresse\n  v\nIMP1\n  allumée ? reliée ?\n  a-t-elle bien .40 ?',
    mots: [['File d\'attente', 'la liste des documents qui attendent leur tour sur le poste.'], ['Hors connexion', 'le poste n\'arrive pas à parler à l\'imprimante.'], ['Adresse fixe', 'une adresse réglée à la main, qui ne change pas. Une imprimante en a besoin : tous les postes la cherchent au même endroit.'], ['Enregistrement A', 'la ligne du DNS qui donne l\'adresse d\'un nom.']] },
  sources: [['Dépanner l\'impression (Microsoft)', LEARN + 'troubleshoot/windows-server/printing/troubleshoot-printing-and-best-practices'], ['Dépanner un client DNS (Microsoft)', LEARN + 'windows-server/networking/dns/troubleshoot/troubleshoot-dns-client']], lu: '28/12/2026',
  tirage: 'Quatre pannes possibles. Le simulateur ne joue pas l\'impression elle-même (pilote, file d\'attente, papier) : il vérifie que chaque poste trouve l\'imprimante et peut lui parler.',
  cles: [2, 3],
  questions: [
    ['Que se passe-t-il quand vous imprimez ?', (p, w) => hors(w) ? `Rien ne sort : ${hors(w)}.` : 'Ah, ça sort !'],
    ['Depuis quand ?', () => 'Depuis ce matin. Hier après-midi, j\'ai imprimé sans problème.'],
    ['Vos collègues ont-ils le même problème ?', (p, w) => { const k = POSTES.filter(x => x !== w && imprime(x)); return k.length === POSTES.length - 1 ? 'Oui, personne n\'arrive à imprimer.' : k.length ? `Oui, ${k.map(prenom).join(' et ')} aussi.` : 'Non, les autres impriment.'; }],
    ['Pouvez-vous aller voir l\'imprimante : est-elle allumée ?', p => imp(p).off ? 'J\'y suis. L\'écran est noir, il n\'y a aucun voyant.' : 'J\'y suis. Elle est allumée, l\'écran dit « Prête ».'],
    ['Que dit son écran, dans le menu Réseau ?', p => imp(p).off ? 'Rien, l\'écran est noir.' : `Il est écrit : adresse ${C.n2ip(imp(p).ip)}, liaison ${relie(p, 'IMP1') ? 'active' : 'absente'}.`],
    ['Y a-t-il du papier et de l\'encre ?', () => 'Oui, j\'ai regardé en premier.']
  ],
  gestes: [['Appuyer sur le bouton Marche de l\'imprimante', p => { if (!imp(p).off) return 'Elle était déjà allumée. Je n\'ai rien fait de plus.'; delete imp(p).off; return 'Elle démarre… Voilà, l\'écran dit « Prête ».'; }], ['Remettre le câble réseau de l\'imprimante', p => { if (!cable(p, 'IMP1')[4]) return 'Je l\'ai enlevé et remis. Il était bien branché.'; rebranche(p, 'IMP1'); return 'C\'est remis.'; }]],
  hyp: [
    { id: 'courant', t: 'L\'imprimante est éteinte', te: /ping|fenêtre de|test vers|test-net|sh(ow?)? (int|mac)/ }, { id: 'lien', t: 'L\'imprimante n\'est plus reliée au réseau', te: /ping|sh(ow?)? (int|mac|vlan|run)|test vers|fenêtre de/ },
    { id: 'adresse', t: 'L\'imprimante a changé d\'adresse', te: /ping|fenêtre de|arp|ipconfig|nslookup|test vers/ }, { id: 'nom', t: 'Les postes la cherchent au mauvais endroit', te: /nslookup|dns|ping\s+(-\S+\s+)*[a-z]|resolve|dig|navigateur/ },
    { id: 'poste', t: 'Seul son poste a un problème', te: /^pc-|^cli|navigateur/ }],
  essai: (p, t) => { const v = hors(t.w); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : 'Ça sort ! Merci, je vais pouvoir finir à temps.' }; }, va: (p, t) => !imprime(t.w),
  veille: [['17 h 20', 'Rez-de-chaussée du siège : imprimante nettoyée et déplacée de deux mètres.'], ['18 h 05', 'SRV-DC1 : vieux noms retirés du DNS.'], ['18 h 25', 'Baie du siège : ports du switch vérifiés.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais qui est touché, et ce que dit l\'imprimante.', a: () => ['Si personne n\'imprime, est-ce la faute d\'un poste ?', 'Demande si les collègues impriment, puis fais regarder l\'imprimante : allumée, message, adresse affichée.', 'Pose les questions 3, 4 et 5. L\'adresse lue sur l\'écran se compare avec la documentation : 192.168.10.40.'] },
    { t: 'Trouve où ça casse, répare, puis fais réessayer', ok: 'Les documents sortent.',
      a: (w, c) => ['Où s\'arrête le document : au nom, sur le chemin, ou devant l\'imprimante ?', 'Trois tests, dans l\'ordre. 1 : le nom imp1 donne-t-il l\'adresse de la documentation ? 2 : cette adresse répond-elle ? 3 : l\'écran de l\'imprimante montre-t-il la même adresse ?', `Depuis PC-ADMIN ou CLI-W11 :\nnslookup imp1.tssr.lan : où les postes la cherchent.\nping 192.168.10.40 : répond-elle à cette adresse ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} attend ses documents. Que faut-il lui dire en premier ?`, 'Que ça marche, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence. Pense aux documents déjà en attente : ils vont sortir.', 'Exemple : Bonjour, l\'imprimante fonctionne de nouveau, vos documents en attente vont sortir. Elle n\'était plus joignable depuis hier soir. Si cela recommence, prévenez-moi avant de renvoyer vos documents.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['« Encore » : ce ticket reviendra. Que doit savoir le prochain technicien ?', 'La cause exacte, ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : un document sort, depuis le siège et depuis l'agence.`] }
  ],
  reponse: DIT, verif: ['Comment tu as vérifié', t => /imprim|document|page|ping|nslookup|sort/.test(t) && /sort|imprim|march|fonctionn|repond|test|verifi|ok|bon/.test(t)], verifie: 'Un document sort, depuis le siège et depuis l\'agence.',
  C: [
    { id: 'eteinte', f: 0, h: 'courant', z: /^IMP1 : alimentation/, k: ['diag'], pose: p => { imp(p).off = true; }, sol: p => { delete imp(p).off; },
      aide: 'l\'imprimante est éteinte. Rallume-la sur le plan, ou demande à la personne d\'appuyer sur Marche.', cause: 'L\'imprimante IMP1 était éteinte depuis son déplacement.', fait: 'Imprimante rallumée.',
      pts: [['La machine en cause', t => /imp1|imprimante/.test(t)], ['Ce qui n\'allait pas', t => /etein|courant|arret|aliment|debranch/.test(t)]], act: t => /allum|marche|demarr|branch/.test(t) },
    { id: 'adresse', f: 1, h: 'adresse', z: /^IMP1 : réglages/, k: ['diag', 'ip'], V: ['192.168.10.45', '192.168.10.41', '192.168.10.14'], pose: (p, w, v) => { imp(p).ip = C.ip2n(v); }, sol: p => { imp(p).ip = C.ip2n(S + '40'); },
      aide: 'l\'écran de l\'imprimante montre 192.168.10.45. La documentation dit 192.168.10.40, et c\'est là que les postes la cherchent. Remets .40 dans les réglages d\'IMP1, sur le plan.', cause: 'L\'imprimante IMP1 avait l\'adresse 192.168.10.45 au lieu de 192.168.10.40.', fait: 'Adresse remise à 192.168.10.40.',
      pts: [['La machine en cause', t => /imp1|imprimante/.test(t)], ['Ce qui n\'allait pas', t => /adresse|\bip\b|\.45/.test(t)]], act: t => /adresse|\.40|remis|corrig|modif|chang/.test(t) },
    { id: 'nom', f: 2, h: 'nom', z: /^SRV-DC1 : DNS/, k: ['diag', 'dns'], V: ['192.168.10.45', '192.168.10.14', '192.168.10.41'], pose: (p, w, v) => dns(p, () => { rec(p, 'imp1').d = v; imprime('pgirard'); }), sol: p => dns(p, () => { rec(p, 'imp1').d = S + '40'; }),
      aide: 'l\'imprimante est allumée, avec la bonne adresse, et elle répond au ping. Mais nslookup imp1.tssr.lan donne 192.168.10.45. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : corrige imp1. Puis ipconfig /flushdns sur CLI-W11.', cause: 'Dans le DNS de SRV-DC1, imp1 menait à 192.168.10.45 au lieu de 192.168.10.40 : les postes cherchaient l\'imprimante au mauvais endroit.', fait: 'Enregistrement A corrigé, cache DNS du poste vidé.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement/.test(t)], ['Ce qui n\'allait pas', t => /\.45|mauvais|fauss|ancien|incorrect|erron|adresse/.test(t)]], act: t => /corrig|modif|remis|chang|\.40|supprim|recre|cree/.test(t) },
    { id: 'port', f: 3, h: 'lien', z: /^(SW-SIEGE : configuration|Câble IMP1)/, k: ['diag', 'ios'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/5', 'shutdown']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/5', 'no shutdown']),
      aide: 'l\'imprimante est allumée, mais son écran dit « liaison absente ». Son câble arrive sur SW-SIEGE, port Fa0/5 : « show interfaces status » le montre éteint (disabled). Pour le rallumer : enable, configure terminal, interface f0/5, no shutdown.', cause: 'Le port Fa0/5 de SW-SIEGE, celui de l\'imprimante, avait été éteint (shutdown).', fait: 'Port rallumé avec « no shutdown ».',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|imp1|imprimante|f(a|astethernet)? ?0\/5/.test(t)], ['Ce qui n\'allait pas', t => /shut|eteint|ferm|desactiv|coup|disable|inactif/.test(t)]], act: t => /no shut|rallum|activ|remis|rouvert|ouvert|allum|autre port|chang/.test(t) }
  ],
  bilan: {
    retenir: ['« Est-elle allumée ? » n\'est pas une question bête : c\'est la plus rapide, et souvent la bonne.', 'Compare trois adresses : celle de la documentation, celle du DNS, celle de l\'écran. Elles doivent être les mêmes.', 'Si personne n\'imprime, laisse les postes tranquilles : cherche ce qu\'ils ont en commun.'],
    piege: 'Réinstaller l\'imprimante sur le poste de la personne. Une heure de travail, et le problème est toujours là, puisqu\'il n\'est pas sur le poste.',
    vrai: 'Il faudrait aussi regarder ce que le simulateur ne joue pas : le service Spouleur d\'impression, le pilote, la file d\'attente bloquée par un document, le papier. Souvent, un serveur d\'impression se trouve entre les postes et l\'imprimante.' }
});
})();
/* =====================================================================
   Deux tickets de support côté Windows : une session qui ne s'ouvre plus, un dossier partagé où l'on ne peut plus travailler.
   Paul Girard est le seul à les poser : son poste, CLI-W11, est le seul Windows simulé en entier.
   Format d'un ticket : en tête de 3-tickets.js.
   ===================================================================== */
(() => {
const { compte, bloque, acces, prenom, DIT } = Tickets, W = WsNet, D = WsAD, R = WsDr, G = PME.GENS, DOS = PME.DOS, JOUR = 864e5, LEARN = 'https://learn.microsoft.com/';
const PG = 'pgirard', cli = p => W.net(p.A).cli, ouverte = p => { const j = cli(p).jet, o = compte(p, PG); return !!(j && o && j.i === o.i); };
/* Les mots de passe que Paul choisit quand Windows lui en demande un nouveau */
const NEUFS = ['Rabot-Chantier-27', 'Atelier.Valbrune.9', 'Copeaux+Sciure-5', 'Tenon&Mortaise-31'];
/* Paul ouvre sa session avec le mot de passe qu'il connaît. S'il doit le changer, il en choisit un : la documentation suit (p.mdp). */
function entre(p, t, mdp) {
  const o = compte(p, PG); let r = W.session(p.A, PG, mdp); if (r.k === 'must') { const av = o.pw; for (const n of NEUFS) { r = W.session(p.A, PG, mdp, n); if (r.ok) { p.mdp = n; if (t && t.x) { t.x.soi = 1; t.x.av = av; } return Object.assign({ neuf: 1 }, r); } } } if (r.ok) p.mdp = o.pw; return r;
}

/* ---------- « Je n'arrive plus à entrer » ---------- */
const perdu = (p, t) => Tickets.cause(t).id === 'oubli' && compte(p, PG) && compte(p, PG).pw === t.x.pw, sait = (p, t) => perdu(p, t) ? p.mdp : (compte(p, PG) || {}).pw || '';
/* Ce que Windows répond, sans laisser de trace : la question ne doit pas compter comme un essai de plus */
function ecran(p, t) { const o = compte(p, PG), av = o && JSON.stringify(o), r = entre(p, t, sait(p, t)); if (!r.ok && o) { for (const k in o) delete o[k]; Object.assign(o, JSON.parse(av)); } return r; }
const reinit = (p, t) => { const o = compte(p, PG); return !!o && (t.x.soi ? t.x.av : o.pw) !== t.x.pw; };
const avantQ = (t, n) => { const J = t.j || [], r = J.map(e => e.k).lastIndexOf('r'), m = J.findIndex((e, i) => i > r && e.k === 'm'); return J.slice(0, m < 0 ? J.length : m).some(e => e.k === 'q' && e.n === n); };
const TEC = /ad(user|account|object)|net user|paul girard|pgirard|fenêtre journaux|get-winevent/;
Tickets.ajoute({
  id: 'session', t: 'Je n\'arrive plus à entrer', min: 15, sav: 'diag',
  msg: () => 'Bonjour,\nJe n\'arrive plus à entrer ce matin. J\'ai la clôture du mois à finir. Pouvez-vous faire quelque chose ?\nPaul Girard, comptable\n(envoyé depuis le téléphone d\'une collègue)',
  dits: ['Bonjour,\nMon ordinateur ne veut pas de moi ce matin. Je n\'ai rien fait de spécial. Vous pouvez m\'aider ?\n(envoyé depuis le téléphone de Sonia)', 'Bonjour,\nMe voilà coincé dès le premier écran, et la clôture du mois m\'attend.\n(envoyé depuis le téléphone de Sonia)'],
  but: 'Tu sauras lire le message de Windows pour savoir ce qui bloque un compte, et réparer sans créer un risque.', pre: 'ouvrir un compte dans l\'annuaire (fenêtre Active Directory) ou le lire avec Get-ADUser.',
  notion: {
    p: ['« Je n\'arrive plus à entrer » peut vouloir dire cinq choses : mot de passe oublié, compte verrouillé, compte désactivé, compte expiré, ou poste qui ne joint plus le serveur. Windows affiche un message différent pour chacune : fais-le lire mot à mot.',
      'Avant de réinitialiser un mot de passe, vérifie à qui tu parles. Quelqu\'un qui se fait passer pour Paul dirait exactement la même chose.'],
    schema: 'CLI-W11\n  | nom + mot de passe\n  v\nSRV-DC1 regarde :\n  verrouillé ?\n  bon mot de passe ?\n  activé ?\n  pas expiré ?\n  -> session ouverte',
    mots: [['Compte verrouillé', 'bloqué après trop de mots de passe faux. Ici : 5. Le mot de passe n\'a pas changé.'], ['Compte désactivé', 'arrêté par un administrateur, souvent après un départ.'], ['Compte expiré', 'sa date de fin est passée. On en met une pour les contrats courts.'], ['Réinitialiser', 'donner un nouveau mot de passe sans connaître l\'ancien.'], ['Mot de passe provisoire', 'il ne sert qu\'une fois : à l\'ouverture, Windows oblige la personne à choisir le sien.']] },
  sources: [['Règles de verrouillage des comptes (Microsoft)', LEARN + 'windows/security/identity-protection/account-lockout-policy'], ['Unlock-ADAccount (Microsoft)', LEARN + 'powershell/module/activedirectory/unlock-adaccount'], ['Set-ADAccountPassword (Microsoft)', LEARN + 'powershell/module/activedirectory/set-adaccountpassword']], lu: '28/12/2026',
  tirage: 'Quatre causes possibles, un seul message vague. Le bon geste dépend du message que Windows affiche.',
  qui: () => [PG], cles: [0, 1],
  questions: [
    ['Que dit l\'écran, mot pour mot ?', (p, w, t) => { const r = ecran(p, t); return r.ok ? 'Ah, là, ma session s\'ouvre !' : `Je tape mon mot de passe, et l'écran dit : « ${r.m} »`; }],
    ['Je vous rappelle au numéro de l\'annuaire interne, pour vérifier que c\'est vous.', () => 'Oui, c\'est bien moi, à mon bureau. Bonne idée de vérifier.'],
    ['Depuis quand ?', () => 'Depuis ce matin. Vendredi soir, je suis entré sans souci.'],
    ['Avez-vous essayé plusieurs fois ?', () => 'Quelques fois, oui. J\'ai fait attention aux majuscules.'],
    ['Avez-vous changé de mot de passe récemment ?', () => 'Oui, la semaine dernière. Windows me l\'a demandé.'],
    ['Votre contrat ou votre service a-t-il changé ?', () => 'Je suis passé en CDI le mois dernier. Avant, j\'étais en CDD.']
  ],
  gestes: [['Redémarrer son poste', p => { W.cli.redemarre(p.A); return 'C\'est redémarré. Je suis devant l\'écran de connexion.'; }]],
  hyp: [
    { id: 'verrou', t: 'Son compte est verrouillé', te: TEC }, { id: 'inactif', t: 'Son compte est désactivé', te: TEC }, { id: 'expire', t: 'Son compte a expiré', te: TEC }, { id: 'mdp', t: 'Il n\'a plus le bon mot de passe', te: /ad(user|account)|net user|paul girard|pgirard|journaux|winevent/ },
    { id: 'reseau', t: 'Son poste ne joint plus le serveur', te: /ping|ipconfig|nslookup|test-|test vers|nltest/ }],
  essai: (p, t) => { const r = entre(p, t, sait(p, t)); return { ok: !!r.ok, z: r.k, x: !r.ok ? `J'ai réessayé, l'écran dit : « ${r.m} »` : r.neuf ? 'Ça y est, je suis entré. Windows m\'a fait choisir un nouveau mot de passe, c\'est fait. Merci !' : 'Ça y est, je suis entré. Merci !' }; },
  va: (p, t) => !bloque(p, PG) && !perdu(p, t),
  prudence: (p, t) => { if (!reinit(p, t)) return ''; const c = Tickets.cause(t).id; return !avantQ(t, 1) ? 'Tu as réinitialisé un mot de passe sans vérifier que c\'était bien Paul : quelqu\'un d\'autre aurait pu te le demander.' : !t.x.soi ? 'Paul garde le mot de passe que tu as choisi : vous êtes deux à le connaître. Coche « L\'utilisateur doit changer le mot de passe à la prochaine ouverture de session ».' : c !== 'oubli' ? 'Le mot de passe de Paul était bon : le réinitialiser ne servait à rien.' : ''; },
  veille: [['17 h 15', 'SRV-DC1 : comptes des anciens salariés passés en revue.'], ['17 h 50', 'SRV-DC1 : dates de fin des contrats courts mises à jour avec les RH.'], ['18 h 20', 'Rappel envoyé à tous : cinq mots de passe faux de suite bloquent le compte.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu as le message exact, et tu sais à qui tu parles.', a: () => ['« Entrer » où ? Que voit Paul à ce moment-là ?', 'Fais lire le message mot à mot : il donne presque la cause. Puis rappelle Paul à son numéro habituel, avant de toucher à son compte.', 'Pose les questions 1 et 2. « Verrouillé », « désactivé », « expiré » et « incorrect » sont quatre pannes différentes.'] },
    { t: 'Trouve ce qui bloque, répare, puis fais réessayer', ok: 'Paul a ouvert sa session.',
      a: (w, c) => ['Le compte est-il bloqué, arrêté, périmé, ou est-ce le mot de passe ?', 'Sur SRV-DC1, ouvre la fiche de Paul Girard (service Compta), onglet Compte. Ne change que ce qui est en cause.', `Sur SRV-DC1, en PowerShell :\nGet-ADUser pgirard -Properties LockedOut, Enabled, AccountExpirationDate : les trois états du compte d'un coup.\n\nIci, ${c.aide}`] },
    { t: 'Réponds à Paul', ok: 'Réponse envoyée.', a: () => ['Paul a perdu du temps et il est inquiet. Que lui dis-tu ?', 'Trois choses : il peut entrer, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence. N\'écris jamais un mot de passe dans un message.', 'Exemple : Bonjour, vous pouvez de nouveau ouvrir votre session. Votre compte était bloqué, vos fichiers n\'ont pas bougé. Si cela recommence, appelez-moi avant de réessayer.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Si le même compte bloque encore la semaine prochaine, que voudra savoir ton collègue ?', 'La cause exacte, ce que tu as changé sur le compte, comment tu as vérifié. Jamais le mot de passe.', `Exemple : ${c.cause} ${c.fait} Vérifié : Paul a ouvert sa session sur CLI-W11.`] }
  ],
  reponse: [DIT[0], ['Sans mot technique', DIT[1][1]], DIT[2]], verif: ['Comment tu as vérifié', t => /session|entr|connect|ouvr|reessa/.test(t)], verifie: 'Paul a ouvert sa session sur CLI-W11.',
  C: [
    { id: 'verrou', f: 0, h: 'verrou', z: /^SRV-DC1 : comptes/, k: ['diag', 'sessions'], pose: p => { const o = compte(p, PG); for (let i = 0; i < 6 && !o.lock; i++) W.session(p.A, PG, 'bienvenue2026!'); return { pw: o.pw }; }, sol: p => D.op.unlock(p.A, compte(p, PG)),
      aide: 'le message dit « verrouillé » : cinq mots de passe faux de suite. Le mot de passe est bon, il ne faut pas le changer. Unlock-ADAccount pgirard, ou la case « Déverrouiller le compte » dans l\'onglet Compte.', cause: 'Le compte pgirard était verrouillé après cinq mots de passe faux.', fait: 'Compte déverrouillé, mot de passe inchangé.',
      pts: [['Le compte en cause', t => /compte|pgirard|paul/.test(t)], ['Ce qui n\'allait pas', t => /verrou|bloque|lock|cinq|5 /.test(t)]], act: t => /deverrou|debloqu|unlock/.test(t) },
    { id: 'desactive', f: 1, h: 'inactif', z: /^SRV-DC1 : comptes/, k: ['diag', 'sessions'], pose: p => { const o = compte(p, PG); o.en = 0; return { pw: o.pw }; }, sol: p => D.op.enable(p.A, compte(p, PG)),
      aide: 'le message dit « désactivé » : quelqu\'un a arrêté ce compte. La note de la veille parle d\'une revue des anciens salariés, et Paul travaille toujours ici. Enable-ADAccount pgirard, ou clic droit sur le compte, Activer le compte.', cause: 'Le compte pgirard avait été désactivé par erreur pendant la revue des anciens salariés.', fait: 'Compte réactivé.',
      pts: [['Le compte en cause', t => /compte|pgirard|paul/.test(t)], ['Ce qui n\'allait pas', t => /desactiv|disable|inacti/.test(t)]], act: t => /activ|enable/.test(t) },
    { id: 'expire', f: 2, h: 'expire', z: /^SRV-DC1 : comptes/, k: ['diag', 'sessions'], pose: p => { const o = compte(p, PG), d = new Date(D.now() - JOUR); d.setHours(0, 0, 0, 0); o.exp = +d; return { pw: o.pw }; }, sol: p => { compte(p, PG).exp = 0; },
      aide: 'le message dit « expiré » : la date de fin du compte est passée. Paul est maintenant en CDI, elle n\'a plus lieu d\'être. Clear-ADAccountExpiration pgirard, ou onglet Compte, « Date d\'expiration du compte » : Jamais.', cause: 'Le compte pgirard avait expiré : la date de fin de son CDD n\'avait pas été retirée à son passage en CDI.', fait: 'Date d\'expiration retirée.',
      pts: [['Le compte en cause', t => /compte|pgirard|paul/.test(t)], ['Ce qui n\'allait pas', t => /expir|date|perim|cdd|contrat/.test(t)]], act: t => /expir|date|retir|jamais|prolong|clear|supprim|enlev|chang/.test(t) },
    { id: 'oubli', f: 3, h: 'mdp', z: /^SRV-DC1 : comptes/, k: ['diag', 'sessions'], pose: p => { const o = compte(p, PG); o.pw = 'Varlope!Perdue-83'; o.bad = 0; return { pw: o.pw }; }, sol: p => { const o = compte(p, PG); D.op.pw(p.A, o, 'Provisoire-2026!'); D.op.must(p.A, o, 1); },
      aide: 'le message dit « incorrect », et le compte est en règle : ni verrouillé, ni désactivé, ni expiré. Paul a oublié le mot de passe choisi la semaine dernière. Rappelle-le d\'abord, puis Set-ADAccountPassword pgirard -Reset, et Set-ADUser pgirard -ChangePasswordAtLogon $true pour qu\'il choisisse le sien.', cause: 'Paul avait oublié son nouveau mot de passe. Son compte pgirard était en règle.', fait: 'Identité vérifiée par téléphone, mot de passe provisoire donné de vive voix, changement obligatoire à l\'ouverture.',
      pts: [['Le compte en cause', t => /compte|pgirard|paul/.test(t)], ['Ce qui n\'allait pas', t => /oubli|mot de passe|incorrect|perdu/.test(t)]], act: t => /reinit|provisoire|nouveau|chang|reset/.test(t) }
  ],
  bilan: {
    retenir: ['Le message de Windows donne la famille de panne. « Il dit quoi, exactement ? » est la question la plus utile.', 'Verrouillé n\'est pas oublié : déverrouille, ne change pas le mot de passe.', 'Vérifie l\'identité avant de réinitialiser. Le mot de passe provisoire se dit de vive voix et ne sert qu\'une fois.'],
    piege: 'Tout réinitialiser pour aller vite. Le compte reste désactivé ou expiré, et tu as en plus un mot de passe à redonner.',
    vrai: 'Un compte se rouvre souvent tout seul au bout d\'un délai, par exemple 30 minutes ; ce simulateur attend que tu le déverrouilles. S\'il se bloque sans cesse, on cherche un appareil qui garde l\'ancien mot de passe, comme un téléphone. Pour un compte désactivé, tu demanderais aux RH ou à Alice avant de le réactiver.' }
});

/* ---------- « Je ne peux plus travailler sur mes fichiers » ---------- */
const U = '\\\\srv-dc1\\Compta', FICHIER = 'Factures 2026.csv', dos = p => WsFs.trouve(p.A, DOS + 'Compta'), part = p => R.part(p.A, 'Compta'), sam = (p, s) => D.bySam(p.A, s);
/* Paul ouvre son dossier depuis sa session. Rend { ok, z, x } */
function travaille(p, t) {
  if (!ouverte(p)) { const r = entre(p, t, (compte(p, PG) || {}).pw || ''); if (!r.ok) return { ok: 0, z: r.k, x: `je n'arrive même plus à ouvrir ma session : « ${r.m} »` }; }
  const S = R.session(p.A), Z = R.lieu(S, U), f = `${U}\\${FICHIER}`, peut = g => R.F.peut(S, f, R.GESTES[g]);
  if (Z.w === 67) return { ok: 0, z: 'nom', x: 'j\'ouvre \\\\srv-dc1\\Compta, et Windows dit : « Nom de réseau introuvable »' }; if (Z.w && Z.w !== 5) return { ok: 0, z: 'chemin', x: 'j\'ouvre \\\\srv-dc1\\Compta, et Windows dit : « Le chemin réseau n\'a pas été trouvé »' };
  if (Z.w === 5 || !peut('lire')) return { ok: 0, z: 'refus', x: 'j\'ouvre \\\\srv-dc1\\Compta, et Windows dit : « Accès refusé »' }; if (!peut('ecrire')) return { ok: 0, z: 'ecrire', x: 'mes fichiers s\'ouvrent, mais quand j\'enregistre, Windows dit : « Accès refusé »' }; return { ok: 1, z: '', x: '' };
}
const sonia = p => part(p) && acces(p, 'spetit', 'Compta', 'ecrire');
/* Paul était déjà au travail : sa session garde les groupes de ce matin */
const matin = p => { R.sort(p.A); entre(p, null, compte(p, PG).pw); return { pw: compte(p, PG).pw }; };
Tickets.ajoute({
  id: 'dossier', t: 'Je ne peux plus travailler sur mes fichiers', min: 25, sav: 'diag',
  msg: () => 'Bonjour,\nJe ne peux plus travailler sur mes fichiers. Vendredi, tout allait bien. C\'est la clôture du mois, il me les faut aujourd\'hui.\nPaul Girard, comptable',
  dits: ['Bonjour,\nJe n\'arrive plus à avancer sur les dossiers de la compta. Vous avez changé quelque chose ?', 'Bonjour,\nVendredi, je travaillais normalement. Ce matin, c\'est non. Il me faut mes fichiers pour la clôture.'],
  but: 'Tu sauras dire pourquoi un accès est refusé : la personne, son groupe, le dossier ou le partage.', pre: 'lire les membres d\'un groupe et les droits d\'un dossier.',
  notion: {
    p: ['Pour ouvrir un fichier par le réseau, il faut passer deux portes : les autorisations du partage, puis les droits NTFS du dossier. La plus stricte des deux gagne.',
      'Dans cette entreprise, un droit ne se donne jamais à une personne. Paul est dans GG_Compta, GG_Compta est dans DL_Compta_M, et c\'est DL_Compta_M qui a le droit. Suis cette chaîne maillon par maillon.', 'Windows lit les groupes d\'une personne quand elle ouvre sa session. Après un changement de groupe, il faut fermer la session et la rouvrir.'],
    schema: 'Paul\n  | membre de\n  v\nGG_Compta\n  | membre de\n  v\nDL_Compta_M\n  | a le droit sur\n  v\nle partage Compta\n  + le dossier (NTFS)',
    mots: [['Partage', 'un dossier du serveur ouvert au réseau, sous un nom : \\\\srv-dc1\\Compta.'], ['Droits NTFS', 'la liste, posée sur le dossier, de qui peut faire quoi.'], ['Refuser', 'une ligne qui interdit. Elle passe avant les autorisations posées au même endroit.'], ['AGDLP', 'l\'ordre à respecter : la personne, son groupe global, le groupe de domaine local, puis le droit.'], ['Jeton', 'la liste des groupes que Windows garde pour toute la durée d\'une session.']] },
  sources: [['Accès refusé à un partage (Microsoft)', LEARN + 'troubleshoot/windows-client/networking/access-denied-access-smb-file-share'], ['Groupes relus à l\'ouverture de session (Microsoft)', LEARN + 'troubleshoot/windows-client/group-policy/group-membership-changes-not-updating-over-some-vpn-connections'], ['icacls (Microsoft)', LEARN + 'windows-server/administration/windows-commands/icacls']], lu: '28/12/2026',
  tirage: 'Quatre causes possibles, sur trois maillons : le groupe, le dossier, le partage.',
  qui: () => [PG], cles: [0, 2],
  questions: [
    ['Que faites-vous, et quel message voyez-vous ?', (p, w, t) => { const r = travaille(p, t); return r.ok ? 'J\'ouvre le dossier Compta… et là, tout marche !' : `Alors, ${r.x}.`; }],
    ['Depuis quand ?', () => 'Depuis ce matin. Vendredi soir, j\'ai enregistré sans problème.'],
    ['Vos collègues de la compta ont-ils le même problème ?', p => sonia(p) ? 'Non. Sonia travaille dedans en ce moment, sans souci.' : 'Oui, Sonia dit la même chose que moi.'],
    ['Et le dossier Commun, il s\'ouvre ?', p => { if (!ouverte(p)) return 'Je n\'ai pas de session ouverte, je ne peux pas le dire.'; const S = R.session(p.A); return R.F.peut(S, '\\\\srv-dc1\\Commun\\Planning des chantiers.txt', R.GESTES.ecrire) ? 'Oui, Commun s\'ouvre, et j\'y enregistre normalement.' : 'Non, Commun ne marche pas non plus.'; }],
    ['Votre travail a-t-il changé récemment ?', () => 'J\'ai aidé les RH pendant deux semaines. Depuis lundi, je suis de retour à la compta.'],
    ['Avez-vous redémarré votre poste ?', () => 'Oui, ce matin, en arrivant.']
  ],
  gestes: [['Fermer sa session, puis la rouvrir', (p, t) => { R.sort(p.A); const r = entre(p, t, (compte(p, PG) || {}).pw || ''); return r.ok ? 'C\'est fait, ma session est rouverte.' : `Je ne peux plus la rouvrir : « ${r.m} »`; }]],
  hyp: [
    { id: 'groupe', t: 'Paul n\'est plus dans le bon groupe', te: /adgroup|adprincipal|whoami \/groups|net (user|group)|propriétés de (paul|gg_compta|dl_compta)|memberof/ }, { id: 'ntfs', t: 'Les droits du dossier ont changé', te: /icacls|get-acl|fenêtre (paramètres|autorisations|propriétés de compta)/ },
    { id: 'partage', t: 'Le partage a disparu ou s\'est fermé', te: /smbshare|net (share|view)|fenêtre (fichiers|partages|autorisations|explorateur)|(dir|ls|get-childitem) \\\\|partage/ }, { id: 'compte', t: 'Son compte est bloqué', te: /aduser|search-adaccount|net user|paul girard/ }, { id: 'reseau', t: 'Son poste ne joint plus le serveur', te: /ping|test-|nslookup|ipconfig|test vers/ }],
  essai: (p, t) => { const r = travaille(p, t); return { ok: !!r.ok, z: r.z, x: r.ok ? 'Ça y est, j\'ouvre mes fichiers et j\'enregistre. Merci !' : `J'ai réessayé : ${r.x}.` }; }, va: (p, t) => !!travaille(p, t).ok,
  veille: [['17 h 30', 'SRV-DC1 : membres des groupes relus, service par service.'], ['18 h', 'SRV-DC1 : autorisations des dossiers partagés vérifiées.'], ['18 h 40', 'SRV-DC1 : liste des partages nettoyée.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais ce qui est refusé, et à qui.', a: () => ['Paul est-il seul touché ? Tout est-il refusé, ou seulement l\'enregistrement ?', 'Demande le message exact, puis si ses collègues travaillent dans le même dossier. Un seul touché : regarde la personne et ses groupes. Tout le service : regarde le partage et le dossier.', 'Pose les questions 1, 3 et 4. « Accès refusé » : la porte est là, mais fermée. « Introuvable » : il n\'y a plus de porte.'] },
    { t: 'Trouve le maillon cassé, répare, puis fais réessayer', ok: 'Paul travaille de nouveau dans son dossier.',
      a: (w, c) => ['Paul, son groupe, le dossier, le partage : quel maillon ne correspond plus à la documentation ?', 'Vérifie dans l\'ordre, sur SRV-DC1. 1 : le partage existe-t-il, avec quelles autorisations ? 2 : que disent les droits du dossier ? 3 : Paul est-il bien dans GG_Compta ?', `Sur SRV-DC1, en PowerShell :\nGet-SmbShareAccess Compta : les autorisations du partage.\nicacls C:\\Partages\\Compta : les droits du dossier.\nGet-ADGroupMember GG_Compta : les personnes du groupe.\n\nIci, ${c.aide}`] },
    { t: 'Réponds à Paul', ok: 'Réponse envoyée.', a: () => ['Paul a peur d\'avoir perdu ses fichiers. Que lui dis-tu d\'abord ?', 'Trois choses : ses fichiers sont là et il peut travailler, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence.', 'Exemple : Bonjour, vous pouvez de nouveau travailler sur vos fichiers, rien n\'a été perdu. Votre accès au dossier avait été retiré par erreur. Si cela recommence, prévenez-moi.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Dans six mois, quelqu\'un demandera « qui a changé ce droit, et pourquoi ? ». Que doit-il trouver ?', 'La cause exacte (quel groupe, quel dossier, quel partage), ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : Paul ouvre et enregistre un fichier, Nadia (RH) n'entre pas.`] }
  ],
  reponse: DIT, verif: ['Comment tu as vérifié', t => /ouvr|enregistr|acced|acces|travaill|reessa|ecri/.test(t)], verifie: 'Paul ouvre et enregistre un fichier. Les autres services n\'entrent toujours pas.',
  C: [
    { id: 'groupe', f: 0, h: 'groupe', z: /^SRV-DC1 : comptes/, k: ['diag', 'groupes'], pose: p => { const g = sam(p, 'GG_Compta'); g.m = g.m.filter(i => i !== compte(p, PG).i); return matin(p); }, sol: p => { D.op.join(p.A, sam(p, 'GG_Compta'), compte(p, PG)); R.sort(p.A); entre(p, null, compte(p, PG).pw); },
      aide: 'Sonia travaille, Paul non : le partage et le dossier sont bons. Paul n\'est plus dans GG_Compta. Add-ADGroupMember GG_Compta -Members pgirard. Puis demande-lui de fermer sa session et de la rouvrir : ses groupes ne sont relus qu\'à ce moment-là.', cause: 'Paul avait été retiré du groupe GG_Compta : il n\'avait plus aucun droit sur le dossier Compta.', fait: 'Paul remis dans GG_Compta, session fermée puis rouverte.',
      pts: [['Le groupe en cause', t => /gg_?-?\s?compta|groupe/.test(t)], ['Ce qui n\'allait pas', t => /retir|plus (dans|membre)|manqu|absent|enlev|sorti|pas (dans|membre)/.test(t)]], act: t => /ajout|remis|add|membre|groupe/.test(t) },
    { id: 'refus', f: 1, h: 'ntfs', z: /^SRV-DC1 : dossiers/, k: ['diag', 'ntfs'], pose: p => { R.droits.donne(p.A, dos(p), compte(p, PG).i, R.MODIF, { t: 'D' }); return matin(p); }, sol: p => { R.droits.retire(p.A, dos(p), compte(p, PG).i, { t: 'D' }); },
      aide: 'Sonia travaille, Paul non, et il est bien dans GG_Compta. Le dossier porte une ligne « Refuser » à son nom, et un refus passe avant une autorisation. Retire-la : icacls C:\\Partages\\Compta /remove:d TSSR\\pgirard, ou Propriétés du dossier, onglet Sécurité.', cause: 'Une ligne « Refuser » au nom de Paul avait été posée sur C:\\Partages\\Compta. Elle passait avant le droit de son groupe.', fait: 'Ligne « Refuser » retirée du dossier.',
      pts: [['Le dossier en cause', t => /dossier|compta|ntfs|securite/.test(t)], ['Ce qui n\'allait pas', t => /refus|deny|interdi|bloqu/.test(t)]], act: t => /retir|enlev|supprim|remove|corrig/.test(t) },
    { id: 'partage', f: 2, h: 'partage', z: /^SRV-DC1 : partages/, k: ['diag', 'partage'], pose: p => { R.partage.retire(p.A, part(p)); return matin(p); }, sol: p => { R.partage.cree(p.A, { n: 'Compta', c: DOS + 'Compta', a: [{ q: sam(p, 'DL_Compta_M').i, t: 'A', r: 'C' }, { q: 544, t: 'A', r: 'F' }] }); },
      aide: 'tout le service est touché, et Windows dit « introuvable » : le partage Compta n\'existe plus. Le dossier et les fichiers sont toujours là. Recrée-le comme dans la documentation : New-SmbShare -Name Compta -Path C:\\Partages\\Compta -ChangeAccess TSSR\\DL_Compta_M -FullAccess Administrateurs.', cause: 'Le partage Compta avait été supprimé de SRV-DC1. Le dossier et les fichiers étaient intacts.', fait: 'Partage recréé sur C:\\Partages\\Compta : Modification pour DL_Compta_M, Contrôle total pour Administrateurs.',
      pts: [['Le partage en cause', t => /partage|smb|srv-?dc1/.test(t)], ['Ce qui n\'allait pas', t => /supprim|disparu|absent|n'exist|retir|efface|plus/.test(t)]], act: t => /recre|cree|remis|partag|new-/.test(t) },
    { id: 'lecture', f: 2, h: 'partage', z: /^SRV-DC1 : partages/, k: ['diag', 'partage'], pose: p => { R.partage.accorde(p.A, part(p), sam(p, 'DL_Compta_M').i, 'R'); return matin(p); }, sol: p => { R.partage.accorde(p.A, part(p), sam(p, 'DL_Compta_M').i, 'C'); },
      aide: 'tout le service peut lire, mais plus enregistrer. Le dossier donne bien Modification, le partage non : DL_Compta_M n\'y a que Lecture, et la porte la plus stricte gagne. Grant-SmbShareAccess Compta -AccountName TSSR\\DL_Compta_M -AccessRight Change -Force.', cause: 'Sur le partage Compta, DL_Compta_M n\'avait plus que Lecture au lieu de Modification : le service pouvait lire, pas enregistrer.', fait: 'Autorisation du partage remise à Modification pour DL_Compta_M.',
      pts: [['Le partage en cause', t => /partage|smb|dl_/.test(t)], ['Ce qui n\'allait pas', t => /lecture|lire|enregistr|ecri|read/.test(t)]], act: t => /modif|change|remis|corrig|ecri/.test(t) }
  ],
  bilan: {
    retenir: ['« Est-ce que ta collègue y arrive ? » coupe le problème en deux : la personne et ses groupes, ou le dossier et son partage.', 'Par le réseau, il faut passer le partage et le NTFS. Le plus strict des deux gagne.', 'Un groupe changé n\'agit qu\'à la prochaine ouverture de session.'],
    piege: 'Donner le droit directement à Paul, ou à « Tout le monde », pour que ça marche tout de suite. Le dossier contient des salaires, et dans un an personne ne saura pourquoi cette ligne est là.',
    vrai: 'Tu ferais confirmer par le responsable du dossier que Paul doit y entrer, et tu garderais cette réponse avec le ticket. Selon les réglages, le journal de sécurité du serveur dirait aussi qui a changé le droit.' }
});
})();
/* =====================================================================
   Une matinée au support : trois tickets à la fois, une horloge, des priorités, des délais, des conséquences. Aucun DOM ici : la page est dans 5a-matinee-page.js.

   Un scénario : { id, t, T: [trois tickets], elec: minute où l'électricien coupe l'armoire réseau du siège (facultatif) }
     un ticket du scénario : { id (un ticket de K.T), c: [causes possibles], w, h: minute d'arrivée, imp, urg (0 à 2, la vérité), qi: la question qui dit qui est touché, msg, presse, vrai }
   Une matinée en cours : { s: scénario, h: minutes depuis 8 h, T: [tickets de 3-tickets.js], k: celui qu'on traite (-1 : aucun), hors: journal de ce qui est fait sans ticket,
     ev: [{ h, x, k }] ce qui s'est passé, base: ce qui est cassé depuis le début et pas encore réparé, sus: une coupure toute fraîche, inc: [incidents causés],
     cop: { machine: { h, d } }, ri: [zones à risque changées], sc: [celles sans copie], pris: [{ h, k, ok }], av: l'entreprise en marche, L0: SRV-WEB au début }
   Un ticket porte en plus : arr (arrivée), la (arrivé), im et ur (jugés par l'élève), pq (réponse à « qu'est-ce qui presse »), re (minute où ça remarche), fh (minute de fermeture), no (sa note de démarche)
   Le temps ne vient jamais de la montre : chaque geste coûte un nombre fixe de minutes (COUT). Une conséquence vient toujours de l'état de l'entreprise, jamais d'un tirage.
   ===================================================================== */
const Matin = (() => {
const K = Tickets, C = CiscoSim, X = LinuxSim, W = WsNet, G = PME.GENS, POSTES = K.POSTES, moins = (a, b) => a.filter(x => !b.includes(x)), un = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`, demi = x => Math.round(x * 2) / 2;
const COUT = { q: 2, t: 2, m: 5, e: 2, g: 3, presse: 2, prise: 2, appel: 3, fu: 5, fc: 8 }, CALME = 4, TOLERE = 20;
const heure = h => { const m = 480 + Math.round(h); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; }, duree = n => n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ' ' + String(n % 60).padStart(2, '0') : ''}`;

/* ---------- La règle de l'entreprise : impact × urgence ---------- */
const IMPACT = [['Une personne', 'une seule personne est gênée'], ['Un service', 'plusieurs personnes du même service'], ['Tout un site, ou plus', 'un site entier, ou toute l\'entreprise']];
const URGENCE = [['Peut attendre', 'pas d\'heure limite, ou une autre solution existe'], ['Aujourd\'hui', 'il le faut dans la journée'], ['Ce matin', 'une heure limite ce matin, et aucune autre solution']];
const PRIO = [[4, 4, 3], [4, 3, 2], [3, 2, 1]], DELAI = { 1: 60, 2: 120, 3: 240, 4: 480 };
const prio = (i, u) => i == null || u == null ? null : PRIO[i][u];

/* ---------- Les scénarios ---------- */
const S = [
  { id: 'paie', t: 'La paie part à midi', elec: 75, T: [
    { id: 'imprimante', c: ['eteinte', 'adresse', 'nom'], w: 'spetit', h: 0, imp: 2, urg: 0, qi: 2, msg: 'Bonjour,\nL\'imprimante ne sort plus rien. C\'EST URGENT !!! Merci de venir tout de suite.\nSonia Petit, comptable', presse: 'Non, pas d\'heure limite. J\'imprime de vieilles archives, ça peut attendre demain. J\'ai écrit « urgent » pour être sûre que vous le lisiez.', vrai: 'Personne n\'imprime, mais rien ne presse : le mot « urgent » du message ne prouve rien.' },
    { id: 'session', c: ['verrou', 'expire'], w: 'pgirard', h: 5, imp: 0, urg: 2, qi: 0, msg: 'Bonjour,\nJe n\'arrive pas à entrer dans mon ordinateur ce matin. Quand vous aurez un moment.\nPaul Girard, comptable\n(envoyé depuis le téléphone de Sonia)', presse: 'Les virements de la paie partent à midi, et je suis le seul à pouvoir les valider.', vrai: 'Une seule personne, mais une heure limite et personne pour la remplacer.' },
    { id: 'intranet', c: ['stop', 'port', 'vlan'], w: 'nroux', h: 20, imp: 2, urg: 2, qi: 2, msg: 'Bonjour,\nPetit souci avec l\'intranet, ce ne doit pas être grand-chose. Vous pouvez regarder ?\nNadia Roux, responsable RH', presse: 'Les poseurs sont dans la cour. Ils attendent le planning des chantiers pour partir, et il n\'est que sur l\'intranet.', vrai: 'Toute l\'entreprise est touchée, et des équipes attendent pour partir. Le message, lui, ne disait pas que c\'était grave.' }] },
  { id: 'chantier', t: 'Un camion dans la cour', T: [
    { id: 'poste', c: ['passerelle', 'dns'], w: 'jbernard', h: 0, imp: 0, urg: 0, qi: 2, msg: 'TRÈS URGENT !!!\nPlus rien ne marche sur mon ordinateur, c\'est une catastrophe.\nJulie Bernard, commerciale', presse: 'Mon devis est pour vendredi. En attendant, je travaille sur le portable de l\'agence, il marche bien.', vrai: 'Une personne, qui a une autre solution : elle peut attendre, malgré son message.' },
    { id: 'dossier', c: ['partage', 'lecture'], w: 'pgirard', h: 10, imp: 1, urg: 2, qi: 2, msg: 'Bonjour,\nJe ne peux plus travailler sur mes fichiers.\nPaul Girard, comptable', presse: 'La clôture du mois part chez l\'expert-comptable en fin de matinée. Tout est dans ce dossier.', vrai: 'Tout le service Compta est arrêté, avec une heure limite ce matin.' },
    { id: 'intranet', c: ['adresse', 'alias', 'conf'], w: 'tleroy', h: 25, imp: 2, urg: 2, qi: 2, msg: 'Bonjour,\nL\'intranet fait des siennes, si vous avez deux minutes.\nThomas Leroy, commercial', presse: 'Un camion attend dans la cour. L\'adresse du chantier est sur l\'intranet, nulle part ailleurs.', vrai: 'Toute l\'entreprise est touchée, et un camion attend.' }] },
  { id: 'entretien', t: 'Un entretien en visio', elec: 75, T: [
    { id: 'imprimante', c: ['port', 'adresse', 'eteinte'], w: 'tleroy', h: 0, imp: 2, urg: 0, qi: 2, msg: 'Bonjour,\nPlus moyen d\'imprimer. Il me faut une solution MAINTENANT.\nThomas Leroy, commercial', presse: 'Ce sont des brochures pour la semaine prochaine. Aujourd\'hui, j\'ai tout ce qu\'il me faut.', vrai: 'Personne n\'imprime, mais le besoin est pour la semaine prochaine.' },
    { id: 'poste', c: ['cable'], w: 'nroux', h: 5, imp: 0, urg: 2, qi: 2, msg: 'Bonjour,\nJe n\'ai plus rien sur mon ordinateur ce matin.\nNadia Roux, responsable RH', presse: 'Je reçois un candidat en visio à 11 h 30, et seul mon poste a une caméra.', vrai: 'Une seule personne, mais une heure limite ce matin et aucun autre poste possible.' },
    { id: 'dossier', c: ['partage', 'lecture'], w: 'pgirard', h: 20, imp: 1, urg: 2, qi: 2, msg: 'Bonjour,\nJe ne peux plus travailler sur mes fichiers. Vous me dites quand vous pouvez ?\nPaul Girard, comptable', presse: 'La déclaration de TVA part ce matin. Sonia et moi, on travaille tous les deux dessus.', vrai: 'Tout le service Compta est arrêté, avec une heure limite ce matin.' }] },
  { id: 'livraison', t: 'Le camion part à 9 h', elec: 80, T: [
    { id: 'dossier', c: ['groupe', 'refus'], w: 'pgirard', h: 0, imp: 0, urg: 1, qi: 2, msg: 'Bonjour,\nJe suis BLOQUÉ, je ne peux plus travailler sur mes fichiers !\nPaul Girard, comptable', presse: 'Ce matin, Sonia peut ouvrir les fichiers pour moi. Mais elle part à midi, et il me les faut cet après-midi.', vrai: 'Une personne, dépannée ce matin par sa collègue : il le faut dans la journée.' },
    { id: 'imprimante', c: ['adresse', 'nom', 'port'], w: 'spetit', h: 5, imp: 2, urg: 2, qi: 2, msg: 'Bonjour,\nRien ne sort de l\'imprimante, ce n\'est pas la première fois.\nSonia Petit, comptable', presse: 'Le camion part à 9 h avec ses bons de livraison. Sans papier, il ne part pas.', vrai: 'Personne n\'imprime, et un camion attend ses papiers.' },
    { id: 'poste', c: ['passerelle', 'dns'], w: 'tleroy', h: 30, imp: 0, urg: 2, qi: 2, msg: 'Bonjour,\nJe n\'ai plus rien sur mon ordinateur.\nThomas Leroy, commercial', presse: 'Un client attend son devis avant midi, et le portable de l\'agence est déjà pris.', vrai: 'Une seule personne, mais une heure limite ce matin et aucune autre solution.' }] }
];
const de = (m, k) => S[m.s].T[k], vraie = (m, k) => prio(de(m, k).imp, de(m, k).urg), jugee = t => prio(t.im, t.ur), limite = (t, p) => t.arr + DELAI[p];
const dit = (m, x, k) => { m.ev.push({ h: m.h, x, k: k || '' }); return x; };

/* ---------- Ce qui est cassé, et pour qui ----------
   Regardé sur une copie : personne n'ouvre de page en vrai, les mémoires et les journaux des machines ne bougent pas. */
function casse(p) {
  const q = PME.ouvre(PME.sauve(p)), L = [], va = (a, b) => Pont.va(a, b).ok, s = '192.168.10.';
  for (const w of POSTES) { if (!K.intranet(w)) L.push('intranet:' + w); if (!K.internet(w)) L.push('internet:' + w); if (K.imprime(w)) L.push('imprimante:' + w); }
  for (const w of Object.keys(G)) if (K.bloque(q, w)) L.push('session:' + w);
  for (const w of ['pgirard', 'spetit']) if (!['lire', 'ecrire', 'supprimer'].every(g => K.acces(q, w, 'Compta', g))) L.push('Compta:' + w); if (!K.acces(q, 'nroux', 'Commun', 'ecrire')) L.push('Commun:nroux');
  if (!va('LAP1', '8.8.8.8')) L.push('visiteurs:'); if (['10', '30', '20'].some(h => va('LAP1', s + h))) L.push('faille:visiteurs'); if (['nroux', 'jbernard', 'tleroy'].some(w => K.acces(q, w, 'Compta', 'lire'))) L.push('faille:Compta');
  Pont.lie(p); return L;
}
const PLAINTE = { intranet: 'l\'intranet ne s\'ouvre plus', internet: 'je n\'ai plus Internet', imprimante: 'l\'imprimante ne répond plus', session: 'je ne peux plus ouvrir ma session', Compta: 'je ne peux plus travailler dans le dossier Compta', Commun: 'le dossier Commun ne marche plus' };
function appel(cles) {
  if (cles.includes('faille:visiteurs')) return 'Alice Morel prévient : « Un visiteur peut maintenant atteindre le réseau du siège. »'; if (cles.includes('faille:Compta')) return 'Alice Morel prévient : « Le dossier Compta s\'ouvre pour des gens qui n\'y ont pas droit. »';
  const L = cles.filter(c => c !== 'visiteurs:').map(c => c.split(':')); if (!L.length) return 'L\'accueil appelle : « Un visiteur n\'a plus Internet. »';
  const w = L[0][1], x = [...new Set(L.filter(c => c[1] === w).map(c => PLAINTE[c[0]]))].join(', et '), a = [...new Set(L.map(c => c[1]))].filter(y => y !== w).map(K.prenom); return `${G[w].n} appelle : « ${x.replace(/^./, c => c.toUpperCase())}.${a.length ? ` ${a.join(', ')} aussi.` : ''} »`;
}

/* ---------- Commencer ---------- */
/* fait : les scénarios déjà réussis. Un scénario nouveau d'abord ; r1, r2 : hasard entre 0 et 1. */
function tire(fait, r1, r2) { const nb = S.map((x, i) => fait.filter(f => f === i).length), m = Math.min(...nb), L = S.map((x, i) => i).filter(i => nb[i] === m), s = L[Math.floor(r1 * L.length)]; return { s, c: S[s].T.map((x, i) => x.c[Math.floor((r2 * (i * 7 + 1)) % 1 * x.c.length)]), vi: Math.floor(r2 * 97) }; }
/* L'entreprise doit aller bien. Les trois pannes sont là dès 8 h ; le troisième ticket arrive quand quelqu'un s'en aperçoit. */
function commence(p, s, c, seul, vi) {
  const m = { v: 1, s, h: 0, k: -1, ev: [], inc: [], cop: {}, ri: [], sc: [], pris: [], hors: { j: [] }, av: PME.sauve(p), am: 0, deb: Date.now(), T: [] }; if (seul) m.seul = 1;
  S[s].T.forEach((x, i) => { const t = K.commence(p, x.id, K.get(x.id).C.findIndex(y => y.id === c[i]), x.w, seul, { vi: vi ? vi + i : 0 }); delete t.av; Object.assign(t, { arr: x.h, deb: m.deb + i, msg: x.msg, im: null, ur: null }); m.T.push(t); });
  m.L0 = X.sauve(p.L); m.base = casse(p); dit(m, 'Tu arrives au bureau.'); suis(p, m); regarde(p, m); return m;
}

/* ---------- L'horloge et les conséquences ---------- */
const cible = m => m.k < 0 ? m.hors : m.T[m.k], cout = (m, n) => { m.h += n; };
/* Une copie d'un fichier Linux avant de le changer (cp, sed -i.bak…) protège autant qu'une copie de la machine */
const ino = (L, c) => c.split('/').filter(Boolean).reduce((i, k) => i && L.fs[i] && L.fs[i].k ? L.fs[i].k[k] : 0, 2);
function fichiers(L) { const F = {}, va = (i, c) => { const n = L.fs[i]; if (!n) return; if (n.k) for (const k in n.k) va(n.k[k], c + '/' + k); else if (n.d != null) F[c] = n.d; }; for (const c of ['/etc', '/var/www']) va(ino(L, c), c); return F; }
const nus = (p, m) => { const a = fichiers(X.charge(m.L0)), b = fichiers(p.L), T = new Set(Object.values(p.L.fs).filter(n => n.t !== 'd').map(n => n.d)); return { ch: Object.keys(a).some(f => a[f] !== b[f]), nu: Object.keys(a).some(f => a[f] !== b[f] && !T.has(a[f])) }; };
const RISQUE = /^(SRV-WEB : (fichiers|réseau|pare-feu|logiciels)|SRV-DC1 : (DNS|DHCP|adresse|dossiers et droits))$/;
/* Le journal prévient la matinée : chaque ligne coûte du temps, chaque changement à risque demande une copie avant */
function suis(p, m) {
  Journal.ecoute = !m ? null : { note(x) { cout(m, COUT[x.k] || 0); }, change(z) {
    m.der = z; for (const x of z) { if (!RISQUE.test(x) || m.ri.includes(x)) continue; let nu = !m.cop[x.split(' : ')[0]]; if (x === 'SRV-WEB : fichiers') { const f = nus(p, m); if (!f.ch) continue; nu = nu && f.nu; } m.ri.push(x); if (nu) m.sc.push(x); } } };
  if (m) Journal.cale(p, cible(m));
}
/* L'électricien coupe l'armoire réseau : ce qui n'était pas enregistré est perdu, comme en vrai */
function coupure(p, m) {
  m.el = 1; m.perdu = []; Journal.suit(p, cible(m));
  for (const id of ['R-SIEGE', 'SW-SIEGE']) { const d = p.N.devs[id]; if (d.off) continue; if (!C.saved(d)) m.perdu.push(id); C.ctrlC(p.N, id); d.pend = null; C._.setMode(d, 'priv'); C.exec(p.N, id, 'reload'); if (d.pend) C.exec(p.N, id, m.perdu.includes(id) ? 'no' : ''); if (d.pend) C.exec(p.N, id, ''); d.pend = null; }
  Journal.cale(p, cible(m)); return dit(m, 'L\'électricien a coupé l\'armoire réseau du siège une minute. R-SIEGE et SW-SIEGE ont redémarré.', 'elec');
}
/* Après chaque geste : qui arrive, qu'est-ce qui vient de casser, qu'est-ce qui remarche ? Rend les nouvelles à annoncer.
   Une coupure de moins de CALME minutes passe inaperçue, sauf si tout : 1 (fermer un ticket, finir la matinée). */
function regarde(p, m, tout) {
  const N = [], arrive = () => m.T.forEach((t, i) => { if (!t.la && t.arr <= m.h) { t.la = 1; N.push(dit(m, `Ticket de ${G[t.w].n} : « ${K.get(t.id).t} »`, 'arrive')); } });
  arrive(); if (m.T.every(t => !t.la || t.fh != null) && m.T.some(t => !t.la)) { m.h = Math.max(m.h, Math.min(...m.T.filter(t => !t.la).map(t => t.arr))); arrive(); }
  const e = S[m.s].elec; if (e && !m.el && m.h >= e) N.push(coupure(p, m));
  const L = casse(p), deja = m.inc.filter(i => i.fin == null).flatMap(i => i.cles); m.base = m.base.filter(c => L.includes(c));
  m.inc.forEach(i => { if (i.fin == null && !i.cles.some(c => L.includes(c))) { i.fin = m.h; dit(m, `Réparé, ${duree(m.h - i.h)} après : ${i.x}`, 'ok'); } });
  const neuf = moins(moins(L, m.base), deja); if (m.sus) m.sus.cles = m.sus.cles.filter(c => L.includes(c)); if (m.sus && !m.sus.cles.length && !neuf.length) m.sus = null;
  if (neuf.length) { if (!m.sus) m.sus = { h: m.h, cles: [], z: N.length && m.perdu && m.perdu.length && !m.appelE ? null : m.der || [] }; m.sus.cles = [...new Set([...m.sus.cles, ...neuf])]; }
  if (m.sus && (tout || m.h - m.sus.h >= CALME)) { const s = m.sus, x = appel(s.cles); m.sus = null; if (!s.z) m.appelE = 1; m.inc.push({ h: s.h, cles: s.cles, x, z: s.z || [], e: s.z ? 0 : 1 }); cout(m, COUT.appel); N.push(dit(m, x, 'appel')); arrive(); }
  return N;
}

/* ---------- Les gestes de la matinée ---------- */
/* Les deux questions de tri, posées depuis la file : qui est touché, qu'est-ce qui presse */
const touche = (p, m, k) => K.demande(p, m.T[k], de(m, k).qi), presse = (m, k) => { const t = m.T[k]; if (!t.pq) { t.pq = de(m, k).presse; cout(m, COUT.presse); } return t.pq; };
function prend(p, m, k) {
  if (m.k === k) return; Journal.suit(p, cible(m)); const val = i => m.T[i].re != null ? 9 : vraie(m, i), L = m.T.map((t, i) => i).filter(i => m.T[i].la && m.T[i].fh == null); m.pris.push({ h: m.h, k, ok: val(k) <= Math.min(...L.map(val)) ? 1 : 0 });
  m.k = k; cout(m, COUT.prise); Journal.cale(p, m.T[k]); dit(m, `Tu ${m.pris.filter(x => x.k === k).length > 1 ? 'reprends' : 'prends'} le ticket de ${G[m.T[k].w].n}.`);
}
const pose = (p, m) => { Journal.suit(p, cible(m)); m.k = -1; Journal.cale(p, m.hors); };
/* La personne dit que ça marche : le délai s'arrête. S'il fallait recommencer, il repart. */
const essaye = m => { const t = m.T[m.k]; if (t.vu) { if (t.re == null) t.re = m.h; } else t.re = null; };
const autres = (m, k) => m.T.filter((t, i) => i !== k).map(t => K.cause(t).z);
function ferme(p, m) {
  const t = m.T[m.k], e = K.etapes(t); if (!K.get(t.id).va(p, t)) { t.vu = 0; t.re = null; return { ok: false, grave: [`Ça ne marche plus pour ${G[t.w].n}. Fais réessayer.`] }; } if (!e.every(Boolean)) return { ok: false, grave: ['Il manque une étape.'] };
  t.no = Demarche.note(p, t, { av: m.av, autres: autres(m, m.k) }); t.fh = m.h; if (t.re == null) t.re = m.h; dit(m, `Ticket de ${G[t.w].n} fermé.`, 'ok'); pose(p, m); return { ok: true, grave: [] };
}

/* ---------- Copies et retour en arrière ---------- */
const COPIES = {
  'R-SIEGE': ['net', 2, 3], 'SW-SIEGE': ['net', 2, 3], 'SW-ETAGE': ['net', 2, 3], 'R-AGENCE': ['net', 2, 3], 'SW-AGENCE': ['net', 2, 3], 'SRV-WEB': ['lin', 3, 5], 'SRV-DC1': ['dc', 10, 30]
};
const VRAIE = { net: 'En vrai : tu ranges sa configuration dans un fichier, sur un serveur ou une clé. Tant que tu n\'as pas enregistré, un redémarrage (reload) ramène aussi la configuration d\'avant.', lin: 'En vrai : un instantané (snapshot) de la machine virtuelle. Pour un seul fichier, « cp fichier fichier.bak » suffit, et l\'appli l\'accepte.', dc: 'En vrai : une sauvegarde de l\'état du système. Microsoft déconseille l\'instantané comme sauvegarde d\'un contrôleur de domaine. Remettre la copie est long, et tout ce qui a changé depuis dans l\'annuaire est perdu.' };
const poste = A => Object.keys(A.m).find(k => k !== 'SRV-DC1');
function copie(p, m, id) { const [g, n] = COPIES[id]; Journal.suit(p, cible(m)); cout(m, n); m.cop[id] = { h: m.h, d: g === 'net' ? JSON.stringify(C.pack(p.N).devs[id]) : g === 'lin' ? X.sauve(p.L) : PME.sauve(p).A }; dit(m, `Copie de ${id}.`); }
/* Remet la machine comme à l'heure de la copie, elle seule. C'est un changement : il va dans le journal. */
function remet(p, m, id) {
  const [g, , n] = COPIES[id], c = m.cop[id]; if (!c) return false; Journal.suit(p, cible(m));
  if (g === 'net') { const o = C.pack(p.N); o.devs[id] = JSON.parse(c.d); p.N.devs[id] = C.unpack(o).devs[id]; } else if (g === 'lin') p.L = X.charge(c.d);
  else { const A = p.A, B = JSON.parse(c.d).A, k = poste(A); W.net(B).cli = W.net(A).cli; if (k) B.m[k] = A.m[k]; WsAD.cale(B); p.A = B; }
  Pont.lie(p); dit(m, `${id} remis comme ${c.j || 'à ' + heure(c.h)}.`); Journal.suit(p, cible(m)); cout(m, n); return true;
}

/* ---------- Finir et noter ---------- */
function finit(p, m) {
  if (m.T.some(t => t.fh == null)) return { ok: false, grave: ['Il reste un ticket ouvert.'], N: [] }; const e = S[m.s].elec, N = []; if (e && !m.el) m.h = Math.max(m.h, e); N.push(...regarde(p, m, 1));
  const s = K.sante(p); return { ok: !s.grave.length, grave: s.grave, reste: s.reste, N };
}
/* Un ticket plus grave est arrivé pendant qu'on en traitait un autre : combien de temps avant de le prendre ? */
function tard(m) {
  return m.T.map((t, k) => { if (!t.arr) return ''; const av = m.pris.filter(x => x.h < t.arr).pop(), pr = m.pris.find(x => x.k === k); if (!av || !pr || av.k === k || vraie(m, av.k) <= vraie(m, k)) return ''; const a = m.T[av.k]; return (a.re != null && a.re <= t.arr) || pr.h - t.arr <= TOLERE ? '' : `Le ticket de ${G[t.w].n}, plus grave, a attendu ${duree(pr.h - t.arr)} avant que tu le prennes.`; }).filter(Boolean);
}
function note(p, m) {
  const L = [], nom = k => `« ${K.get(m.T[k].id).t} »`, I = m.T.map((t, k) => k), liste = a => a.join(', ');
  const fx = I.filter(k => m.T[k].im !== de(m, k).imp || m.T[k].ur !== de(m, k).urg), bons = I.reduce((a, k) => a + (m.T[k].im === de(m, k).imp ? 1 : 0) + (m.T[k].ur === de(m, k).urg ? 1 : 0), 0);
  L.push({ n: 'Fixer la priorité', m: 4, p: fx.length ? Math.min(3.5, demi(bons * 4 / 6)) : 4, x: fx.length ? `À revoir : ${fx.map(k => `${nom(k)}, impact « ${IMPACT[de(m, k).imp][0]} » et urgence « ${URGENCE[de(m, k).urg][0]} », donc P${vraie(m, k)}`).join(' ; ')}.` : 'Impact et urgence sont justes pour les trois tickets.' });
  const mal = m.pris.filter(x => !x.ok), T = tard(m), ret = I.filter(k => m.T[k].re > limite(m.T[k], vraie(m, k)));
  L.push({ n: 'Bon ordre', m: 2, p: Math.max(0, 2 - mal.length - T.length), x: mal.length || T.length ? [...mal.map(x => `À ${heure(x.h)}, tu as pris ${nom(x.k)} alors qu'un ticket plus prioritaire attendait.`), ...T].join(' ') : 'Tu as toujours pris le ticket le plus prioritaire de la file.' });
  L.push({ n: 'Délais tenus', m: 2, p: Math.max(0, 2 - ret.length), x: ret.length ? ret.map(k => `${nom(k)} remarche à ${heure(m.T[k].re)}, ${duree(m.T[k].re - limite(m.T[k], vraie(m, k)))} après la limite.`).join(' ') : 'Tout remarchait avant la limite.' });
  L.push({ n: 'Ne rien casser', m: 2, p: Math.max(0, 2 - m.inc.length), x: m.inc.length ? m.inc.map(i => `${heure(i.h)} : ${i.x} ${i.e ? `La configuration de ${liste(m.perdu)} n'était pas enregistrée : la coupure de courant l'a effacée.` : i.z.length ? `Juste après un changement sur : ${i.z.slice(0, 2).join(', ')}.` : ''}`).join(' ') : 'Personne d\'autre n\'a été gêné par tes changements.' });
  L.push({ n: 'Pouvoir revenir en arrière', m: 2, p: m.ri.length ? demi(2 * (m.ri.length - m.sc.length) / m.ri.length) : 2, x: m.sc.length ? `Changé sans copie avant : ${liste(m.sc)}.` : m.ri.length ? 'Tu avais une copie avant chaque changement risqué.' : 'Aucun de tes changements ne demandait une copie avant.' });
  const d = m.T.map(t => t.no ? t.no.d : 0); L.push({ n: 'Démarche', m: 4, p: demi(d.reduce((a, b) => a + b, 0) / d.length * .4), x: `Tes trois démarches : ${d.map(x => String(x).replace('.', ',') + ' sur 10').join(', ')}. Le détail est plus bas.` });
  const s = K.sante(p); L.push({ n: 'Propre', m: 2, p: Math.max(0, 2 - s.reste.length), x: s.reste.length ? s.reste.join(' ') : 'L\'entreprise correspond à sa documentation.' });
  const P = m.T.flatMap((t, k) => { const x = K.points(t); return [...x.rep, ...x.cr].map(y => Object.assign({ k }, y)); }), non = P.filter(x => !x.ok); L.push({ n: 'Réponses et comptes rendus', m: 2, p: non.length ? Math.min(1.5, demi(2 * (P.length - non.length) / P.length)) : 2, x: non.length ? `Pas trouvé : ${non.slice(0, 4).map(x => `${x.n.replace(/^./, a => a.toLowerCase())} (${nom(x.k)})`).join(', ')}${non.length > 4 ? `, et ${un(non.length - 4, 'autre')}` : ''}.` : 'Tous les points attendus y sont.' });
  return { L, n: L.reduce((a, c) => a + c.p, 0) };
}

/* ---------- Apprendre à trier ---------- */
const LEARN = 'https://learn.microsoft.com/';
const NOTION = {
  p: ['Quand plusieurs tickets arrivent, on ne les prend pas dans l\'ordre d\'arrivée, ni par le plus fâché. On pose deux questions. L\'impact : combien de personnes sont gênées ? L\'urgence : jusqu\'à quand peuvent-elles attendre, et ont-elles une autre solution ?', 'Les deux ensemble donnent la priorité, de P1 (tout de suite) à P4 (dans la journée). Chaque priorité a un délai, compté depuis l\'arrivée du ticket jusqu\'au moment où ça remarche.', 'Avant un changement risqué, fais une copie. C\'est elle qui permet de revenir en arrière si ça se passe mal.'],
  mots: [['Impact', 'combien de personnes ne peuvent plus travailler.'], ['Urgence', 'le temps qu\'on a avant que ça devienne grave. Le mot « urgent » dans un message ne suffit pas : demande ce qui presse.'], ['Priorité', 'l\'ordre dans lequel on traite. Elle vient de l\'impact et de l\'urgence.'], ['Délai', 'le temps promis pour que ça remarche. En entreprise, il est écrit dans un contrat de service (SLA).'], ['Instantané (snapshot)', 'une photo d\'une machine virtuelle, à laquelle on peut revenir.'], ['Onduleur', 'une batterie qui garde les serveurs allumés pendant une coupure de courant.']],
  sources: [['Priorité, impact et urgence d\'un incident (Microsoft)', LEARN + 'system-center/scsm/incident-mgt'], ['Sauvegarder et restaurer un contrôleur de domaine virtuel (Microsoft)', LEARN + 'windows-server/identity/ad-ds/get-started/virtual-dc/virtualized-domain-controllers-hyper-v'], ['Restaurer un contrôleur de domaine virtuel (Microsoft)', LEARN + 'windows-server/identity/ad-ds/manage/virtual-dc/restore-virtualized-domain-controller']], lu: '28/12/2026',
  but: 'Tu sauras fixer la priorité d\'un ticket, choisir par lequel commencer, et changer quelque chose sans mettre l\'entreprise en danger.', pre: 'avoir déjà traité un ticket ou deux de cette page.'
};
/* Trois niveaux d'aide pour choisir par quoi commencer. Le dernier donne la priorité du ticket le plus pressé de la file. */
function aide(m, n) {
  const L = m.T.map((t, k) => k).filter(k => m.T[k].la && m.T[k].re == null).sort((a, b) => vraie(m, a) - vraie(m, b)), k = L[0];
  return ['Qui est le plus gêné : la personne qui écrit en majuscules, ou celle qu\'on n\'entend pas ?', 'Pour chaque ticket, pose les deux questions : qui d\'autre est touché, et qu\'est-ce qui presse. Choisis l\'impact et l\'urgence, puis lis la priorité dans le tableau. Commence par le plus petit numéro. Si un ticket plus grave arrive, laisse le tien et prends-le.',
    k == null ? 'Tout remarche : finis les réponses et les comptes rendus.' : `« ${K.get(m.T[k].id).t} » passe en premier. ${de(m, k).vrai} Impact : ${IMPACT[de(m, k).imp][0].toLowerCase()}. Urgence : ${URGENCE[de(m, k).urg][0].toLowerCase()}. Donc P${vraie(m, k)}, à réparer avant ${heure(limite(m.T[k], vraie(m, k)))}.`][n - 1];
}
const BILAN = { retenir: ['La priorité vient de l\'impact et de l\'urgence, pas du ton du message.', 'Un ticket plus grave arrive ? Note où tu en es, et change de ticket.', 'Copie avant, un seul changement à la fois, test juste après. Si ça casse, reviens en arrière au lieu d\'ajouter un changement.', 'Sur un switch ou un routeur, ce qui n\'est pas enregistré disparaît à la prochaine coupure de courant.'],
  piege: 'Commencer par le plus facile, ou par la personne qui crie le plus fort. Pendant ce temps, toute l\'entreprise attend.',
  vrai: 'Tu préviendrais aussi chaque personne qui attend, avec une heure : l\'appli ne le joue pas. Les délais et le tableau des priorités sont ceux de cette entreprise inventée. Chaque entreprise a les siens, écrits dans son contrat de service. Ici, chaque geste coûte toujours le même temps, et la durée d\'une sauvegarde est simplifiée : en vrai, elle dépend de la taille du serveur.' };
return { id: 'matin', t: 'Une matinée au support', min: 60, C: S, S, COUT, COPIES, VRAIE, IMPACT, URGENCE, PRIO, DELAI, NOTION, BILAN, heure, duree, prio, de, vraie, jugee, limite, casse, appel, tire, commence, suis, cible, cout, regarde, touche, presse, prend, pose, essaye, ferme, copie, remet, finit, note, aide, coupure, nus };
})();
/* =====================================================================
   Trois tickets de niveau technicien (niv: 2) : la panne traverse le réseau, Windows et Linux, et il faut parfois passer la main.
   En plus du format décrit en tête de 3-tickets.js :
     cause.h peut être une liste : deux pannes à la fois, donc deux bonnes hypothèses
     cause.esc : à qui il FAUT passer le ticket (la panne n'est pas chez nous) ; cause.rep : ce que cette personne répond
     cause.piste : ce qu'Alice répond si on lui demande de l'aide. Elle ne nomme jamais la cause.
   L'escalade est jouée par Tickets.escalade ; la note la compte (4-demarche.js).
   ===================================================================== */
(() => {
const { sw, root, dns, prenom, posteDe, intranet, internet, voit, vu, hote, DIT, POSTES } = Tickets, C = CiscoSim, W = WsNet, G = PME.GENS, S = '192.168.10.', LEARN = 'https://learn.microsoft.com/';
const AGENCE = ['jbernard', 'tleroy'], SIEGE = POSTES.filter(w => !AGENCE.includes(w)), VERIF = ['Comment tu as vérifié', t => /intranet|internet|page|site|ping|agence|siege|poste|reessa/.test(t) && /ouvr|affich|march|fonctionn|repond|test|verifi|bon/.test(t)];
const NIV2 = 'les tickets de support, et de quoi lire une table de routage (show ip route), un pare-feu et l\'état d\'un service.';

/* ---------- « À l'agence, on ne peut plus travailler » ---------- */
const IFACE = '/etc/network/interfaces', NFT = '/etc/nftables.conf', REGLE = 'ip saddr != 192.168.10.0/24 tcp dport 80 drop';
const PFDNS = ['DNSSrv-DNS-UDP-In', 'DNSSrv-DNS-TCP-In'], pare = (p, ra) => { for (const id of PFDNS) WsPf.change(p.A, WsPf.trouve(p.A, id), { ra: [ra] }); };
Tickets.ajoute({
  id: 'agence', niv: 2, t: 'À l\'agence, on ne peut plus travailler', min: 35, sav: 'diag',
  msg: w => `Bonjour,\nÀ l'agence, on ne peut plus travailler depuis ce matin. J'ai appelé le siège, eux ne voient rien d'anormal. Vous pouvez regarder ?\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nL\'agence est à l\'arrêt ce matin. Au siège, on me dit que tout va bien. Quelqu\'un s\'en occupe ?', 'Bonjour,\nOn a un problème à l\'agence, et pas qu\'un petit. Vous pouvez regarder avant l\'arrivée des clients ?'],
  but: 'Tu sauras suivre une demande d\'un site à l\'autre, aller et retour, et dire quelle machine l\'arrête.', pre: NIV2,
  notion: {
    p: ['Un poste de l\'agence traverse quatre zones : son site, la liaison, le réseau du siège, puis le serveur. Le siège, lui, ne traverse rien. Si l\'agence seule est coupée, cherche ce qui la traite autrement : une route, une passerelle, une règle de pare-feu.',
      'Une réponse doit savoir revenir. Le serveur reçoit bien la demande de l\'agence, mais s\'il n\'a pas la bonne passerelle, ou si un routeur n\'a pas la route du retour, la réponse se perd. Vu de l\'agence, c\'est le même silence.',
      'Le ping et le service se testent à part. Un ping qui passe et une page qui ne vient pas : regarde le pare-feu du serveur.'],
    schema: 'PC-AG1\n  | sa passerelle\n  v\nR-AGENCE\n  | liaison 10.0.0.0/30\n  v\nR-SIEGE\n  | VLAN 10\n  v\nSRV-DC1 ou SRV-WEB\n  | passerelle, pare-feu\n  v\net retour, par le même\nchemin à l\'envers',
    mots: [['Route', 'une ligne du routeur : « pour aller dans ce réseau, passe par là ».'], ['Route du retour', 'celle dont la réponse a besoin. Elle se règle sur l\'autre routeur.'], ['Passerelle', 'le routeur par lequel une machine sort de son réseau. Un serveur en a besoin aussi, pour répondre aux autres sites.'], ['LocalSubnet', 'dans une règle du pare-feu Windows : seulement les machines du même réseau.'], ['nftables', 'le pare-feu de Debian. « nft list ruleset » montre ses règles, /etc/nftables.conf celles du prochain démarrage.']] },
  sources: [['Règles du pare-feu Windows (Microsoft)', LEARN + 'windows/security/operating-system-security/network-security/windows-firewall/rules'], ['Gérer les règles de nftables', 'https://wiki.nftables.org/wiki-nftables/index.php/Simple_rule_management'], ['nftables sous Debian', 'https://wiki.debian.org/nftables']], lu: '29/12/2026',
  tirage: 'Cinq pannes possibles, sur un routeur, un serveur Windows ou un serveur Linux. Le siège travaille : la différence entre les deux sites est ta meilleure piste.',
  qui: () => AGENCE, cles: [0, 2],
  questions: [
    ['Que voyez-vous exactement ?', (p, w) => voit(w) ? `J'ouvre le navigateur, et ${voit(w)}.` : 'Ah, là, tout s\'ouvre !'],
    ['Depuis quand ?', () => 'Depuis l\'ouverture, à 8 h. Hier soir, tout marchait.'],
    ['Votre collègue de l\'agence a-t-il la même chose ?', (p, w) => { const x = AGENCE.find(y => y !== w); return voit(x) === voit(w) && voit(w) ? `Oui, ${prenom(x)} a exactement la même chose que moi.` : voit(x) ? `Pas tout à fait. Chez ${prenom(x)}, ${voit(x)}.` : `Non, chez ${prenom(x)}, tout marche.`; }],
    ['Que dit le siège, précisément ?', () => { const L = SIEGE.filter(voit); return !L.length ? 'Ils ont vérifié avec moi : chez eux, l\'intranet et Internet s\'ouvrent.' : `En insistant, ils ont fini par voir quelque chose : chez ${L.map(prenom).join(', ')}, ${voit(L[0])}.`; }],
    ['Quelqu\'un a-t-il touché au matériel de l\'agence ?', () => 'Non, personne. L\'armoire est fermée à clé, et toutes les lumières clignotent.'],
    ['Avez-vous redémarré vos postes ?', (p, w) => `Oui, tous les deux. ${voit(w) ? 'C\'est pareil.' : 'Et là, ça remarche.'}`]
  ],
  essai: (p, t) => { const v = voit(t.w); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : 'Ça y est, l\'intranet et Internet s\'ouvrent. L\'agence peut travailler, merci !' }; }, va: (p, t) => !voit(t.w),
  hyp: [
    { id: 'poste', t: 'Les postes de l\'agence sont mal réglés', te: /^pc-ag\d (ipconfig|fenêtre de)/ }, { id: 'liaison', t: 'Le chemin entre l\'agence et le siège est coupé', te: /^r-(siege|agence) |tracert|traceroute|10\.0\.0\.|192\.168\.20\.|\bping|test vers/ },
    { id: 'noms', t: 'Le serveur de noms ne répond plus à l\'agence', te: /nslookup|resolve-dns|\bdig |\bhost |^srv-dc1 |192\.168\.10\.10\b|srv-dc1/ }, { id: 'web', t: 'Le serveur de l\'intranet ne répond plus à l\'agence', te: /^srv-web |192\.168\.10\.30|srv-web|intranet|curl|navigateur/ },
    { id: 'sortie', t: 'L\'accès à Internet est coupé', te: /8\.8\.8\.8|exemple|203\.0\.113/ }],
  veille: [['17 h 20', 'R-SIEGE et R-AGENCE : configurations relues et nettoyées.'], ['17 h 50', 'SRV-WEB : réglages réseau et pare-feu revus.'], ['18 h 15', 'SRV-DC1 : pare-feu et services contrôlés.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais que toute l\'agence est touchée, et ce qui s\'ouvre encore.', a: () => ['Un poste, ou tout le site ? Et tout est coupé, ou seulement une chose ?', 'Demande ce qui s\'ouvre encore à l\'agence, si le collègue a la même chose, et ce que voit le siège.', 'Pose les questions 1, 3 et 4. Si Internet s\'ouvre mais pas l\'intranet, la liaison marche : ne cherche plus de ce côté.'] },
    { t: 'Trouve qui arrête la demande, répare, puis fais réessayer', ok: 'L\'agence travaille de nouveau.',
      a: (w, c) => ['Jusqu\'où va la demande de l\'agence, et la réponse sait-elle revenir ?', `Pars de ${posteDe(w)}. 1 : ping vers chaque serveur du siège. 2 : s'il échoue, regarde les routes des deux routeurs, puis la passerelle du serveur. 3 : s'il passe, teste le service lui-même : le nom, puis la page. Un service muet sur une machine qui répond, c'est souvent un pare-feu.`,
        `Sur ${posteDe(w)} :\nping 192.168.10.10 et ping 192.168.10.30 : les deux serveurs répondent-ils ?\nnslookup intranet.tssr.lan : le DNS répond-il ?\ntracert 192.168.10.30 : où la demande s'arrête-t-elle ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} parle pour toute l'agence. Que doit-on savoir là-bas ?`, 'Trois choses : c\'est réparé pour toute l\'agence, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence.', 'Exemple : Bonjour, l\'agence peut de nouveau travailler. Un réglage changé hier soir au siège vous bloquait, votre matériel n\'y est pour rien. Si cela recommence, prévenez-moi tout de suite.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Le siège ne voyait rien. Pourquoi l\'agence, et elle seule ?', 'La cause exacte (quelle machine, quel réglage), pourquoi seule l\'agence était touchée, ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : l'intranet et Internet s'ouvrent à l'agence et au siège.`] }
  ],
  reponse: DIT, verif: VERIF, verifie: 'L\'intranet et Internet s\'ouvrent à l\'agence et au siège.',
  C: [
    { id: 'route', f: 0, h: 'liaison', z: /^R-(SIEGE|AGENCE) : configuration/, k: ['diag', 'routage'], pose: p => sw(p, 'R-SIEGE', ['no ip route 192.168.20.0 255.255.255.0 10.0.0.2']), sol: p => sw(p, 'R-SIEGE', ['ip route 192.168.20.0 255.255.255.0 10.0.0.2']),
      piste: 'Tu testes l\'aller. Et la réponse, elle passe par où ? Demande à chaque routeur s\'il connaît le réseau de l\'autre site.',
      aide: 'aucun serveur du siège ne répond, et tracert s\'arrête après 10.0.0.1 : la demande arrive à R-SIEGE, la réponse ne revient pas. Sur R-SIEGE, « show ip route » ne connaît plus 192.168.20.0. Pour la remettre : enable, configure terminal, ip route 192.168.20.0 255.255.255.0 10.0.0.2, end, puis copy running-config startup-config.',
      cause: 'R-SIEGE n\'avait plus de route vers le réseau de l\'agence, 192.168.20.0/24 : les réponses du siège se perdaient.', fait: 'Route statique remise sur R-SIEGE, vers 10.0.0.2, configuration enregistrée.',
      pts: [['L\'appareil en cause', t => /r-?siege|routeur/.test(t)], ['Ce qui n\'allait pas', t => /route/.test(t)]], act: t => /route|ajout|remis|corrig/.test(t) },
    { id: 'serie', f: 0, h: 'liaison', z: /^R-(SIEGE|AGENCE) : configuration/, k: ['diag', 'routage', 'ip'], V: ['10.0.0.6', '10.0.0.22', '10.0.0.10'], pose: (p, w, v) => sw(p, 'R-AGENCE', ['interface s0/0/0', `ip address ${v} 255.255.255.252`]), sol: p => sw(p, 'R-AGENCE', ['interface s0/0/0', 'ip address 10.0.0.2 255.255.255.252']),
      piste: 'Les deux bouts d\'une liaison doivent être dans le même petit réseau. Lis l\'adresse et le masque de chaque côté, et compare avec la documentation.',
      aide: 'aucun serveur du siège ne répond, et R-AGENCE ne joint même pas 10.0.0.1, l\'autre bout de la liaison. Sur R-AGENCE, « show ip interface brief » montre la liaison allumée, mais avec 10.0.0.6 au lieu de 10.0.0.2. Pour corriger : enable, configure terminal, interface s0/0/0, ip address 10.0.0.2 255.255.255.252, end, puis copy running-config startup-config.',
      cause: 'Sur R-AGENCE, la liaison vers le siège (S0/0/0) avait l\'adresse 10.0.0.6 au lieu de 10.0.0.2 : les deux bouts n\'étaient plus dans le même réseau.', fait: 'Adresse 10.0.0.2 remise sur S0/0/0 de R-AGENCE, configuration enregistrée.',
      pts: [['L\'appareil en cause', t => /r-?agence|routeur|liaison|s(erial)? ?0\/0\/0/.test(t)], ['Ce qui n\'allait pas', t => /10\.0\.0\.6|adresse/.test(t)]], act: t => /adresse|10\.0\.0\.2|remis|corrig|chang/.test(t) },
    { id: 'passeweb', f: 1, h: 'web', z: /^SRV-WEB : (réseau|fichiers|services)/, k: ['diag', 'lxreseau'], V: ['192.168.10.1', '192.168.10.245', '192.168.10.25'], pose: (p, w, v) => root(p, [`sed -i 's/gateway 192.168.10.254/gateway ${v}/' ${IFACE}`, `ip route replace default via ${v}`], 1), sol: p => root(p, [`sed -i 's/gateway 192.168.10.*$/gateway 192.168.10.254/' ${IFACE}`, 'ip route replace default via 192.168.10.254']),
      piste: 'Le siège joint ce serveur sans passer par un routeur, l\'agence non. De quoi une machine a-t-elle besoin pour répondre à un autre réseau ?',
      aide: 'SRV-DC1 répond au ping, SRV-WEB non, alors que le siège le joint : il ne sait pas répondre hors de son réseau. Sur SRV-WEB, « ip route » montre une passerelle, 192.168.10.1, qui n\'existe pas. Corrige la ligne gateway : sudo nano /etc/network/interfaces, mets 192.168.10.254, puis sudo systemctl restart networking.',
      cause: 'SRV-WEB avait une mauvaise passerelle, 192.168.10.1 au lieu de 192.168.10.254 : il répondait au siège, mais pas aux autres réseaux.', fait: 'Passerelle corrigée dans /etc/network/interfaces, réseau relancé.',
      pts: [['La machine en cause', t => /srv-?web|serveur (web|de l'intranet)/.test(t)], ['Ce qui n\'allait pas', t => /passerelle|gateway|192\.168\.10\.1\b|route/.test(t)]], act: t => /passerelle|gateway|254|corrig|remis|chang/.test(t) },
    { id: 'feuweb', f: 1, h: 'web', z: /^SRV-WEB : (pare-feu|fichiers|services)/, k: ['diag', 'parefeu'], pose: p => root(p, [`sed -i 's|hook input priority filter;|hook input priority filter;\\n\\t\\t${REGLE}|' ${NFT}`, 'systemctl enable --now nftables'], 1), sol: p => root(p, [`sed -i '/dport 80 drop/d' ${NFT}`, 'systemctl restart nftables']),
      piste: 'La machine répond, le site aussi vu du siège. Qu\'est-ce qui, sur un serveur, trie les demandes selon leur origine ?',
      aide: 'SRV-WEB répond au ping depuis l\'agence, mais sa page ne vient pas, alors qu\'elle s\'ouvre au siège : un pare-feu trie selon l\'origine. Sur SRV-WEB, « sudo nft list ruleset » montre une ligne qui jette le port 80 pour tout ce qui ne vient pas de 192.168.10.0/24. Retire cette ligne : sudo nano /etc/nftables.conf, puis sudo systemctl restart nftables.',
      cause: 'Le pare-feu de SRV-WEB jetait les demandes de page (port 80) venant d\'un autre réseau que 192.168.10.0/24 : l\'agence était exclue.', fait: 'Règle retirée de /etc/nftables.conf, pare-feu relancé.',
      pts: [['La machine en cause', t => /srv-?web|serveur (web|de l'intranet)/.test(t)], ['Ce qui n\'allait pas', t => /pare-?feu|nft|filtr|regle|bloqu/.test(t)]], act: t => /regle|retir|supprim|ajout|autoris|corrig|pare-?feu/.test(t) },
    { id: 'feudns', f: 2, h: 'noms', z: /^SRV-DC1 : pare-feu/, k: ['diag', 'dns', 'parefeu'], pose: p => pare(p, 'LocalSubnet'), sol: p => pare(p, 'Any'),
      piste: 'Le serveur est là, et son service aussi, vu du siège. Qu\'est-ce qui, sur un serveur, trie les demandes selon leur origine ?',
      aide: 'les deux serveurs répondent au ping, mais nslookup expire : le DNS ne répond pas à l\'agence. Au siège, il répond. Sur SRV-DC1, les deux règles entrantes « DNS » du pare-feu ne valent que pour le réseau local (LocalSubnet). En PowerShell : Set-NetFirewallRule -Name DNSSrv-DNS-UDP-In,DNSSrv-DNS-TCP-In -RemoteAddress Any. Ou dans la fenêtre du pare-feu, onglet Étendue de chaque règle.',
      cause: 'Le pare-feu de SRV-DC1 n\'acceptait plus les questions DNS que depuis son propre réseau (LocalSubnet) : l\'agence ne trouvait plus aucun nom.', fait: 'Les deux règles DNS acceptent de nouveau tous les réseaux de l\'entreprise.',
      pts: [['La machine ou le service en cause', t => /srv-?dc1|dns/.test(t)], ['Ce qui n\'allait pas', t => /pare-?feu|regle|localsubnet|filtr|bloqu/.test(t)]], act: t => /regle|pare-?feu|accept|autoris|any|ouvert|corrig|remis/.test(t) }
  ],
  bilan: {
    retenir: ['Quand un site marche et l\'autre non, cherche ce qui les traite différemment : route, passerelle, règle de pare-feu.', 'Un silence ne dit pas si la demande est perdue à l\'aller ou au retour. Regarde les deux routeurs, et la passerelle du serveur.', 'Ping qui passe, service qui se tait : pense au pare-feu du serveur.'],
    piege: 'Croire le siège quand il dit « chez nous, tout va bien ». Un serveur peut très bien servir son propre réseau et ignorer tous les autres.',
    vrai: 'Les deux sites seraient reliés par un opérateur ou par un VPN (un tunnel chiffré), et une coupure de cette liaison se signale à l\'opérateur. Une capture sur le serveur (tcpdump, Wireshark) montrerait tout de suite si la demande arrive.' }
});

/* ---------- « Internet ne marche plus » : chez nous, ou chez le fournisseur ? ---------- */
const FAI = '203.0.113.1', lignes = (p, non) => sw(p, 'NET1', ['interface g0/0', non]), dela = (p, non) => sw(p, 'NET1', ['interface loopback0', non, 'interface loopback1', non]);
const site = w => { const r = Pont.web(hote(w), 'http://www.exemple.fr'); return r.k === 'page' ? '' : `j'ouvre www.exemple.fr, et le navigateur dit : « ${vu(r)[0]} »`; };
Tickets.ajoute({
  id: 'internet', niv: 2, t: 'Internet ne marche plus', min: 30, sav: 'diag',
  msg: w => `Bonjour,\nInternet ne marche plus depuis ce matin, et un client attend sa réponse. C'est chez nous, ou chez l'opérateur ?\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nPlus moyen d\'aller sur le site d\'un client ce matin. Le reste, je ne sais pas.', 'Bonjour,\nInternet est parti. On a bien payé la facture ?'],
  but: 'Tu sauras prouver de quel côté se trouve une panne, et passer un ticket au fournisseur avec les bons éléments.', pre: NIV2,
  notion: {
    p: ['Pour sortir sur Internet, il faut quatre choses, dans l\'ordre : arriver au routeur, qu\'il connaisse la sortie (route par défaut), qu\'il traduise les adresses privées (NAT), et que les noms soient trouvés (DNS). Après le routeur, c\'est le fournisseur.',
      'Passer un ticket à quelqu\'un d\'autre s\'appelle escalader. C\'est justifié quand la panne n\'est pas de ton ressort, ou quand tu as fait tes tests et que tu es bloqué. Ce n\'est pas se débarrasser du ticket : tu en restes responsable devant l\'utilisateur.',
      'Une bonne escalade tient en quatre points : ce qui ne marche pas, depuis quand, ce que tu as testé avec le résultat, et ta référence de contrat. Sans preuve, le fournisseur te renvoie la question.'],
    schema: 'poste\n  v\nR-SIEGE\n  1. route par défaut\n  2. NAT\n  v\n---- chez nous / chez eux\n203.0.113.1\n  (le fournisseur)\n  v\nInternet\n\nÀ part : les noms.\nSRV-DC1 demande à\n8.8.8.8',
    mots: [['Escalader', 'passer un ticket à une personne ou à une entreprise mieux placée, avec tout ce que tu sais déjà.'], ['Fournisseur d\'accès (FAI)', 'l\'entreprise qui apporte Internet jusqu\'à ton routeur.'], ['Route par défaut', 'la sortie de secours du routeur : tout ce qu\'il ne connaît pas part par là.'], ['NAT', 'le routeur remplace l\'adresse privée du poste par son adresse publique. Sans lui, les réponses d\'Internet ne reviennent pas.'], ['Redirecteur DNS', 'le serveur à qui SRV-DC1 demande les noms qu\'il ne connaît pas.']] },
  sources: [['Vérifier et dépanner le NAT (Cisco)', 'https://www.cisco.com/c/en/us/support/docs/ip/network-address-translation-nat/221481-8605-13.html'], ['Dépanner les redirecteurs DNS (Microsoft)', LEARN + 'troubleshoot/windows-server/networking/troubleshoot-dns-forwarders-related-failures'], ['Niveaux de support d\'un incident (Microsoft)', LEARN + 'system-center/scsm/incident-mgt']], lu: '29/12/2026',
  tirage: 'Cinq pannes possibles. Certaines se réparent chez nous, d\'autres non : à toi de prouver de quel côté elle est avant d\'appeler.',
  cles: [0, 1],
  questions: [
    ['Que voyez-vous, et l\'intranet s\'ouvre-t-il ?', (p, w) => `${site(w) ? `Alors, ${site(w)}.` : 'Ah, là, Internet s\'ouvre !'} ${intranet(w) ? 'L\'intranet, lui, s\'ouvre normalement.' : 'L\'intranet ne s\'ouvre pas non plus.'}`],
    ['Vos collègues ont-ils le même problème ?', (p, w) => { const L = POSTES.filter(x => x !== w && site(x)); return L.length === POSTES.length - 1 ? 'Oui, tout le monde, au siège et à l\'agence.' : L.length ? `Seulement ${L.map(prenom).join(' et ')}.` : 'Non, chez les autres ça marche.'; }],
    ['Depuis quand ?', () => 'Depuis ce matin, 8 h. Hier à 17 h, j\'envoyais encore des messages.'],
    ['Un site en particulier, ou tous ?', (p, w) => site(w) ? 'Tous. J\'en ai essayé quatre.' : 'Là, ils s\'ouvrent tous.'],
    ['Avez-vous redémarré votre poste ?', (p, w) => `Oui, une fois. ${site(w) ? 'Ça n\'a rien changé.' : 'Et là, ça marche.'}`]
  ],
  essai: (p, t) => { const v = site(t.w) || (intranet(t.w) ? '' : 'Internet s\'ouvre, mais plus l\'intranet'); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : 'Ça y est, les sites s\'ouvrent. Merci !' }; }, va: (p, t) => !site(t.w) && intranet(t.w),
  hyp: [
    { id: 'poste', t: 'Son poste a un problème', te: /^(pc-|cli-w11 ).*(ipconfig|fenêtre de)/ }, { id: 'interne', t: 'Le réseau de l\'entreprise est coupé avant le routeur', te: /ping|test vers|tracert|192\.168\.10\.254|sh(ow?)? (vlan|int)/ },
    { id: 'sortie', t: 'Notre routeur ne laisse plus sortir', te: /^r-siege |tracert|traceroute|8\.8\.8\.8/ }, { id: 'noms', t: 'Les noms d\'Internet ne sont plus trouvés', te: /nslookup|resolve-dns|dnsserver|fenêtre .*dns|\bdig |\bhost |navigateur|curl|8\.8\.8\.8/ },
    { id: 'fai', t: 'La panne est chez le fournisseur d\'accès', te: /203\.0\.113\.1|8\.8\.8\.8|tracert|traceroute|^r-siege (do )?sh/ }],
  veille: [['17 h 30', 'R-SIEGE : configuration nettoyée, vieilles lignes retirées.'], ['18 h', 'SRV-DC1 : réglages du service DNS relus.'], ['18 h 10', 'Courriel du fournisseur d\'accès : travaux possibles sur la ligne cette semaine.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais que toute l\'entreprise est touchée, et que l\'intranet marche.', a: () => ['Est-ce Internet, ou tout le réseau ? Une personne, ou tout le monde ?', 'Demande si l\'intranet s\'ouvre encore : s\'il s\'ouvre, le réseau de l\'entreprise marche. Puis demande qui est touché.', 'Pose les questions 1 et 2. Tout le monde, et seulement Internet : regarde le routeur, le DNS et la ligne, pas les postes.'] },
    { t: 'Prouve de quel côté est la panne, fais-la réparer, puis fais réessayer', ok: 'Internet s\'ouvre de nouveau.',
      a: (w, c) => ['Quel est le dernier appareil qui répond, et à qui appartient-il ?', 'Va sur R-SIEGE et avance pas à pas. 1 : sa sortie Gi0/1 est-elle allumée ? 2 : connaît-il une route par défaut ? 3 : joint-il 203.0.113.1, puis 8.8.8.8 ? 4 : un poste joint-il 8.8.8.8 ? 5 : les noms répondent-ils ? Si tout est bon chez nous, passe la main au fournisseur, avec tes résultats.',
        `Sur R-SIEGE, après « enable » :\nshow ip interface brief : l'état de chaque prise.\nshow ip route : la dernière ligne S* est la route par défaut.\nping 203.0.113.1 : le fournisseur répond-il ?\nping 8.8.8.8 : et Internet, derrière lui ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} avait posé une question précise. Laquelle ?`, 'Quatre choses : ça marche, de quel côté était la panne, en une phrase simple, et quoi faire si ça recommence.', 'Exemple : Bonjour, Internet fonctionne de nouveau. ' + 'La panne est réparée, votre poste n\'y était pour rien. Si cela recommence, prévenez-moi tout de suite.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Si la ligne retombe le mois prochain, que voudra montrer l\'entreprise au fournisseur ?', 'La cause et de quel côté elle était, ce que tu as fait ou demandé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : www.exemple.fr s'ouvre au siège et à l'agence.`] }
  ],
  reponse: DIT, verif: VERIF, verifie: 'Les sites Internet s\'ouvrent au siège et à l\'agence.',
  C: [
    { id: 'ligne', f: 0, h: 'fai', esc: 'fai', z: /^$/, k: ['diag', 'tickets'], pose: p => lignes(p, 'shutdown'), sol: p => lignes(p, 'no shutdown'),
      rep: 'Bonjour. Vos relevés nous ont fait gagner du temps : l\'équipement qui alimente votre ligne était en panne de notre côté. Il est remplacé, votre prise doit être rallumée. Pouvez-vous vérifier ?',
      piste: 'Tes tests sont bons. Le câble est branché, notre prise est allumée, et l\'autre bout ne répond pas. Qui est à l\'autre bout ?',
      aide: 'sur R-SIEGE, Gi0/1 est « down / down » : la prise est bien réglée et le câble branché, mais l\'autre bout est muet. L\'autre bout, c\'est le fournisseur. Rien à changer chez nous : ouvre « Passer la main », choisis le fournisseur, et donne-lui ce relevé, l\'heure du début et le contrat LRV-2291.',
      cause: 'Panne chez le fournisseur d\'accès : sa ligne était éteinte, la prise Gi0/1 de R-SIEGE était « down / down » alors que le câble était branché.', fait: 'Ticket ouvert chez le fournisseur avec nos relevés, équipement remplacé chez eux. Rien n\'a été changé chez nous.',
      pts: [['De quel côté était la panne', t => /fournisseur|operateur|fai\b|chez eux/.test(t)], ['Ce qui n\'allait pas', t => /ligne|down|eteint|equipement|coup|prise|g(i|igabitethernet)? ?0\/1/.test(t)]], act: t => /fournisseur|operateur|ticket|appel|signal|escalad|contact|transmis/.test(t) },
    { id: 'dela', f: 0, h: 'fai', esc: 'fai', z: /^$/, k: ['diag', 'tickets'], pose: p => dela(p, 'shutdown'), sol: p => dela(p, 'no shutdown'),
      rep: 'Bonjour. Votre test est clair : vous nous joignez, mais rien derrière nous. Un de nos routeurs avait perdu sa sortie vers Internet. C\'est corrigé. Pouvez-vous vérifier ?',
      piste: 'Tes tests sont bons. Note la dernière adresse qui répond, et cherche à qui elle appartient dans la documentation.',
      aide: 'sur R-SIEGE, la route par défaut est là et 203.0.113.1 répond, mais 8.8.8.8 non. Un tracert le confirme : le dernier qui répond, c\'est le fournisseur. Rien à changer chez nous : ouvre « Passer la main », choisis le fournisseur, et donne-lui ces deux pings, l\'heure du début et le contrat LRV-2291.',
      cause: 'Panne chez le fournisseur d\'accès : son routeur 203.0.113.1 répondait, mais rien ne passait derrière lui.', fait: 'Ticket ouvert chez le fournisseur avec nos relevés, corrigé chez eux. Rien n\'a été changé chez nous.',
      pts: [['De quel côté était la panne', t => /fournisseur|operateur|fai\b|chez eux/.test(t)], ['Ce qui n\'allait pas', t => /203\.0\.113|routeur|derriere|passait|sortie|coup/.test(t)]], act: t => /fournisseur|operateur|ticket|appel|signal|escalad|contact|transmis/.test(t) },
    { id: 'defaut', f: 1, h: 'sortie', z: /^R-SIEGE : configuration/, k: ['diag', 'routage'], pose: p => sw(p, 'R-SIEGE', [`no ip route 0.0.0.0 0.0.0.0 ${FAI}`]), sol: p => sw(p, 'R-SIEGE', [`ip route 0.0.0.0 0.0.0.0 ${FAI}`]),
      piste: 'Le fournisseur te répond quand tu lui parles directement ? Alors demande à R-SIEGE où il envoie ce qu\'il ne connaît pas.',
      aide: 'R-SIEGE joint 203.0.113.1 mais pas 8.8.8.8, et « show ip route » dit « Gateway of last resort is not set » : il n\'a plus de route par défaut. La panne est chez nous. Pour la remettre : enable, configure terminal, ip route 0.0.0.0 0.0.0.0 203.0.113.1, end, puis copy running-config startup-config.',
      cause: 'R-SIEGE n\'avait plus de route par défaut : il ne savait plus où envoyer ce qui part vers Internet.', fait: 'Route par défaut remise vers 203.0.113.1, configuration enregistrée.',
      pts: [['L\'appareil en cause', t => /r-?siege|routeur/.test(t)], ['Ce qui n\'allait pas', t => /route|defaut|0\.0\.0\.0/.test(t)]], act: t => /route|ajout|remis|corrig/.test(t) },
    { id: 'nat', f: 1, h: 'sortie', z: /^R-SIEGE : configuration/, k: ['diag', 'nat'], pose: p => sw(p, 'R-SIEGE', ['interface g0/1', 'no ip nat outside']), sol: p => sw(p, 'R-SIEGE', ['interface g0/1', 'ip nat outside']),
      piste: 'Le routeur sort, les postes non. Quelle différence y a-t-il entre son adresse et la leur, vue d\'Internet ?',
      aide: 'R-SIEGE joint 8.8.8.8, mais aucun poste n\'y arrive : la ligne et la route sont bonnes, les adresses privées ne sont plus traduites. « show ip nat statistics » ne montre plus d\'interface de sortie. La panne est chez nous. Pour la remettre : enable, configure terminal, interface g0/1, ip nat outside, end, puis copy running-config startup-config.',
      cause: 'Sur R-SIEGE, Gi0/1 n\'était plus déclarée comme sortie du NAT : les adresses privées partaient sans être traduites, et les réponses ne revenaient pas.', fait: '« ip nat outside » remis sur Gi0/1, configuration enregistrée.',
      pts: [['L\'appareil en cause', t => /r-?siege|routeur/.test(t)], ['Ce qui n\'allait pas', t => /nat\b|tradui|traduct/.test(t)]], act: t => /nat|remis|corrig|ajout/.test(t) },
    { id: 'redirecteur', f: 2, h: 'noms', z: /^SRV-DC1 : DNS/, k: ['diag', 'dns'], V: ['203.0.113.53', '203.0.113.35', '198.51.100.8'], pose: (p, w, v) => dns(p, () => { W.net(p.A).dns.fwd = [v]; }), sol: p => dns(p, () => { W.net(p.A).dns.fwd = ['8.8.8.8']; }),
      piste: 'Un poste joint 8.8.8.8 ? Alors Internet est là. Demande à SRV-DC1 à qui il pose les questions qu\'il ne connaît pas.',
      aide: 'un poste joint 8.8.8.8 : la ligne, la route et le NAT sont bons. Mais « nslookup www.exemple.fr » échoue, alors qu\'intranet.tssr.lan répond. Sur SRV-DC1, « Get-DnsServerForwarder » montre 203.0.113.53, un serveur qui ne répond pas. La panne est chez nous : Set-DnsServerForwarder -IPAddress 8.8.8.8, puis ipconfig /flushdns sur les postes.',
      cause: 'Sur SRV-DC1, le redirecteur DNS pointait vers 203.0.113.53, qui ne répond pas, au lieu de 8.8.8.8 : les noms d\'Internet n\'étaient plus trouvés.', fait: 'Redirecteur remis à 8.8.8.8, cache DNS vidé.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|redirecteur/.test(t)], ['Ce qui n\'allait pas', t => /redirecteur|203\.0\.113\.53|forward|transf/.test(t)]], act: t => /redirecteur|8\.8\.8\.8|remis|corrig|chang/.test(t) }
  ],
  bilan: {
    retenir: ['La question « chez nous ou chez eux ? » se tranche avec des preuves : l\'état de ta prise de sortie, puis le dernier appareil qui répond.', 'Le routeur sort mais pas les postes : regarde le NAT. L\'adresse répond mais pas le nom : regarde le DNS.', 'Escalader, c\'est transmettre un dossier : symptôme, heure, tests, référence. Et tu restes responsable devant l\'utilisateur.'],
    piege: 'Appeler le fournisseur au premier « Internet ne marche plus ». Il répond que la ligne est bonne, et la panne était dans ton routeur. L\'inverse coûte autant : changer la configuration d\'un routeur qui marchait.',
    vrai: 'Le fournisseur mettrait des heures : tu préviendrais tout le monde, avec une heure de prochain point, et tu proposerais un partage de connexion pour l\'urgent. Un vrai serveur DNS essaie aussi les serveurs racine d\'Internet quand son redirecteur se tait : les sites s\'ouvriraient lentement au lieu de ne pas s\'ouvrir. Ce simulateur ne le fait pas.' }
});

/* ---------- « Depuis la coupure de courant » : deux pannes à la fois ---------- */
const LOCAUX = ['PC-RH', 'PC-COMPTA'], doux = f => { try { f(); } catch (e) {} };
/* Les postes du siège redémarrent : chacun redemande son adresse */
const postes = p => { for (const id of LOCAUX) if (!p.N.devs[id].off && p.N.devs[id].dhcp) { C.exec(p.N, id, 'ipconfig /release'); C.exec(p.N, id, 'ipconfig /renew'); } if (W.net(p.A).cli.dhcp) { doux(() => W.cli.libere(p.A)); doux(() => W.cli.renouvelle(p.A)); } W.net(p.A).cli.cache = []; };
const F = {
  etage: { z: 'SW-ETAGE : configuration', h: 'chemin', pose: p => sw(p, 'SW-ETAGE', ['interface g0/1', 'switchport trunk allowed vlan 66']), sol: p => sw(p, 'SW-ETAGE', ['interface g0/1', 'switchport trunk allowed vlan 10,66']) },
  agence: { z: 'R-SIEGE : configuration', h: 'chemin', pose: p => sw(p, 'R-SIEGE', ['no ip route 192.168.20.0 255.255.255.0 10.0.0.2']), sol: p => sw(p, 'R-SIEGE', ['ip route 192.168.20.0 255.255.255.0 10.0.0.2']) },
  dhcp: { z: 'SRV-DC1 : services', h: 'adresse', pose: p => WsEx.services.regle(p.A, 'DHCPServer', { r: 0, m: 'Manual' }), sol: p => WsEx.services.regle(p.A, 'DHCPServer', { r: 1, m: 'Automatic' }) },
  nginx: { z: 'SRV-WEB : services', h: 'service', pose: p => root(p, ['systemctl disable nginx', 'systemctl stop nginx'], 1), sol: p => root(p, ['systemctl enable --now nginx']) }
};
const deux = (a, b, o) => Object.assign({ h: [F[a].h, F[b].h], z: { test: z => z === F[a].z || z === F[b].z }, pose: p => { F[a].pose(p); F[b].pose(p); postes(p); }, sol: p => { F[a].sol(p); F[b].sol(p); postes(p); } }, o);
const P_TRUNK = ['Le lien de l\'étage', t => /sw-?etage|etage|trunk|vlan/.test(t)], P_DHCP = ['Les adresses qui n\'étaient plus données', t => /dhcp/.test(t)], P_NGINX = ['Le site de l\'intranet arrêté', t => /nginx|srv-?web|serveur web/.test(t)], P_ROUTE = ['La route vers l\'agence', t => /route|r-?siege/.test(t)];
const AIDE_NGINX = 'L\'autre panne : SRV-WEB répond au ping, mais refuse le port 80, chez tout le monde. nginx est arrêté et non prévu au démarrage : sudo systemctl enable --now nginx.', AIDE_TRUNK = 'Une panne : l\'étage seul n\'a pas d\'adresse (169.254.x.x). Sur SW-ETAGE, « show interfaces trunk » montre que le lien vers SW-SIEGE ne porte plus que le VLAN 66. Pour le corriger : enable, configure terminal, interface g0/1, switchport trunk allowed vlan 10,66, end, puis copy running-config startup-config.';
Tickets.ajoute({
  id: 'coupure', niv: 2, t: 'Rien ne va depuis la coupure de courant', min: 40, sav: 'diag',
  msg: w => `Bonjour,\nDepuis la coupure de courant de cette nuit, rien ne va. Tout a pourtant l'air allumé. On fait comment pour travailler ?\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nIl y a eu une coupure de courant cette nuit. Les lumières sont revenues, pas l\'informatique.', 'Bonjour,\nL\'électricité est revenue, mais on n\'arrive à rien ce matin. Par où on commence ?'],
  but: 'Tu sauras séparer deux pannes qui se mélangent, les réparer l\'une après l\'autre, et faire que tout reparte seul la prochaine fois.', pre: NIV2,
  notion: {
    p: ['Après une coupure, plusieurs choses peuvent manquer en même temps. Le signe : tout le monde n\'a pas la même plainte. Note qui voit quoi, puis fais des groupes. Chaque groupe a sa panne.',
      'Répare une panne, reteste, puis passe à la suivante. Si tu changes tout d\'un coup, tu ne sais plus ce qui a réparé quoi. Commence par le plus bas : le chemin, puis l\'adresse, puis le service.',
      'Une coupure révèle ce qui n\'était pas enregistré. Sur un switch ou un routeur, la configuration non enregistrée disparaît. Sur un serveur, un service non prévu au démarrage reste arrêté.'],
    schema: 'QUI VOIT QUOI ?\n\n         intranet  Internet\nétage      non       non\nrez        non       oui\nagence     non       oui\n\ndeux lignes différentes\n= deux pannes ?\n\nordre : chemin, adresse,\n        service',
    mots: [['Démarrage automatique', 'le réglage qui fait repartir un service avec sa machine : « Automatique » sous Windows, « enabled » sous Linux.'], ['running-config', 'la configuration en service, en mémoire. Elle disparaît quand l\'appareil s\'éteint.'], ['startup-config', 'la configuration enregistrée, relue au démarrage.'], ['169.254.x.x (APIPA)', 'l\'adresse qu\'un poste se donne tout seul quand aucun serveur DHCP ne lui répond.'], ['Trunk', 'le lien entre deux switchs. Il ne porte que les VLAN autorisés.']] },
  sources: [['systemctl', 'https://www.freedesktop.org/software/systemd/man/latest/systemctl.html'], ['Dépanner DHCP (Microsoft)', LEARN + 'troubleshoot/windows-server/networking/troubleshoot-dhcp-guidance'], ['Adresse automatique sans DHCP (Microsoft)', LEARN + 'windows-server/troubleshoot/how-to-use-automatic-tcpip-addressing-without-a-dh']], lu: '28/12/2026',
  tirage: 'Deux pannes en même temps, sur deux systèmes différents. Après ta première réparation, la plainte change : c\'est normal.',
  qui: c => c.id === 'agence' ? AGENCE : ['nroux', 'spetit'], cles: [0, 1],
  questions: [
    ['Que voyez-vous exactement ?', (p, w) => voit(w) ? `J'ouvre le navigateur, et ${voit(w)}.` : 'Ah, là, tout s\'ouvre !'],
    ['Qui d\'autre est touché, et de quelle façon ?', (p, w) => { const L = POSTES.filter(x => x !== w), g = {}; for (const x of L) (g[voit(x)] = g[voit(x)] || []).push(prenom(x)); return `J'ai fait le tour. ${Object.entries(g).map(([v, n]) => `${n.join(', ')} : ${v || 'tout s\'ouvre'}.`).join(' ')}`; }],
    ['Que s\'est-il passé cette nuit ?', () => 'Le courant a sauté vers 2 h, pendant une heure, d\'après l\'alarme. Tout s\'est rallumé seul.'],
    ['Les lumières des boîtiers réseau sont-elles allumées ?', () => 'Oui, elles clignotent toutes, comme d\'habitude.'],
    ['Avez-vous redémarré votre poste ?', (p, w) => `Il a redémarré tout seul avec la coupure. ${voit(w) ? 'Je l\'ai refait, c\'est pareil.' : 'Et là, ça marche.'}`]
  ],
  gestes: [['Faire redémarrer tous les postes du siège', p => { postes(p); return 'C\'est fait, tout le monde a redémarré.'; }]],
  essai: (p, t) => { const v = voit(t.w); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : 'Ça y est, l\'intranet et Internet s\'ouvrent. Merci !' }; }, va: (p, t) => !voit(t.w),
  hyp: [
    { id: 'chemin', t: 'Un appareil du réseau a perdu un réglage', te: /^(sw-|r-)|tracert|traceroute|\bping|test vers/ }, { id: 'adresse', t: 'Les postes ne reçoivent plus d\'adresse', te: /ipconfig|dhcp|get-service|fenêtre (de|services)/ },
    { id: 'noms', t: 'Le serveur de noms est arrêté', te: /nslookup|resolve-dns|\bdig |dnsserver|get-service|fenêtre (dns|services)/ }, { id: 'service', t: 'Le site de l\'intranet n\'est pas reparti', te: /port 80|curl|navigateur|systemctl|nginx|\bss\b|journalctl|\(http 80\)/ },
    { id: 'internet', t: 'La ligne Internet est coupée', te: /8\.8\.8\.8|203\.0\.113|exemple/ }],
  veille: [['16 h 40', 'SW-ETAGE et R-SIEGE : derniers réglages faits avec le prestataire.'], ['17 h 30', 'SRV-DC1 et SRV-WEB : services relancés à la main après les mises à jour.'], ['18 h', 'Onduleur de la salle : batterie à remplacer, commande faite.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais qui voit quoi.', a: () => ['Est-ce que tout le monde a exactement la même plainte ?', 'Fais préciser qui est touché et de quelle façon. Des plaintes différentes veulent souvent dire plusieurs pannes.', 'Pose les questions 1 et 2, puis fais deux groupes : ceux qui n\'ont rien du tout, et ceux à qui il manque seulement l\'intranet.'] },
    { t: 'Répare une panne, reteste, puis cherche l\'autre', ok: 'Les deux pannes sont réparées.',
      a: (w, c) => ['Quel groupe a le plus gros problème ? Qu\'est-ce que les gens de ce groupe ont en commun ?', 'Commence par ceux qui n\'ont rien : leur adresse, puis leur chemin. Répare, fais redémarrer les postes, fais réessayer. Ensuite seulement, cherche pourquoi l\'intranet manque, ou pourquoi il reste quelque chose.', `Sur ${posteDe(w)} : ipconfig, pour voir s'il a une vraie adresse.\nSur SRV-DC1 : Get-Service DHCPServer\nSur SW-ETAGE, après « enable » : show interfaces trunk\nDepuis PC-ADMIN : ping 192.168.10.30, puis curl http://192.168.10.30\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} demandait comment travailler. Que réponds-tu ?`, 'Trois choses : tout remarche, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence.', 'Exemple : Bonjour, tout fonctionne de nouveau, vous pouvez travailler. Après la coupure, deux de nos équipements n\'étaient pas bien repartis. Si quelque chose ne va pas, prévenez-moi.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['À la prochaine coupure, qu\'est-ce qui évitera le même appel ?', 'Les deux causes, ce que tu as changé, ce qui fait que tout repartira seul, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : l'intranet et Internet s'ouvrent au siège et à l'agence.`] }
  ],
  reponse: DIT, verif: VERIF, verifie: 'L\'intranet et Internet s\'ouvrent au siège et à l\'agence.',
  C: [
    deux('etage', 'nginx', { id: 'etage', f: 0, k: ['diag', 'vlan', 'lxservices'], piste: 'Tu cherches une seule panne ? Compare l\'étage et le rez-de-chaussée : ils n\'ont pas la même plainte.', aide: `${AIDE_TRUNK} Puis fais redémarrer les postes. ${AIDE_NGINX}`,
      cause: 'Deux pannes après la coupure. Sur SW-ETAGE, le lien vers SW-SIEGE ne portait plus le VLAN 10 : l\'étage était coupé. Sur SRV-WEB, nginx n\'était pas prévu au démarrage : l\'intranet était arrêté pour tous.', fait: 'VLAN 10 remis sur le trunk et configuration enregistrée. nginx lancé et prévu au démarrage.', pts: [P_TRUNK, P_NGINX], act: t => /vlan|trunk/.test(t) && /nginx|site|service|web/.test(t) }),
    deux('dhcp', 'nginx', { id: 'adresses', f: 1, k: ['diag', 'dhcp', 'lxservices'], piste: 'Tu cherches une seule panne ? Compare le siège et l\'agence : l\'un reçoit ses adresses, l\'autre a des adresses fixes.', aide: `Une panne : tous les postes du siège ont une adresse en 169.254.x.x, l'agence non. Sur SRV-DC1, « Get-Service DHCPServer » le montre arrêté. Set-Service DHCPServer -StartupType Automatic, puis Start-Service DHCPServer, et fais redémarrer les postes. ${AIDE_NGINX}`,
      cause: 'Deux pannes après la coupure. Sur SRV-DC1, le service DHCP était en démarrage manuel, donc arrêté : les postes du siège n\'avaient plus d\'adresse. Sur SRV-WEB, nginx n\'était pas prévu au démarrage : l\'intranet était arrêté pour tous.', fait: 'Service DHCP lancé et mis en démarrage automatique. nginx lancé et prévu au démarrage.', pts: [P_DHCP, P_NGINX], act: t => /dhcp/.test(t) && /nginx|site|web/.test(t) }),
    deux('etage', 'dhcp', { id: 'double', f: 2, k: ['diag', 'vlan', 'dhcp'], piste: 'Le même symptôme peut avoir deux causes empilées. Répare celle que tu vois, reteste, et regarde ce qui reste.', aide: `${AIDE_TRUNK} L'autre panne se cache derrière : même au rez-de-chaussée, aucun poste ne reçoit d'adresse. Sur SRV-DC1, le service DHCP est arrêté : Set-Service DHCPServer -StartupType Automatic, puis Start-Service DHCPServer. Fais ensuite redémarrer les postes.`,
      cause: 'Deux pannes après la coupure. Sur SRV-DC1, le service DHCP était en démarrage manuel, donc arrêté : aucun poste du siège n\'avait d\'adresse. Sur SW-ETAGE, le lien vers SW-SIEGE ne portait plus le VLAN 10 : l\'étage serait resté coupé même avec le DHCP.', fait: 'VLAN 10 remis sur le trunk et configuration enregistrée. Service DHCP lancé et mis en démarrage automatique.', pts: [P_TRUNK, P_DHCP], act: t => /vlan|trunk/.test(t) && /dhcp/.test(t) }),
    deux('agence', 'nginx', { id: 'agence', f: 3, k: ['diag', 'routage', 'lxservices'], piste: 'Tu cherches une seule panne ? Compare l\'agence et le siège : ils n\'ont pas la même plainte.', aide: `Une panne : l'agence seule n'a rien du tout. Sur R-SIEGE, « show ip route » ne connaît plus 192.168.20.0 : ip route 192.168.20.0 255.255.255.0 10.0.0.2, end, puis copy running-config startup-config. ${AIDE_NGINX}`,
      cause: 'Deux pannes après la coupure. R-SIEGE avait perdu sa route vers l\'agence, 192.168.20.0/24 : l\'agence était isolée. Sur SRV-WEB, nginx n\'était pas prévu au démarrage : l\'intranet était arrêté pour tous.', fait: 'Route remise sur R-SIEGE et configuration enregistrée. nginx lancé et prévu au démarrage.', pts: [P_ROUTE, P_NGINX], act: t => /route/.test(t) && /nginx|site|service|web/.test(t) })
  ],
  bilan: {
    retenir: ['Des plaintes différentes au même moment : pense à plusieurs pannes. « Qui voit quoi ? » les sépare.', 'Une réparation, un test. Si la plainte change après ta réparation, tu as avancé.', 'Une réparation qui ne survit pas à un redémarrage n\'est pas finie : enregistre la configuration, mets le service en démarrage automatique.'],
    piege: 'Réparer la première panne, voir que « ça ne marche toujours pas », et défaire ce qui était bon.',
    vrai: 'Un onduleur (une batterie) tient les appareils le temps d\'une courte coupure et les éteint proprement ensuite. Après un incident pareil, on vérifie une liste de services prévue d\'avance, et l\'outil de supervision montre ce qui n\'est pas reparti.' }
});
})();
/* =====================================================================
   Le niveau administrateur : préparer un changement et le mener dans sa fenêtre, puis conduire un incident grave. Aucun DOM ici : la page est dans 5b-administrateur-page.js.

   Une intervention en cours : m = { g: 'changement' ou 'incident', s: scénario ou cause, v: valeurs tirées, h: minutes depuis 8 h (comme la matinée), k: -1, hors: journal, cop, ev, av: l'entreprise en marche, am: aide, seul,
     et: phase (0, 1, 2), rep: textes, d: points déclarés, inc: [ce qui a été cassé sans rapport] }
     changement : im: [services coupés choisis], cr: créneau, or: [ordre des étapes], ref: [ce qu'Alice a refusé la première fois], al: sa réponse, fin: heure limite, re: 'fait' ou 'retour', doc: [lignes de documentation à corriger]
     incident : i, u (impact, urgence), com: [{ h, k, x }] messages envoyés, rel: relances de la direction, re: heure où tout remarche
   Comme pour la matinée : le temps vient de Matin.COUT, jamais de la montre ; une conséquence vient de l'état de l'entreprise.
   Un scénario de changement : { id, t, V: [valeurs], dem(v), but, imp: [services vraiment coupés], cr: { créneau: pourquoi non }, E: [étapes], av: [[étape avant, étape après, question d'Alice]], att: ce qui peut couper pendant l'intervention,
     cop: [machines à copier], ok(p, v) → [{ n, ok }] le résultat attendu, vieux(p) l'ancien réglage est en place, sol(p, v), te: tests utiles, doc: [n° de lignes], cr1: points du compte rendu, aide }
   ===================================================================== */
const Admin = (() => {
const K = Tickets, C = CiscoSim, X = LinuxSim, W = WsNet, G = PME.GENS, S = '192.168.10.', { sw, root, dns } = K, { heure, duree, COUT } = Matin, LEARN = 'https://learn.microsoft.com/';
const nu = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\u2019`]/g, '\''), demi = x => Math.round(x * 2) / 2, liste = L => L.join(', '), bas = s => s.replace(/^./, a => a.toLowerCase());
const points = (L, x, d) => L.map(([n, f]) => { const ok = !!f(nu(x)); return { n, ok: ok || !!(d && d[n]), d: !ok && d && d[n] ? 1 : 0 }; });
const dit = (m, x, k) => { m.ev.push({ h: m.h, x, k: k || '' }); return x; };

/* ---------- Ce que tout le monde sait dans l'entreprise ---------- */
const AGENDA = [['Quand', 'Quoi'], ['Lundi au vendredi, 6 h 30 à 8 h', 'Les équipes de pose lisent leur planning sur l\'intranet'], ['Lundi au vendredi, 8 h à 18 h', 'Le siège travaille'], ['Lundi au vendredi, 9 h à 18 h', 'L\'agence travaille, et le mardi jusqu\'à 20 h'], ['Lundi, mardi, jeudi', 'Alice Morel travaille, et peut être jointe le soir'], ['Lundi, 18 h à 20 h', 'Sauvegarde de SRV-DC1 et de SRV-WEB']];
const CRENEAUX = [['Lundi, 18 h 15', 615], ['Mardi, 12 h 30', 270], ['Mardi, 20 h 15', 735], ['Jeudi, 18 h 15', 615], ['Vendredi, 18 h 15', 615]], FENETRE = 90, DECIDE = 60;
const SERVICES = ['L\'intranet, au siège', 'L\'intranet, à l\'agence', 'Internet, à l\'agence', 'Internet, au siège', 'Les dossiers partagés, au siège', 'Le Wi-Fi des visiteurs'];
const MIDI = 'Mardi à 12 h 30, qui travaille encore ?', WEEKEND = 'Et si ça casse après ton départ ? Vendredi soir, qui s\'en apercevra, et quand ? Et moi, est-ce que je suis là ?', SAUVE = 'Lundi soir, que font déjà les serveurs ?';
const REGLE = ['Un changement qui coupe un service se fait quand personne n\'en a besoin.', 'On choisit un jour où Alice peut être jointe, et où quelqu\'un travaille le lendemain.', `La fenêtre dure ${duree(FENETRE)}. Si ça ne marche pas au bout d'${duree(DECIDE).replace('1 h', 'une heure')}, on revient en arrière.`];

/* ---------- Ce qu'on regarde sur l'entreprise ---------- */
const lis = (p, f) => X.lis(p.L, f) || '', port = (h, d, n) => Pont.va(h, d, { proto: 'tcp', dport: n }), entre = r => r.ok || r.why === 'svc', POSTES = K.POSTES, ifs = (p, r, i) => { const x = p.N.devs[r].ifs[i]; return x && x.ip != null ? `${C.n2ip(x.ip)}/${C.n2ip(x.mask)}` : ''; };
const nomA = p => { const z = W.zone(p.A, 'tssr.lan'); return z ? z.r.filter(r => r.h.toLowerCase() === 'srv-web' && r.t === 'A').map(r => r.d) : []; };
const enreg = (p, L) => L.every(id => C.saved(p.N.devs[id]));
/* L'état de l'entreprise sans les lignes que le changement rend fausses exprès */
const reste = (p, sauf) => K.sante(p).reste.filter(x => !sauf || !sauf.test(x));
/* SRV-WEB après un redémarrage de son pare-feu, essayé sur une copie */
function relance(p, f) { const q = PME.ouvre(PME.sauve(p)); try { root(q, ['systemctl stop nftables', 'nft flush ruleset'], 1); if (X.auDemarrage(q.L, 'nftables.service') === 'enabled') root(q, ['systemctl start nftables'], 1); return f(q); } finally { Pont.lie(p); } }

const NFT = '/etc/nftables.conf';
function filtre(p, v) {
  const w = S + '30', pg = ['PC-ADMIN', 'PC-RH', 'PC-AG1', 'PC-AG2'], ssh = h => entre(port(h, w, 22)), ping = h => Pont.va(h, w).ok, L = (n, ok) => ({ n, ok });
  return [L('La page de l\'intranet s\'ouvre au siège et à l\'agence', POSTES.every(K.intranet)), L(`SSH entre depuis ${v.ssh === 'poste' ? 'PC-ADMIN, et de nulle part ailleurs' : 'le siège, et pas depuis l\'agence'}`, ssh('PC-ADMIN') && ssh('PC-RH') === (v.ssh !== 'poste') && !ssh('PC-AG1') && !ssh('PC-AG2')),
    L(`Le ping répond ${v.ping === 'tous' ? 'au siège et à l\'agence' : 'au siège, et pas à l\'agence'}`, ping('PC-ADMIN') && ping('PC-RH') && ping('PC-AG1') === (v.ping === 'tous')), L('Le reste est jeté (essayé : les ports 443, 3306 et 8080)', pg.every(h => [443, 3306, 8080].every(n => !entre(port(h, w, n))))),
    L('SRV-WEB sort toujours : Internet et les noms', (r => r.ok === 1)(X.pont.trajet(p.L, '8.8.8.8', { pr: 'icmp' })) && sort(p))];
}
/* Une réponse DNS revient-elle à SRV-WEB à travers son propre pare-feu ? */
const sort = p => { const i = 'enp0s3', w = S + '30', d = S + '10'; return X.filtre(p.L, 'output', { pr: 'udp', saddr: w, daddr: d, oif: i, sport: 49152, dport: 53, ct: 'new' }) === 'accept' && X.filtre(p.L, 'input', { pr: 'udp', saddr: d, daddr: w, iif: i, sport: 53, dport: 49152, ct: 'established' }) === 'accept'; };
const regles = v => `#!/usr/sbin/nft -f\nflush ruleset\n\ntable inet filter {\n\tchain input {\n\t\ttype filter hook input priority 0; policy drop;\n\t\tiif lo accept\n\t\tct state established,related accept\n\t\tip saddr { 192.168.10.0/24, 192.168.20.0/24 } tcp dport 80 accept\n\t\tip saddr ${v.ssh === 'poste' ? '192.168.10.20' : '192.168.10.0/24'} tcp dport 22 accept\n\t\tip saddr ${v.ping === 'tous' ? '{ 192.168.10.0/24, 192.168.20.0/24 }' : '192.168.10.0/24'} icmp type echo-request accept\n\t}\n}\n`;

const ANNONCE = quoi => [['Quand', t => /lundi|mardi|jeudi|vendredi/.test(t) && /\d+ ?h/.test(t)], ['Ce qui sera coupé', t => quoi.test(t)], ['Combien de temps, ou jusqu\'à quand', t => /minute|\d ?min|heure|jusqu|pendant|environ|\d+ ?h.*\d+ ?h/.test(t)]];
const RETOUR = [['Ce que tu remets en place', t => /copi|sauvegard|ancien|remet|restaur|avant/.test(t)], ['Quand tu décides d\'arrêter', t => /\d+ ?h|minute|\d ?min|heure|si .*(pas|plus|echou)/.test(t)], ['Qui tu préviens', t => /alice|previen|appel|message|utilisateur|agence|siege/.test(t)]];
const FINI = [['C\'est fini', t => /termin|fini|march|fonctionn|retabli|report|pouvez/.test(t)], ['Quoi faire en cas de problème', t => /preven|appel|contact|signal|dites|ecriv|redemarr/.test(t)]];
const CH = [
  { id: 'adresse', t: 'Déplacer l\'intranet à une autre adresse', V: [{ a: '35' }, { a: '45', h: 1 }, { a: '60', h: 1 }], doc: [0, 3], imp: [0, 1], att: /^intranet:/, cop: ['SRV-WEB', 'SRV-DC1'], cr: { 0: SAUVE, 1: MIDI, 4: WEEKEND }, k: ['lxreseau', 'dns', 'tickets'],
    dem: v => `Bonjour,\nLe prestataire de téléphonie installe ses appareils la semaine prochaine. Il lui faut les adresses ${S}25 à ${S}31, et l'intranet est en ${S}30. Peux-tu déplacer SRV-WEB en ${S}${v.a} ? Les gens doivent garder la même adresse web, intranet.tssr.lan.\nPrépare le changement et envoie-le-moi : je relis avant.\nAlice Morel, administratrice systèmes`,
    imprevu: { h: 10, fin: 75, x: 'Nadia écrit : « Je dois sortir le planning de demain plus tôt que prévu. Il me faut l\'intranet dans une heure, ancien ou nouveau. »' },
    E: ['Copier SRV-WEB et SRV-DC1', 'Vérifier que la nouvelle adresse est libre', 'Changer l\'adresse sur SRV-WEB', 'Corriger le nom srv-web dans le DNS', 'Vider la mémoire DNS du poste de Paul, puis tester au siège et à l\'agence', 'Corriger la documentation'],
    av: [[0, 2, 'Si le premier réglage se passe mal, à quoi reviens-tu ?'], [0, 3, 'Tu changes le DNS de SRV-DC1. As-tu de quoi revenir en arrière ?'], [1, 2, 'Et si une autre machine avait déjà cette adresse ? Quand t\'en rends-tu compte ?'], [2, 4, 'Que testes-tu, si l\'adresse n\'a pas encore changé ?'], [3, 4, 'Les postes demandent un nom, pas une adresse. Ton test prouve quoi, à ce moment-là ?'], [4, 5, 'La documentation dit ce qui marche. Le sais-tu déjà, à ce moment-là ?']],
    ok(p, v) { const n = S + v.a, i = p.L.net.ifs.enp0s3, L = (n, ok) => ({ n, ok }), f = lis(p, '/etc/network/interfaces'), ad = (f.match(/^\s*address\s+\S+/gm) || []).map(x => x.trim().split(/\s+/)[1].split('/')[0]).filter(x => !x.startsWith('127.'));
      return [L(`SRV-WEB répond en ${n}, et plus en ${S}30`, i.up && i.ad.length === 1 && i.ad[0][0] === n && +i.ad[0][1] === 24 && Pont.va('PC-ADMIN', n).ok), L('L\'adresse restera après un redémarrage (/etc/network/interfaces)', ad.length === 1 && ad[0] === n), L(`Dans le DNS, srv-web mène à ${n} seulement`, (a => a.length === 1 && a[0] === n)(nomA(p))), L('intranet.tssr.lan s\'ouvre sur les cinq postes', POSTES.every(K.intranet))]; },
    vieux: p => (i => i.up && i.ad.length === 1 && i.ad[0][0] === S + '30')(p.L.net.ifs.enp0s3) && nomA(p).join() === S + '30' && lis(p, '/etc/network/interfaces').includes(S + '30') && POSTES.every(K.intranet), sauf: /^Dans le DNS, srv-web /,
    sol(p, v) { root(p, [`sed -i 's/192.168.10.30/192.168.10.${v.a}/' /etc/network/interfaces`, 'systemctl restart networking'], 1); dns(p, () => { W.zone(p.A, 'tssr.lan').r.find(r => r.h.toLowerCase() === 'srv-web' && r.t === 'A').d = S + v.a; }); W.net(p.A).cli.cache = []; },
    te: /intranet|srv-web|192\.168\.10\.|navigateur|curl|nslookup/, cr1: [['La nouvelle adresse', (t, v) => t.includes('10.' + v.a) || new RegExp('\\.' + v.a + '\\b').test(t)], ['Le DNS', t => /dns|nom/.test(t)], ['Comment tu as vérifié', t => /test|verifi|ouvr|ping|page/.test(t)]],
    pourquoi: 'libérer les adresses .25 à .31 pour la téléphonie', fait: v => `SRV-WEB déplacé de ${S}30 à ${S}${v.a}, dans /etc/network/interfaces. Dans le DNS, srv-web corrigé ; l'alias intranet n'a pas bougé.`,
    aide: v => ['Pour la personne qui ouvre intranet.tssr.lan, combien de choses doivent être justes ?', `Deux machines changent. SRV-WEB : son adresse, dans le fichier qui sert au démarrage. SRV-DC1 : l'adresse du nom srv-web. L'alias intranet suit tout seul. Un poste garde un nom en mémoire : vide-la avant de tester.`, `Sur PC-ADMIN : ping ${S}${v.a}, personne ne doit répondre.\nSur SRV-WEB : sudo nano /etc/network/interfaces, mets ${S}${v.a}, puis sudo systemctl restart networking, et ip a.\nSur SRV-DC1, fenêtre DNS, zone tssr.lan : ouvre srv-web et change son adresse.\nSur CLI-W11 : ipconfig /flushdns.\nPour finir : ouvre l'intranet depuis PC-RH et PC-AG1.`],
    piege: 'Changer l\'adresse du serveur et oublier le DNS, ou l\'inverse. Chaque moitié est juste, et plus rien ne marche.', vrai: 'Quelques jours avant, on baisse la durée de vie (TTL) du nom dans le DNS : les postes oublient plus vite l\'ancienne adresse. On cherche aussi qui utilise l\'adresse en dur : un raccourci, un script, une sauvegarde.' },
  { id: 'liaison', t: 'Changer les adresses de la liaison entre les sites', V: [{ a: '10.0.1.1', b: '10.0.1.2', r: '10.0.1.0' }, { a: '10.0.0.5', b: '10.0.0.6', r: '10.0.0.4', h: 1 }, { a: '10.20.0.1', b: '10.20.0.2', r: '10.20.0.0', h: 1 }], doc: [2], imp: [1, 2], att: /^(intranet|internet|imprimante):(jbernard|tleroy)$/, cop: ['R-SIEGE', 'R-AGENCE'], cr: { 1: MIDI, 3: 'Jeudi soir, l\'agence fait son inventaire. A-t-elle besoin du siège ?', 4: WEEKEND }, k: ['routage', 'ip', 'tickets'],
    note: 'Jeudi, l\'agence fait son inventaire sur l\'intranet jusqu\'à 21 h.',
    dem: v => `Bonjour,\nUn prestataire va relier ses appareils à notre réseau, et il utilise déjà 10.0.0.0/30, comme notre liaison entre le siège et l'agence. Peux-tu passer la liaison en ${v.r}/30 : ${v.a} côté siège, ${v.b} côté agence ?\nPrépare le changement et envoie-le-moi : je relis avant.\nAlice Morel, administratrice systèmes`,
    imprevu: { h: 10, fin: 60, x: 'Thomas écrit : « Je reviens à l\'agence dans 50 minutes, un client attend son devis ce soir. Il me faudra l\'intranet et Internet. »' },
    E: ['Copier R-SIEGE et R-AGENCE', 'Noter les adresses et les routes actuelles', 'Changer R-AGENCE : adresse et route', 'Changer R-SIEGE : adresse et route', 'Tester dans les deux sens', 'Enregistrer les deux configurations', 'Corriger la documentation'],
    av: [[0, 2, 'Si le premier réglage se passe mal, à quoi reviens-tu ?'], [1, 2, 'Une fois changé, comment sauras-tu ce qu\'il y avait avant ?'], [2, 3, 'En vrai, tu règles R-AGENCE depuis le siège, à travers la liaison. Si tu changes ton bout d\'abord, comment l\'atteins-tu ensuite ?'], [3, 4, 'Que prouve ton test, si un seul bout est changé ?'], [4, 5, 'Tant que rien n\'est enregistré, un redémarrage ramène l\'ancienne configuration. À quel moment peux-tu te passer de ce filet ?'], [4, 6, 'La documentation dit ce qui marche. Le sais-tu déjà, à ce moment-là ?']],
    ok(p, v) { const M = '/255.255.255.252', L = (n, ok) => ({ n, ok }), vx = d => p.N.devs[d].routes.some(r => r.nh != null && ['10.0.0.1', '10.0.0.2'].includes(C.n2ip(r.nh))); return [L(`R-SIEGE a ${v.a} sur S0/0/0, masque 255.255.255.252`, ifs(p, 'R-SIEGE', 'Serial0/0/0') === v.a + M), L(`R-AGENCE a ${v.b} sur S0/0/0, masque 255.255.255.252`, ifs(p, 'R-AGENCE', 'Serial0/0/0') === v.b + M), L('Aucune route ne passe par les anciennes adresses', !vx('R-SIEGE') && !vx('R-AGENCE')), L('L\'agence ouvre l\'intranet et Internet', ['jbernard', 'tleroy'].every(w => K.intranet(w) && K.internet(w))), L('Le siège joint l\'agence', Pont.va('PC-ADMIN', '192.168.20.21').ok), L('Les deux configurations sont enregistrées', enreg(p, ['R-SIEGE', 'R-AGENCE']))]; },
    vieux: p => ifs(p, 'R-SIEGE', 'Serial0/0/0').startsWith('10.0.0.1/') && ifs(p, 'R-AGENCE', 'Serial0/0/0').startsWith('10.0.0.2/') && ['jbernard', 'tleroy'].every(w => K.intranet(w) && K.internet(w)),
    sol(p, v) { sw(p, 'R-AGENCE', ['interface s0/0/0', `ip address ${v.b} 255.255.255.252`, 'exit', 'no ip route 0.0.0.0 0.0.0.0 10.0.0.1', `ip route 0.0.0.0 0.0.0.0 ${v.a}`]); sw(p, 'R-SIEGE', ['interface s0/0/0', `ip address ${v.a} 255.255.255.252`, 'exit', 'no ip route 192.168.20.0 255.255.255.0 10.0.0.2', `ip route 192.168.20.0 255.255.255.0 ${v.b}`]); },
    te: /ping|tracert|traceroute|navigateur|intranet|show ip|sh ip|test vers/, cr1: [['Les nouvelles adresses', (t, v) => t.includes(v.a) || t.includes(v.b) || t.includes(v.r)], ['Les routes', t => /route/.test(t)], ['Comment tu as vérifié', t => /test|verifi|ouvr|ping|page/.test(t)]],
    pourquoi: 'laisser 10.0.0.0/30 au prestataire', fait: v => `Liaison passée en ${v.r}/30 : ${v.a} sur R-SIEGE, ${v.b} sur R-AGENCE. Route vers 192.168.20.0/24 et route par défaut de l'agence corrigées. Configurations enregistrées.`,
    aide: v => ['Une adresse change à chaque bout. Quelles autres lignes parlaient de l\'ancienne ?', 'Sur chaque routeur, deux choses : l\'adresse de S0/0/0, et la route qui passait par l\'autre bout. Une route garde l\'ancienne adresse tant que tu ne l\'as pas retirée avec « no ip route ». Commence par R-AGENCE.', `Sur R-AGENCE, après enable et configure terminal :\ninterface s0/0/0\nip address ${v.b} 255.255.255.252\nexit\nno ip route 0.0.0.0 0.0.0.0 10.0.0.1\nip route 0.0.0.0 0.0.0.0 ${v.a}\n\nSur R-SIEGE :\ninterface s0/0/0\nip address ${v.a} 255.255.255.252\nexit\nno ip route 192.168.20.0 255.255.255.0 10.0.0.2\nip route 192.168.20.0 255.255.255.0 ${v.b}\n\nTeste depuis PC-AG1 et PC-ADMIN, puis copy running-config startup-config sur les deux.`],
    piege: 'Changer les adresses et laisser les routes. La liaison s\'allume, les deux routeurs se répondent, et l\'agence n\'a toujours rien.', vrai: 'Tu ne serais pas devant R-AGENCE. Avant de toucher un routeur lointain, on programme son redémarrage avec « reload in 15 » : si tu perds la main, il revient seul à sa configuration enregistrée. Si tout va bien, « reload cancel ». Ce simulateur ne le joue pas.' },
  { id: 'parefeu', t: 'Fermer ce qui ne sert pas sur le serveur web', V: [{ ssh: 'poste', ping: 'tous' }, { ssh: 'siege', ping: 'siege', h: 1 }, { ssh: 'poste', ping: 'siege', h: 1 }], doc: [5], imp: [0, 1], att: /^intranet:/, cop: ['SRV-WEB'], cr: { 0: SAUVE, 1: MIDI, 3: 'Jeudi à 18 h 30, Nadia montre l\'intranet aux nouveaux. Que verront-ils ?', 4: WEEKEND }, k: ['parefeu', 'lxservices', 'tickets'],
    note: 'Jeudi à 18 h 30, Nadia Roux montre l\'intranet aux nouveaux arrivés.',
    dem: v => `Bonjour,\nSRV-WEB répond aujourd'hui à tout le monde, sur tous ses ports. Je voudrais qu'il n'accepte plus que le nécessaire :\n- la page de l'intranet (port 80) pour le siège et l'agence ;\n- SSH (port 22) ${v.ssh === 'poste' ? `depuis ton poste, ${S}20, et personne d'autre` : `depuis le siège, ${S}0/24, et pas l'agence`} ;\n- le ping ${v.ping === 'tous' ? 'depuis le siège et l\'agence' : 'depuis le siège seulement'}.\nTout le reste est jeté. Lui doit pouvoir continuer à sortir. Et ça doit tenir après un redémarrage.\nPrépare le changement et envoie-le-moi : je relis avant.\nAlice Morel, administratrice systèmes`,
    imprevu: { h: 10, fin: 60, x: 'Nadia écrit : « Une équipe part de nuit sur un chantier. Il lui faut le planning de l\'intranet dans 50 minutes. »' },
    E: ['Copier SRV-WEB', 'Lister qui doit entrer, et sur quel port', 'Écrire les règles dans /etc/nftables.conf', 'Contrôler le fichier sans l\'appliquer', 'Appliquer les règles', 'Tester ce qui doit passer et ce qui doit être bloqué', 'Prévoir le pare-feu au démarrage, puis corriger la documentation'],
    av: [[0, 2, 'Si le premier réglage se passe mal, à quoi reviens-tu ?'], [1, 2, 'Comment écris-tu une règle, si tu ne sais pas encore qui doit entrer ?'], [2, 3, 'Que contrôles-tu, si le fichier n\'est pas écrit ?'], [3, 4, 'Une faute de frappe dans le fichier : tu préfères la voir avant ou après l\'avoir appliqué ?'], [4, 5, 'Que prouve ton test, si les règles ne sont pas en place ?'], [5, 6, 'Des règles jamais essayées, qui reviennent à chaque démarrage : est-ce prudent ?']],
    ok(p, v) { const L = filtre(p, v); return [...L, { n: 'Les mêmes règles reviennent après un redémarrage', ok: L.every(x => x.ok) && relance(p, q => filtre(q, v).every(x => x.ok)) }]; }, vieux: p => entre(port('PC-AG1', S + '30', 22)) && entre(port('PC-RH', S + '30', 8080)) && POSTES.every(K.intranet) && relance(p, () => entre(port('PC-AG1', S + '30', 22))),
    sol(p, v) { X.installe(p.L, NFT, regles(v)); root(p, ['systemctl enable --now nftables', 'systemctl restart nftables'], 1); },
    te: /nft|ssh|curl|navigateur|intranet|ping|port|\bss\b|tnc|telnet|test vers/, cr1: [['Ce qui entre encore', t => /80|22|ssh|page|intranet|ping/.test(t)], ['Que le reste est bloqué', t => /reste|bloqu|jet|drop|ferm|refus/.test(t)], ['Comment tu as vérifié', t => /test|verifi|essay|ouvr/.test(t)]],
    pourquoi: 'réduire ce qu\'un attaquant peut atteindre', fait: v => `Pare-feu nftables en place sur SRV-WEB : port 80 pour le siège et l'agence, SSH depuis ${v.ssh === 'poste' ? 'PC-ADMIN' : 'le siège'}, ping ${v.ping === 'tous' ? 'pour les deux sites' : 'pour le siège'}, le reste jeté. Prévu au démarrage.`,
    aide: v => ['Tu fermes tout, puis tu ouvres. Par quoi le serveur reçoit-il les réponses à ses propres questions ?', 'La chaîne input a « policy drop » : tout est jeté, sauf ce que tu autorises. Il faut cinq lignes : la boucle locale (lo), les réponses déjà attendues (established, related), la page, SSH et le ping. Contrôle le fichier avec « nft -c -f » avant de l\'appliquer.', `sudo nano ${NFT}, et dans la chaîne input :\n${regles(v).split('\n').slice(5, 11).map(x => x.trim()).join('\n')}\n\nsudo nft -c -f ${NFT} : contrôle le fichier, sans rien changer.\nsudo systemctl enable --now nftables, puis sudo systemctl restart nftables.\nTeste la page depuis PC-RH et PC-AG1, puis un port qui doit être fermé.`],
    piege: 'Oublier « ct state established,related accept ». Les visiteurs entrent, mais le serveur ne reçoit plus les réponses à ses propres questions : plus de mises à jour, plus de noms.', vrai: 'On garde une session ouverte pendant qu\'on applique les règles, et on prévoit un retour automatique (une tâche qui vide le pare-feu au bout de dix minutes, annulée si tout va bien). Le filtrage se fait aussi sur les routeurs : plusieurs barrières valent mieux qu\'une.' }
];
/* Les lignes de documentation proposées à la fin d'un changement */
const LIGNES = ['Machines : adresse de SRV-WEB', 'Machines : adresse de SRV-DC1', 'Réseaux : liaison siège-agence', 'Noms du DNS : srv-web.tssr.lan', 'Noms du DNS : intranet.tssr.lan', 'Règles : qui peut entrer sur SRV-WEB'];

/* ---------- Commencer ---------- */
function neuf(p, g, s, v, seul) { const m = { v1: 1, g, s, v, h: 0, k: -1, hors: { j: [] }, cop: {}, ev: [], inc: [], sc: [], av: PME.sauve(p), am: 0, deb: Date.now(), et: 0, rep: {}, d: {} }; if (seul) m.seul = 1; m.L0 = X.sauve(p.L); return m; }
const tire = (F, n, r) => { const nb = Array.from({ length: n }, (x, i) => F.filter(f => f === i).length), m = Math.min(...nb), L = nb.map((x, i) => i).filter(i => nb[i] === m); return L[Math.floor(r * L.length)]; };
const melange = (n, r) => { const L = Array.from({ length: n }, (x, i) => i); for (let i = n - 1; i > 0; i--) { r = (r * 9301 + .49297) % 1; const j = Math.floor(r * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } if (L.every((x, i) => x === i)) L.reverse(); return L; };
const ch = m => CH[m.s], val = m => CH[m.s].V[m.v];
function changement(p, s, v, seul, r) { const m = neuf(p, 'changement', s, v, seul); m.im = []; m.cr = null; m.or = melange(CH[s].E.length, r == null ? Math.random() : r); m.doc = []; suis(p, null); return m; }

/* ---------- Préparer : Alice relit ---------- */
function defauts(m) {
  const s = ch(m), D = [], pos = i => m.or.indexOf(i), im = m.im.slice().sort().join();
  if (im !== s.imp.slice().sort().join()) D.push(['Qui sera coupé', m.im.some(i => !s.imp.includes(i)) ? 'Tu annonces une coupure à des gens qui ne sentiront rien. Reprends le chemin de chaque service.' : 'Tu oublies du monde. Qui passe par ce que tu vas toucher ?']);
  if (m.cr == null || s.cr[m.cr]) D.push(['Le créneau', m.cr == null ? 'Tu n\'as pas choisi de créneau.' : s.cr[m.cr]]);
  const x = s.av.find(([a, b]) => pos(a) > pos(b)); if (x) D.push(['L\'ordre des étapes', x[2]]);
  const non = (L, t) => points(L, t, m.d).filter(y => !y.ok).map(y => bas(y.n)), a = non(annonce(m), m.rep.an), b = non(RETOUR, m.rep.ra); if (a.length) D.push(['L\'annonce', `Il manque : ${liste(a)}.`]); if (b.length) D.push(['Le retour en arrière', `Il manque : ${liste(b)}.`]);
  return D;
}
const annonce = m => ANNONCE(m.s === 1 ? /agence|liaison/ : /intranet/);
function soumet(p, m) {
  const D = defauts(m); if (!m.ref) m.ref = D.map(x => x[0]); m.al = D; if (D.length) return false;
  m.et = 1; m.h = CRENEAUX[m.cr][1]; m.h0 = m.h; m.fin = m.h + FENETRE; dit(m, `${CRENEAUX[m.cr][0].split(',')[0]} : l'intervention commence.`); suis(p, m); return true;
}

/* ---------- L'horloge ---------- */
const cible = m => m.hors, mach = z => z.split(' : ')[0];
function suis(p, m) {
  Journal.ecoute = !m || m.et !== 1 && m.g === 'changement' || m.et === 2 ? null : { note(x) { m.h += COUT[x.k] || 0; }, change(z) {
    m.der = z; if (m.g !== 'changement') return; for (const y of z) { const id = mach(y); if (!ch(m).cop.includes(id) || m.cop[id] || m.sc.includes(id)) continue; if (y === 'SRV-WEB : fichiers' && !Matin.nus(p, m).nu) continue; m.sc.push(id); } } };
  if (m) Journal.cale(p, m.hors);
}
const marche = L => !L.length;
/* Après chaque geste. Rend les nouvelles à annoncer. */
function regarde(p, m) {
  const N = []; if (m.g === 'incident') return veille(p, m, N); if (m.et !== 1) return N; const s = ch(m), L = Matin.casse(p), i = val(m).h && s.imprevu;
  if (i && !m.imp && m.h >= m.h0 + i.h) { m.imp = 1; m.fin = m.h0 + i.fin; N.push(dit(m, i.x, 'appel')); }
  const hors = L.filter(c => !s.att.test(c)), neuf = hors.filter(c => !m.inc.some(x => x.cles.includes(c))); m.inc.forEach(x => { if (x.fin == null && !x.cles.some(c => L.includes(c))) x.fin = m.h; });
  if (neuf.length) { m.inc.push({ h: m.h, cles: neuf, z: m.der || [] }); N.push(dit(m, 'Ton changement coupe aussi autre chose que prévu. Regarde ce que tu viens de toucher.', 'appel')); }
  if (m.tenu == null && m.h >= m.fin) { m.tenu = L.length ? 0 : 1; N.push(dit(m, L.length ? 'Fin de la fenêtre : le service est toujours coupé.' : 'Fin de la fenêtre : tout marche.', L.length ? 'appel' : 'ok')); }
  else if (!m.dec && m.h >= m.h0 + DECIDE && m.h < m.fin && L.length) { m.dec = 1; N.push(dit(m, 'Une heure est passée et le service est coupé. C\'est le moment de décider : finir vite, ou revenir en arrière.', 'appel')); }
  return N;
}

/* ---------- Finir l'intervention ---------- */
function bilanNet(p, m) {
  const s = ch(m), v = val(m), L = s.ok(p, v), e = K.sante(p); if (L.every(x => x.ok)) { const r = e.reste.filter(x => !s.sauf || !s.sauf.test(x)); return e.grave.length ? { ok: 0, L, grave: e.grave } : { ok: 1, re: 'fait', L, reste: r }; }
  if (s.vieux(p) && !e.grave.length) return { ok: 1, re: 'retour', L, reste: e.reste }; return { ok: 0, L, grave: e.grave };
}
const essaie = (p, m) => { Journal.suit(p, m.hors); m.h += COUT.t + 1; Journal.note(m.hors, { k: 't', o: 'les postes', c: 'essai du résultat attendu' }); m.ctl = { h: m.h, L: ch(m).ok(p, val(m)) }; return m.ctl; };
function arrete(p, m) { Journal.suit(p, m.hors); const b = bilanNet(p, m); if (!b.ok) return b; m.re = b.re; m.reste = b.reste; m.L = b.L; if (m.tenu == null) m.tenu = 1; m.h1 = m.h; dit(m, b.re === 'fait' ? 'Intervention terminée : le changement est en place.' : 'Retour en arrière réussi : le changement est reporté.', 'ok'); m.et = 2; suis(p, null); return b; }
const finPts = m => FINI, crPts = m => m.g === 'incident' ? null : [...(m.re === 'fait' ? ch(m).cr1.map(([n, f]) => [n, t => f(t, val(m))]) : [['Ce qui a bloqué', t => /pas|bloqu|temps|erreur|echou|marchait/.test(t)], ['Le retour en arrière', t => /arrier|remis|ancien|restaur|copi/.test(t)], ['Comment tu as vérifié', t => /test|verifi|ouvr|ping|page/.test(t)]]), ['Comment revenir en arrière, ou la suite', t => /arrier|copi|remet|ancien|report|reprog|nouvelle date|prochain/.test(t)]];

/* Ouvrir une fenêtre n'est pas un test */
const vraiTest = e => e.k === 't' && !/^fenêtre /.test(e.c);
function note(p, m) {
  if (m.g === 'incident') return noteInc(p, m); const s = ch(m), v = val(m), J = m.hors.j, L = [], add = (n, mx, q, x) => L.push({ n, m: mx, p: Math.max(0, Math.min(mx, demi(q))), x });
  add('Préparer', 5, 5 - m.ref.length, m.ref.length ? `À ta première demande, Alice a trouvé à redire sur : ${liste(m.ref.map(bas))}.` : 'Alice a accepté ton plan du premier coup.');
  const c = s.cop.filter(x => !m.sc.includes(x)); add('Pouvoir revenir en arrière', 2, 2 * c.length / s.cop.length, m.sc.length ? `Changé sans copie avant : ${liste(m.sc)}.` : 'Tu avais une copie de chaque machine avant de la changer.');
  add('Résultat', 4, m.re === 'fait' ? m.reste.length ? 3 : 4 : 3, m.re === 'fait' ? m.reste.length ? `Le changement est en place, mais il reste : ${m.reste.join(' ')}` : 'Le changement est en place, et rien d\'autre n\'a bougé.' : 'Tu as ramené l\'entreprise à son état d\'avant. Un retour en arrière réussi n\'est pas un échec, mais le changement reste à faire.');
  const tard = m.h1 - m.fin; add('Tenir la fenêtre', 2, !m.tenu ? 0 : tard > 0 ? 1 : 2, !m.tenu ? `À ${heure(m.fin)}, le service était encore coupé.` : tard > 0 ? `Le service marchait à temps, mais tu as fini ${duree(tard)} après la fenêtre.` : `Fini à ${heure(m.h1)}, avant la limite de ${heure(m.fin)}.`);
  add('Ne rien casser d\'autre', 1, m.inc.length ? 0 : 1, m.inc.length ? `Coupé sans que ce soit prévu, à ${heure(m.inc[0].h)}${m.inc[0].z.length ? `, après un changement sur : ${m.inc[0].z.slice(0, 2).join(', ')}` : ''}.` : 'Seul ce que tu avais annoncé a été coupé.');
  const dm = J.map(e => e.k).lastIndexOf('m'), T = J.slice(dm + 1).filter(e => e.k === 't' && (e.o === 'les postes' || s.te.test(`${e.o} ${e.c}`.toLowerCase()))), av = J.slice(0, Math.max(0, J.findIndex(e => e.k === 'm'))).some(vraiTest); add('Vérifier', 2, (T.length ? 1 : 0) + (av ? 1 : 0), `${T.length ? 'Tu as testé après ton dernier changement.' : 'Tu n\'as rien testé après ton dernier changement.'} ${av ? 'Et tu avais regardé l\'état de départ avant de toucher.' : 'Avant de toucher, tu n\'as pas regardé l\'état de départ : si un test échoue ensuite, tu ne sais pas si c\'est toi.'}`);
  const D = m.re === 'fait' ? s.doc : [], bon = m.doc.slice().sort().join() === D.slice().sort().join(); add('Documentation', 1, bon ? 1 : 0, bon ? D.length ? 'Tu as corrigé les bonnes lignes.' : 'Rien à corriger : le changement est reporté.' : D.length ? `Les lignes à corriger : ${liste(D.map(i => LIGNES[i]))}.` : 'Rien n\'a changé : la documentation restait juste.');
  const P = [...points(FINI, m.rep.fi, m.d), ...points(crPts(m), m.rep.c, m.d)], non = P.filter(x => !x.ok); add('Message et compte rendu', 3, non.length ? Math.min(2.5, 3 * (P.length - non.length) / P.length) : 3, non.length ? `Pas trouvé : ${liste(non.map(x => bas(x.n)))}.` : 'Tous les points attendus y sont.');
  return { L, n: L.reduce((a, x) => a + x.p, 0) };
}

/* =====================================================================
   L'incident grave : rétablir d'abord, prévenir à heure fixe, comprendre ensuite.
   ===================================================================== */
const PROMIS = 15, RYTHME = 30, CABLE = ['SW-SIEGE', 'FastEthernet0/20', 'SW-ETAGE', 'FastEthernet0/20'];
const IN = [
  { id: 'boucle', k: ['diag', 'vlan', 'tickets'], z: /^(SW-(SIEGE|ETAGE) : configuration|Câble SW-ETAGE et SW-SIEGE)/, te: /^sw-|spanning|trunk|cdp|vlan|mac/, mots: t => /boucle|cable|spanning|tempete/.test(t),
    pose(p) { for (const d of ['SW-SIEGE', 'SW-ETAGE']) sw(p, d, ['interface f0/20', 'switchport mode trunk', 'switchport trunk allowed vlan 10,66', 'exit', 'no spanning-tree vlan 10']); p.N.links.push([...CABLE]); },
    sol(p) { p.N.links = p.N.links.filter(l => l[1] !== CABLE[1] || l[3] !== CABLE[3]); for (const d of ['SW-SIEGE', 'SW-ETAGE']) sw(p, d, ['spanning-tree vlan 10']); },
    propre: p => ['SW-SIEGE', 'SW-ETAGE'].some(d => (p.N.devs[d].stp.no || []).length) ? ['Le spanning-tree est toujours coupé pour le VLAN 10. Au prochain câble de trop, tout le siège retombe.'] : [],
    cause: 'Un second câble avait été ajouté entre SW-SIEGE et SW-ETAGE, et le spanning-tree, la protection contre les boucles, était coupé pour le VLAN 10. Les messages tournaient sans fin entre les deux switchs et saturaient tout le siège.', fait: 'Câble en trop débranché, spanning-tree remis en route sur les deux switchs.', piste: 'Hier à 17 h 40, un second câble a été posé entre les deux switchs. Cherche une boucle.',
    com: 'Sur SW-SIEGE, après enable : show spanning-tree vlan 10 dit que la protection est coupée. Débranche le second câble sur le plan (il va de Fa0/20 à Fa0/20), et tout repart. Ensuite, remets la protection sur les deux switchs : configure terminal, spanning-tree vlan 10, end, copy running-config startup-config.' },
  { id: 'routeur', k: ['diag', 'routage', 'intervlan', 'tickets'], z: /^R-SIEGE : configuration/, te: /^r-siege|192\.168\.10\.254|tracert|traceroute|ipconfig/, mots: t => /r-?siege|routeur|encapsulation|vlan|sous-interface|passerelle/.test(t),
    pose(p) { sw(p, 'R-SIEGE', ['interface g0/0.10', 'encapsulation dot1Q 11', `ip address ${S}254 255.255.255.0`]); }, sol(p) { sw(p, 'R-SIEGE', ['interface g0/0.10', 'encapsulation dot1Q 10', `ip address ${S}254 255.255.255.0`]); }, propre: () => [],
    cause: 'Sur R-SIEGE, la sous-interface Gi0/0.10 portait le VLAN 11 au lieu du VLAN 10. Le siège n\'avait plus de passerelle : ni Internet, ni agence.', fait: 'VLAN 10 remis sur Gi0/0.10, configuration enregistrée.', piste: 'Hier à 18 h 10, la configuration de R-SIEGE a été nettoyée. Regarde si le siège a encore sa passerelle.',
    com: `Le siège se parle, mais personne ne joint sa passerelle, ${S}254. Sur R-SIEGE, après enable : show running-config montre « encapsulation dot1Q 11 » sous GigabitEthernet0/0.10. Corrige : configure terminal, interface g0/0.10, encapsulation dot1Q 10, ip address ${S}254 255.255.255.0, end, copy running-config startup-config.` },
  { id: 'noms', k: ['diag', 'dns', 'tickets'], z: /^SRV-DC1 : (services|DNS)/, te: /nslookup|resolve-dns|srv-dc1|\bdig |get-service/, mots: t => /dns|service|nom/.test(t),
    pose(p) { WsEx.services.regle(p.A, 'DNS', { r: 0, m: 'Disabled' }); W.net(p.A).cli.cache = []; }, sol(p) { WsEx.services.regle(p.A, 'DNS', { r: 1, m: 'Automatic' }); W.net(p.A).cli.cache = []; },
    propre: p => WsEx.services.lu(p.A, 'DNS').m !== 'Automatic' ? ['Le service DNS ne repartira pas tout seul si SRV-DC1 redémarre (type de démarrage : Automatique).'] : [],
    cause: 'Sur SRV-DC1, le service DNS avait été désactivé. Aucun nom n\'était plus trouvé, au siège comme à l\'agence : ni l\'intranet, ni Internet, ni l\'imprimante.', fait: 'Service DNS remis en démarrage automatique et relancé.', piste: 'Hier à 18 h 40, les services de SRV-DC1 ont été revus. Regarde lequel manque.',
    com: 'Un ping vers une adresse répond, mais plus aucun nom n\'est trouvé. Sur SRV-DC1 : Get-Service DNS le montre arrêté. Set-Service DNS -StartupType Automatic, puis Start-Service DNS. Sur CLI-W11 : ipconfig /flushdns.' }
];
const VEILLE = [['17 h 40', 'SW-SIEGE et SW-ETAGE : second câble posé par le prestataire, « pour aller plus vite ».'], ['18 h 10', 'R-SIEGE : configuration nettoyée.'], ['18 h 40', 'SRV-DC1 : liste des services revue, les inutiles arrêtés.']];
const COM = { deb: { t: 'Premier message à tout le monde', pts: [['Ce qui ne marche pas', t => /internet|intranet|reseau|coup|panne|marche|acces/.test(t)], ['Que tu t\'en occupes', t => /cherch|occup|travaill|cours|equipe|regard|intervien/.test(t)], ['L\'heure du prochain message', t => /\d+ ?h|\d+ ?min|demi-heure|minutes/.test(t)]] }, point: { t: 'Où en est-on ?', pts: [['Où tu en es', t => /cherch|trouv|cours|repar|test|avanc|encore|toujours|cause/.test(t)], ['L\'heure du prochain message', t => /\d+ ?h|\d+ ?min|demi-heure|minutes/.test(t)]] }, fin: { t: 'C\'est fini', pts: [['Ça remarche', t => /march|fonctionn|retabli|repar|fini|termin/.test(t)], ['Quoi faire en cas de problème', t => /preven|appel|contact|signal|dites|ecriv|redemarr/.test(t)]] } };
const BIL = m => [['La cause', IN[m.s].mots, 'c'], ['Ce qui a permis de rétablir', t => /remis|debranch|relanc|corrig|copi|restaur|redemarr|activ|repar/.test(t), 'c'], ['Une action pour que ça n\'arrive plus', t => /copi|test|valid|relire|relect|document|supervis|surveill|alerte|creneau|procedure|prepar|note|control|verifi/.test(t), 'a'], ['Des faits, sans accuser quelqu\'un', t => t.trim().length > 10 && !/faute (de|du)|coupable|incompet|negligen|a cause du prestataire|nul\b|responsable de la panne/.test(t), 'a']];
function incident(p, s, seul) {
  const m = neuf(p, 'incident', s, 0, seul); Object.assign(m, { et: 1, h: 65, h0: 65, i: null, u: null, com: [], rel: 0 }); const L = {}; for (const id of Object.keys(Matin.COPIES)) Matin.copie(p, { cop: L, h: 0, ev: [], hors: { j: [] }, k: -1 }, id); for (const id in L) L[id].j = 'hier midi'; m.cop = L;
  IN[s].pose(p); m.base = Matin.casse(p); dit(m, `Les appels arrivent tous ensemble. ${appels(m.base)}`); suis(p, m); return m;
}
function appels(B) { const q = (w, k) => B.includes(`${k}:${w}`), f = w => q(w, 'intranet') && q(w, 'internet') ? 'plus rien, ni l\'intranet ni Internet' : q(w, 'intranet') ? 'plus d\'intranet' : q(w, 'internet') ? 'plus d\'Internet' : 'tout marche', g = {}; for (const w of POSTES) (g[f(w)] = g[f(w)] || []).push(K.prenom(w)); return Object.entries(g).map(([x, n]) => `${liste(n)} : ${x}.`).join(' '); }
const du = m => !m.com.length ? m.h0 + PROMIS : m.com[m.com.length - 1].h + RYTHME;
function veille(p, m, N) {
  if (m.et === 2) return N; const L = Matin.casse(p), cassé = L.filter(c => !m.base.includes(c) && !m.inc.some(i => i.cles.includes(c)));
  if (cassé.length) { m.inc.push({ h: m.h, cles: cassé, z: m.der || [] }); N.push(dit(m, 'Un appel de plus : quelque chose qui marchait encore vient de s\'arrêter. Regarde ce que tu viens de changer.', 'appel')); }
  if (marche(L)) { if (m.re == null) { m.re = m.h; N.push(dit(m, 'Tout le monde peut de nouveau travailler.', 'ok')); } } else if (m.re != null) { m.re = null; N.push(dit(m, 'C\'est de nouveau coupé.', 'appel')); }
  if (m.re == null && m.h > du(m) && m.rd !== du(m)) { m.rd = du(m); m.rel++; m.h += COUT.appel; N.push(dit(m, m.com.length ? 'La direction appelle : « On n\'a plus de nouvelles. Où en est-on ? »' : 'La direction appelle : « Tout est arrêté, et personne ne nous dit rien ! »', 'appel')); }
  return N;
}
function envoie(p, m, x) { Journal.suit(p, m.hors); const k = m.re != null ? 'fin' : m.com.length ? 'point' : 'deb', P = points(COM[k].pts, x, null), e = { h: m.h, k, x: String(x).trim(), ok: P.every(y => y.ok) ? 1 : 0, non: P.filter(y => !y.ok).map(y => bas(y.n)), t: m.h <= du(m) ? 1 : 0 }; m.com.push(e); m.h += 3; dit(m, `Message envoyé à tout le monde${k === 'fin' ? ' : c\'est fini' : ''}.`); return e; }
function clot(p, m) { Journal.suit(p, m.hors); const e = K.sante(p); if (e.grave.length) return { ok: 0, grave: e.grave }; if (!m.com.some(c => c.k === 'fin')) return { ok: 0, grave: ['Tu n\'as pas encore dit aux gens que c\'est fini.'] }; if (m.re == null) m.re = m.h; m.reste = [...IN[m.s].propre(p), ...e.reste]; m.h1 = m.h; m.et = 2; suis(p, null); dit(m, 'Incident terminé. Il reste à écrire le bilan.', 'ok'); return { ok: 1 }; }
function noteInc(p, m) {
  const c = IN[m.s], J = m.hors.j, L = [], add = (n, mx, q, x) => L.push({ n, m: mx, p: Math.max(0, Math.min(mx, demi(q))), x }), t = m.re - m.h0;
  add('Mesurer la gravité', 2, (m.i === 2 ? 1 : 0) + (m.u === 2 ? 1 : 0), m.i === 2 && m.u === 2 ? 'Un site entier arrêté, sans solution de rechange : P1, tout de suite.' : `C'était un P1 : impact « ${Matin.IMPACT[2][0]} », urgence « ${Matin.URGENCE[2][0]} ».`);
  const d = m.com[0], mal = m.com.filter(x => !x.ok); add('Prévenir', 5, (d && d.t && d.k === 'deb' ? 2 : d && d.k === 'deb' ? 1 : 0) + Math.max(0, 2 - m.rel) + (mal.length ? 0 : 1), `${d && d.k === 'deb' ? `Premier message à ${heure(d.h)}, ${d.t ? 'à temps' : `alors qu'il était attendu avant ${heure(m.h0 + PROMIS)}`}.` : 'Les gens n\'ont rien su avant que ce soit réparé.'} ${m.rel ? `La direction a dû appeler ${m.rel} fois.` : 'Personne n\'a eu à te relancer.'}${mal.length ? ` Un message n'avait pas : ${liste(mal[0].non)}.` : ''}`);
  add('Rétablir vite', 5, t <= 45 ? 5 : t <= 75 ? 4 : t <= 120 ? 3 : 2, `Tout remarchait à ${heure(m.re)}, après ${duree(t)}.`);
  const i = J.findIndex(e => e.k === 'm'), A = J.slice(0, i < 0 ? J.length : i).filter(vraiTest), u = A.some(e => c.te.test(`${e.o} ${e.c}`.toLowerCase())); add('Tester avant de changer', 2, u ? A.length > 1 ? 2 : 1.5 : A.length ? 1 : 0, u ? `${A.length} test${A.length > 1 ? 's' : ''} avant ton premier changement, dont un qui touche la vraie panne.` : A.length ? 'Tes tests d\'avant ne regardaient pas du bon côté.' : 'Tu as changé quelque chose avant d\'avoir rien testé.');
  const h = [...new Set(J.filter(e => e.k === 'm').flatMap(e => e.z).filter(z => !c.z.test(z)))]; add('Ne pas aggraver', 2, 2 - (m.inc.length ? 1 : 0) - (h.length || m.reste.length ? 1 : 0), m.inc.length ? 'Un de tes changements a coupé ce qui marchait encore.' : m.reste.length ? `Il reste : ${m.reste.join(' ')}` : h.length ? `Changé sans rapport avec la panne : ${liste(h.slice(0, 3))}.` : 'Tu n\'as touché qu\'à ce qui était en cause, et tout est propre.');
  const P = bilP(m), non = P.filter(x => !x.ok); add('Bilan de l\'incident', 4, 4 - non.length, non.length ? `Pas trouvé : ${liste(non.map(x => bas(x.n)))}.` : 'Tous les points attendus y sont.');
  return { L, n: L.reduce((a, x) => a + x.p, 0) };
}
const bilP = m => BIL(m).map(([n, f, k]) => points([[n, f]], n.startsWith('Des faits') ? `${m.rep.c} ${m.rep.a}` : m.rep[k], m.d)[0]);
const aideInc = m => [m.re != null ? 'Que veulent savoir les gens, maintenant que ça remarche ?' : 'Hier soir, tout marchait. Qu\'est-ce qui a changé depuis ?', 'Trois gestes, dans l\'ordre. 1 : dis à tout le monde que tu t\'en occupes, et à quelle heure tu redonnes des nouvelles. 2 : regarde qui est touché, puis l\'historique, et teste la piste qui explique tout. 3 : remets comme avant. Tu comprendras le reste après.', IN[m.s].piste + '\n' + IN[m.s].com];
const aidePrep = m => ['Qui passe par ce que tu vas toucher, et à quelle heure n\'en a-t-il pas besoin ?', 'Suis le chemin de chaque service : s\'il passe par ta machine, il sera coupé. Puis lis l\'agenda ligne par ligne et raye les créneaux gênants. Pour l\'ordre : ce qui protège d\'abord, ce qui change ensuite, ce qui prouve après, et la documentation à la fin.', `Seront coupés : ${liste(ch(m).imp.map(i => bas(SERVICES[i])))}.\nCréneau : ${CRENEAUX.map((c, i) => i).filter(i => !ch(m).cr[i]).map(i => bas(CRENEAUX[i][0])).join(' ou ')}.\nOrdre : ${ch(m).E.map((x, i) => `${i + 1}. ${x}`).join(' ; ')}.\nAnnonce : quand, ce qui sera coupé, combien de temps.\nRetour en arrière : je remets mes copies si ça ne marche pas après une heure, et je préviens Alice.`];

/* ---------- Apprendre ---------- */
const FICHE = {
  changement: { id: 'changement', t: 'Préparer un changement', min: 45, C: CH, but: 'Tu sauras préparer un changement, le mener dans sa fenêtre, et revenir en arrière proprement.', pre: 'les tickets de technicien, et savoir régler un routeur, un DNS ou un serveur Debian.',
    p: ['Un changement prévu casse souvent plus qu\'une panne. Avant de toucher, réponds à cinq questions : qui sera coupé, quand, dans quel ordre, comment revenir en arrière, et qui prévenir.', 'La fenêtre d\'intervention est le temps où tu as le droit de couper. On la choisit quand personne n\'a besoin du service, un jour où quelqu\'un peut t\'aider, et jamais juste avant deux jours sans personne.', 'Le retour en arrière se décide à l\'avance, avec une heure. Sans cette heure, on se dit « encore cinq minutes » jusqu\'au matin.'],
    mots: [['Demande de changement', 'le document qui décrit un changement, ses risques et le retour en arrière. Quelqu\'un d\'autre le relit et l\'accepte.'], ['Fenêtre d\'intervention', 'la période où la coupure est permise.'], ['Retour en arrière (rollback)', 'remettre exactement ce qu\'il y avait avant.'], ['TTL', 'le temps pendant lequel un poste garde un nom en mémoire avant de le redemander au DNS.']],
    sources: [['Gérer les changements (Microsoft)', LEARN + 'system-center/scsm/changes-activities'], ['Modèle de demande de changement (Microsoft)', LEARN + 'entra/global-secure-access/reference-change-request-template'], ['Remplacer une configuration et revenir en arrière (Cisco)', 'https://cisco.com/en/US/docs/ios-xml/ios/config-mgmt/configuration/12-2sx/cm-config-rollback.html']], lu: '29/12/2026',
    retenir: ['Copie, changement, test, documentation : toujours dans cet ordre.', 'Regarde l\'état de départ avant de toucher. Sinon, tu ne sauras pas si c\'est toi qui as cassé.', 'Fixe l\'heure du retour en arrière avant de commencer, et respecte-la.'] },
  incident: { id: 'incident', t: 'Tout est arrêté', min: 40, C: IN, but: 'Tu sauras conduire un incident grave : prévenir, rétablir, puis en tirer une leçon.', pre: 'les tickets de technicien.',
    p: ['Un incident grave arrête un site ou toute l\'entreprise. Le but n\'est pas de comprendre, c\'est de remettre les gens au travail. On cherche la cause en détail après.', 'Pendant ce temps, les gens ont besoin de savoir. Un premier message dans le quart d\'heure, puis un toutes les demi-heures, même pour dire « je cherche encore ». Sinon ils appellent tous, et tu ne travailles plus.', 'Après coup, on écrit un bilan : ce qui s\'est passé, heure par heure, la cause, et ce qu\'on change pour que ça n\'arrive plus. On cherche ce qui a permis l\'erreur, pas un coupable.'],
    mots: [['Incident grave', 'un arrêt qui touche beaucoup de monde et ne peut pas attendre. On laisse tout le reste.'], ['Rétablir', 'remettre le service en marche, même avec une solution provisoire.'], ['Bilan d\'incident (post-mortem)', 'le document écrit après, sans accuser personne.'], ['Boucle réseau', 'deux chemins entre les mêmes switchs, sans protection : les messages tournent sans fin.'], ['Spanning-tree', 'la protection qui coupe un des deux chemins, pour éviter la boucle.']],
    sources: [['Préparer et conduire un incident (Microsoft)', LEARN + 'azure/well-architected/design-guides/incident-management'], ['Stratégie d\'urgence et bilan sans reproche (Microsoft)', LEARN + 'power-platform/well-architected/operational-excellence/emergency-response'], ['Bilan après un incident (Microsoft)', LEARN + 'azure/well-architected/saas/incident-management']], lu: '29/12/2026',
    retenir: ['Rétablir d\'abord, comprendre ensuite.', 'Hier ça marchait : commence par ce qui a changé depuis.', 'Un message court et régulier vaut mieux qu\'une longue explication à la fin.'], piege: 'Se taire « le temps de trouver ». Au bout de vingt minutes, la direction appelle, et tu passes plus de temps à répondre qu\'à réparer.', vrai: 'Une personne répare et une autre répond aux appels : ici, tu fais les deux. Les délais de quinze et trente minutes sont ceux de cette entreprise inventée. Un vrai incident laisse aussi des traces dans la supervision et les journaux des switchs.' }
};
return { CH, IN, AGENDA, CRENEAUX, SERVICES, LIGNES, REGLE, FENETRE, DECIDE, VEILLE, COM, FICHE, RETOUR, FINI, RYTHME, PROMIS, annonce, points, nu, ch, val, tire, changement, soumet, defauts, suis, regarde, essaie, arrete, crPts, note, incident, envoie, clot, du, bilP, aideInc, aidePrep, cible, melange, dit, regles };
})();
/* =====================================================================
   La note d'une intervention, sur 20 : 10 pour la démarche, 10 pour le résultat. Aucun DOM ici.

   Demarche.note(p, t) → { dem: [critères], res: [critères], d: démarche sur 10, r: résultat sur 10, n: total } ; un critère : { n: nom, p: points, m: maximum, x: la raison }
   Niveau technicien (T.niv 2) : cerner et vérifier valent 1 point chacun, et un sixième critère note le choix de passer la main ou non.
   Tout vient du journal (2b-journal.js) et de l'état de l'entreprise. Revenir au début du ticket efface les changements d'avant, sans punition.
   Rend null pour un ticket pris avant la 2.34.0 : il n'a pas de journal.
   ===================================================================== */
const Demarche = (() => {
const K = Tickets, demi = x => Math.round(x * 2) / 2, som = L => L.reduce((a, c) => a + c.p, 0), un = (n, s, p) => `${n} ${n > 1 ? p || s + 's' : s}`, liste = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1] : L[0] || '';
/* o : pendant une matinée (3d-matinee.js), { av: l'entreprise en marche, autres: [les zones normales des autres tickets] } */
function note(p, t, o) {
  if (!t.j || !t.hy) return null; const T = K.get(t.id), c = K.cause(t), J = t.j, deb = J.map(e => e.k).lastIndexOf('r'), tech = T.niv === 2, H = [].concat(c.h), prem = J.findIndex((e, i) => i > deb && (e.k === 'm' || e.k === 'x' && e.r === 'ok')), avant = prem < 0 ? J : J.slice(0, prem), dem = [], res = [];
  const hyp = id => T.hyp.find(h => h.id === id).t, cite = i => `« ${T.questions[i][0]} »`;

  /* 1. cerner avant de toucher */
  const vues = T.cles.filter(i => avant.some(e => e.k === 'q' && e.n === i)), manque = T.cles.filter(i => !vues.includes(i));
  dem.push({ n: 'Cerner avant de toucher', m: tech ? 1 : 2, p: (!manque.length ? 2 : vues.length ? 1 : 0) / (tech ? 2 : 1), x: !manque.length ? 'Tu as posé les questions qui comptent avant de changer quoi que ce soit.' : `Avant ton premier changement, il manquait ${liste(manque.map(cite))}.` });

  /* 2. des hypothèses, puis un verdict. Sans filet, rien ne propose d'hypothèse : on regarde si la démarche est directe (4a-sans-filet.js) */
  if (t.filet) dem.push(Filet.droit(p, t)); else {
  const pos = Object.keys(t.hy), tot = H.find(h => avant.some(e => e.k === 'h' && e.h === h && e.v !== 'retire')), faux = pos.filter(h => t.hy[h] && (t.hy[h] === 'oui') !== H.includes(h)), sans = pos.filter(h => !t.hy[h]), oubli = H.filter(h => !(h in t.hy)), juste = !oubli.length && !faux.length && !sans.length, une = H.length > 1 ? 'Une bonne piste' : 'La bonne piste';
  dem.push({ n: 'Supposer, puis trancher', m: 2, p: (tot ? 1 : 0) + (juste ? 1 : 0), x: !pos.length ? 'Tu n\'as noté aucune hypothèse. Dire ce que tu supposes évite d\'essayer au hasard.' : (tot ? `${une}, « ${hyp(tot)} », était notée avant ton premier changement.` : (y => y ? `${une}, « ${hyp(y)} », n'est arrivée qu'après ton premier changement.` : `${une}, « ${hyp(H[0])} », n'était pas dans ta liste.`)(H.find(h => h in t.hy))) + (H.length > 1 && oubli.length ? ` Il y avait deux pannes : il manque « ${hyp(oubli[oubli.length - 1])} ».` : '') + (juste ? ' Tes verdicts sont justes.' : faux.length ? ` Mauvais verdict pour ${liste(faux.map(h => `« ${hyp(h)} »`))}.` : sans.length ? ` Sans verdict : ${liste(sans.map(h => `« ${hyp(h)} »`))}.` : '') }); }

  /* 3. tester avant de changer */
  const TE = H.map(i => T.hyp.find(h => h.id === i).te), essais = avant.filter(e => e.k === 't'), utiles = essais.filter(e => TE.some(te => te.test(`${e.o} ${e.c}`.toLowerCase())));
  const net = t.filet ? Filet.vu(t, avant) : ''; dem.push({ n: 'Tester avant de changer', m: 2, p: net || essais.length >= 2 && utiles.length ? 2 : essais.length ? 1 : 0, x: net ? net : !essais.length ? 'Aucun test avant ton premier changement : tu as réparé sans preuve.' : utiles.length ? `${un(essais.length, 'test')} avant de changer, dont « ${utiles[0].c} » sur ${utiles[0].o}, qui touche la vraie panne.${essais.length < 2 ? ' Un deuxième, ailleurs, aurait écarté une autre piste.' : ''}` : `${un(essais.length, 'test')} avant de changer, mais aucun ne visait la vraie panne.` });

  /* 4. le risque pris */
  const Z = [...new Set(J.slice(deb + 1).filter(e => e.k === 'm').flatMap(e => e.z))], normal = z => c.z.test(z) || !!o && o.autres.some(a => a.test(z)), hors = Z.filter(z => !normal(z)), laisse = Journal.restes(p, t, o && o.av).filter(z => !normal(z) && (Z.includes(z) || !o && !/^NET1 :/.test(z))), imp = T.prudence ? T.prudence(p, t) : '';
  dem.push({ n: 'Risque pris', m: 2, p: Math.max(0, (laisse.length ? 0 : hors.length ? 1 : 2) - (imp ? 1 : 0)), x: (laisse.length ? `Changé sans rapport avec la panne, et resté comme ça : ${liste(laisse.slice(0, 3))}.` : hors.length ? `Tu as aussi changé ${liste(hors.slice(0, 3))}, puis tu l'as remis comme avant. Sans rapport avec la panne, c'était un risque pour rien.` : tech && c.esc && !J.some(e => e.k === 'm') ? 'Tu n\'as rien changé chez nous : la panne n\'y était pas.' : 'Tu n\'as touché qu\'à ce qui était en cause.') + (imp ? ' ' + imp : '') });

  /* 5. vérifier */
  const der = J.map(e => e.k === 'm' || e.k === 'x' && e.r === 'ok').lastIndexOf(true), ap = J.slice(der + 1), lui = ap.some(e => e.k === 'e' && e.ok), moi = ap.some(e => e.k === 't');
  dem.push({ n: 'Vérifier après', m: tech ? 1 : 2, p: (lui && moi ? 2 : lui || moi ? 1 : 0) / (tech ? 2 : 1), x: lui && moi ? 'Après ton dernier changement, tu as testé toi-même et fait réessayer.' : lui ? `Tu as fait réessayer ${K.prenom(t.w)}, sans tester toi-même après ton dernier changement.` : moi ? `Après ton dernier changement, tu as testé, mais ${K.prenom(t.w)} n'a pas réessayé.` : 'Rien n\'a été vérifié après ton dernier changement.' });

  /* 6. passer la main, ou non */
  if (tech) {
    const Y = J.slice(deb + 1).filter(e => e.k === 'x'), dit = L => liste([...new Set(L.map(e => K.ESC[e.a].n))]), fai = Y.filter(e => e.a === 'fai'), fini = Y.some(e => e.r === 'ok'), rate = Y.filter(e => e.r === 'manque').length, aide = Y.some(e => e.r === 'aide'); let q;
    if (c.esc) q = !fini ? [0, `La panne n'était pas chez nous : il fallait passer le ticket ${c.esc === 'fai' ? 'au fournisseur d\'accès' : 'à Alice'}.`] : Y.length === 1 ? [2, 'La panne n\'était pas chez nous. Tu l\'as prouvé, et ton message était complet du premier coup.'] : [1, `Tu as fini par passer la main à la bonne personne. ${rate ? 'Avant cela, un message incomplet a été renvoyé : du temps perdu pour tout le monde.' : 'Avant cela, tu avais demandé à quelqu\'un d\'autre.'}`];
    else q = !Y.length ? [2, 'La panne était chez nous, à ta portée : tu l\'as réglée sans déranger personne.'] : fai.length ? [0, 'Tu as appelé le fournisseur d\'accès, mais la panne était chez nous. Un test sur R-SIEGE l\'aurait montré.'] : aide && !rate ? [1.5, 'Tu as demandé à Alice après tes tests, avec un message clair. C\'est mieux que de rester bloqué, mais tu pouvais trouver seul.'] : [.5, `Tu as écrit à ${dit(Y)} trop tôt, ou sans dire ce que tu avais testé.`];
    dem.push({ n: 'Passer la main, ou non', m: 2, p: q[0], x: q[1] });
  }

  /* Le résultat */
  const s = K.sante(p), P = K.points(t), part = L => demi(2 * L.filter(x => x.ok).length / L.length), man = L => L.filter(x => !x.ok).map(x => x.n.replace(/^./, a => a.toLowerCase())), dec = L => L.some(x => x.d) ? ' Une partie est déclarée par toi.' : '';
  res.push({ n: 'Réparé', m: 4, p: s.grave.length || !T.va(p, t) ? 0 : 4, x: s.grave[0] || (T.va(p, t) ? 'Tout le monde peut travailler.' : `Ça ne marche pas pour ${K.prenom(t.w)}.`) }, { n: 'Propre', m: 2, p: Math.max(0, 2 - s.reste.length), x: s.reste.length ? s.reste.join(' ') : 'L\'entreprise correspond à sa documentation.' });
  for (const [n, L] of [['Réponse à l\'utilisateur', P.rep], ['Compte rendu', P.cr]]) res.push({ n, m: 2, p: part(L), x: (man(L).length ? `Pas trouvé : ${man(L).join(', ')}.` : 'Tous les points attendus y sont.') + dec(L) });
  const d = som(dem), r = som(res); return { dem, res, d, r, n: d + r };
}
return { note };
})();
/* =====================================================================
   Le mode sans filet : un ticket complet sans consigne, sans étape ni aide, puis la comparaison avec la démarche d'un professionnel. Aucun DOM ici : l'écran est dans 5-page.js.

   Un ticket sans filet porte filet: 1 et seul: 1. Rien n'est dit pendant l'intervention : si la réparation est fausse, la personne rappelle (ligne { k: 'b' } du journal).
   PRO['ticket:cause'] : { T: [étapes], n: nombre de changements (1 si absent), ch: ce qu'il change, V: [vérifications] }
     une étape : [machine, commande, ce qu'elle apprend, preuve, reconnu] ; machine 'poste' = celui de la personne, '?' = une question (commande = son numéro)
       preuve : ce que la réponse contient quand la panne est là (/…/), ou ne contient plus ({ non: /…/ }). La dernière preuve ne doit PAS être vraie dans une entreprise en marche : c'est elle qui montre la panne. test_sans_filet.js joue tout.
       reconnu : les autres façons de voir la même chose, dans « machine commande » en minuscules
   Le temps vient du même barème que la matinée au support (Matin.COUT), jamais de la montre.
   compare(p, t) → { moi: { min, L }, pro: { min, L }, perdu: [{ n, m }], reste, risque: [texte], cle: phrase sur le test décisif }
   ===================================================================== */
const Filet = (() => {
const K = Tickets, G = PME.GENS, COUT = Object.assign({ x: 5, b: 5, r: 0, h: 0 }, Matin.COUT), un = (n, s, p) => `${n} ${n > 1 ? p || s + 's' : s}`, liste = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1] : L[0] || '';
const NOM = ['poste', 'nslookup intranet.tssr.lan', 'Le nom mène à 192.168.10.30, comme dans la documentation : ce n\'est pas le DNS.', /192\.168\.10\.30/], MUET = ['poste', 'ping 192.168.10.30', 'SRV-WEB ne répond pas : la panne est sur le chemin.', { non: /TTL=/i }], LA = ['poste', 'ping 192.168.10.30', 'SRV-WEB répond : le chemin est bon.', /TTL=/i];
const P80 = ['CLI-W11', 'Test-NetConnection 192.168.10.30 -Port 80', 'La machine est là, mais personne n\'écoute sur le port 80 : c\'est le service.', /TcpTestSucceeded\s*: False/], SITE = [['poste', 'nslookup intranet.tssr.lan', 'Le nom donne la bonne adresse.', /192\.168\.10\.30/], ['poste', 'ping 192.168.10.30', 'Le serveur répond.', /TTL=/i]];
const APIPA = ['poste', 'ipconfig /all', 'Une adresse en 169.254 : le poste a demandé, personne n\'a répondu.', /169\.254\./], DHCP = ['SRV-DC1', 'Get-Service DHCPServer', 'Le service qui donne les adresses est arrêté.', /Stopped/, /^srv-dc1 .*(service|dhcp)/], NGINX = ['SRV-WEB', 'systemctl status nginx', 'nginx est arrêté, et il n\'est pas prévu au démarrage.', /inactive/, /^srv-web .*(nginx|systemctl|\bss\b)/];
const ALLUME = ['?', 0, 'L\'ordinateur s\'allume : c\'est le réseau, pas la machine.', /s'allume normalement/];
const TRUNK = ['SW-ETAGE', 'show interfaces trunk', 'Le lien vers SW-SIEGE ne transporte plus le VLAN 10.', { non: /(^|[ ,])10([ ,]|$)/m }, /^sw-(etage|siege) .*(trunk|run|switchport)/], ROUTE = ['R-SIEGE', 'show ip route', 'R-SIEGE ne connaît plus 192.168.20.0 : la réponse ne sait pas revenir.', { non: /192\.168\.20\.0/ }, /^r-siege .*(route|run)/];
const QUI = d => ['?', 2, d], CPT = 'Get-ADUser pgirard -Properties LockedOut,AccountExpirationDate', AD = /^srv-dc1 .*(aduser|adaccount|net user|paul|pgirard)/, ID = ['?', 1, 'C\'est bien Paul. Sans cette vérification, n\'importe qui pourrait faire ouvrir son compte.'];
const PRO = {
  'intranet:port': { T: [['?', 0, 'Il ouvre l\'intranet, et rien d\'autre ne pose problème : on sait quoi réessayer à la fin.', /intranet/], QUI('Tout le monde est touché : ce n\'est pas son poste.'), NOM, MUET, ['SW-SIEGE', 'show interfaces status', 'Fa0/2, le port de SRV-WEB, est « disabled » : éteint à la main.', /Fa0\/2.*disabled/, /^sw-siege .*(int|run)/]], ch: 'no shutdown sur Fa0/2, puis enregistrement', V: [LA] },
  'intranet:vlan': { T: [['?', 0, 'Il ouvre l\'intranet, et rien d\'autre ne pose problème : on sait quoi réessayer à la fin.', /intranet/], QUI('Tout le monde est touché : ce n\'est pas son poste.'), NOM, MUET, ['SW-SIEGE', 'show vlan brief', 'Fa0/2, le port de SRV-WEB, est dans le VLAN 66, celui des visiteurs.', /66 .*Fa0\/2\b/, /^sw-siege .*(vlan|run|status|switchport)/]], ch: 'Fa0/2 remis dans le VLAN 10, puis enregistrement', V: [LA] },
  'intranet:conf': { T: [['?', 0, 'Il ouvre l\'intranet, et rien d\'autre ne pose problème : on sait quoi réessayer à la fin.', /intranet/], QUI('Tout le monde est touché : ce n\'est pas son poste.'), NOM, LA, P80, ['SRV-WEB', 'sudo nginx -t', 'nginx refuse son fichier et donne la ligne en faute.', /emerg/, /^srv-web .*(nginx -|journalctl|error\.log|status nginx)/]], ch: 'copie du fichier, point-virgule remis, nginx -t, puis redémarrage', V: [SITE[1]] },
  'intranet:stop': { T: [['?', 0, 'Il ouvre l\'intranet, et rien d\'autre ne pose problème : on sait quoi réessayer à la fin.', /intranet/], QUI('Tout le monde est touché : ce n\'est pas son poste.'), NOM, LA, P80, NGINX], ch: 'systemctl enable --now nginx : lancé, et prévu au démarrage', V: [SITE[1]] },
  'intranet:adresse': { T: [['?', 0, 'Il ouvre l\'intranet, et rien d\'autre ne pose problème : on sait quoi réessayer à la fin.', /intranet/], QUI('Tout le monde est touché : ce n\'est pas son poste.'), ['poste', 'nslookup intranet.tssr.lan', 'Le nom mène à une autre adresse que 192.168.10.30. Inutile d\'aller plus loin : la première étape est fausse.', { non: /192\.168\.10\.30/ }, /nslookup|resolve-dns|^srv-dc1 .*dns/], ['SRV-DC1', 'Get-DnsServerResourceRecord -ZoneName tssr.lan -Name srv-web', 'L\'enregistrement est faux sur le serveur : ce n\'est pas la mémoire du poste.', { non: /192\.168\.10\.30/ }, /nslookup|resolve-dns|^srv-dc1 .*dns/]], ch: 'enregistrement corrigé, puis ipconfig /flushdns sur le poste', V: [SITE[0]] },
  'intranet:alias': { T: [['?', 0, 'Il ouvre l\'intranet, et rien d\'autre ne pose problème : on sait quoi réessayer à la fin.', /intranet/], QUI('Tout le monde est touché : ce n\'est pas son poste.'), ['poste', 'nslookup intranet.tssr.lan', 'Le DNS ne connaît pas ce nom.', { non: /192\.168\.10\.30/ }, /nslookup|resolve-dns|^srv-dc1 .*dns/], ['SRV-DC1', 'Get-DnsServerResourceRecord -ZoneName tssr.lan', 'srv-web est là, l\'alias intranet a disparu.', { non: /intranet/i }, /nslookup|resolve-dns|^srv-dc1 .*dns/]], ch: 'alias intranet recréé vers srv-web.tssr.lan', V: [SITE[0]] },
  'poste:passerelle': { T: [ALLUME, QUI('Lui seul est touché : on regarde son poste, pas les serveurs.'), ['poste', 'ping 192.168.10.10', 'Le siège ne répond pas : le poste ne sort pas de son réseau.', { non: /TTL=/i }], ['poste', 'ipconfig /all', 'L\'adresse est bonne. La passerelle n\'est pas celle de la documentation, 192.168.20.254.', { non: /Passerelle[^\n]*192\.168\.20\.254/ }, /^(pc-ag|cli).*(ipconfig|fenêtre de|route)/]], ch: 'passerelle remise à 192.168.20.254', V: [['poste', 'ping 192.168.10.10', 'Le poste sort de nouveau de son réseau.', /TTL=/i]] },
  'poste:dns': { T: [ALLUME, QUI('Lui seul est touché : on regarde son poste, pas les serveurs.'), ['poste', 'ping 192.168.10.10', 'Le siège répond : l\'adresse et la passerelle sont bonnes.', /TTL=/i], ['poste', 'ipconfig /all', 'Le serveur DNS du poste est 192.168.20.254, le routeur. La documentation dit 192.168.10.10.', { non: /DNS[^\n]*192\.168\.10\.10/ }, /^(pc-ag|cli).*(ipconfig|fenêtre de|nslookup)/]], ch: 'DNS du poste remis à 192.168.10.10', V: [SITE[0]] },
  'poste:cable': { T: [ALLUME, QUI('Lui seul est touché : on regarde son poste, pas les serveurs.'), ['?', 3, 'Le voyant est éteint : pas de lien, donc rien à tester plus loin.', /éteint/]], ch: 'câble remis dans la prise, par la personne', V: [['poste', 'ipconfig /all', 'Le poste a reçu son adresse.', /192\.168\.10\./]] },
  'poste:service': { T: [ALLUME, QUI('Lui seul est touché, pour l\'instant.'), APIPA, DHCP], ch: 'service lancé et remis en démarrage automatique, puis ipconfig /renew sur le poste', V: [['poste', 'ipconfig /all', 'Le poste a reçu son adresse.', /192\.168\.10\./]] },
  'poste:etendue': { T: [ALLUME, QUI('Lui seul est touché, pour l\'instant.'), APIPA, ['SRV-DC1', 'Get-Service DHCPServer', 'Le service tourne : il faut regarder ce qu\'il distribue.', /Running/], ['SRV-DC1', 'Get-DhcpServerv4Scope', 'L\'étendue du siège est désactivée.', /Inactive/, /^srv-dc1 .*(scope|fenêtre dhcp)/]], ch: 'étendue réactivée, puis ipconfig /renew sur le poste', V: [['poste', 'ipconfig /all', 'Le poste a reçu son adresse.', /192\.168\.10\./]] },
  'imprimante:eteinte': { T: [QUI('Personne n\'imprime : c\'est l\'imprimante ou le réseau, pas un poste.'), ['?', 3, 'L\'écran est noir : elle est éteinte. Une question a suffi.', /noir/]], ch: 'imprimante rallumée, par la personne', V: [['poste', 'ping 192.168.10.40', 'L\'imprimante répond.', /TTL=/i]] },
  'imprimante:adresse': { T: [QUI('Personne n\'imprime : c\'est l\'imprimante ou le réseau, pas un poste.'), ['?', 3, 'Elle est allumée et se dit prête.', /allumée/], ['?', 4, 'Son écran donne une autre adresse que 192.168.10.40, celle de la documentation.', { non: /192\.168\.10\.40/ }]], ch: 'adresse remise à 192.168.10.40', V: [['poste', 'ping 192.168.10.40', 'L\'imprimante répond à la bonne adresse.', /TTL=/i]] },
  'imprimante:nom': { T: [QUI('Personne n\'imprime : c\'est l\'imprimante ou le réseau, pas un poste.'), ['?', 3, 'Elle est allumée et se dit prête.', /allumée/], ['poste', 'ping 192.168.10.40', 'Elle répond à son adresse : l\'imprimante et le chemin sont bons.', /TTL=/i], ['poste', 'nslookup imp1.tssr.lan', 'Son nom mène ailleurs : les postes la cherchent au mauvais endroit.', { non: /192\.168\.10\.40/ }, /nslookup|resolve-dns|^srv-dc1 .*dns|ping imp1/]], ch: 'enregistrement DNS d\'imp1 corrigé, puis ipconfig /flushdns', V: [['poste', 'nslookup imp1.tssr.lan', 'Le nom donne la bonne adresse.', /192\.168\.10\.40/]] },
  'imprimante:port': { T: [QUI('Personne n\'imprime : c\'est l\'imprimante ou le réseau, pas un poste.'), ['?', 3, 'Elle est allumée et se dit prête.', /allumée/], ['?', 4, 'Bonne adresse, mais liaison absente : on suit le câble.', /absente/], ['SW-SIEGE', 'show interfaces status', 'Le port de l\'imprimante est « disabled » : éteint à la main.', /disabled/, /^sw-siege .*(int|run)/]], ch: 'no shutdown sur le port de l\'imprimante, puis enregistrement', V: [['poste', 'ping 192.168.10.40', 'L\'imprimante répond.', /TTL=/i]] },
  'session:verrou': { T: [['?', 0, 'Windows dit « verrouillé » : le message donne déjà la piste.', /verrouill/i], ID, ['SRV-DC1', CPT, 'Le compte est verrouillé, et rien d\'autre : le mot de passe n\'est pas en cause.', /LockedOut\s*: True/, AD]], ch: 'compte déverrouillé, mot de passe inchangé', V: [['SRV-DC1', CPT, 'Le compte n\'est plus verrouillé.', /LockedOut\s*: False/]] },
  'session:desactive': { T: [['?', 0, 'Windows dit « désactivé » : quelqu\'un a arrêté ce compte.', /désactiv/i], ID, ['SRV-DC1', CPT, 'Le compte est désactivé. Paul travaille toujours ici : c\'est une erreur de la revue des comptes.', /Enabled\s*: False/, AD]], ch: 'compte réactivé', V: [['SRV-DC1', CPT, 'Le compte est actif.', /Enabled\s*: True/]] },
  'session:expire': { T: [['?', 0, 'Windows dit que le compte a expiré.', /expir/i], ID, ['SRV-DC1', CPT, 'La date de fin est passée, alors que Paul est maintenant en CDI.', /AccountExpirationDate\s*: \d/, AD]], ch: 'date d\'expiration retirée', V: [['SRV-DC1', CPT, 'Il n\'y a plus de date de fin.', { non: /AccountExpirationDate\s*: \d/ }]] },
  'session:oubli': { T: [['?', 0, 'Windows dit « incorrect » : soit le mot de passe, soit le nom.', /incorrect/i], ID, ['SRV-DC1', CPT, 'Le compte est en règle : ni verrouillé, ni désactivé, ni expiré. Il reste le mot de passe.', /LockedOut\s*: False/, AD]], ch: 'mot de passe provisoire, à changer à la prochaine ouverture', V: [['SRV-DC1', 'Get-ADUser pgirard -Properties PasswordLastSet', 'La date est vide : Windows demandera à Paul d\'en choisir un nouveau.', { non: /PasswordLastSet\s*: \d/ }]] },
  'dossier:groupe': { T: [['?', 0, 'Un accès refusé, pas un dossier introuvable.', /./], QUI('Sonia travaille : le dossier et le partage sont bons. C\'est Paul.'), ['SRV-DC1', 'Get-ADGroupMember GG_Compta', 'Paul n\'est plus dans le groupe qui ouvre le dossier.', { non: /Paul Girard/ }, /^srv-dc1 .*(group|paul|pgirard|gg_)|^cli-w11 whoami/]], ch: 'Paul remis dans GG_Compta, puis session fermée et rouverte', V: [['SRV-DC1', 'Get-ADGroupMember GG_Compta', 'Paul est dans le groupe.', /Paul Girard/]] },
  'dossier:refus': { T: [['?', 0, 'Un accès refusé, pas un dossier introuvable.', /./], QUI('Sonia travaille : c\'est Paul seul.'), ['SRV-DC1', 'Get-ADGroupMember GG_Compta', 'Paul est bien dans le groupe : il faut regarder le dossier.', /Paul Girard/], ['SRV-DC1', 'icacls C:\\Partages\\Compta', 'Une ligne de refus porte le nom de Paul. Un refus passe avant une autorisation.', /pgirard/i, /^srv-dc1 .*(icacls|get-acl|autorisations|sécurité|fichiers|explor)/]], ch: 'ligne de refus retirée du dossier', V: [['SRV-DC1', 'icacls C:\\Partages\\Compta', 'Il ne reste que des groupes.', { non: /pgirard/i }]] },
  'dossier:partage': { T: [['?', 0, 'Windows dit que le dossier est introuvable, pas refusé.', /./], QUI('Tout le service est touché : ce n\'est pas le compte de Paul.'), ['SRV-DC1', 'Get-SmbShare', 'Compta n\'est plus dans la liste des partages.', { non: /Compta/ }, /^srv-dc1 .*(smbshare|net share|net view|partages|fichiers|explor)/]], ch: 'partage recréé, avec les droits de la documentation', V: [['SRV-DC1', 'Get-SmbShare', 'Le partage est revenu.', /Compta/]] },
  'dossier:lecture': { T: [['?', 0, 'Il lit, mais il n\'enregistre plus.', /./], QUI('Tout le service est touché : ce n\'est pas le compte de Paul.'), ['SRV-DC1', 'Get-SmbShareAccess Compta', 'Sur le partage, DL_Compta_M n\'a que Lecture. La porte la plus stricte gagne.', /DL_Compta_M.*Read/, /^srv-dc1 .*(smbshare|net share|partages|autorisations|fichiers|explor)/]], ch: 'autorisation du partage remise à Modification pour DL_Compta_M', V: [['SRV-DC1', 'Get-SmbShareAccess Compta', 'Le groupe a de nouveau Modification.', /DL_Compta_M.*Change/]] },
  'agence:route': { T: [['?', 0, 'Le message du navigateur, mot pour mot : il sera à comparer après la réparation.', /./], QUI('Toute l\'agence est touchée, et le siège travaille : on cherche entre les deux.'), ['poste', 'ping 192.168.10.10', 'Aucun serveur du siège ne répond.', { non: /TTL=/i }], ['R-AGENCE', 'ping 10.0.0.1', 'La liaison entre les deux routeurs marche.', /!!!/], ROUTE], ch: 'route remise vers 10.0.0.2, puis enregistrement', V: [['poste', 'ping 192.168.10.10', 'Le siège répond.', /TTL=/i]] },
  'agence:serie': { T: [['?', 0, 'Le message du navigateur, mot pour mot : il sera à comparer après la réparation.', /./], QUI('Toute l\'agence est touchée, et le siège travaille : on cherche entre les deux.'), ['poste', 'ping 192.168.10.10', 'Aucun serveur du siège ne répond.', { non: /TTL=/i }], ['R-AGENCE', 'ping 10.0.0.1', 'L\'autre bout de la liaison ne répond même pas.', { non: /!!/ }], ['R-AGENCE', 'show ip interface brief', 'La liaison est allumée, mais S0/0/0 n\'a pas l\'adresse 10.0.0.2 de la documentation.', { non: /10\.0\.0\.2\s/ }, /^r-agence .*(int|run|route)/]], ch: 'adresse 10.0.0.2 remise sur S0/0/0, puis enregistrement', V: [['poste', 'ping 192.168.10.10', 'Le siège répond.', /TTL=/i]] },
  'agence:passeweb': { T: [['?', 0, 'Le message du navigateur, mot pour mot : il sera à comparer après la réparation.', /./], QUI('Les deux personnes de l\'agence ont la même chose, le siège travaille.'), ['poste', 'ping 192.168.10.10', 'SRV-DC1 répond : la liaison est bonne.', /TTL=/i], ['poste', 'ping 192.168.10.30', 'SRV-WEB, lui, ne répond pas à l\'agence.', { non: /TTL=/i }], ['SRV-WEB', 'ip route', 'Sa passerelle n\'est pas 192.168.10.254 : il ne sait pas répondre hors du siège.', { non: /default via 192\.168\.10\.254/ }, /^srv-web .*(ip (-\S+ )*r|interfaces)/]], ch: 'passerelle corrigée dans /etc/network/interfaces après une copie, réseau relancé', V: [LA] },
  'agence:feuweb': { T: [['?', 0, 'Le message du navigateur, mot pour mot : il sera à comparer après la réparation.', /./], QUI('Les deux personnes de l\'agence ont la même chose, le siège travaille.'), LA, ['CLI-W11', 'Test-NetConnection 192.168.10.30 -Port 80', 'Vu du siège, le site répond : quelque chose trie selon l\'origine.', /TcpTestSucceeded\s*: True/], ['SRV-WEB', 'sudo nft list ruleset', 'Une règle jette le port 80 pour tout ce qui ne vient pas du siège.', /dport 80 drop/, /^srv-web .*nft/]], ch: 'règle retirée de /etc/nftables.conf après une copie, pare-feu relancé', V: [LA] },
  'agence:feudns': { T: [['?', 0, 'Le message du navigateur, mot pour mot : il sera à comparer après la réparation.', /./], QUI('Les deux personnes de l\'agence ont la même chose, le siège travaille.'), ['poste', 'ping 192.168.10.10', 'SRV-DC1 répond : la liaison est bonne.', /TTL=/i], ['poste', 'nslookup intranet.tssr.lan', 'Mais il ne répond pas aux questions DNS de l\'agence.', { non: /192\.168\.10\.30/ }], ['SRV-DC1', 'Get-NetFirewallRule -Name DNSSrv-DNS-UDP-In | Get-NetFirewallAddressFilter', 'La règle DNS du pare-feu n\'accepte que le réseau local.', /LocalSubnet/, /^srv-dc1 .*(firewall|pare-feu)/]], ch: 'les deux règles DNS acceptent de nouveau tous les réseaux de l\'entreprise', V: [SITE[0]] },
  'internet:ligne': { T: [['?', 0, 'L\'intranet s\'ouvre : le réseau de l\'entreprise marche.', /L'intranet, lui, s'ouvre/], ['?', 1, 'Tout le monde est touché : ce n\'est pas son poste.'], ['R-SIEGE', 'show ip interface brief', 'Gi0/1 est « down / down » : bien réglée de notre côté, muette en face.', /GigabitEthernet0\/1\s.*down\s+down/, /^r-siege .*int/]], esc: 1, ch: 'rien chez nous : ticket passé au fournisseur, avec le relevé, l\'heure et le contrat', V: [['poste', 'ping 8.8.8.8', 'Internet répond.', /TTL=/i]] },
  'internet:dela': { T: [['?', 0, 'L\'intranet s\'ouvre : le réseau de l\'entreprise marche.', /L'intranet, lui, s'ouvre/], ['?', 1, 'Tout le monde est touché : ce n\'est pas son poste.'], ['R-SIEGE', 'ping 203.0.113.1', 'Le routeur du fournisseur répond : notre ligne et notre réglage sont bons.', /!!!/], ['R-SIEGE', 'ping 8.8.8.8', 'Rien ne passe derrière lui : la panne est chez lui.', { non: /!!/ }, /8\.8\.8\.8/]], esc: 1, ch: 'rien chez nous : ticket passé au fournisseur, avec les deux pings, l\'heure et le contrat', V: [['poste', 'ping 8.8.8.8', 'Internet répond.', /TTL=/i]] },
  'internet:defaut': { T: [['?', 0, 'L\'intranet s\'ouvre : le réseau de l\'entreprise marche.', /L'intranet, lui, s'ouvre/], ['?', 1, 'Tout le monde est touché : ce n\'est pas son poste.'], ['R-SIEGE', 'ping 203.0.113.1', 'Le fournisseur répond : la ligne est bonne.', /!!!/], ['R-SIEGE', 'show ip route', 'Aucune route par défaut : R-SIEGE ne sait plus où envoyer ce qui part vers Internet.', /not set/, /^r-siege .*(route|run)/]], ch: 'route par défaut remise vers 203.0.113.1, puis enregistrement', V: [['poste', 'ping 8.8.8.8', 'Internet répond.', /TTL=/i]] },
  'internet:nat': { T: [['?', 0, 'L\'intranet s\'ouvre : le réseau de l\'entreprise marche.', /L'intranet, lui, s'ouvre/], ['?', 1, 'Tout le monde est touché : ce n\'est pas son poste.'], ['poste', 'ping 8.8.8.8', 'Le poste ne sort pas.', { non: /TTL=/i }], ['R-SIEGE', 'ping 8.8.8.8', 'Le routeur, lui, sort : la ligne et la route sont bonnes. Reste la traduction d\'adresses.', /!!!/], ['R-SIEGE', 'show ip nat statistics', 'Gi0/1 n\'est plus la sortie du NAT.', { non: /outside interfaces?:\s*\n?\s*GigabitEthernet0\/1/i }, /^r-siege .*(nat|run)/]], ch: 'ip nat outside remis sur Gi0/1, puis enregistrement', V: [['poste', 'ping 8.8.8.8', 'Internet répond.', /TTL=/i]] },
  'internet:redirecteur': { T: [['?', 0, 'L\'intranet s\'ouvre : le réseau de l\'entreprise marche.', /L'intranet, lui, s'ouvre/], ['?', 1, 'Tout le monde est touché : ce n\'est pas son poste.'], ['poste', 'ping 8.8.8.8', 'Internet répond : seule la recherche des noms est en panne.', /TTL=/i], ['SRV-DC1', 'Get-DnsServerForwarder', 'SRV-DC1 pose ses questions à un serveur qui ne répond pas, au lieu de 8.8.8.8.', { non: /8\.8\.8\.8/ }, /^srv-dc1 .*(forwarder|fenêtre dns)/]], ch: 'redirecteur remis à 8.8.8.8, puis ipconfig /flushdns', V: [['poste', 'nslookup www.exemple.fr', 'Le nom est trouvé.', /Nom|Name/]] },
  'coupure:etage': { n: 2, T: [['?', 0, 'Rien ne s\'ouvre sur son poste.', /./], ['?', 1, 'L\'étage n\'a rien du tout, les autres n\'ont pas l\'intranet : deux plaintes, donc sans doute deux pannes.'], APIPA, TRUNK, P80, NGINX], ch: 'VLAN 10 remis sur le trunk et enregistré ; nginx lancé et prévu au démarrage', V: [SITE[1]] },
  'coupure:adresses': { n: 2, T: [['?', 0, 'Rien ne s\'ouvre sur son poste.', /./], ['?', 1, 'Le siège n\'a rien du tout, l\'agence n\'a pas l\'intranet : deux plaintes, donc sans doute deux pannes.'], APIPA, DHCP, NGINX], ch: 'service DHCP lancé et automatique, postes redémarrés ; nginx lancé et prévu au démarrage', V: [SITE[1]] },
  'coupure:double': { n: 2, T: [['?', 0, 'Rien ne s\'ouvre sur son poste.', /./], ['?', 1, 'Tout le siège est touché, l\'agence non.'], APIPA, DHCP, TRUNK], ch: 'service DHCP lancé et automatique ; VLAN 10 remis sur le trunk et enregistré ; postes redémarrés', V: [SITE[1]] },
  'coupure:agence': { n: 2, T: [['?', 0, 'Rien ne s\'ouvre sur son poste.', /./], ['?', 1, 'L\'agence n\'a rien du tout, le siège n\'a pas l\'intranet : deux plaintes, donc sans doute deux pannes.'], ['poste', 'ping 192.168.10.10', 'L\'agence ne joint plus le siège.', { non: /TTL=/i }], ROUTE, NGINX], ch: 'route vers l\'agence remise et enregistrée ; nginx lancé et prévu au démarrage', V: [SITE[1]] }
};
const cle = t => `${t.id}:${K.get(t.id).C[t.c].id}`, ou = (t, o) => o === 'poste' ? K.posteDe(t.w) : o;
/* Le déroulé du professionnel : mêmes lignes que le journal, avec ce que chaque étape lui apprend */
function pro(t) {
  const P = PRO[cle(t)], T = K.get(t.id), L = []; let h = 0; const met = (k, x) => { L.push(Object.assign({ k, h }, x)); h += k === 'm' ? COUT.m * (P.n || 1) : COUT[k] || 0; };
  for (const [o, c, x] of P.T) o === '?' ? met('q', { q: T.questions[c][0], x }) : met('t', { o: ou(t, o), c, x }); met(P.esc ? 'x' : 'm', { x: P.ch }); for (const [o, c, x] of P.V) met('t', { o: ou(t, o), c, x }); met('e', { x: `${K.prenom(t.w)} confirme que ça marche.` }); return { min: h, L };
}
/* La preuve d'une étape, dans une réponse */
const vraie = (x, s) => !x || (x.non ? !x.non.test(s) : x.test(s));
/* Un fichier de SRV-WEB changé, dont l'ancienne version n'existe plus nulle part */
const nu = (p, t) => { const L0 = LinuxSim.sauve(PME.lit(t.av).L); Pont.lie(p); return Matin.nus(p, { L0 }).nu; };
/* Cette ligne du journal montre-t-elle la même chose que l'étape décisive ? */
const montre = (D, e) => D[0] === '?' ? e.k === 'q' && e.n === D[1] : e.k === 't' && D[4].test(`${e.o} ${e.c}`.toLowerCase());
const PCS = /^(PC-|CLI-|LAP)/;
function compare(p, t) {
  const T = K.get(t.id), c = K.cause(t), P = PRO[cle(t)], J = t.j || [], Q = pro(t), perdu = [], risque = [], perd = (n, m) => { if (m > 0) perdu.push({ n, m }); }; let h = 0;
  const L = J.filter(e => e.k !== 'h').map(e => { const y = Object.assign({ at: h }, e); h += COUT[e.k] || 0; return y; }), min = h, deb = L.map(e => e.k).lastIndexOf('r'), V = L.slice(deb + 1), avant = L.slice(0, deb + 1);
  if (avant.length) perd('Tout ce qui précède ton retour au début du ticket. Une copie avant de changer t\'aurait permis de n\'annuler que le dernier geste.', avant.reduce((a, e) => a + (COUT[e.k] || 0), 0));

  /* Le temps */
  const qp = P.T.filter(x => x[0] === '?').map(x => x[1]).concat(T.cles), q = V.filter(e => e.k === 'q' && !qp.includes(e.n)); if (q.length > 1) perd(`${un(q.length, 'question')} dont la réponse ne changeait pas la suite.`, q.length * COUT.q);
  const vus = new Set(); let bis = 0; const autres = {}; const M = new Set([...P.T, ...P.V].map(x => ou(t, x[0])));
  for (const e of V) { if (e.k === 'm' || e.k === 'g' || e.k === 'x') vus.clear(); if (e.k !== 't') continue; const s = `${e.o} ${e.c}`.toLowerCase(); if (vus.has(s)) { bis++; continue; } vus.add(s); if (!M.has(e.o) && !PCS.test(e.o) && !c.z.test(e.o + ' : configuration')) autres[e.o] = (autres[e.o] || 0) + 1; }
  perd(`${un(bis, 'test refait', 'tests refaits')} à l'identique, sans rien avoir changé entre-temps : la réponse ne pouvait pas être différente.`, bis * COUT.t);
  const loin = Object.entries(autres).filter(([, n]) => n > 1); if (loin.length) perd(`Des tests répétés sur ${liste(loin.map(([o, n]) => `${o} (${n})`))}. Un seul par machine suffisait pour l'écarter.`, loin.reduce((a, [, n]) => a + (n - 1) * COUT.t, 0));
  const m = V.filter(e => e.k === 'm'), hors = m.filter(e => !e.z.some(z => c.z.test(z))), bons = m.length - hors.length, prevus = (P.n || 1) + (/ipconfig|session|copie/.test(P.ch) ? 1 : 0);
  if (hors.length) perd(`${un(hors.length, 'changement')} sans rapport avec la panne : ${liste([...new Set(hors.flatMap(e => e.z))].slice(0, 3))}.`, hors.length * COUT.m);
  if (!P.esc && bons > prevus) perd(`${un(bons, 'changement')} au bon endroit, au lieu de ${prevus} : tu as tâtonné avant de trouver le bon réglage.`, (bons - prevus) * COUT.m);
  const ko = V.filter((e, i) => e.k === 'e' && !e.ok && V.slice(0, i).some(x => x.k === 'm')).length; if (ko) perd(`${K.prenom(t.w)} a réessayé ${ko} fois pour rien après un changement. Teste toi-même avant de déranger.`, ko * COUT.e);
  const b = V.filter(e => e.k === 'b').length; if (b) perd(`${un(b, 'rappel')} : tu as dit que c'était fini alors que ça ne l'était pas.`, b * COUT.b);
  const x = V.filter(e => e.k === 'x' && e.r !== 'ok').length; if (x) perd(P.esc ? `${un(x, 'message')} au fournisseur renvoyé${x > 1 ? 's' : ''} : il manquait une preuve ou une information.` : `${un(x, 'appel')} au fournisseur, alors que la panne était chez nous.`, x * COUT.x);
  if (P.esc && !V.some(e => e.k === 'x')) perd('Le ticket n\'est jamais parti chez le fournisseur, alors que la panne était chez lui.', COUT.x);

  /* Le test qui montre la panne : quand est-il venu ? */
  const D = P.T[P.T.length - 1], dq = Q.L.find(e => D[0] === '?' ? e.q === T.questions[D[1]][0] : e.c === D[1] && e.o === ou(t, D[0])), i = V.findIndex(e => montre(D, e)), pm = V.findIndex(e => e.k === 'm' || e.k === 'x' && e.r === 'ok'), nomD = D[0] === '?' ? `la question « ${T.questions[D[1]][0]} »` : `« ${D[1]} » sur ${ou(t, D[0])}`;
  const mot = i < 0 ? `Ce qui montre la panne, c'est ${nomD}. Tu ne l'as jamais regardé${D[0] === '?' ? '' : ', ni d\'une autre façon'}.` : pm >= 0 && pm < i ? `Ce qui montre la panne, c'est ${nomD}. Tu ne l'as regardé qu'après ton premier changement.` : `Ce qui montre la panne, c'est ${nomD}, ou l'équivalent. Tu y es arrivé à la minute ${V[i].at + (COUT[V[i].k] || 0)}, un professionnel à la minute ${dq.h + (COUT[dq.k] || 0)}.`;

  /* Les risques */
  const av = m.length ? V.slice(0, V.indexOf(m[0])) : V, s = K.sante(p); if (m.length && !av.some(e => e.k === 't' || e.k === 'q' && D[0] === '?' && e.n === D[1])) risque.push('Tu as changé un réglage avant le moindre test. Si ce n\'était pas lui, tu ajoutais une deuxième panne à la première.');
  if (hors.length) risque.push(`Tu as touché à ${liste([...new Set(hors.flatMap(e => e.z))].slice(0, 3))}, qui marchait. D'autres personnes s'en servent.`);
  if (P.esc && m.length) risque.push('La panne était chez le fournisseur : chaque changement chez nous pouvait couper ce qui marchait encore.');
  if (m.some(e => e.z.includes('SRV-WEB : fichiers')) && t.av && nu(p, t)) risque.push('Tu as modifié un fichier de SRV-WEB sans en garder une copie. Un professionnel fait d\'abord « sudo cp fichier fichier.bak » : en cas d\'erreur, il revient en arrière en dix secondes.');
  const pr = T.prudence ? T.prudence(p, t) : ''; if (pr) risque.push(pr); risque.push(...s.reste);
  const der = V.map(e => e.k === 'm' || e.k === 'x' && e.r === 'ok').lastIndexOf(true), ap = V.slice(der + 1); if (der >= 0 && !ap.some(e => e.k === 't' || e.k === 'e')) risque.push('Après ton dernier changement, rien n\'a été vérifié : tu as fermé en espérant que ça marche.');
  const tot = perdu.reduce((a, y) => a + y.m, 0); return { moi: { min, L }, pro: Q, perdu: perdu.sort((a, y) => y.m - a.m), reste: Math.max(0, min - Q.min - tot), risque, cle: mot };
}
/* Droit au but ? Le critère qui remplace les hypothèses dans la note (4-demarche.js) */
function droit(p, t) { const c = compare(p, t), r = c.moi.min / c.pro.min; return { n: 'Aller droit à la panne', m: 2, p: r <= 1.6 ? 2 : r <= 2.2 ? 1 : 0, x: `${c.moi.min} min pour toi, ${c.pro.min} min pour un professionnel, au même barème.` }; }
/* Ce qui montre la panne a-t-il été vu avant de changer ? Rend la phrase, ou '' */
function vu(t, avant) { const P = PRO[cle(t)], T = K.get(t.id), D = P.T[P.T.length - 1], e = avant.find(y => montre(D, y)); return !e ? '' : `${e.k === 'q' ? `La question « ${T.questions[e.n][0]} »` : `« ${e.c} » sur ${e.o}`} montre la panne, et tu l'as vu avant de changer.`; }
/* « J'ai terminé » : rend '' si tout va bien, sinon ce que dit la personne qui rappelle */
function rappel(p, t) {
  const T = K.get(t.id), s = K.sante(p); if (T.va(p, t) && !s.grave.length) return ''; let x; if (!T.va(p, t)) x = `${G[t.w].n} rappelle : « ${T.essai(p, t).x} »`; else { const L = Matin.casse(p); x = L.length ? Matin.appel(L) : 'Alice Morel appelle : « Quelque chose ne marche plus depuis ton passage. Compare avec la documentation. »'; } Journal.cale(p, t); Journal.note(t, { k: 'b', x }); return x;
}
return { PRO, COUT, cle, pro, compare, droit, vu, rappel, vraie, ou };
})();
/* =====================================================================
   Une intervention réussie devient un brouillon pour le dossier professionnel (34-dossier-professionnel.js le range et l'affiche).
   Aucun DOM ici. Tout vient de ce que l'élève a fait et écrit : le journal, ses textes, sa note. Rien n'est inventé.
   Un brouillon porte toujours sim (sa clé, « ticket:cause ») : c'est ce qui le garde étiqueté « simulation », à l'écran comme dans le texte copié.
   ===================================================================== */
const Brouillon = (() => {
const K = Tickets, G = PME.GENS, JOUR = d => { const [a, m, j] = d.split('-'); return `${j}/${m}/${a}`; }, uniq = L => [...new Set(L)], vg = n => String(n).replace('.', ','), un = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`, court = (L, n) => L.length > n ? [...L.slice(0, n), `et ${un(L.length - n, 'autre')}`] : L, fin = s => String(s || '').trim().replace(/\s+/g, ' ');
/* Le titre d'un exemple, comme on l'écrit dans un dossier : ce qui a été fait, pas la plainte */
const TITRES = {
  intranet: ['Rétablir l\'accès à l\'intranet', { port: 'port de switch éteint', vlan: 'serveur dans le mauvais VLAN', conf: 'configuration nginx fausse', stop: 'service web arrêté', adresse: 'adresse fausse dans le DNS', alias: 'alias DNS supprimé' }],
  poste: ['Remettre un poste en réseau', { passerelle: 'mauvaise passerelle', dns: 'mauvais serveur DNS', cable: 'câble débranché', service: 'service DHCP arrêté', etendue: 'étendue DHCP désactivée' }],
  imprimante: ['Rétablir l\'imprimante réseau', { eteinte: 'imprimante éteinte', adresse: 'adresse changée', nom: 'nom faux dans le DNS', port: 'port de switch éteint' }],
  session: ['Débloquer l\'ouverture de session', { verrou: 'compte verrouillé', desactive: 'compte désactivé', expire: 'compte expiré', oubli: 'mot de passe oublié' }],
  dossier: ['Rendre l\'accès à un dossier partagé', { groupe: 'utilisateur sorti du groupe', refus: 'refus dans les droits NTFS', partage: 'partage supprimé', lecture: 'partage en lecture seule' }],
  agence: ['Reconnecter l\'agence au siège', { route: 'route manquante', serie: 'adresse fausse sur la liaison', passeweb: 'passerelle fausse sur le serveur web', feuweb: 'port 80 fermé par le pare-feu', feudns: 'DNS fermé par le pare-feu' }],
  internet: ['Rétablir l\'accès à Internet', { ligne: 'ligne du fournisseur coupée', dela: 'panne plus loin chez le fournisseur', defaut: 'route par défaut manquante', nat: 'NAT incomplet', redirecteur: 'redirecteur DNS faux' }],
  coupure: ['Remettre l\'informatique en marche après une coupure de courant', {}]
};
const nomme = (T, c) => { const [a, L] = TITRES[T.id]; return L[c.id] ? `${a} : ${L[c.id]}` : a; };
/* Le message sans « Bonjour » ni signature */
const plainte = (x, w) => fin(String(x).split('\n').filter(l => !l.startsWith(G[w].n) && !/^(Bonjour|Merci)\b.{0,12}$|^\(envoyé/.test(l)).join(' '));
const TYPE = { router: 'routeur', switch: 'switch', pc: 'poste', server: 'serveur' }, NOMS = { 'SRV-DC1': 'Windows Server', 'SRV-WEB': 'Debian', 'CLI-W11': 'Windows 11' };
const appareil = (p, o) => { const d = p.N.devs[o]; return d ? `${o} (${NOMS[o] || (/^IMP/.test(o) ? 'imprimante' : TYPE[d.kind] || 'appareil')})` : null; };
const reel = e => e.k === 't' && !/^fenêtre /.test(e.c) && e.o !== 'les postes';
/* Le journal, en phrases : ce qui a été testé, puis ce qui a été changé */
function gestes(p, J) {
  const T = uniq(J.filter(reel).map(e => `${e.c}, sur ${e.o}`)), Z = uniq(J.filter(e => e.k === 'm').flatMap(e => e.z)), m = uniq([...J.filter(e => e.k === 't').map(e => e.o), ...Z.map(z => z.split(' : ')[0])]).map(o => appareil(p, o)).filter(Boolean);
  return { T, Z, m, cmd: uniq(J.filter(reel).map(e => e.c.replace(/^sudo\s+/, '').split(/\s+/).slice(0, /^(sh|show|do)\b/.test(e.c) ? 3 : 1).join(' ')).filter(c => /^[a-z]/i.test(c) && !/^(navigateur|test)$/.test(c))) };
}
const L = (t, x) => x ? `- ${t} : ${x}` : '';
const avec = W => `Personnages de la simulation : ${W.map(w => `${G[w].n} (${G[w].r})`).join(', ')}. Aucune vraie personne.`;
const lieu = d => `${PME.NOM}, entreprise inventée de l'application Entraînement TSSR. Exercice fait seul, le ${JOUR(d)}.`;
const moyens = g => ['Simulateur de l\'application Entraînement TSSR : pas de vrai matériel.', g.m.length ? `Machines simulées : ${g.m.join(', ')}.` : '', g.cmd.length ? `Commandes utilisées : ${court(g.cmd, 8).join(', ')}.` : ''].filter(Boolean).join('\n');
const moins = (n, C, am, seul) => [`Note de l'exercice : ${vg(n)} sur 20, ${seul && !am ? 'sans aide' : am ? 'avec de l\'aide' : 'sans ouvrir l\'aide'}.`, (x => x.length ? `À améliorer : ${x.map(c => c.n.replace(/^./, a => a.toLowerCase())).join(', ')}.` : '')(C.filter(c => c.p < c.m))].filter(Boolean).join('\n');
const fiche = (sim, b, titre, T, g, W, d, infos) => ({ sim, b, titre, taches: T.filter(Boolean).join('\n'), moyens: moyens(g), avec: avec(W), contexte: lieu(d), infos, d });

/* no : la note de la démarche (sur 20). Rend null si l'intervention n'est pas réussie. */
function ticket(p, t, no, d) {
  if (!no || no.n < 10) return null; const T = K.get(t.id), c = K.cause(t), J = t.j || [], g = gestes(p, J), Q = Object.keys(t.q).map(i => T.questions[i][0]), H = Object.entries(t.hy || {}).filter(([, v]) => v === 'non').map(([h]) => (T.hyp.find(x => x.id === h) || {}).t).filter(Boolean), ok = ((t.es || {}).L || []).find(e => e.k === 'ok');
  return fiche(`${t.id}:${c.id}`, T.niv === 2 ? 1 : 0, nomme(T, c), [`${G[t.w].n} m'a écrit : « ${plainte(t.msg || T.msg(t.w), t.w)} »`, L('J\'ai demandé', court(Q, 4).join(' ')), L('J\'ai testé', court(g.T, 6).join(' ; ')), L('J\'ai écarté', H.join(' ; ')), L('Cause trouvée', fin(t.rep.c)), L('J\'ai transmis au fournisseur', ok && fin(ok.x)), L('Ce que j\'ai fait', fin(t.rep.a)), L('J\'ai vérifié', fin(t.rep.v)), L('J\'ai répondu à la personne', fin(t.rep.u))], g, [t.w, ...(((t.es || {}).L || []).some(e => e.a === 'alice') ? ['amorel'] : [])].filter(w => G[w]), d, moins(no.n, [...no.dem, ...no.res], t.am, t.seul));
}
function matinee(p, m, no, d) {
  if (no.n < 10) return null; const J = [...m.hors.j, ...m.T.flatMap(t => t.j || [])], g = gestes(p, J), s = Matin.S[m.s];
  return fiche(`${Matin.id}:${s.id}`, 0, 'Trois demandes en même temps, un matin', ['J\'ai reçu trois demandes presque en même temps, et j\'ai fixé leur ordre.', ...m.T.map(t => `- P${Matin.jugee(t)}, ${G[t.w].n}, « ${K.get(t.id).t} » : ${fin(t.rep.c)} ${fin(t.rep.a)}`), L('J\'ai testé', court(g.T, 6).join(' ; ')), L('Copies faites avant de changer', Object.keys(m.cop).join(', '))], g, uniq(m.T.map(t => t.w)), d, moins(no.n, no.L, Math.max(m.am, ...m.T.map(t => t.am)), m.seul));
}
function admin(p, a, no, d) {
  if (no.n < 10) return null; const g = gestes(p, a.hors.j), h = Matin.heure;
  if (a.g === 'incident') return fiche(`incident:${Admin.IN[a.s].id}`, 2, 'Rétablir le travail quand tout est arrêté', [`À ${h(a.h0)}, tout le monde a appelé en même temps. J'ai mesuré la gravité, prévenu, puis rétabli.`, ...a.com.map(c => `- ${h(c.h)}, message à tout le monde : ${fin(c.x)}`), L('J\'ai testé', court(g.T, 6).join(' ; ')), L('Cause et rétablissement', fin(a.rep.c)), L('Travail rétabli', `à ${h(a.re)}`), L('Pour que ça n\'arrive plus', fin(a.rep.a))], g, K.POSTES, d, moins(no.n, no.L, a.am, a.seul));
  const s = Admin.ch(a); return fiche(`changement:${s.id}`, 1, s.t, [`Alice Morel m'a demandé un changement, pour ${s.pourquoi}.`, L('Créneau choisi', Admin.CRENEAUX[a.cr][0]), L('Mon plan', a.or.map((i, n) => `${n + 1}. ${s.E[i]}`).join(' ; ')), L('Mon annonce', fin(a.rep.an)), L('Retour en arrière prévu', fin(a.rep.ra)), L('Copies faites', Object.keys(a.cop).join(', ')), L('J\'ai testé', court(g.T, 6).join(' ; ')), L('Résultat', a.re === 'fait' ? 'changement en place' : 'retour en arrière, changement reporté'), L('Compte rendu', fin(a.rep.c))], g, ['amorel'].filter(w => G[w]), d, moins(no.n, no.L, a.am, a.seul));
}
return { ticket, matinee, admin, TITRES };
})();
/* =====================================================================
   Prêter les écrans des labs à une page : l'entreprise (5-page.js) et l'examen complet (sujets/4-page.js).

   Ecrans(o) déplace la vue d'un simulateur dans la section o.sec, lui donne l'entreprise (openPme), et la rend quand on la quitte.
     o = { sec, pick : la section et son accueil, nom : le bouton de retour, P() : l'entreprise, sous(k) : la ligne sous le nom d'une machine,
           brief(B) : remplir la colonne, fait(machine, commande), note() : quelque chose a changé, revient() : retour à l'accueil, seul() : 1 si aucune aide n'est permise }
   Un simulateur ne reçoit que H : { P, note, fait, brief, machine, navigateur, retour, seul }.
   ===================================================================== */
const Ecrans = o => {
const el = id => document.getElementById(id), esc = LabUI.esc, tx = s => typo(esc(s)), { sec, pick } = o;
let vue = null, muet = false;
const VUES = {
  net: { v: 'nlView', p: 'nlPick', b: '#nlBack', ic: 'net', n: 'Plan du réseau', ouvre: x => NetLab.openPme(H, x) },
  srv: { v: 'wsView', p: 'wsPick', b: '#wsBack', ic: 'server', n: 'SRV-DC1', ouvre: x => WinSrv.openPme(H, x || 'gui') },
  cli: { v: 'wsView', p: 'wsPick', b: '#wsBack', ic: 'pc', n: 'CLI-W11', ouvre: () => WinSrv.openPme(H, 'cli') },
  lin: { v: 'lxView', p: 'lxPick', b: '#lxBack', ic: 'linux', n: 'SRV-WEB', ouvre: () => LinuxUI.openPme(H) }
};

/* Une seule entreprise à la fois est branchée aux simulateurs : celle de la page où l'on agit */
const lie = () => { const p = o.P(); if (p && Pont.P !== p) Pont.lie(p); }; for (const t of ['pointerdown', 'keydown', 'focusin']) sec.addEventListener(t, lie, true);

/* ---------- Prêter un écran ---------- */
function porte(n, w) { if (w.moveBefore && n.isConnected) try { w.moveBefore(n, null); return; } catch (e) {} w.appendChild(n); }
const etiq = (V, t) => { const b = V.querySelector('.labnav .btn'); if (t) { b.dataset.t = b.innerHTML; b.innerHTML = svgI('left') + t; } else if (b.dataset.t) { b.innerHTML = b.dataset.t; delete b.dataset.t; } };
function rends() { if (!vue) return; const x = VUES[vue], V = el(x.v), L = el(x.p); vue = null; V.hidden = true; etiq(V); porte(V, L.parentNode); L.hidden = false; Volet.labo(); }
const H = { get P() { return o.P(); }, get seul() { return !!(o.seul && o.seul()); }, note: () => o.note(), fait: (m, c) => o.fait(m, c), brief: B => o.brief(B), navigateur, machine, retour() { rends(); if (!muet) o.revient(); } };
function quitte() { if (!vue) return; muet = true; try { document.querySelector(VUES[vue].b).click(); } finally { muet = false; } if (vue) rends(); }
function va(k, x) {
  lie(); const y = VUES[k], id = k !== 'net' && y.n;
  if (id && o.P().N.devs[id].off) { toast(`${id} est éteint. Ouvre le plan du réseau pour le rallumer.`); return; }
  /* SRV-DC1 et CLI-W11 partagent le même écran : seul l'onglet change */
  if (vue && el(VUES[vue].v) === el(y.v) && k !== 'net') { vue = k; y.ouvre(x); vise(); return; } if (vue === 'net' && k === 'net') { if (x) NetLab.act(x); return; }
  quitte(); const V = el(y.v); if (!V.hidden) document.querySelector(y.b).click();
  porte(V, sec); etiq(V, o.nom); vue = k; pick.hidden = true; y.ouvre(x); el(y.p).hidden = false; Volet.labo(); vise();
}
/* Au clavier, on reste où on était : le bouton de la machine ouverte, si rien d'autre n'a pris la main */
function vise() { const f = document.activeElement; if (f && f !== document.body && f.getClientRects().length) return; const b = [...sec.querySelectorAll(`.labview [data-va="${vue}"]`)].find(x => x.getClientRects().length); if (b) b.focus({ preventScroll: true }); }

/* ---------- Les boutons des machines : en court dans la colonne, en grand à l'accueil ---------- */
const allers = () => vue ? `<nav class="pm-va" aria-label="Machines">${Object.entries(VUES).map(([k, y]) => `<button class="chip" data-va="${k}" aria-pressed="${k === vue}">${svgI(y.ic)}${k === 'net' ? 'Plan' : y.n}</button>`).join('')}</nav>` : '';
const cartes = () => `<h3>Les machines</h3><div class="pm-mc">${Object.entries(VUES).map(([k, y]) => { const d = k !== 'net' && o.P().N.devs[y.n]; return `<button data-va="${k}">${svgI(y.ic)}<span><b>${esc(y.n)}</b><small>${tx(o.sous(k))}${d && d.off ? ' · éteint' : ''}</small></span>${svgI('right')}</button>`; }).join('')}</div>`;

/* ---------- Un appareil du plan qui est une vraie machine ---------- */
function machine(Z, d, courant) {
  const k = { srv: 'srv', cli: 'cli', lin: 'lin' }[d.hote], y = VUES[k], a = CiscoSim.n2ip;
  Z.innerHTML = `<div class="pm-mac"><h3>${svgI(y.ic)}${esc(d.id)}</h3><p>${tx(o.sous(k))}</p><dl><dt>Adresse</dt><dd>${d.ip == null ? 'aucune' : esc(a(d.ip))}</dd><dt>Câble</dt><dd>${d.off ? 'machine éteinte' : Pont.lien(d.hote) ? 'branché, voyant allumé' : 'pas de liaison, voyant éteint'}</dd></dl><div class="actions"><button class="btn primary" data-o${d.off ? ' disabled' : ''}>Ouvrir la machine</button><button class="btn" data-c>${d.off ? 'Allumer' : 'Éteindre'}</button></div><p class="empty">Ses réglages se font chez elle, pas sur le plan.</p></div>`;
  Z.querySelector('[data-o]').onclick = () => va(k); Z.querySelector('[data-c]').onclick = courant;
}

/* ---------- Un navigateur, sur un poste ---------- */
const adr = {}, PERMIS = /^(H[1-6]|P|UL|OL|LI|B|I|EM|STRONG|BR|HR|PRE|CODE|DIV|SPAN|CENTER|TABLE|TR|TD|TH|TBODY|THEAD)$/;
/* La page vient de fichiers que l'élève peut modifier : on ne garde que du texte et des balises simples, sans attribut */
function sain(h) { const f = n => n.nodeType === 3 ? esc(n.data) : n.nodeType !== 1 || /^(SCRIPT|STYLE|TITLE|HEAD)$/.test(n.tagName) ? '' : (x => PERMIS.test(n.tagName) ? `<${n.tagName}>${x}${/^(BR|HR)$/.test(n.tagName) ? '' : `</${n.tagName}>`}` : x)([...n.childNodes].map(f).join('')); return f(new DOMParser().parseFromString(h, 'text/html').body); }
function navigateur(B, h) {
  const u = adr[h] || 'http://intranet.tssr.lan'; B.innerHTML = `<form class="pm-nav"><input type="text" value="${esc(u)}" aria-label="Adresse de la page" spellcheck="false" autocomplete="off"><button class="btn mini">Ouvrir</button></form><div class="pm-web" role="status"><p class="empty">Ouvre une page pour voir ce que voit l'utilisateur.</p></div>`;
  B.querySelector('form').onsubmit = e => { e.preventDefault(); const v = B.querySelector('input').value.trim(); adr[h] = v; const r = Pont.web(h, v), Z = B.querySelector('.pm-web'); o.fait(PME.HOTES[h] ? h : Object.keys(PME.HOTES).find(k => PME.HOTES[k] === h) || h, 'navigateur ' + v);
    if (r.k === 'page') Z.innerHTML = `<div class="pm-page">${sain(r.b)}</div>`; else { const [a, c] = Tickets.vu(r); Z.innerHTML = `<div class="pm-ko">${svgI('alert')}<b>Cette page ne s'ouvre pas</b><p>${tx(a)}</p>${c ? `<code>${c}</code>` : ''}</div>`; } };
}
/* La machine ouverte à l'écran montre ce qui a changé ailleurs */
const maj = () => { if (vue === 'net') NetLab.maj(); else if (vue === 'cli' || vue === 'srv') WinSrv.maj(); };
return { va, quitte, allers, cartes, maj, get vue() { return vue; } };
};
/* =====================================================================
   La matinée au support, à l'écran : la file des tickets, l'horloge, les copies, le bilan. Le moteur est dans 3d-matinee.js.
   MatinPage(X) reçoit de 5-page.js ce dont elle a besoin : { S, P (lus à chaque fois), pose(p) change l'entreprise, ecrit, note, accueil, va, quitte, vue, esc, tx, par, vg, ouvreTicket }.
   file() : la carte complète, à l'accueil. barre() : la même en court, en haut de la colonne d'une machine. cable(B) branche les boutons des deux.
   ===================================================================== */
const MatinPage = X => {
const M = Matin, K = Tickets, G = PME.GENS, { esc, tx, par, vg } = X, m = () => X.S.m;
let ouvA = 0, arme = '', refus = null;
const reste = t => { const p = M.jugee(t); if (p == null || t.re != null) return ''; const n = M.limite(t, p) - m().h; return n >= 0 ? `reste ${M.duree(n)}` : `dépassé de ${M.duree(-n)}`; };
const etat = t => t.fh != null ? `fermé à ${M.heure(t.fh)}` : t.re != null ? `remarche depuis ${M.heure(t.re)}, reste à finir` : reste(t);
const puce = t => { const p = M.jugee(t); return `<i class="pm-p" data-p="${p || 0}">${p ? 'P' + p : 'À trier'}</i>`; }, la = () => m().T.map((t, k) => k).filter(k => m().T[k].la);
const casses = () => m().inc.filter(i => i.fin == null);
const appels = () => casses().length ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${casses().map(i => `<p><b>${M.heure(i.h)}</b> ${tx(i.x)}</p>`).join('')}<p>Ce n'était pas dans tes tickets. Regarde ce qui vient de changer.</p></div></div>` : '';

/* ---------- En court, dans la colonne d'une machine ---------- */
const barre = () => `<div class="pm-mb" data-mb>${barreIn()}</div>`;
const barreIn = () => `<p><b>${M.heure(m().h)}</b><span>${m().T.filter(t => t.fh != null).length} ticket${m().T.filter(t => t.fh != null).length > 1 ? 's' : ''} fermé${m().T.filter(t => t.fh != null).length > 1 ? 's' : ''} sur 3</span></p>${la().map(k => { const t = m().T[k]; return `<button data-mk="${k}" aria-pressed="${m().k === k}"${t.fh != null ? ' disabled' : ''}>${puce(t)}<span><b>${esc(K.prenom(t.w))}</b><small>${tx(etat(t) || 'priorité à fixer')}</small></span></button>`; }).join('')}${appels()}<button class="btn mini" data-mf>File des tickets et copies</button>`;

/* ---------- En entier, à l'accueil ---------- */
const choixDe = (k, q, L, v) => `<div class="pm-tri" role="group" aria-label="${q}"><span>${q}</span>${L.map(([n, d], i) => `<button class="chip" data-tri="${k}:${q[0]}:${i}" aria-pressed="${v === i}" title="${esc(d)}">${tx(n)}</button>`).join('')}</div>`;
function ligne(k) {
  const t = m().T[k], T = K.get(t.id), p = M.jugee(t), q = M.de(m(), k).qi, act = m().k === k, fini = t.fh != null;
  return `<li class="pm-lt" data-l="${k}"${act ? ' data-act' : ''}${fini ? ' data-fini' : ''}><div class="pm-lh">${puce(t)}<b>${esc(G[t.w].n)}</b><small>arrivé à ${M.heure(t.arr)}${etat(t) ? ', ' + tx(etat(t)) : ''}</small></div>${fini ? '' : `<blockquote class="pm-msg">${par(t.msg)}</blockquote>
   <div class="pm-qs">${t.q[q] ? `<div class="pm-qr"><b>${tx(T.questions[q][0])}</b><p>${tx(t.q[q])}</p></div>` : `<button class="chip" data-tou="${k}">${tx(T.questions[q][0])}</button>`}${t.pq ? `<div class="pm-qr"><b>Qu'est-ce qui presse ? Avez-vous une autre solution ?</b><p>${tx(t.pq)}</p></div>` : `<button class="chip" data-pre="${k}">Qu'est-ce qui presse ? Avez-vous une autre solution ?</button>`}</div>
   ${choixDe(k, 'Impact', M.IMPACT, t.im)}${choixDe(k, 'Urgence', M.URGENCE, t.ur)}
   <div class="actions">${act ? '<button class="btn" data-vf>Voir sa fiche</button>' : `<button class="btn primary" data-mk="${k}"${p == null ? ' disabled' : ''}>${m().pris.some(x => x.k === k) ? 'Reprendre ce ticket' : 'Prendre ce ticket'}</button>`}<span class="empty">${p == null ? 'Choisis d\'abord l\'impact et l\'urgence.' : `Priorité P${p} : ça doit remarcher avant ${M.heure(M.limite(t, p))}.`}</span></div>`}</li>`;
}
const tableau = () => `<div class="nl-tw"><table class="pm-t pm-pr"><tr><th>Impact</th>${M.URGENCE.map(x => `<th>${tx(x[0])}</th>`).join('')}</tr>${M.IMPACT.map((x, i) => `<tr><td data-l="Impact"><b>${tx(x[0])}</b></td>${M.URGENCE.map((u, j) => `<td data-l="${esc(u[0])}">P${M.PRIO[i][j]}</td>`).join('')}</tr>`).join('')}</table></div>`;
const regles = () => `${tableau()}<ul>${[...M.IMPACT, ...M.URGENCE].map(([a, b]) => `<li><b>${tx(a)}</b> : ${tx(b)}.</li>`).join('')}<li>Délais : ${Object.entries(M.DELAI).map(([p, n]) => `P${p}, ${M.duree(n)}`).join(' ; ')}. Ils comptent depuis l'arrivée du ticket jusqu'à ce que ça remarche.</li></ul>`;
const notion = () => { const n = M.NOTION; return `${n.p.map(x => `<p>${tx(x)}</p>`).join('')}<h3 class="pm-h4">Les mots à connaître</h3><dl>${n.mots.map(([a, b]) => `<dt>${tx(a)}</dt><dd>${tx(b)}</dd>`).join('')}</dl><p class="empty">${tx(n.but)} À savoir avant : ${tx(n.pre)}</p><p class="empty">${tx(window.SAVOIRS_TXT('pme', M.id))} Hors cours. Sources lues le ${n.lu} : ${n.sources.map(([a, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${tx(a)}</a>`).join(', ')}.</p>`; };
const copies = () => `<p class="empty">Pendant la matinée, les boutons « Annuler » des machines sont retirés : en vrai, ils n'existent pas. Pour revenir en arrière, il faut une copie faite avant.</p><ul class="pm-cop">${Object.entries(M.COPIES).map(([id, [g, a, b]]) => { const c = m().cop[id]; return `<li><b>${id}</b><small>${c ? `copie de ${M.heure(c.h)}` : 'aucune copie'}</small><button class="btn mini" data-cop="${id}">Copier, ${a} min</button>${c ? `<button class="btn mini" data-rem="${id}">${arme === id ? 'Confirmer' : `Remettre, ${b} min`}</button>` : ''}</li>`; }).join('')}</ul>${Object.entries(M.VRAIE).map(([g, x]) => `<p class="empty">${{ net: 'Routeurs et switchs', lin: 'SRV-WEB', dc: 'SRV-DC1' }[g]}. ${tx(x)}</p>`).join('')}`;
const passe = L => `<ul class="pm-ev">${L.map(e => `<li data-k="${e.k}"><b>${M.heure(e.h)}</b><span>${tx(e.x)}</span></li>`).join('')}</ul>`;
const NOMA = ['Question pour t\'orienter', 'Méthode', 'Réponse expliquée'], BA = ['Par quoi commencer ? Un indice', 'Voir la méthode', 'Voir la réponse', 'Cacher'];
function file() {
  const x = m(), s = M.S[x.s], tous = x.T.every(t => t.fh != null), nf = x.T.filter(t => !t.la).length;
  return `<div class="card pm-matin" data-mfile><header><div><span class="eyebrow">Une matinée au support${x.seul ? ', sans aide' : ''}</span><h2 class="q">${tx(s.t)}</h2></div><p class="pm-hor" role="timer" aria-label="Heure simulée"><b>${M.heure(x.h)}</b><small>heure simulée</small></p></header>
   <p>Fixe la priorité de chaque ticket, puis choisis par lequel commencer. Tu peux changer de ticket quand tu veux. Une question ou un test prend ${M.COUT.t} min, un changement ${M.COUT.m} min. Lire et réfléchir ne coûte rien.</p>
   ${s.elec ? `<p class="pm-avis">${svgI('info')}<span>${x.el ? 'L\'électricien est passé.' : `À savoir : à ${M.heure(s.elec)}, l'électricien coupe une minute l'armoire réseau du siège. R-SIEGE et SW-SIEGE vont redémarrer. Les serveurs sont sur onduleur (une batterie) : eux restent allumés.`}</span></p>` : ''}
   ${appels()}<ol class="pm-lts">${la().map(ligne).join('')}</ol>${nf ? `<p class="empty">La matinée ne fait que commencer : d'autres tickets peuvent arriver.</p>` : ''}
   ${x.seul || tous ? '' : `<div>${ouvA ? `<div class="hint texte"><b>${NOMA[ouvA - 1]}</b><br>${tx(M.aide(x, ouvA))}</div>` : ''}<button class="link" data-ma>${BA[ouvA]}</button></div>`}
   ${refus ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${refus.map(r => `<p>${tx(r)}</p>`).join('')}</div></div>` : ''}
   <details class="ci-notion" data-d="mr"${x.pris.length ? '' : ' open'}><summary>${svgI('list')}<span>Le tableau des priorités et les délais</span></summary>${regles()}</details>
   <details class="ci-notion" data-d="mn"><summary>${svgI('book')}<span>La notion : impact, urgence, priorité</span></summary>${notion()}</details>
   <details class="ci-notion" data-d="mc"><summary>${svgI('redo')}<span>Copies et retour en arrière</span></summary>${copies()}</details>
   <details class="ci-notion" data-d="me"><summary>${svgI('clock')}<span>Ce qui s'est passé ce matin</span></summary>${passe(x.ev.slice().reverse())}</details>
   <div class="actions"><button class="btn${tous ? ' primary' : ''}" data-mfin${tous ? '' : ' disabled'}>Finir la matinée</button><button class="btn" data-mstop>${arme === 'stop' ? 'Confirmer : abandonner' : 'Abandonner la matinée'}</button></div></div>`;
}

/* ---------- Le bilan ---------- */
function noteHtml(o) { const d = L => `<div><ul>${L.map(c => `<li data-n="${c.p >= c.m ? 'plein' : c.p ? 'part' : 'nul'}"><b>${tx(c.n)}</b><i>${vg(c.p)} / ${c.m}</i><span>${tx(c.x)}</span></li>`).join('')}</ul></div>`; return `<h3>Ta note : ${vg(o.n)} sur 20</h3><div class="pm-note">${d(o.L.slice(0, 4))}${d(o.L.slice(4))}</div>${o.n < 10 ? '<p class="empty">Une note sous 10 sur 20 : dans tes compétences, cette matinée compte comme « guidée ».</p>' : ''}`; }
function bilan(f) {
  const s = M.S[f.s], B = M.BILAN;
  return `<div class="card pm-fin"><div class="ci-done">${svgI('check')}Matinée finie à ${M.heure(f.h)}. ${tx(f.txt)}</div>${noteHtml(f.no)}
   <h3>Tes trois tickets</h3><div class="nl-tw"><table class="pm-t"><tr><th>Ticket</th><th>Ta priorité</th><th>La bonne</th><th>Limite</th><th>Remarchait à</th></tr>${f.T.map((t, k) => { const p = M.PRIO[s.T[k].imp][s.T[k].urg]; return `<tr><td><b>${esc(G[t.w].n)}</b><br>« ${tx(K.get(t.id).t)} »</td><td>P${t.p}</td><td>P${p}</td><td>${M.heure(t.arr + M.DELAI[p])}</td><td>${M.heure(t.re)}</td></tr>`; }).join('')}</table></div><ul>${s.T.map(x => `<li><b>${esc(G[x.w].n)}</b> : ${tx(x.vrai)}</li>`).join('')}</ul>
   ${f.T.map(t => { const c = K.cause(t); return `<details class="ci-notion"><summary>${svgI('list')}<span>${esc(G[t.w].n)} : la cause, un modèle, ta démarche</span></summary><p><b>Cause.</b> ${tx(c.cause)}</p><p><b>Fait.</b> ${tx(c.fait)}</p><p><b>Vérifié.</b> ${tx(K.get(t.id).verifie)}</p><p><b>Ton compte rendu.</b> ${par([t.rep.c, t.rep.a, t.rep.v].join('\n'))}</p>${t.dem ? `<ul>${t.dem.map(d => `<li><b>${tx(d.n)}, ${vg(d.p)} sur ${d.m}.</b> ${tx(d.x)}</li>`).join('')}</ul>` : ''}</details>`; }).join('')}
   <details class="ci-notion"><summary>${svgI('clock')}<span>Le déroulé de ta matinée</span></summary>${passe(f.ev)}</details>
   ${X.brouillon(f)}<h3>À retenir</h3><ul>${B.retenir.map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3>Le piège classique</h3><p>${tx(B.piege)}</p><h3>Dans une vraie entreprise</h3><p>${tx(B.vrai)}</p>
   <div class="actions"><button class="btn primary" data-matin="1">Une autre matinée, sans aide</button><button class="btn" data-ok>Terminé</button></div></div>`;
}
const carte = () => { const F = X.S.f[M.id] || [], n = F.length, d = F[n - 1]; return `<div class="card pm-carte"><span class="eyebrow">Environ ${M.min} min${n ? ` · réussie ${n} fois · dernière note : ${vg(d.n)} sur 20` : ''}</span><h3>${tx(M.t)}</h3><p>Trois tickets, un seul technicien. Tu fixes les priorités, tu tiens les délais, et une erreur gêne vraiment quelqu'un. Quatre matinées différentes, avec des pannes tirées au hasard. ${n ? '' : 'À faire après un ou deux tickets seuls.'}</p><div class="actions">${n ? '<button class="btn primary" data-matin="1">Autre matinée, sans aide</button><button class="btn" data-matin="">Avec aide</button>' : '<button class="btn primary" data-matin="">Commencer la matinée</button>'}</div></div>`; };

/* ---------- Les gestes ---------- */
/* Après chaque geste : le temps a passé, quelqu'un arrive ou appelle. Seules les barres se redessinent : le texte en cours de frappe ne bouge pas. */
function apres(tout) { if (!m()) return; const N = M.regarde(X.P, m(), tout); N.forEach(x => toast(typo(x))); document.querySelectorAll('[data-mb]').forEach(e => { e.innerHTML = barreIn(); prises(e); }); const e = document.querySelector('#pmPick [data-mfile]');
  if (e && !e.contains(document.activeElement)) { const D = [...e.querySelectorAll('details[open]')].map(d => d.dataset.d); e.outerHTML = file(); const n = document.querySelector('#pmPick [data-mfile]'); n.querySelectorAll('details').forEach(d => { d.open = D.includes(d.dataset.d); }); cable(n); }
  if (N.length && X.vue === 'net') NetLab.maj(); return N; }
function prend(k) {
  const t = m().T[k]; if (M.jugee(t) == null) { X.quitte(); X.accueil(); const e = document.querySelector(`[data-l="${k}"]`); if (e) { e.scrollIntoView({ block: 'center' }); const b = e.querySelector('button'); if (b) b.focus({ preventScroll: true }); } return toast('Fixe d\'abord la priorité de ce ticket.'); }
  refus = null; M.prend(X.P, m(), k); X.ouvreTicket(k); apres(); X.ecrit(); X.redis(); if (!X.vue) fiche();
}
/* À l'accueil, la fiche du ticket est sous la file : on y va */
function fiche() { const F = document.getElementById('pmFiche'); if (!F) return; F.scrollIntoView({ block: 'start' }); const b = F.querySelector('[data-q],button'); if (b) b.focus({ preventScroll: true }); }
function prises(B) { B.querySelectorAll('[data-mk]').forEach(b => { b.onclick = () => prend(+b.dataset.mk); }); B.querySelectorAll('[data-mf]').forEach(b => { b.onclick = () => { X.quitte(); X.accueil(); vHaut(); }; }); }
function cable(B) {
  const tous = (s, f) => B.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); }), refait = foc => { apres(); X.ecrit(); X.accueil(); if (foc) { const e = document.querySelector(foc); if (e) e.focus({ preventScroll: true }); } }, x = m(); prises(B);
  tous('[data-tou]', b => { M.touche(X.P, x, +b.dataset.tou); refait(`[data-l="${b.dataset.tou}"] [data-tri]`); }); tous('[data-pre]', b => { M.presse(x, +b.dataset.pre); refait(`[data-l="${b.dataset.pre}"] [data-tri]`); });
  tous('[data-tri]', b => { const [k, q, i] = b.dataset.tri.split(':'); x.T[k][q === 'I' ? 'im' : 'ur'] = +i; refait(`[data-tri="${b.dataset.tri}"]`); });
  tous('[data-vf]', fiche); tous('[data-ma]', () => { ouvA = (ouvA + 1) % 4; if (ouvA) { x.am = Math.max(x.am, ouvA === 3 ? 2 : 1); AIDE('pme', M.id, x.s); } refait('[data-ma]'); });
  tous('[data-cop]', b => { M.copie(X.P, x, b.dataset.cop); toast(`Copie de ${b.dataset.cop} faite.`); refait(`[data-cop="${b.dataset.cop}"]`); });
  tous('[data-rem]', b => { const id = b.dataset.rem; if (arme !== id) return sur(id); arme = ''; M.remet(X.P, x, id); X.pose(X.P); toast(`${id} est comme à ${M.heure(x.cop[id].h)}.`); refait(`[data-cop="${id}"]`); });
  tous('[data-mstop]', () => { if (arme !== 'stop') return sur('stop'); arme = ''; X.arrete(); });
  tous('[data-mfin]', () => { const r = M.finit(X.P, x); if (!r.ok) { refus = ['La matinée ne peut pas finir : quelque chose ne va pas dans l\'entreprise.', ...r.grave]; r.N.forEach(n => toast(typo(n))); return refait('[data-mfin]'); } refus = null; X.finit(); });
}
function sur(k) { arme = k; X.accueil(); const e = document.querySelector(k === 'stop' ? '[data-mstop]' : `[data-rem="${k}"]`); if (e) e.focus({ preventScroll: true }); setTimeout(() => { if (arme === k) { arme = ''; if (m() && !X.vue) X.accueil(); } }, 5000); }
const neuf = () => { ouvA = 0; arme = ''; refus = null; };
return { barre, file, cable, prises, apres, bilan, carte, neuf };
};
/* =====================================================================
   Le niveau administrateur, à l'écran : préparer un changement, le mener, le clore ; conduire un incident grave. Le moteur est dans 3f-administrateur.js.
   AdminPage(X) reçoit la même chose que MatinPage (5a-) : { S, P, vue, esc, tx, par, vg, ecrit, accueil, quitte, pose, finitA, arreteA, tab }.
   file() : la carte complète, à l'accueil. barre() : la même en court, dans la colonne d'une machine.
   ===================================================================== */
const AdminPage = X => {
const A = Admin, M = Matin, { esc, tx, par, vg, tab } = X, m = () => X.S.a, inc = () => m().g === 'incident', F = () => A.FICHE[m().g];
let ouvA = 0, arme = '', refus = null;
const heure = M.heure, alerte = (L, x = '') => `<div class="pm-al" role="alert">${svgI('alert')}<div>${L.map(r => `<p>${tx(r)}</p>`).join('')}${x}</div></div>`, det = (d, ic, t, h, ouvert) => `<details class="ci-notion" data-d="${d}"${ouvert ? ' open' : ''}><summary>${svgI(ic)}<span>${t}</span></summary>${h}</details>`;
const passe = L => `<ul class="pm-ev">${L.map(e => `<li data-k="${e.k}"><b>${heure(e.h)}</b><span>${tx(e.x)}</span></li>`).join('')}</ul>`;
const puces = (a, L, v) => `<div class="pm-qs">${L.map((x, i) => `<button class="chip" data-${a}="${i}" aria-pressed="${Array.isArray(v) ? v.includes(i) : v === i}">${tx(x)}</button>`).join('')}</div>`;
const texte = (k, l, d, n = 3) => `<label class="pm-l">${l}${d ? `<small>${tx(d)}</small>` : ''}<textarea class="castx" rows="${n}" data-t="${k}">${esc(m().rep[k] || '')}</textarea></label>`;
const pts = L => `<ul class="pm-pts">${L.map(x => `<li class="${x.ok ? 'ok' : ''}">${svgI(x.ok ? 'check' : 'info')}<span>${tx(x.n)}${x.d ? '<em> : déclaré par toi</em>' : x.ok ? '' : `<em> : pas trouvé dans ton texte.</em> <button class="link" data-adec="${esc(x.n)}">Je l'ai écrit autrement</button>`}</span></li>`).join('')}</ul>`;
const notion = () => { const n = F(); return `${n.p.map(x => `<p>${tx(x)}</p>`).join('')}<h3 class="pm-h4">Les mots à connaître</h3><dl>${n.mots.map(([a, b]) => `<dt>${tx(a)}</dt><dd>${tx(b)}</dd>`).join('')}</dl><p class="empty">${tx(n.but)} À savoir avant : ${tx(n.pre)}</p><p class="empty">${tx(window.SAVOIRS_TXT('pme', n.id))} Hors cours. Sources lues le ${n.lu} : ${n.sources.map(([a, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${tx(a)}</a>`).join(', ')}.</p>`; };
const copies = () => `<p class="empty">${inc() ? 'Une copie de chaque machine est faite chaque jour à midi. En remettre une efface tout ce qui a changé depuis.' : 'Les boutons « Annuler » des machines sont retirés : pour revenir en arrière, il faut une copie faite avant.'}</p><ul class="pm-cop">${Object.entries(M.COPIES).map(([id, [g, a, b]]) => { const c = m().cop[id]; return `<li><b>${id}</b><small>${c ? `copie ${c.j ? `d'${c.j}` : `de ${heure(c.h)}`}` : 'aucune copie'}</small>${inc() ? '' : `<button class="btn mini" data-acop="${id}">Copier, ${a} min</button>`}${c ? `<button class="btn mini" data-arem="${id}">${arme === id ? 'Confirmer' : `Remettre, ${b} min`}</button>` : ''}</li>`; }).join('')}</ul>${Object.entries(M.VRAIE).map(([g, x]) => `<p class="empty">${{ net: 'Routeurs et switchs', lin: 'SRV-WEB', dc: 'SRV-DC1' }[g]}. ${tx(x)}</p>`).join('')}`;
const NOMA = ['Question pour t\'orienter', 'Méthode', 'Réponse expliquée'], BA = ['Indice', 'Voir la méthode', 'Voir la réponse', 'Cacher'];
const aide = () => { const x = m(), L = inc() ? A.aideInc(x) : x.et === 0 ? A.aidePrep(x) : A.ch(x).aide(A.val(x)); return x.seul || x.et === 2 ? '' : `<div>${ouvA ? `<div class="hint texte"><b>${NOMA[ouvA - 1]}</b><br>${par(L[ouvA - 1])}</div>` : ''}<button class="link" data-aa>${BA[ouvA]}</button></div>`; };
const horloge = () => m().g === 'changement' && m().et === 0 ? '' : `<p class="pm-hor" role="timer" aria-label="Heure simulée"><b>${heure(m().h)}</b><small>heure simulée</small></p>`;
const ctl = () => m().ctl ? `<div class="pm-ctl"><p class="pm-st">Essai de ${heure(m().ctl.h)}</p><ul class="pm-pts">${m().ctl.L.map(x => `<li class="${x.ok ? 'ok' : ''}">${svgI(x.ok ? 'check' : 'x')}<span>${tx(x.n)}</span></li>`).join('')}</ul></div>` : '';
const appels = () => { const L = m().ev.filter(e => e.k === 'appel' && m().h - e.h <= 30 && (!inc() || m().re == null)).slice(-1); return L.length ? alerte(L.map(e => `${heure(e.h)} : ${e.x}`)) : ''; };
const etapes = () => `<ol class="pm-or">${m().or.map(i => `<li><span>${tx(A.ch(m()).E[i])}</span></li>`).join('')}</ol>`;
const limites = () => `<p class="pm-avis">${svgI('clock')}<span>Fin de la fenêtre : ${heure(m().fin)}. ${m().h0 + A.DECIDE < m().fin ? `À ${heure(m().h0 + A.DECIDE)}, si ça ne marche pas, tu reviens en arrière.` : 'Si ça ne marche pas d\'ici là, tu reviens en arrière avant.'}</span></p>`;
const suivant = () => m().re != null ? 'Dis à tout le monde que c\'est fini.' : `Prochain message attendu avant ${heure(A.du(m()))}.`;

/* ---------- Préparer ---------- */
function prepare() {
  const x = m(), s = A.ch(x);
  return `<blockquote class="pm-msg">${par(s.dem(A.val(x)))}</blockquote>${det('n', 'book', x.seul ? 'La notion' : 'À lire d\'abord : la notion', notion())}
   ${det('ag', 'cal', 'L\'agenda et les règles de l\'entreprise', `${tab(A.AGENDA)}${s.note ? `<p><b>Cette semaine.</b> ${tx(s.note)}</p>` : ''}<ul>${A.REGLE.map(r => `<li>${tx(r)}</li>`).join('')}</ul>`, 1)}
   <h3 class="pm-h4">1. Qui sera coupé pendant l'intervention ?</h3>${puces('im', A.SERVICES, x.im)}
   <h3 class="pm-h4">2. Quand intervenir ?</h3>${puces('cr', A.CRENEAUX.map(c => c[0]), x.cr)}
   <h3 class="pm-h4">3. Dans quel ordre ?</h3><ol class="pm-or">${x.or.map((e, i) => `<li><span>${tx(s.E[e])}</span><button class="btn mini" data-mv="${i}:-1" aria-label="Monter : ${esc(s.E[e])}"${i ? '' : ' disabled'}>${svgI('up')}</button><button class="btn mini" data-mv="${i}:1" aria-label="Descendre : ${esc(s.E[e])}"${i < x.or.length - 1 ? '' : ' disabled'}>${svgI('down')}</button></li>`).join('')}</ol>
   <h3 class="pm-h4">4. Prévenir et prévoir</h3>${texte('an', 'L\'annonce aux personnes touchées', 'Quand, quoi, combien de temps.')}${texte('ra', 'Ton retour en arrière', 'Ce que tu remets, à quel moment tu décides, qui tu préviens.')}
   ${x.al && x.al.length ? `<div class="pm-qr"><b>Alice Morel</b><p>Je ne peux pas encore accepter.</p>${x.al.map(([a, b]) => `<p><b>${tx(a)}.</b> ${tx(b)}</p>`).join('')}</div>${x.al.some(d => /annonce|retour/.test(d[0])) ? pts([...A.points(A.annonce(x), x.rep.an, x.d), ...A.points(A.RETOUR, x.rep.ra, x.d)]) : ''}` : ''}
   ${refus ? alerte(refus, '<button class="btn mini" data-aremet>Remettre l\'entreprise comme avant</button>') : ''}${aide()}
   <p class="empty">Tu peux ouvrir les machines pour regarder. Ne change rien avant l'accord d'Alice.</p><div class="actions"><button class="btn primary" data-asou>Envoyer à Alice</button>${stop()}</div>`;
}
const stop = () => `<button class="btn" data-astop>${arme === 'stop' ? 'Confirmer : abandonner' : 'Abandonner'}</button>`;
/* ---------- Intervenir ---------- */
function intervient() {
  const x = m();
  return `<p>Alice : « C'est bon pour moi, vas-y. Je reste joignable. » Un test prend ${M.COUT.t} min, un changement ${M.COUT.m} min. Lire et réfléchir ne coûte rien.</p>${limites()}${appels()}<h3 class="pm-h4">Ton plan</h3>${etapes()}
   ${det('mc', 'redo', 'Copies et retour en arrière', copies(), !Object.keys(x.cop).length)}${det('de', 'doc', 'Rappel de la demande', `<p>${par(A.ch(x).dem(A.val(x)))}</p>`)}${det('me', 'clock', 'Ce qui s\'est passé', passe(x.ev.slice().reverse()))}
   ${ctl()}${refus ? alerte(refus) : ''}${aide()}<div class="actions"><button class="btn" data-ctl>Essayer le résultat attendu, ${M.COUT.t + 1} min</button><button class="btn primary" data-afin>Terminer l'intervention</button>${stop()}</div>`;
}
/* ---------- Clore ---------- */
function clore() {
  const x = m(), f = x.re === 'fait';
  return `<div class="ci-done">${svgI('check')}${f ? 'Le changement est en place.' : 'L\'entreprise est comme avant. Le changement est reporté.'}</div>
   <h3 class="pm-h4">Quelles lignes de la documentation faut-il corriger ?</h3><p class="empty">Aucune, si rien n'a changé.</p>${puces('dl', A.LIGNES, x.doc)}
   ${texte('fi', 'Le message de fin aux personnes touchées')}${texte('c', 'Le compte rendu dans l\'historique', f ? 'Ce que tu as changé, comment tu as vérifié, comment revenir en arrière.' : 'Ce qui a bloqué, le retour en arrière, comment tu as vérifié, la suite.', 4)}
   ${x.ver ? pts([...A.points(A.FINI, x.rep.fi, x.d), ...A.points(A.crPts(x), x.rep.c, x.d)]) : ''}<div class="actions"><button class="btn primary" data-aclos>${x.ver ? 'Clore le changement' : 'Relire et clore'}</button></div>`;
}
/* ---------- L'incident grave ---------- */
const tri = (q, L, v) => `<div class="pm-tri" role="group" aria-label="${q}"><span>${q}</span>${L.map(([n, d], i) => `<button class="chip" data-gr="${q[0]}:${i}" aria-pressed="${v === i}" title="${esc(d)}">${tx(n)}</button>`).join('')}</div>`;
function conduit() {
  const x = m(), k = x.re != null ? 'fin' : x.com.length ? 'point' : 'deb';
  return `${x.re != null ? `<div class="ci-done">${svgI('check')}Tout le monde peut de nouveau travailler, depuis ${heure(x.re)}.</div>` : `<p>${tx(x.ev[0].x)}</p>`}${appels()}
   ${det('n', 'book', x.seul ? 'La notion' : 'À lire d\'abord : la notion', notion())}
   <h3 class="pm-h4">À quel point est-ce grave ?</h3>${tri('Impact', M.IMPACT, x.i)}${tri('Urgence', M.URGENCE, x.u)}${x.i != null && x.u != null ? `<p class="empty">Priorité P${M.prio(x.i, x.u)}.</p>` : ''}
   <h3 class="pm-h4">Prévenir tout le monde</h3><p class="empty">${tx(suivant())} Un message prend 3 min.</p>${x.com.length ? `<ul class="pm-ev">${x.com.map(c => `<li data-k="${c.ok ? 'ok' : ''}"><b>${heure(c.h)}</b><span>${par(c.x)}${c.ok ? '' : `<em> Il manquait : ${tx(c.non.join(', '))}.</em>`}</span></li>`).join('')}</ul>` : ''}${k === 'fin' && x.com.some(c => c.k === 'fin') ? '' : `${texte('ms', A.COM[k].t, k === 'fin' ? 'Ça remarche, et quoi faire en cas de problème.' : k === 'deb' ? 'Ce qui ne marche pas, que tu t\'en occupes, et l\'heure du prochain message.' : 'Où tu en es, et l\'heure du prochain message.')}<button class="btn mini" data-ams>Envoyer à tout le monde</button>`}
   <h3 class="pm-h4">Rétablir</h3><p>Ouvre les machines, à droite. Un test prend ${M.COUT.t} min, un changement ${M.COUT.m} min. L'onglet Historique dit ce qui a changé hier.</p>
   ${det('mc', 'redo', 'Copies et retour en arrière', copies())}${det('me', 'clock', 'Ce qui s\'est passé', passe(x.ev.slice().reverse()))}
   ${refus ? alerte(refus) : ''}${aide()}<div class="actions"><button class="btn${x.re != null ? ' primary' : ''}" data-aclot${x.re == null ? ' disabled' : ''}>Fin de l'incident</button>${stop()}</div>`;
}
const retour = () => `<div class="ci-done">${svgI('check')}Incident terminé. Reste à en tirer une leçon.</div><h3 class="pm-h4">Ce qui s'est passé, heure par heure</h3>${passe(m().ev)}
   ${texte('c', 'La cause, et ce qui a permis de rétablir', 'Des faits : quelle machine, quel réglage.')}${texte('a', 'Ce qu\'on change pour que ça n\'arrive plus', 'Une action précise. Cherche ce qui a permis l\'erreur, pas un coupable.')}${m().ver ? pts(A.bilP(m())) : ''}<div class="actions"><button class="btn primary" data-aclos>${m().ver ? 'Clore l\'incident' : 'Relire et clore'}</button></div>`;

const PH = ['Préparer', 'Intervenir', 'Clore'];
function file() {
  const x = m(), t = inc() ? 'Tout est arrêté' : A.ch(x).t;
  return `<div class="card pm-matin pm-admin" data-afile><header><div><span class="eyebrow">${inc() ? 'Incident grave' : `Changement, étape ${x.et + 1} sur 3 : ${PH[x.et].toLowerCase()}`}${x.seul ? ', sans aide' : ''}</span><h2 class="q">${tx(t)}</h2></div>${horloge()}</header>${inc() ? x.et === 2 ? retour() : conduit() : [prepare, intervient, clore][x.et]()}</div>`;
}
/* ---------- En court, dans la colonne d'une machine ---------- */
const barre = () => `<div class="pm-mb" data-ab>${barreIn()}</div>`;
function barreIn() {
  const x = m(); if (inc()) return `<p><b>${heure(x.h)}</b><span>${x.re != null ? 'tout remarche' : 'toujours coupé'}</span></p>${appels()}<p class="empty">${tx(x.et === 2 ? 'Reste à écrire le bilan.' : suivant())}</p><button class="btn mini" data-af>Messages et copies</button>`;
  if (x.et === 0) return `<p>Tu prépares un changement : regarde, mais ne change rien encore.</p><button class="btn mini" data-af>Revenir à ma préparation</button>`;
  return x.et === 2 ? `<p>L'intervention est terminée.</p><button class="btn mini" data-af>Clore le changement</button>` : `<p><b>${heure(x.h)}</b><span>fin à ${heure(x.fin)}</span></p>${appels()}${etapes()}${ctl()}<button class="btn mini" data-ctl>Essayer le résultat, ${M.COUT.t + 1} min</button><button class="btn mini" data-af>Plan et copies</button>`;
}

/* ---------- Le bilan ---------- */
function bilan(f) {
  const g = A.FICHE[f.g], s = f.g === 'incident' ? A.IN[f.s] : A.CH[f.s], v = f.g === 'incident' ? null : s.V[f.v], d = L => `<div><ul>${L.map(c => `<li data-n="${c.p >= c.m ? 'plein' : c.p ? 'part' : 'nul'}"><b>${tx(c.n)}</b><i>${vg(c.p)} / ${c.m}</i><span>${tx(c.x)}</span></li>`).join('')}</ul></div>`, n = Math.ceil(f.no.L.length / 2);
  return `<div class="card pm-fin"><div class="ci-done">${svgI('check')}${f.g === 'incident' ? 'Incident clos' : f.re === 'fait' ? 'Changement clos' : 'Changement reporté proprement'}. ${tx(f.txt)}</div>${f.g === 'incident' ? `<h3>Ce qui s'était passé</h3><p>${tx(s.cause)}</p>` : ''}
   <h3>Ta note : ${vg(f.no.n)} sur 20</h3><div class="pm-note">${d(f.no.L.slice(0, n))}${d(f.no.L.slice(n))}</div>${f.no.n < 10 ? '<p class="empty">Une note sous 10 sur 20 : dans tes compétences, cela compte comme « guidé ».</p>' : ''}
   <h3>Ton texte et un modèle</h3><div class="pm-cmp"><dl class="pm-cr"><dt>${f.g === 'incident' ? 'Cause et rétablissement' : 'Compte rendu'}</dt><dd>${par(f.rep.c || '')}</dd>${f.rep.a ? `<dt>Pour que ça n'arrive plus</dt><dd>${par(f.rep.a)}</dd>` : ''}</dl><dl class="pm-cr mod">${f.g === 'incident' ? `<dt>Cause et rétablissement</dt><dd>${tx(s.cause)} ${tx(s.fait)}</dd><dt>Pour que ça n'arrive plus</dt><dd>Un changement se prépare, se fait relire et se teste avant de partir. Une alerte de supervision aurait prévenu dès la veille au soir.</dd>` : `<dt>Fait</dt><dd>${tx(s.fait(v))}</dd><dt>Pourquoi</dt><dd>Pour ${tx(s.pourquoi)}.</dd><dt>Vérifié</dt><dd>Depuis le siège et l'agence, tout ce qui était attendu répond.</dd><dt>Retour en arrière</dt><dd>Remettre les copies faites avant l'intervention.</dd>`}</dl></div><p class="empty">L'appli cherche des mots, elle ne juge pas ton style : compare toi-même.</p>
   ${det('fe', 'clock', 'Le déroulé', passe(f.ev))}${X.brouillon(f)}<h3>À retenir</h3><ul>${g.retenir.map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3>Le piège classique</h3><p>${tx(s.piege || g.piege)}</p><h3>Dans une vraie entreprise</h3><p>${tx(s.vrai || g.vrai)}</p>${f.g === 'changement' && f.re === 'fait' ? '<p class="empty">Pour que les autres tickets restent justes, la simulation remet ensuite l\'entreprise dans sa configuration habituelle.</p>' : ''}
   <div class="actions"><button class="btn primary" data-admin="${f.g}:1">${f.g === 'incident' ? 'Un autre incident' : 'Un autre changement'}, sans aide</button><button class="btn" data-ok>Terminé</button></div></div>`;
}
const CARTE = { changement: 'Trois changements à préparer, à faire accepter, puis à mener dans une fenêtre de temps. Tu choisis le moment, l\'ordre, et comment revenir en arrière.', incident: 'Toute l\'entreprise appelle en même temps. Tu préviens, tu rétablis, puis tu écris le bilan. Trois causes possibles.' };
const cartes = () => `<div class="pm-tks">${Object.values(A.FICHE).map(g => { const L = X.S.f[g.id] || [], n = L.length, d = L[n - 1]; return `<div class="card pm-tk"><span class="eyebrow">Environ ${g.min} min${n ? ` · réussi ${n} fois · dernière note : ${vg(d.n)} sur 20` : ''}</span><h3>${tx(g.t)}</h3><p>${tx(CARTE[g.id])}</p><div class="actions">${n ? `<button class="btn primary" data-admin="${g.id}:1">Un autre, sans aide</button><button class="btn" data-admin="${g.id}:">Avec aide</button>` : `<button class="btn primary" data-admin="${g.id}:">Commencer</button>`}</div></div>`; }).join('')}</div>`;

/* ---------- Les gestes ---------- */
/* Après chaque geste : le temps a passé, quelqu'un appelle. Le texte en cours de frappe ne bouge pas. */
function apres() {
  if (!m()) return; A.regarde(X.P, m()).forEach(x => toast(typo(x))); document.querySelectorAll('[data-ab]').forEach(e => { e.innerHTML = barreIn(); prises(e); });
  const e = document.querySelector('#pmPick [data-afile]'); if (e && !e.contains(document.activeElement)) { const D = [...e.querySelectorAll('details[open]')].map(d => d.dataset.d); e.outerHTML = file(); const n = document.querySelector('#pmPick [data-afile]'); n.querySelectorAll('details').forEach(d => { d.open = D.includes(d.dataset.d); }); cable(n); }
}
const essaie = () => { A.essaie(X.P, m()); apres(); X.ecrit(); };
function prises(B) { B.querySelectorAll('[data-af]').forEach(b => { b.onclick = () => { X.quitte(); X.accueil(); vHaut(); }; }); if (B.dataset.ab != null || B.querySelector('[data-ab]')) B.querySelectorAll('[data-ctl]').forEach(b => { b.onclick = () => { essaie(); const e = [...document.querySelectorAll('[data-ab] [data-ctl]')].find(x => x.getClientRects().length); if (e) e.focus({ preventScroll: true }); }; }); }
function cable(B) {
  const x = m(), tous = (s, f) => B.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); }), refait = foc => { apres(); X.ecrit(); X.accueil(); const e = foc && document.querySelector(foc); if (e) e.focus({ preventScroll: true }); }, bascule = (L, i) => { const k = L.indexOf(i); if (k < 0) L.push(i); else L.splice(k, 1); };
  B.querySelectorAll('[data-t]').forEach(b => { b.oninput = () => { x.rep[b.dataset.t] = b.value; X.note(); }; }); const court = k => { if (Tickets.assez(x.rep[k])) return false; toast('Écris au moins une phrase.'); const e = B.querySelector(`[data-t="${k}"]`); if (e) e.focus(); return true; };
  tous('[data-im]', b => { bascule(x.im, +b.dataset.im); refait(`[data-im="${b.dataset.im}"]`); }); tous('[data-cr]', b => { x.cr = +b.dataset.cr; refait(`[data-cr="${b.dataset.cr}"]`); }); tous('[data-dl]', b => { bascule(x.doc, +b.dataset.dl); refait(`[data-dl="${b.dataset.dl}"]`); });
  tous('[data-mv]', b => { const [i, d] = b.dataset.mv.split(':').map(Number), j = i + d; [x.or[i], x.or[j]] = [x.or[j], x.or[i]]; refait(`[data-mv="${j}:${d}"]:not(:disabled),[data-mv="${j}:${-d}"]`); });
  tous('[data-adec]', b => { x.d[b.dataset.adec] = 1; if (x.al) x.al = x.et === 0 ? A.defauts(x) : x.al; refait('[data-asou],[data-aclos]'); });
  tous('[data-asou]', () => { if (court('an') || court('ra')) return; Journal.suit(X.P, x.hors); const z = Journal.restes(X.P, x); if (z.length) { refus = ['Tu as déjà changé quelque chose, avant l\'accord d\'Alice :', z.slice(0, 4).join(', ') + '.']; return refait('[data-aremet]'); } refus = null; const ok = A.soumet(X.P, x); if (ok) ouvA = 0; refait(ok ? '[data-acop]' : '[data-asou]'); if (ok) { vHaut(); toast('Alice accepte ton plan.'); } });
  tous('[data-aremet]', () => { refus = null; X.remetA(); refait('[data-asou]'); });
  tous('[data-aa]', () => { ouvA = (ouvA + 1) % 4; if (ouvA) { x.am = Math.max(x.am, ouvA === 3 ? 2 : 1); AIDE('pme', F().id, x.s); } refait('[data-aa]'); });
  tous('[data-acop]', b => { M.copie(X.P, x, b.dataset.acop); toast(`Copie de ${b.dataset.acop} faite.`); refait(`[data-acop="${b.dataset.acop}"]`); });
  tous('[data-arem]', b => { const id = b.dataset.arem; if (arme !== id) return sur(id); arme = ''; M.remet(X.P, x, id); X.pose(); toast(`${id} est remis d'après sa copie.`); refait(`[data-arem="${id}"]`); });
  tous('[data-ctl]', () => { A.essaie(X.P, x); refait('[data-ctl]'); }); tous('[data-astop]', () => { if (arme !== 'stop') return sur('stop'); arme = ''; X.arreteA(); });
  tous('[data-afin]', () => { const r = A.arrete(X.P, x); if (!r.ok) { refus = ['Tu ne peux pas partir comme ça : ni le nouveau réglage ni l\'ancien ne sont complets. Finis, ou remets tes copies.', ...r.L.filter(l => !l.ok).map(l => `Pas encore : ${l.n}.`), ...r.grave]; return refait('[data-afin]'); } refus = null; refait('[data-dl]'); vHaut(); });
  tous('[data-gr]', b => { const [q, i] = b.dataset.gr.split(':'); x[q === 'I' ? 'i' : 'u'] = +i; refait(`[data-gr="${b.dataset.gr}"]`); });
  tous('[data-ams]', () => { if (court('ms')) return; A.envoie(X.P, x, x.rep.ms); x.rep.ms = ''; refait('[data-t="ms"],[data-aclot]'); });
  tous('[data-aclot]', () => { const r = A.clot(X.P, x); refus = r.ok ? null : r.grave; refait(r.ok ? '[data-t="c"]' : '[data-ams],[data-aclot]'); if (r.ok) vHaut(); });
  tous('[data-aclos]', () => { if (inc() ? court('c') || court('a') : court('fi') || court('c')) return; const P = inc() ? A.bilP(x) : [...A.points(A.FINI, x.rep.fi, x.d), ...A.points(A.crPts(x), x.rep.c, x.d)]; if (!x.ver && P.some(y => !y.ok)) { x.ver = 1; toast('Il manque peut-être quelque chose : regarde la liste.'); return refait('[data-aclos]'); } X.finitA(); });
}
function sur(k) { arme = k; X.accueil(); const e = document.querySelector(k === 'stop' ? '[data-astop]' : `[data-arem="${k}"]`); if (e) e.focus({ preventScroll: true }); setTimeout(() => { if (arme === k) { arme = ''; if (m() && !X.vue) { const f = document.activeElement; if (!f || !/TEXTAREA|INPUT/.test(f.tagName)) X.accueil(); } } }, 5000); }
const neuf = () => { ouvA = 0; arme = ''; refus = null; };
return { barre, file, cable, prises, apres, bilan, cartes, neuf };
};
/* =====================================================================
   La page « L'entreprise » : accueil, ticket en cours, documentation, historique.

   Les machines s'ouvrent dans les écrans des labs, prêtés le temps de la visite (5-ecrans.js).
   fait(machine, commande) : une commande vient d'être jouée, une fenêtre ouverte, un test lancé. Le journal du ticket garde les tests, et voit seul les changements.
   Pendant une matinée (S.m, 3d-matinee.js et 5a-matinee-page.js), S.t est l'un de ses trois tickets, ou rien.
   Au niveau administrateur (S.a, 3f-administrateur.js et 5b-administrateur-page.js), il n'y a pas de ticket : le journal est S.a.hors.
   Tout est enregistré dans tssr2-pme : { v, p: l'entreprise, t: ticket en cours, m: matinée en cours, a: changement ou incident en cours, fin: dernier ticket fermé, h: historique, f: réussites }.
   ===================================================================== */
const PmeUI = (() => {
const KEY = PROG.nom('pme'), sec = document.getElementById('pme'), pick = document.getElementById('pmPick'); if (!sec) return {};
const esc = LabUI.esc, tx = s => typo(esc(s)), par = s => String(s).split('\n').map(tx).join('<br>'), K = Tickets, G = PME.GENS;
let S = null, P = null, page = 'jour', att = 0, arme = '';
const SOUS = { net: 'Routeurs, switchs, câbles et les autres postes', srv: 'Annuaire, DNS, DHCP · Windows Server', cli: 'Poste de Paul Girard · Windows 11', lin: 'Intranet · Debian 12' };
const fait = (o, c) => { if (!S || !cible()) return; Journal.fait(P, cible(), o, c); apres(); note(); journal(); };
const EC = Ecrans({ sec, pick, nom: 'L\'entreprise', P: () => P, sous: k => SOUS[k], brief: B => fiche(B), fait, note: () => note(), revient: () => accueil() }), { va, quitte } = EC;
const el = id => document.getElementById(id);

/* ---------- Enregistrer, reprendre ---------- */
const lit = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
function charge() {
  if (S) return; S = lit(); if (!S.h) S = { v: 1, p: null, t: null, fin: null, h: [], f: {} };
  try { P = S.p ? PME.ouvre(S.p) : PME.neuve(); } catch (e) { console.error(e); P = PME.neuve(); S.t = null; S.m = null; S.a = null; }
  if (S.m) S.t = S.m.T[S.m.k] || null; mode();
}
/* Pendant une matinée, ce qui est fait sans ticket va dans un journal à part. Les boutons « Annuler » des simulateurs sont retirés : il faut une copie. */
const cible = () => S.t || (S.m || S.a ? (S.m || S.a).hors : null), mode = () => { const x = !!(S && (S.m || S.a)); Retour.bloque = x; document.body.classList.toggle('sans-retour', x); Matin.suis(P, S && S.m ? S.m : null); if (S && S.a) Admin.suis(P, S.a); };
/* Une matinée, un changement ou un incident : le temps passe après chaque geste */
const apres = () => { if (S.m) MP.apres(); if (S.a) AP.apres(); };
const ecrit = () => { clearTimeout(att); att = 0; if (!S || !P) return; if (cible() && Journal.suit(P, cible()).length) journal(); apres(); S.p = PME.sauve(P); try { localStorage.setItem(KEY, JSON.stringify(S.m ? Object.assign({}, S, { t: null }) : S)); } catch (e) {} };
/* Une commande change l'état : on écrit au plus tard 0,4 s après, et toujours avant de quitter la page */
const note = () => { if (!att) att = setTimeout(ecrit, 400); };
addEventListener('pagehide', () => { if (att) ecrit(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && att) ecrit(); });
/* Une autre fenêtre a travaillé dans l'entreprise : elle a raison, on repart de son état */
PROG.partage(KEY, {}, [], n => { clearTimeout(att); att = 0; const v = EC.vue; quitte(); S = null; charge(); if (v) toast('L\'entreprise a changé dans l\'autre fenêtre : la voici à jour.'); if (!sec.hidden) accueil(); return false; });
const quand = () => new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const inscrit = (q, x, d) => { S.h.unshift({ d: d || quand(), q, x }); S.h.length = Math.min(S.h.length, 80); };

/* ---------- La fiche du ticket : à l'accueil et dans la colonne de chaque machine ---------- */
const tab = T => `<div class="nl-tw"><table class="pm-t"><tr>${T[0].map(x => `<th>${esc(x)}</th>`).join('')}</tr>${T.slice(1).map(l => `<tr>${l.map((x, i) => `<td data-l="${esc(T[0][i])}"${x ? '' : ' class="pm-nul"'}>${tx(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
const doc = () => { const D = PME.DOC; return `<h3 class="pm-h4">Machines</h3>${tab(D.mach)}<h3 class="pm-h4">Réseaux</h3>${tab(D.adr)}<h3 class="pm-h4">Noms du DNS</h3>${tab(D.noms)}<h3 class="pm-h4">Dossiers partagés</h3>${tab(D.dos)}<h3 class="pm-h4">À qui passer un ticket</h3>${tab(D.appel)}<h3 class="pm-h4">Accès</h3><ul>${D.acces(P).map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3 class="pm-h4">Règles de l'entreprise</h3><ul>${D.regles.map(x => `<li>${tx(x)}</li>`).join('')}</ul>`; };
const NOMA = ['Question pour t\'orienter', 'Méthode', 'Commande expliquée'], BA = ['Indice', 'Voir la méthode', 'Voir la commande', 'Cacher'], ouvA = {};
const pts = L => `<ul class="pm-pts">${L.map(x => `<li class="${x.ok ? 'ok' : ''}">${svgI(x.ok ? 'check' : 'info')}<span>${tx(x.n)}${x.d ? '<em> : déclaré par toi</em>' : x.ok ? '' : `<em> : pas trouvé dans ton texte.</em> <button class="link" data-dec="${esc(x.n)}">Je l'ai écrit autrement</button>`}</span></li>`).join('')}</ul>`;

/* ---------- Le journal et les hypothèses ---------- */
const VERD = { '': 'Hypothèse notée', oui: 'Hypothèse confirmée', non: 'Hypothèse écartée', retire: 'Hypothèse retirée' };
/* Une ligne du journal : [genre, texte] */
function ligne(T, w, e) {
  const h = e.k === 'h' && T.hyp.find(x => x.id === e.h); return e.k === 'q' ? ['Question', tx(T.questions[e.n][0])] : h ? [VERD[e.v], tx(h.t)] : e.k === 't' ? ['Test', geste(e)] : e.k === 'm' ? ['Changement', tx(e.z.join(' ; '))] : e.k === 'g' ? [`Demandé à ${esc(K.prenom(w))}`, tx(T.gestes[e.n][0])] : e.k === 'e' ? [`${esc(K.prenom(w))} réessaie`, e.ok ? 'ça marche' : 'ça ne marche pas'] : e.k === 'b' ? ['Rappel', tx(e.x)] : e.k === 'x' ? ['Ticket passé', `${tx(`à ${K.ESC[e.a].n}`.replace('à le ', 'au '))} : ${{ ok: 'réparé chez eux', manque: 'renvoyé, il manquait quelque chose', non: 'refusé', aide: 'une piste en retour' }[e.r]}`] : ['Retour', 'tout remis comme au début du ticket'];
}
/* « fenêtre DNS sur SRV-DC1 » se lit comme une phrase, « ipconfig /all » comme une commande */
const geste = e => `${/^(fenêtre|test vers|navigateur) /.test(e.c) ? tx(e.c) : `<code>${esc(e.c)}</code>`} sur ${esc(e.o)}`;
const lignes = (T, w, J) => J.length ? `<ol class="pm-jr">${J.map(e => (([a, b]) => `<li data-k="${e.k}"><b>${a}</b><span>${b}</span></li>`)(ligne(T, w, e))).join('')}</ol>` : '<p class="empty">Rien pour l\'instant. Tes questions, tes tests et tes changements s\'écrivent ici tout seuls.</p>';
const preuves = (t, h) => { const L = K.preuves(t, h), n = L.length; return n ? `${n > 1 ? n + ' tests' : 'Un test'} à ce sujet, le dernier : ${geste(L[n - 1])}` : 'Aucun test à ce sujet pour l\'instant.'; };
/* Après un test, seuls le journal et les preuves se redessinent : le texte en cours de frappe ne bouge pas */
function journal() { const t = S && S.t; if (!t) return; const T = K.get(t.id); document.querySelectorAll('[data-jr]').forEach(e => { e.innerHTML = lignes(T, t.w, t.j || []); }); document.querySelectorAll('[data-pr]').forEach(e => { e.innerHTML = preuves(t, e.dataset.pr); }); }
function hypos(t, T) {
  const hy = t.hy || {}, L = T.hyp.filter(h => !(h.id in hy));
  return `<p class="pm-st">Ce que tu supposes</p><p class="empty">Choisis tes pistes avant de toucher à quoi que ce soit. Teste, puis dis pour chacune : confirmée ou écartée. Cela compte dans ta note.</p>${T.hyp.filter(h => h.id in hy).map(h => `<div class="pm-hy" data-v="${hy[h.id]}"><b>${tx(h.t)}</b><small data-pr="${h.id}">${preuves(t, h.id)}</small><div><button class="chip" data-hv="${h.id}:oui" aria-pressed="${hy[h.id] === 'oui'}">Confirmée</button><button class="chip" data-hv="${h.id}:non" aria-pressed="${hy[h.id] === 'non'}">Écartée</button><button class="link" data-hv="${h.id}:">Retirer</button></div></div>`).join('')}${L.length ? `<div class="pm-qs">${L.map(h => `<button class="chip" data-hp="${h.id}">${svgI('plus')}${tx(h.t)}</button>`).join('')}</div>` : ''}`;
}
/* Passer la main : à qui, et avec quel message. Niveau technicien seulement. */
function escal(t) {
  const e = t.es || {}, L = e.L || [], N = { fai: 'Au fournisseur d\'accès', alice: 'À Alice Morel' };
  return `<details class="ci-notion pm-esc" data-d="x"${L.length || e.a ? ' open' : ''}><summary>${svgI('users')}<span>Passer la main à quelqu'un</span></summary><p>Si la panne n'est pas chez nous, ou si tu es bloqué après tes tests. La documentation dit qui appeler, et ce qu'il faut donner. Ton choix compte dans la note.</p>${L.map(x => `<div class="pm-ech"><b>${N[x.a]}</b><p class="pm-cite">${par(x.x)}</p><b>Réponse</b><p>${tx(x.r)}</p></div>`).join('')}<div class="pm-qs">${Object.keys(K.ESC).map(a => `<button class="chip" data-ea="${a}" aria-pressed="${e.a === a}">${N[a]}</button>`).join('')}</div>${e.a ? `<p class="empty">${tx(K.ESC[e.a].q)}</p><textarea class="castx" rows="4" data-ex aria-label="Ton message ${N[e.a].replace(/^./, c => c.toLowerCase())}" placeholder="Bonjour, …">${esc(e.x || '')}</textarea><button class="btn mini" data-ee>Envoyer</button>` : ''}</details>`;
}
const titre = (x, w) => typeof x === 'function' ? x(w) : x;
function etape(t, T, i, e, on) {
  const x = T.etapes[i], w = t.w, k = ouvA[i] || 0; let h = '';
  if (i === 0) h = `<div class="pm-qs">${T.questions.map(([q], n) => t.q[n] ? `<div class="pm-qr"><b>${tx(q)}</b><p>${tx(t.q[n])}</p></div>` : `<button class="chip" data-q="${n}">${tx(q)}</button>`).join('')}</div>`;
  if (i === 1) h = `${t.hy ? hypos(t, T) : ''}${T.gestes ? `<p class="pm-st">Ce que ${esc(K.prenom(w))} peut faire pour toi</p><div class="pm-qs">${T.gestes.map(([g], n) => `<button class="chip" data-g="${n}">${tx(g)}</button>${t.g && t.g.n === n ? `<div class="pm-qr"><p>${tx(t.g.x)}</p></div>` : ''}`).join('')}</div>` : ''}${T.niv === 2 ? escal(t) : ''}<p class="pm-st">Est-ce réparé ?</p>${t.ess.length ? `<div class="pm-qr"><b>${esc(G[w].n)}</b><p>${tx(t.ess[t.ess.length - 1].x)}</p></div>` : ''}<button class="btn mini" data-ess>${svgI('redo')}Demander à ${esc(K.prenom(w))} de réessayer</button>`;
  if (i === 2 && on) h = t.rep.fu ? `<p class="pm-cite">${par(t.rep.u)}</p>${pts(K.points(t).rep)}<button class="link" data-re="fu">Modifier</button>` : `<textarea class="castx" rows="4" data-r="u" aria-label="Ta réponse à ${esc(K.prenom(w))}" placeholder="Bonjour, …">${esc(t.rep.u)}</textarea><button class="btn mini" data-env="fu">Envoyer la réponse</button>`;
  if (i === 3 && on) h = t.rep.fc ? `<dl class="pm-cr"><dt>Cause</dt><dd>${par(t.rep.c)}</dd><dt>Ce que tu as fait</dt><dd>${par(t.rep.a)}</dd><dt>Vérification</dt><dd>${par(t.rep.v)}</dd></dl>${pts(K.points(t).cr)}<button class="link" data-re="fc">Modifier</button>` : [['c', 'La cause : quelle machine, quel réglage ?'], ['a', 'Ce que tu as changé'], ['v', 'Comment tu as vérifié']].map(([c, l]) => `<label class="pm-l">${l}<textarea class="castx" rows="2" data-r="${c}">${esc(t.rep[c])}</textarea></label>`).join('') + '<button class="btn mini" data-env="fc">Enregistrer le compte rendu</button>';
  if (i > 1 && !on) h = '<p class="empty">Après la réparation.</p>';
  return `<li class="${e ? 'ok' : ''}" data-i="${i}"><span class="mk" aria-hidden="true">${e ? '✓' : '○'}</span><div class="tx">${tx(titre(x.t, w))}</div>${t.seul || !on || e ? '' : `<button class="link hb" data-a="${i}">${BA[k]}</button>`}<div class="pm-c">${h}</div>${k ? `<div class="hint texte"><b>${NOMA[k - 1]}</b><br>${par(x.a(w, K.cause(t))[k - 1])}</div>` : ''}</li>`;
}
/* Ce qui manque encore, ou ce que la réparation a cassé ailleurs */
let alerte = null;
const haut = B => B.id === 'pmFiche' ? '' : S.m ? MP.barre() : S.a ? AP.barre() : '';
function fiche(B) {
  const t = S.t; B.dataset.pm = 1;
  if (!t && S.m) { B.innerHTML = `<header class="lb-h"><h2 class="q">Aucun ticket pris</h2></header>${EC.allers()}${haut(B)}<p>Tu peux regarder les machines. Le temps passe quand même : chaque test et chaque changement compte.</p><details class="ci-notion"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`; return cable(B); }
  if (S.a) { B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(S.a.g === 'incident' ? 'Tout est arrêté' : Admin.ch(S.a).t)}</h2></header>${EC.allers()}${haut(B)}${S.a.g === 'incident' ? '' : `<details class="ci-notion" data-dem><summary>${svgI('send')}<span>La demande d'Alice</span></summary><p>${par(Admin.ch(S.a).dem(Admin.val(S.a)))}</p></details>`}<details class="ci-notion"><summary>${svgI('clock')}<span>Derniers changements notés</span></summary><ul class="pm-h">${S.h.slice(0, 5).map(hist).join('')}</ul></details><details class="ci-notion"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`; return cable(B); }
  if (!t) { B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(PME.NOM)}</h2><p class="lb-m"><span>Visite libre, aucun ticket en cours</span></p></header>${EC.allers()}<p>Tu peux tout ouvrir et tout essayer. Débranche un câble sur le plan, puis regarde ce qui se passe sur les machines.</p><p class="empty">Ce que tu changes reste. Pour prendre un ticket, l'entreprise doit marcher : l'accueil peut la remettre en état.</p><details class="ci-notion"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`; return cable(B); }
  if (t.filet) return filet(B, t);
  const T = K.get(t.id), e = K.etapes(t), n = T.notion, y = B.scrollTop, D = [...B.querySelectorAll('details[open]')].map(d => d.dataset.d), neuf = B.dataset.t !== String(t.deb); B.dataset.t = t.deb;
  B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(titreT(t))}</h2><p class="lb-m"><span>Ticket simulé, environ ${T.min} min</span><span>${(k => `${k} étape${k > 1 ? 's' : ''} sur 4`)(e.filter(Boolean).length)}</span></p></header>${EC.allers()}${haut(B)}${t.seul && !S.m ? `<p class="lx-var">${svgI('timer')}Sans aide.</p>` : ''}
   <blockquote class="pm-msg">${par(t.msg || T.msg(t.w))}<footer>Poste ${esc(G[t.w].poste)}, ${tx(G[t.w].lieu)}</footer></blockquote>
   <details class="ci-notion" data-d="n"><summary>${svgI('book')}<span>${t.seul ? 'La notion de ce ticket' : 'À lire d\'abord : la notion'}</span></summary>${n.p.map(x => `<p>${tx(x)}</p>`).join('')}<pre class="topo">${esc(n.schema)}</pre><h3 class="pm-h4">Les mots à connaître</h3><dl>${n.mots.map(([a, b]) => `<dt>${tx(a)}</dt><dd>${tx(b)}</dd>`).join('')}</dl><p class="empty">${tx(T.but)} À savoir avant : ${tx(T.pre)}</p><p class="empty">${tx(window.SAVOIRS_TXT('pme', T.id))} Hors cours. Sources lues le ${T.lu} : ${T.sources.map(([a, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${tx(a)}</a>`).join(', ')}.</p></details>
   <ol class="ci-tasks">${T.etapes.map((x, i) => etape(t, T, i, e[i], i < 2 || e[1] || e[i])).join('')}</ol>
   ${alerte ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${alerte.map(x => `<p>${tx(x)}</p>`).join('')}</div></div>` : ''}
   <div class="actions"><button class="btn${e.every(Boolean) ? ' primary' : ''}" data-fin${e.every(Boolean) ? '' : ' disabled'}>Fermer le ticket</button>${S.m ? '' : `<button class="btn" data-deb>${arme === 'deb' ? 'Confirmer : tout remettre comme au début' : 'Revenir au début du ticket'}</button>`}</div>
   ${t.j ? `<details class="ci-notion" data-d="j"><summary>${svgI('list')}<span>Ton journal : questions, tests, changements</span></summary><div data-jr>${lignes(T, t.w, t.j)}</div></details>` : ''}<details class="ci-notion" data-d="d"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>
   <details class="ci-notion" data-d="h"><summary>${svgI('clock')}<span>Derniers changements notés</span></summary><ul class="pm-h">${S.h.slice(0, 5).map(hist).join('')}</ul></details>`;
  if (!neuf) { B.querySelectorAll('details').forEach(d => { d.open = D.includes(d.dataset.d); }); B.scrollTop = y; } cable(B);
}
/* Sans filet (4a-sans-filet.js) : le message, le téléphone, la documentation. Ni étape, ni hypothèse, ni notion, ni verdict avant la fin. */
function filet(B, t) {
  const T = K.get(t.id), w = t.w, pn = esc(K.prenom(w)), y = B.scrollTop, D = [...B.querySelectorAll('details[open]')].map(d => d.dataset.d), neuf = B.dataset.t !== String(t.deb), r = (t.j || []).filter(e => e.k === 'b').pop(), e = t.es || {}, z = (c, l, n) => `<label class="pm-l">${l}<textarea class="castx" rows="${n}" data-r="${c}">${esc(t.rep[c])}</textarea></label>`; B.dataset.t = t.deb;
  B.innerHTML = `<header class="lb-h"><h2 class="q">Message de ${esc(G[w].n)}</h2><p class="lb-m"><span>Sans filet : ni consigne, ni aide</span></p></header>${EC.allers()}
   <blockquote class="pm-msg">${par(t.msg || T.msg(w))}<footer>Poste ${esc(G[w].poste)}, ${tx(G[w].lieu)}</footer></blockquote>${r ? `<div class="pm-al" role="alert">${svgI('alert')}<div><p>${tx(r.x)}</p><p>Le ticket est rouvert.</p></div></div>` : ''}
   <details class="ci-notion" data-d="q" open><summary>${svgI('send')}<span>Appeler ${pn}</span></summary><div class="pm-qs">${T.questions.map(([q], n) => t.q[n] ? `<div class="pm-qr"><b>${tx(q)}</b><p>${tx(t.q[n])}</p></div>` : `<button class="chip" data-q="${n}">${tx(q)}</button>`).join('')}</div>
    <p class="pm-st">Lui demander d'agir</p><div class="pm-qs">${(T.gestes || []).map(([g], n) => `<button class="chip" data-g="${n}">${tx(g)}</button>${t.g && t.g.n === n ? `<div class="pm-qr"><p>${tx(t.g.x)}</p></div>` : ''}`).join('')}<button class="chip" data-ess>Réessayer</button></div>${t.ess.length ? `<div class="pm-qr"><b>${esc(G[w].n)}</b><p>${tx(t.ess[t.ess.length - 1].x)}</p></div>` : ''}</details>
   <details class="ci-notion" data-d="x"><summary>${svgI('users')}<span>Appeler le fournisseur d'accès</span></summary>${(e.L || []).map(x => `<div class="pm-ech"><p class="pm-cite">${par(x.x)}</p><b>Réponse</b><p>${tx(x.r)}</p></div>`).join('')}<textarea class="castx" rows="4" data-ex aria-label="Ton message au fournisseur d'accès" placeholder="Bonjour, …">${esc(e.x || '')}</textarea><button class="btn mini" data-ee>Envoyer</button></details>
   <details class="ci-notion" data-d="c" open><summary>${svgI('doc')}<span>Réponse et compte rendu</span></summary>${z('u', `Ta réponse à ${pn}`, 3)}${z('c', 'La cause : quelle machine, quel réglage ?', 2)}${z('a', 'Ce que tu as changé', 2)}${z('v', 'Comment tu as vérifié', 2)}</details>
   <div class="actions"><button class="btn primary" data-ffin>J'ai terminé</button><button class="btn" data-fab>${arme === 'fab' ? 'Confirmer : abandonner' : 'Abandonner et voir la démarche'}</button></div>
   <details class="ci-notion" data-d="j"><summary>${svgI('list')}<span>Ton journal</span></summary><div data-jr>${lignes(T, w, t.j)}</div></details><details class="ci-notion" data-d="d"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>
   <details class="ci-notion" data-d="h"><summary>${svgI('clock')}<span>Derniers changements notés</span></summary><ul class="pm-h">${S.h.slice(0, 5).map(hist).join('')}</ul></details>`;
  if (!neuf) { B.querySelectorAll('details').forEach(d => { d.open = D.includes(d.dataset.d); }); B.scrollTop = y; } cable(B);
}
/* La comparaison avec un professionnel : deux déroulés, le temps perdu, les risques */
function compar(f) {
  const c = f.cmp, T = K.get(f.id), li = (e, h, x) => { const [a, b] = x; return `<li data-k="${e.k}"><i>${h} min</i><b>${a}</b><span>${b}</span></li>`; }, L = (n, m, h) => `<div><h4>${n}<b>${m} min</b></h4><ol class="pm-tps">${h}</ol></div>`;
  const pro = e => [e.k === 'q' ? 'Question' : e.k === 't' ? 'Test' : e.k === 'x' ? 'Ticket passé' : e.k === 'e' ? 'Essai' : 'Changement', `${e.q ? tx(e.q) + ' ' : e.c ? geste(e) + ' ' : ''}<em>${tx(e.x)}</em>`];
  return `<h3>${f.ab ? 'La démarche d\'un professionnel' : `${c.moi.min} min pour toi, ${c.pro.min} min pour un professionnel`}</h3><p class="empty">Ces minutes viennent d'un barème fixe, pas de ta montre : ${Filet.COUT.t} min pour un test ou une question, ${Filet.COUT.m} min pour un changement. ${f.ab ? '' : `Devant l'écran, tu as mis ${f.min} min.`}</p>
   <p>${tx(c.cle)}</p>${c.perdu.length || c.reste > 3 ? `<h3>Où tu as perdu du temps</h3><ul class="pm-pt">${c.perdu.map(x => `<li><b>${x.m} min</b><span>${tx(x.n)}</span></li>`).join('')}${c.reste > 3 ? `<li><b>${c.reste} min</b><span>Des tests ou des gestes de plus que lui, sans erreur. Avec l'habitude, ils disparaissent.</span></li>` : ''}</ul>` : f.ab ? '' : '<p>Tu n\'as pas perdu de temps : ta démarche est aussi directe que la sienne.</p>'}
   ${c.risque.length ? `<h3>Les risques que tu as pris</h3><ul>${c.risque.map(x => `<li>${tx(x)}</li>`).join('')}</ul>` : f.ab ? '' : '<p>Aucun risque inutile relevé.</p>'}
   <details class="ci-notion"${f.ab ? ' open' : ''}><summary>${svgI('list')}<span>Les deux déroulés, côte à côte</span></summary><div class="pm-cmp">${L('Toi', c.moi.min, c.moi.L.map(e => li(e, e.at, ligne(T, f.w, e))).join('') || '<li><span>Rien.</span></li>')}${L('Un professionnel', c.pro.min, c.pro.L.map(e => li(e, e.h, pro(e))).join(''))}</div><p class="empty">Son déroulé est une bonne façon de faire, pas la seule. Une autre suite de tests qui mène à la même preuve est aussi bonne.</p></details>`;
}
const hist = x => `<li><small>${esc(x.d)} · ${esc(x.q)}</small>${tx(x.x)}</li>`;
/* Redessine toutes les fiches visibles : à l'accueil, dans une colonne, ou dans la fenêtre du second écran */
const redis = B => { fiche(B); const h = el('pmFiche'); if (h && h !== B && h.isConnected) fiche(h); };
function cable(B) {
  const t = S.t, passe = () => { if (S.m) MP.apres(); note(); }, un = (s, f) => { const b = B.querySelector(s); if (b) b.onclick = () => f(b); }, tous = (s, f) => B.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); }), refait = foc => { redis(B); if (foc) { const x = B.querySelector(foc); if (x) x.focus({ preventScroll: true }); } };
  tous('[data-va]', b => va(b.dataset.va)); if (S.m) MP.prises(B); if (S.a) AP.prises(B); if (!t) return;
  tous('[data-q]', b => { K.demande(P, t, +b.dataset.q); passe(); refait('[data-q]'); });
  tous('[data-a]', b => { const i = +b.dataset.a, k = ouvA[i] = ((ouvA[i] || 0) + 1) % 4; if (k) { t.am = Math.max(t.am, k >= 3 ? 2 : 1); AIDE('pme', t.id, t.c); if (k === 3) BLOQUE.note('pme', t.id, ['diag']); note(); } refait(`[data-a="${i}"]`); });
  /* La personne agit sur son poste : la machine ouverte à l'écran montre ce qui a changé (EC.maj) */
  /* Sans filet : c'est l'élève qui dit que c'est fini. S'il se trompe, la personne rappelle. */
  un('[data-ffin]', () => { const m = ['u', 'c', 'a', 'v'].find(c => !K.assez(t.rep[c])); if (m) { toast(m === 'u' ? `Réponds d'abord à ${K.prenom(t.w)} : au moins une phrase.` : 'Remplis le compte rendu, avec une phrase par partie.'); const x = B.querySelector(`[data-r="${m}"]`); x.closest('details').open = true; x.focus(); return; } Journal.suit(P, t); const r = Filet.rappel(P, t); if (r) { note(); EC.maj(); refait('[data-ffin]'); B.scrollTop = 0; return toast(r); } t.rep.fu = t.rep.fc = 1; ferme({ reste: K.sante(P).reste }); });
  un('[data-fab]', b => { if (arme !== 'fab') { arme = 'fab'; b.textContent = 'Confirmer : abandonner'; setTimeout(() => { arme = ''; if (b.isConnected) b.textContent = 'Abandonner et voir la démarche'; }, 5000); return; } arme = ''; laisse(); });
  un('[data-ess]', () => { K.reessaie(P, t); if (S.m) Matin.essaye(S.m); alerte = null; passe(); EC.maj(); refait('[data-ess]'); });
  tous('[data-g]', b => { K.geste(P, t, +b.dataset.g); alerte = null; passe(); EC.maj(); refait(`[data-g="${b.dataset.g}"]`); });
  tous('[data-hp]', b => { K.suppose(t, b.dataset.hp, ''); note(); refait(`[data-hv="${b.dataset.hp}:oui"]`); });
  tous('[data-hv]', b => { const [h, v] = b.dataset.hv.split(':'); K.suppose(t, h, v ? t.hy[h] === v ? '' : v : null); note(); refait(v ? `[data-hv="${b.dataset.hv}"]` : `[data-hp="${h}"]`); });
  tous('[data-ea]', b => { const e = t.es = t.es || {}; e.a = e.a === b.dataset.ea ? '' : b.dataset.ea; note(); refait(e.a ? '[data-ex]' : '[data-ea]'); });
  B.querySelectorAll('[data-ex]').forEach(b => { b.oninput = () => { (t.es = t.es || {}).x = b.value; note(); }; });
  un('[data-ee]', () => { const e = t.es = t.es || {}; if (t.filet) e.a = 'fai'; if (!K.assez(e.x)) { toast('Ton message est trop court : écris au moins une phrase.'); B.querySelector('[data-ex]').focus(); return; } if (K.escalade(P, t, e.a, e.x) === 'aide') { t.am = Math.max(t.am, 1); AIDE('pme', t.id, t.c); } alerte = null; note(); EC.maj(); refait('[data-ex]'); });
  tous('[data-dec]', b => { (t.rep.d = t.rep.d || {})[b.dataset.dec] = 1; note(); refait('[data-re]'); });
  B.querySelectorAll('[data-r]').forEach(b => { b.oninput = () => { t.rep[b.dataset.r] = b.value; note(); }; });
  un('[data-re="fu"]', () => { t.rep.fu = 0; delete t.rep.d; note(); refait('[data-r="u"]'); }); un('[data-re="fc"]', () => { t.rep.fc = 0; delete t.rep.d; note(); refait('[data-r="c"]'); });
  tous('[data-env]', b => { const f = b.dataset.env, m = (f === 'fu' ? ['u'] : ['c', 'a', 'v']).find(c => !K.assez(t.rep[c])); if (m) { toast(f === 'fu' ? 'Ta réponse est trop courte : écris au moins une phrase.' : 'Remplis les trois parties, avec une phrase chacune.'); B.querySelector(`[data-r="${m}"]`).focus(); return; } t.rep[f] = 1; if (S.m) Matin.cout(S.m, Matin.COUT[f]); passe(); refait(`[data-re="${f}"]`); });
  un('[data-deb]', b => { if (arme !== 'deb') { arme = 'deb'; b.textContent = 'Confirmer : tout remettre comme au début'; setTimeout(() => { arme = ''; if (b.isConnected) b.textContent = 'Revenir au début du ticket'; }, 5000); return; } arme = ''; const v = EC.vue; quitte(); P = K.revient(t); alerte = null; ecrit(); v ? va(v) : accueil(); toast('L\'entreprise est revenue au début du ticket. Tes textes et tes questions sont gardés.'); });
  un('[data-fin]', () => { if (S.m) { const r = Matin.ferme(P, S.m); if (!r.ok) { alerte = r.grave; note(); return refait('[data-ess]'); } S.t = null; alerte = null; quitte(); MP.apres(1); ecrit(); accueil(); vHaut(); return toast('✓ Ticket fermé. Regarde la file.'); }
    const r = K.ferme(P, t); if (r.grave.length) { alerte = ['Le ticket ne peut pas être fermé : quelque chose ne va pas dans l\'entreprise.', ...r.grave]; note(); return refait('[data-ess]'); } ferme(r); });
}

/* ---------- Commencer et fermer un ticket ---------- */
const HIER = () => new Date(Date.now() - 864e5).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
function commence(id, seul, force, fil) {
  charge(); const s = K.sante(P); if (s.grave.length) { alerte = ['L\'entreprise ne marche pas normalement : ta visite l\'a changée. Répare, ou remets-la en état avant de prendre un ticket.', ...s.grave]; accueil(); return vHaut(); }
  const T = K.get(id), f = (S.f[id] || []).map(x => x.c), r = force || K.tire(id, f, Math.random(), Math.random()), j = HIER(); for (const k in ouvA) delete ouvA[k]; alerte = null; quitte();
  veille(T, j);
  S.t = K.commence(P, id, r.c, r.w, seul, r); if (fil) S.t.filet = 1; S.der = id; S.fin = S.finM = S.finA = null; ecrit(); accueil(); vHaut();
}
/* Abandonner un ticket sans filet : l'entreprise est réparée par un collègue, et la démarche est montrée. Rien n'est prouvé, et la solution a été vue. */
function laisse() {
  const t = S.t, T = K.get(t.id), c = K.cause(t), cmp = Filet.compare(P, t); AIDE('pme', t.id, t.c); BLOQUE.note('pme', t.id, ['diag']); quitte(); P = K.revient(t); c.sol(P, t.w); if (K.sante(P).grave.length) P = PME.neuve(); Pont.lie(P);
  inscrit('Alice Morel', `J'ai repris le ticket de ${G[t.w].n}. ${c.cause} ${c.fait}`); S.fin = { id: t.id, c: t.c, vi: t.vi, w: t.w, ab: 1, fil: 1, cmp, min: Math.max(1, Math.round((Date.now() - t.deb) / 6e4)) }; S.t = null; alerte = null; ecrit(); page = 'jour'; accueil(); vHaut(); toast('Ticket abandonné. Alice l\'a repris.');
}
function ferme(r) {
  const t = S.t, T = K.get(t.id), c = K.cause(t), p = K.points(t), no = Demarche.note(P, t), cmp = t.filet ? Filet.compare(P, t) : 0, h = Math.max(t.seul && !((t.es || {}).L || []).some(e => e.k === 'aide') ? 0 : t.am, no && no.d < 5 ? 1 : 0), j = PROG.jour();
  const txt = PREUVE('pme', t.id, h, { v: t.c, k: c.k }); BLOQUE.fin('pme', t.id); (S.f[t.id] = S.f[t.id] || []).push(Object.assign({ c: t.c, h, d: j }, no ? { n: no.n } : {}, cmp ? { tm: cmp.moi.min, tp: cmp.pro.min } : {})); inscrit('Toi', K.trace(t));
  S.fin = { id: t.id, c: t.c, vi: t.vi, w: t.w, dp: range(Brouillon.ticket(P, t, no, auj())), txt, rep: t.rep, reste: r.reste, no, j: t.j || [], manque: [...p.rep, ...p.cr].filter(x => !x.ok).map(x => x.n), nq: Object.keys(t.q).length, ne: t.ess.length, min: Math.max(1, Math.round((Date.now() - t.deb) / 6e4)) }; if (cmp) Object.assign(S.fin, { cmp, fil: 1 });
  S.t = null; alerte = null; quitte(); ecrit(); page = 'jour'; accueil(); if (cmp) vHaut(); toast('✓ Ticket fermé'); dispatchEvent(new Event('pme'));
}
/* Ce qu'Alice a noté la veille : des pistes neutres, dans l'historique */
function veille(T, j) { T.veille.forEach(([h, x]) => { const d = `${j} ${h}`; if (!S.h.some(y => y.d === d && y.x === x)) inscrit('Alice Morel', x, d); }); }
/* ---------- Une matinée au support ---------- */
function matin(seul, force) {
  charge(); const s = K.sante(P); if (s.grave.length) { alerte = ['L\'entreprise ne marche pas normalement : ta visite l\'a changée. Remets-la en état avant de commencer.', ...s.grave]; accueil(); return vHaut(); }
  const r = force || Matin.tire((S.f[Matin.id] || []).map(x => x.c), Math.random(), Math.random()); alerte = null; for (const k in ouvA) delete ouvA[k]; quitte(); MP.neuf();
  Matin.S[r.s].T.forEach(x => veille(K.get(x.id), HIER())); S.m = Matin.commence(P, r.s, r.c, seul, r.vi); S.t = null; S.fin = S.finM = S.finA = null; mode(); page = 'jour'; ecrit(); accueil(); vHaut();
}
/* ---------- Niveau administrateur : un changement ou un incident grave ---------- */
function admin(g, seul, force) {
  charge(); const s = K.sante(P); if (s.grave.length) { alerte = ['L\'entreprise ne marche pas normalement : ta visite l\'a changée. Remets-la en état avant de commencer.', ...s.grave]; accueil(); return vHaut(); }
  const F = Admin.FICHE[g], r = force || { s: Admin.tire((S.f[g] || []).map(x => x.c), F.C.length, Math.random()), v: Math.floor(Math.random() * 3) }; alerte = null; quitte(); AP.neuf(); S.t = null; S.fin = S.finM = S.finA = null;
  /* Un changement part toujours de la configuration de la documentation */
  if (g === 'incident') { veille({ veille: Admin.VEILLE }, HIER()); S.a = Admin.incident(P, r.s, seul); } else { if (s.reste.length) { P = PME.neuve(); Pont.lie(P); } S.a = Admin.changement(P, r.s, r.v, seul, r.r); }
  mode(); page = 'jour'; ecrit(); accueil(); vHaut();
}
const OUTILS = { get S() { return S; }, get P() { return P; }, get vue() { return EC.vue; }, esc, tx, par, vg: n => vg(n), ecrit: () => ecrit(), note: () => note(), tab: T => tab(T), brouillon: f => brouillon(f), accueil: () => accueil(), quitte, redis: () => { const B = [...document.querySelectorAll('[data-pm]')].filter(b => b.id !== 'pmFiche' && b.getClientRects().length); if (EC.vue && B.length) B.forEach(fiche); else accueil(); },
  pose: () => { Pont.lie(P); }, ouvreTicket: k => { S.t = S.m.T[k]; alerte = null; for (const i in ouvA) delete ouvA[i]; },
  /* Abandonner : l'entreprise redevient celle d'avant la matinée */
  arrete() { quitte(); P = PME.ouvre(S.m.av); S.m = null; S.t = null; mode(); alerte = null; ecrit(); accueil(); vHaut(); toast('Matinée abandonnée. L\'entreprise est comme avant.'); },
  finit() {
    const m = S.m, no = Matin.note(P, m), h = Math.max(m.seul ? 0 : Math.max(m.am, ...m.T.map(t => t.am)), no.n < 10 ? 1 : 0), txt = PREUVE('pme', Matin.id, h, { v: m.s, k: ['tickets', 'diag'] }); BLOQUE.fin('pme', Matin.id); (S.f[Matin.id] = S.f[Matin.id] || []).push({ c: m.s, h, d: PROG.jour(), n: no.n });
    m.T.forEach(t => inscrit('Toi', K.trace(t))); S.finM = { dp: range(Brouillon.matinee(P, m, no, auj())), s: m.s, h: m.h, txt, no, ev: m.ev, T: m.T.map(t => ({ id: t.id, c: t.c, vi: t.vi, w: t.w, arr: t.arr, re: t.re, p: Matin.jugee(t), rep: t.rep, dem: t.no && t.no.dem })) };
    S.m = null; S.t = null; mode(); alerte = null; quitte(); ecrit(); page = 'jour'; accueil(); vHaut(); toast('✓ Matinée finie'); dispatchEvent(new Event('pme'));
  },
  remetA() { P = PME.ouvre(S.a.av); mode(); },
  arreteA() { quitte(); P = PME.ouvre(S.a.av); S.a = null; mode(); alerte = null; ecrit(); accueil(); vHaut(); toast('Abandonné. L\'entreprise est comme avant.'); },
  finitA() {
    const a = S.a, i = a.g === 'incident', F = Admin.FICHE[a.g], no = Admin.note(P, a), h = Math.max(a.seul ? 0 : a.am, no.n < 10 ? 1 : 0), txt = PREUVE('pme', F.id, h, { v: a.s, k: i ? Admin.IN[a.s].k : Admin.CH[a.s].k }); BLOQUE.fin('pme', F.id); (S.f[F.id] = S.f[F.id] || []).push({ c: a.s, h, d: PROG.jour(), n: no.n });
    inscrit('Toi', i ? `Incident grave, de ${Matin.heure(a.h0)} à ${Matin.heure(a.re)}. ${a.rep.c} ${a.rep.a}` : `${Admin.ch(a).t}, ${a.re === 'fait' ? 'fait' : 'reporté'}. ${a.rep.c}`); S.finA = { dp: range(Brouillon.admin(P, a, no, auj())), g: a.g, s: a.s, v: a.v, re: a.re, txt, no, ev: a.ev, rep: a.rep };
    if (!i) P = PME.ouvre(a.av); S.a = null; mode(); alerte = null; quitte(); ecrit(); page = 'jour'; accueil(); vHaut(); toast(i ? '✓ Incident clos' : '✓ Changement clos'); dispatchEvent(new Event('pme'));
  } }, MP = MatinPage(OUTILS), AP = AdminPage(OUTILS);
/* La note : deux tableaux, chaque critère avec sa raison */
const vg = n => String(n).replace('.', ',');
function noteHtml(o) {
  if (!o) return ''; const T = (t, n, L) => `<div><h4>${t}<b>${vg(n)} sur 10</b></h4><ul>${L.map(c => `<li data-n="${c.p >= c.m ? 'plein' : c.p ? 'part' : 'nul'}"><b>${tx(c.n)}</b><i>${vg(c.p)} / ${c.m}</i><span>${tx(c.x)}</span></li>`).join('')}</ul></div>`;
  return `<h3>Ta note : ${vg(o.n)} sur 20</h3><div class="pm-note">${T('La démarche', o.d, o.dem)}${T('Le résultat', o.r, o.res)}</div>${o.d < 5 ? '<p class="empty">Une démarche sous 5 sur 10 : dans tes compétences, ce ticket compte comme « guidé ».</p>' : ''}`;
}
/* La fiche de carnet proposée après un ticket : les tests et les changements, à compléter avec ses mots */
function carnet(f) {
  const T = K.get(f.id), pas = e => e.k === 't' || e.k === 'e' && e.c ? `Tester : ${/^(fenêtre|test vers|navigateur) /.test(e.c) ? e.c : '`' + e.c + '`'} sur ${e.o}` : e.k === 'm' ? `Changer : ${e.z ? e.z.join(' ; ') : e.x}` : '', L = (f.cmp ? f.cmp.pro.L : f.j || []).map(pas).filter(Boolean);
  window.CARNET.neuf({ k: 'p', t: `Panne : ${T.t}`, x: [...new Set(L)].join('\n'), q: (f.rep || {}).v || '', act: ['pme', f.id] });
}
function bilan(f) {
  const T = K.get(f.id), c = K.cause(f), b = T.bilan, encore = f.fil ? '<button class="btn primary" data-hasard>Un autre cas, sans filet</button>' : `<button class="btn primary" data-seul="${f.id}">Même plainte, autre panne, sans aide</button>`;
  if (f.ab) return `<div class="card pm-fin"><h2 class="q">Ticket abandonné</h2><h3>Ce qui s'était passé</h3><p>${tx(c.cause)}</p><p>${tx(c.fait)}</p>${compar(f)}<h3>Le piège classique</h3><p>${tx(b.piege)}</p><div class="actions">${encore}<button class="btn" data-nt>Noter cette procédure</button><button class="btn" data-ok>Terminé</button></div></div>`;
  return `<div class="card pm-fin"><div class="ci-done">${svgI('check')}Ticket fermé. ${tx(f.txt)}</div><h3>Ce qui s'était passé</h3><p>${tx(c.cause)}</p><p class="empty">${f.nq} question${f.nq > 1 ? 's' : ''} posée${f.nq > 1 ? 's' : ''}, ${f.ne} essai${f.ne > 1 ? 's' : ''} demandé${f.ne > 1 ? 's' : ''} à ${esc(K.prenom(f.w))}, ${f.min} min.</p>
   ${f.cmp ? compar(f) : ''}${noteHtml(f.no)}
   ${!f.no && f.reste.length ? `<h3>Ça marche, mais il reste</h3><ul>${f.reste.map(x => `<li>${tx(x)}</li>`).join('')}</ul>` : ''}
   <h3>Ton compte rendu et un modèle</h3><div class="pm-cmp"><dl class="pm-cr"><dt>Cause</dt><dd>${par(f.rep.c)}</dd><dt>Fait</dt><dd>${par(f.rep.a)}</dd><dt>Vérifié</dt><dd>${par(f.rep.v)}</dd></dl><dl class="pm-cr mod"><dt>Cause</dt><dd>${tx(c.cause)}</dd><dt>Fait</dt><dd>${tx(c.fait)}</dd><dt>Vérifié</dt><dd>${tx(T.verifie)}</dd></dl></div>
   <p class="empty">${f.manque.length ? `Pas trouvé dans tes textes : ${tx(f.manque.map(x => x.replace(/^./, a => a.toLowerCase())).join(' ; '))}. ` : ''}L'appli cherche des mots, elle ne juge pas ton style : compare toi-même.</p>${f.j && f.j.length && !f.cmp ? `<details class="ci-notion"><summary>${svgI('list')}<span>Le déroulé de ton intervention</span></summary>${lignes(T, f.w, f.j)}</details>` : ''}
   ${brouillon(f)}<h3>À retenir</h3><ul>${b.retenir.map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3>Le piège classique</h3><p>${tx(b.piege)}</p><h3>Dans une vraie entreprise</h3><p>${tx(b.vrai)}</p>
   <div class="actions">${encore}<button class="btn" data-nt>Noter cette procédure</button><button class="btn" data-ok>Terminé</button></div></div>`;
}

/* ---------- L'accueil ---------- */
const cote = () => `<div class="card pm-cote">${EC.cartes()}
  <h3>Les personnes</h3><ul class="pm-g">${Object.values(G).map(g => `<li><b>${esc(g.n)}</b><small>${tx(g.r)}, ${tx(g.lieu)}${g.poste ? ` · ${esc(g.poste)}` : ''}</small></li>`).join('')}</ul></div>`;
/* Le brouillon du dossier professionnel (6-brouillon.js) : rangé par DP_RANGE, dans 34-dossier-professionnel.js */
const auj = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const range = e => e && window.DP_RANGE(e);
const brouillon = f => f.dp ? `<p class="pm-dp">${svgI('doc')}<span>Un brouillon t'attend dans ton dossier professionnel, étiqueté « simulation ». <button class="link" data-dp="${esc(f.dp)}">Le relire</button></span></p>` : '<p class="empty">Une note sous 10 sur 20 n\'ajoute pas de brouillon à ton dossier professionnel.</p>';
/* Le titre reprend la plainte d'origine ; un autre message a son propre titre */
const titreT = t => t.mi ? `Message de ${G[t.w].n}` : `« ${K.get(t.id).t} »`;
const NIV = { 1: ['Support', 'Chaque message est vague, comme souvent. L\'appli tire une panne au hasard derrière lui, d\'abord dans une famille que tu n\'as pas encore réussie. La personne, son message et les valeurs changent aussi. À la fin, tu reçois une note : la moitié pour ta démarche, la moitié pour le résultat.'],
  2: ['Technicien', 'Ici, la panne traverse le réseau, Windows et Linux. Il peut y en avoir deux à la fois, et certaines ne sont pas chez nous : tu décides alors de passer la main, avec des preuves. À faire après deux ou trois tickets de support.'],
  3: ['Administrateur', 'Ici, tu décides. Tu prépares un changement avant de toucher, ou tu conduis un incident qui arrête tout. À faire après les tickets de technicien.'] };
const tete = n => `<div class="pm-tete"><h3>${NIV[n][0]}</h3><p>${tx(NIV[n][1])}</p></div>`;
function choix(niv) {
  return `${tete(niv)}<div class="pm-tks">` + K.T.filter(T => (T.niv || 1) === niv).map(T => { const F = S.f[T.id] || [], n = F.length, d = F.filter(x => x.n != null).pop(); return `<div class="card pm-tk"><span class="eyebrow">Environ ${T.min} min${n ? ` · ${(k => `${k} panne${k > 1 ? 's' : ''} trouvée${k > 1 ? 's' : ''}`)(new Set(F.map(x => x.c)).size)} sur ${T.C.length}` : ''}${d ? ` · dernière note : ${vg(d.n)} sur 20` : ''}</span><h3>« ${tx(T.t)} »</h3><p>${tx(T.tirage)}</p><div class="actions">${n ? `<button class="btn primary" data-seul="${T.id}">Autre panne, sans aide</button><button class="btn" data-prend="${T.id}">Avec aide</button>` : `<button class="btn primary" data-prend="${T.id}">Prendre le ticket</button>`}</div></div>`; }).join('') + '</div>';
}
/* Le mode sans filet : proposé d'abord après deux tickets réussis, sinon plus bas */
const pret = () => K.T.filter(T => (S.f[T.id] || []).length).length > 1;
const hasard = () => { const F = Object.values(S.f).flat().filter(x => x.tm).slice(-1)[0]; return `<div class="card pm-carte"><span class="eyebrow">Sans filet${F ? ` · la dernière fois : ${+F.tm} min pour toi, ${+F.tp} min pour un professionnel` : ''}</span><h3>Un cas complet, comme au travail</h3><p>Un message arrive, et c'est tout : ni étapes, ni pistes, ni aide, et l'appli ne dit pas si c'est réparé. C'est toi qui dis que tu as terminé. Ensuite, elle compare ta démarche à celle d'un professionnel : le temps perdu, les risques pris.</p>${pret() ? '' : '<p class="empty">À faire après deux tickets de support réussis : tu connaîtras déjà la maison.</p>'}<div class="actions"><button class="btn${pret() ? ' primary' : ''}" data-hasard>Commencer sans filet</button></div></div>`; };
const PAGES = [['jour', 'Aujourd\'hui'], ['doc', 'Documentation'], ['hist', 'Historique']];
function accueil() {
  charge(); if (EC.vue) return; const mf = pick.querySelector('[data-mfile],[data-afile]'), lus = mf && [...mf.querySelectorAll('details[open]')].map(d => d.dataset.d); pick.hidden = false; const TT = [...K.T, Matin, ...Object.values(Admin.FICHE)], ok = TT.filter(T => (S.f[T.id] || []).length).length;
  let h = LabUI.tete('L\'entreprise', `La ${PME.NOM}, 24 personnes, un siège et une agence. Tu en es le technicien. Elle est inventée, mais tout y est relié : un câble débranché rend vraiment le serveur injoignable.`, 'pmNb', 'Tickets réussis') + `<div class="seg" role="group" aria-label="Partie">${PAGES.map(([k, t]) => `<button data-pg="${k}" aria-pressed="${k === page}">${t}</button>`).join('')}</div>`;
  if (page === 'jour') h += `<div class="pm-jour"><div class="pm-main">${S.a ? AP.file() : S.m ? MP.file() + (S.t ? '<div class="card ci-brief" id="pmFiche"></div>' : '') : S.t ? '<div class="card ci-brief" id="pmFiche"></div>' : (S.fin ? bilan(S.fin) : '') + (S.finM ? MP.bilan(S.finM) : '') + (S.finA ? AP.bilan(S.finA) : '') + (alerte ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${alerte.map(x => `<p>${tx(x)}</p>`).join('')}<button class="btn mini" data-neuf>Remettre l'entreprise en état</button></div></div>` : '') + (S.fin || S.finM || S.finA ? '' : (pret() ? hasard() : '') + (Object.values(S.f).some(F => F.length) ? MP.carte() + choix(1) : choix(1) + MP.carte()) + choix(2) + (pret() ? '' : hasard()) + tete(3) + AP.cartes())}</div>${cote()}</div>`;
  if (page === 'doc') h += `<div class="card pm-doc">${doc()}<p class="empty">La documentation dit ce qui doit être. Une panne, c'est souvent une différence entre elle et la réalité.</p></div>`;
  if (page === 'hist') h += `<div class="card pm-doc"><h3>Noter un changement</h3><label class="pm-l">Ce que tu as changé, pourquoi, et comment revenir en arrière<textarea class="castx" rows="2" id="pmNote"></textarea></label><div class="actions"><button class="btn" data-note>Ajouter à l'historique</button></div>${S.h.length ? `<ul class="pm-h">${S.h.map(hist).join('')}</ul>` : '<p class="empty">Rien pour l\'instant. Chaque ticket fermé s\'écrit ici.</p>'}</div><p class="foot"><button class="link" data-neuf>${arme === 'neuf' ? 'Confirmer : toutes les machines reviennent à leur état de départ' : 'Remettre toute l\'entreprise à son état de départ'}</button></p>`;
  pick.innerHTML = h; LabUI.prog('pmNb', ok, TT.length); if (S.m || S.a) { (S.a ? AP : MP).cable(pick); if (lus) pick.querySelectorAll('[data-mfile]>details,[data-afile]>details').forEach(d => { d.open = lus.includes(d.dataset.d); }); } const F = el('pmFiche'); if (F) fiche(F);
  const tous = (s, f) => pick.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); });
  tous('.pm-cote [data-va]', b => va(b.dataset.va)); tous('[data-pg]', b => { page = b.dataset.pg; accueil(); pick.querySelector(`[data-pg="${page}"]`).focus(); });
  tous('[data-prend]', b => commence(b.dataset.prend)); tous('[data-seul]', b => commence(b.dataset.seul, 1)); tous('[data-matin]', b => matin(b.dataset.matin ? 1 : 0)); tous('[data-nt]', () => carnet(S.fin)); tous('[data-hasard]', () => commence(K.surprise(S.f, S.der, Math.random()), 1, null, 1)); tous('[data-dp]', b => window.DP_OUVRE(b.dataset.dp)); tous('[data-admin]', b => { const [g, s] = b.dataset.admin.split(':'); admin(g, s ? 1 : 0); }); tous('[data-ok]', () => { S.fin = null; S.finM = null; S.finA = null; ecrit(); accueil(); vHaut(); });
  tous('[data-note]', () => { const v = el('pmNote').value.trim(); if (!K.assez(v)) return toast('Écris au moins une phrase.'); inscrit('Toi', v); ecrit(); accueil(); });
  tous('[data-neuf]', b => { if (page === 'hist' && arme !== 'neuf') { arme = 'neuf'; b.textContent = 'Confirmer : toutes les machines reviennent à leur état de départ'; setTimeout(() => { arme = ''; if (b.isConnected) b.textContent = 'Remettre toute l\'entreprise à son état de départ'; }, 5000); return; }
    arme = ''; P = PME.neuve(); const t = S.t || S.m || S.a; if (t) { S.t = null; S.m = null; S.a = null; mode(); } alerte = null; inscrit('Toi', `Entreprise remise à son état de départ.${t ? ' Le travail en cours est abandonné.' : ''}`); ecrit(); accueil(); toast('L\'entreprise est comme au premier jour.'); });
}
pick.addEventListener('labs', () => { quitte(); accueil(); });
return { va, accueil, commence, matin, admin, quitte, get S() { return S; }, get P() { return P; }, get vue() { return EC.vue; }, ecrit };
})();
window.PME_RENDER = () => PmeUI.accueil();
