/* =====================================================================
   WsNet : le réseau du serveur SRV-DC1 et du poste client (adresses, DNS, DHCP, jonction au domaine).
   La souris (5a-) et PowerShell (3c-) passent par les mêmes fonctions. Tout est gardé dans A.net, donc enregistré et annulable avec l'annuaire.
     net.srv  : { ip, px, gw, dns }                          le serveur, adresse fixe
     net.cli  : { nom, mac, dhcp, ip, px, gw, dns, suf, … }  le poste ; dom = 1 s'il est joint, cpt = son compte d'ordinateur, att = ce qui attend un redémarrage
     net.dns  : { z: [zones { n, inv, maj, r: [{ h, t, d, ttl, ts }] }], fwd: [redirecteurs] }
     net.dhcp : { on, outils, aut, grp, sc: [étendues], opt, b: [baux] }
     net.hot  : autres machines du réseau ; net.box : la passerelle, qui répond aussi aux questions DNS sur Internet
   Le poste a sa propre vue de l'état : poste(A) (A.ici vaut « CLI »).
   ===================================================================== */
const WsNet = (() => {
const D = WsAD, { AdErr, lc, DOM } = D;
const E = (m, aide, w) => { const e = new AdErr(m, aide, 'WIN32 ' + (w || 87)); e.w32 = w || 87; return e; };
const vrai = A => A.vrai || A, JOUR = 864e5;

/* ---------- Adresses ---------- */
const n = s => { const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s == null ? '' : s).trim()); if (!m || m.slice(1).some(x => +x > 255)) return null; return m.slice(1).reduce((a, x) => a * 256 + +x, 0); };
const s = v => [24, 16, 8, 0].map(k => Math.floor(v / 2 ** k) % 256).join('.');
const masque = px => s(2 ** 32 - 2 ** (32 - px)), pxDe = m => { const v = n(m); if (v == null) return null; for (let p = 1; p <= 31; p++) if (masque(p) === s(v)) return p; return null; };
const reseau = (ip, px) => s(Math.floor(n(ip) / 2 ** (32 - px)) * 2 ** (32 - px)), diff = (ip, px) => s((Math.floor(n(ip) / 2 ** (32 - px)) + 1) * 2 ** (32 - px) - 1);
const meme = (a, b, px) => n(a) != null && n(b) != null && reseau(a, px) === reseau(b, px);
const ipOk = (ip, quoi) => { if (n(ip) == null) throw E(`L’adresse IP « ${ip} » n’est pas valide`, `${quoi || 'Une adresse'} s'écrit avec quatre nombres de 0 à 255, par exemple 192.168.10.10.`); return s(n(ip)); };
const inverse = ip => ip.split('.').reverse().join('.') + '.in-addr.arpa', deInverse = z => lc(z).replace(/\.?in-addr\.arpa\.?$/, '').split('.').reverse().join('.');
const mac = m => { const h = String(m || '').replace(/[-:. ]/g, '').toUpperCase(); return /^[0-9A-F]{12}$/.test(h) ? h.match(/../g).join('-') : null; };

/* ---------- État de départ ---------- */
/* Internet, avec des adresses réservées à la documentation (RFC 5737) : rien ne sort de l'appli */
const PUB = { 'www.exemple.fr': '203.0.113.80', 'exemple.fr': '203.0.113.80', 'learn.microsoft.com': '203.0.113.20', 'www.microsoft.com': '203.0.113.21', 'microsoft.com': '203.0.113.21', 'www.debian.org': '203.0.113.40', 'deb.debian.org': '203.0.113.41', 'example.com': '203.0.113.90', 'www.example.com': '203.0.113.90' };
const enr = (h, t, d, x) => Object.assign({ h, t, d, ttl: 3600 }, x);
function depart(A, o = {}) { const r = o.res || '192.168.10', srv = `${r}.10`, box = `${r}.254`, c = D.bySam(A, 'CLI-W11$');
  return { srv: { ip: srv, px: 24, gw: box, dns: ['127.0.0.1'], mac: '00-15-5D-0A-0A-0A' },
    cli: { nom: 'CLI-W11', mac: '00-15-5D-0A-0A-32', dhcp: 0, ip: `${r}.50`, px: 24, gw: box, dns: [srv], dnsFixe: 1, suf: '', dom: 1, cpt: c ? c.i : 0, cache: [] },
    box: { ip: box }, hot: [],
    dns: { z: [{ n: '_msdcs.' + DOM, maj: 'Secure', r: [enr('_ldap._tcp.dc', 'SRV', `0 100 389 srv-dc1.${DOM}`, { ttl: 600 }), enr('_kerberos._tcp.dc', 'SRV', `0 100 88 srv-dc1.${DOM}`, { ttl: 600 }), enr('_ldap._tcp.pdc', 'SRV', `0 100 389 srv-dc1.${DOM}`, { ttl: 600 })] },
      { n: DOM, maj: 'Secure', r: [enr('@', 'A', srv, { ttl: 600 }), enr('@', 'NS', `srv-dc1.${DOM}`), enr('_ldap._tcp', 'SRV', `0 100 389 srv-dc1.${DOM}`, { ttl: 600 }), enr('_kerberos._tcp', 'SRV', `0 100 88 srv-dc1.${DOM}`, { ttl: 600 }), enr('srv-dc1', 'A', srv), enr('cli-w11', 'A', `${r}.50`, { ttl: 1200, ts: 1 })] }], fwd: [box] },
    dhcp: { on: 0, outils: 0, aut: 0, grp: 0, sc: [], opt: {}, b: [] }, quota: 10 }; }
/* une partie enregistrée avant ce lot n'a pas de réseau : il est ajouté, avec le poste déjà joint au domaine */
const net = A => { const V = vrai(A); return V.net || (V.net = depart(V)); };
/* le poste, vu par son PowerShell : mêmes données, mais ses propres fichiers et services */
const poste = A => Object.create(vrai(A), { ici: { value: 'CLI' }, vrai: { value: vrai(A) } });
const surPoste = A => A.ici === 'CLI';
const moi = A => surPoste(A) ? net(A).cli : net(A).srv;
const nomDe = A => surPoste(A) ? net(A).cli.nom : 'SRV-DC1';
/* service en marche ? d'après A.m, comme Get-Service */
const service = (A, k, m = 'SRV-DC1') => { const x = ((vrai(A).m || {})[m] || {}).svc; return !(x && x[k] && !x[k].r); };

/* L'entreprise simulée (js/modules/pme/1-pont.js) : A.pont dit que ce serveur et son poste sont branchés sur son réseau. C'est alors lui qui transporte les paquets. */
const pont = A => vrai(A).pont ? WsNet.pont : null, lien = A => !pont(A) || WsNet.pont.lien(A);

/* ---------- Qui répond à une adresse ---------- */
const apipa = ip => /^169\.254\./.test(ip || '');
/* route : 'local' (même réseau), 'passerelle', ou '' (aucun chemin) */
function chemin(A, ip) { const m = moi(A), N = net(A); if (!m.ip) return ''; if (ip === m.ip || /^127\./.test(ip)) return 'soi'; if (!lien(A)) return ''; if (meme(ip, m.ip, m.px)) return 'local'; return m.gw && meme(m.gw, m.ip, m.px) && (pont(A) || m.gw === N.box.ip) ? 'passerelle' : ''; }
function machine(A, ip) { const N = net(A); if (/^127\./.test(ip)) return { k: 'soi' }; if (ip === N.srv.ip) return { k: 'srv', n: 'SRV-DC1' }; if (N.cli.ip && ip === N.cli.ip) return { k: 'cli', n: N.cli.nom }; if (pont(A)) return WsNet.pont.qui(ip) || (Object.values(PUB).includes(ip) || DNSPUB.test(ip) ? { k: 'pub' } : null); if (ip === N.box.ip) return { k: 'box' }; const h = N.hot.find(x => x.ip === ip); if (h) return { k: 'hot', n: h.n, h }; if (Object.values(PUB).includes(ip) || DNSPUB.test(ip)) return { k: 'pub' }; return null; }
const DNSPUB = /^(1\.1\.1\.1|1\.0\.0\.1|8\.8\.8\.8|8\.8\.4\.4|9\.9\.9\.9)$/;
/* le masque du poste compte aussi : une machine d'un autre réseau ne reçoit rien */
const touche = (A, ip) => { const c = chemin(A, ip); if (!c) return null; if (c === 'soi') return { k: 'soi' }; const m = machine(A, ip); if (pont(A)) return m && WsNet.pont.joint(A, ip) ? m : null; if (!m || c === 'local' && m.k === 'pub' || c === 'passerelle' && m.k !== 'pub') return null; return m; };
/* ping : 'ok', 'delai' (personne, ou pare-feu), 'hote' (même réseau, personne), 'reseau' (pas de chemin) */
function ping(A, ip) { const c = chemin(A, ip); if (!c) return { r: 'reseau' }; if (pont(A) && c !== 'soi') return WsNet.pont.ping(A, ip); const m = touche(A, ip); if (!m) return { r: c === 'local' ? 'hote' : 'delai' }; if ((m.k === 'cli' || m.k === 'srv') && !WsNet.passe(A, m.k, 'ICMPv4', 0) || m.h && m.h.pf) return { r: 'delai', pf: 1, k: m.k }; return { r: 'ok', ttl: m.k === 'pub' ? 54 : m.k === 'box' || m.h && m.h.linux ? 64 : 128 }; }

/* ---------- Serveur DNS ---------- */
const fq = (h, z) => h === '@' ? z.n : `${h}.${z.n}`;
const zoneDe = (A, nom) => net(A).dns.z.filter(z => lc(nom) === lc(z.n) || lc(nom).endsWith('.' + lc(z.n))).sort((a, b) => b.n.length - a.n.length)[0] || null;
const zone = (A, nom) => net(A).dns.z.find(z => lc(z.n) === lc(String(nom).replace(/\.$/, ''))) || null;
const internet = (q, t) => { const d = PUB[lc(q)]; if (d) return { rc: 'ok', aut: 0, R: t === 'A' ? [{ n: q, t: 'A', d, ttl: 300 }] : [] }; return { rc: 'nx', aut: 0, R: [] }; };
/* réponse du service DNS de SRV-DC1 */
function repond(A, q, t, prof = 0) { const N = net(A), z = zoneDe(A, q); if (z) { const h = lc(q) === lc(z.n) ? '@' : q.slice(0, -z.n.length - 1), L = z.r.filter(r => lc(r.h) === lc(h)); if (!L.length) { const sous = z.r.some(r => lc(r.h).endsWith('.' + lc(h))); return { rc: sous ? 'ok' : 'nx', aut: 1, R: [], z }; }
    const c = L.find(r => r.t === 'CNAME'); if (c && t !== 'CNAME' && prof < 6) { const S = repond(A, c.d, t, prof + 1); return { rc: S.rc === 'nx' ? 'nx' : 'ok', aut: 1, R: [{ n: q, t: 'CNAME', d: c.d, ttl: c.ttl }, ...S.R], z, casse: S.rc !== 'ok' || !S.R.length ? c.d : S.casse }; }
    return { rc: 'ok', aut: 1, z, R: L.filter(r => t === 'ANY' || r.t === t).map(r => ({ n: q, t: r.t, d: r.d, ttl: r.ttl })) }; }
  /* pas de zone pour ce nom : les redirecteurs, puis les serveurs racine, que le pare-feu de la société bloque */
  for (const f of N.dns.fwd) if (pont(A) ? DNSPUB.test(f) && WsNet.pont.joint(vrai(A), f, 53) : f === N.box.ip) return pont(A) && WsNet.pont.ext(q, t) || internet(q, t); return { rc: 'echec', aut: 0, R: [] }; }
/* une question posée par la machine A au serveur « ip ». cli.vu : les noms que le poste a trouvés, pour les corrections */
function demande(A, ip, q, t) { const r = demande0(A, ip, q, t); if (surPoste(A) && t === 'A' && r.rc === 'ok') { const a = r.R.find(x => x.t === 'A'), c = net(A).cli; if (a) { c.vu = Object.assign({}, c.vu, { [lc(q)]: a.d }); const K = Object.keys(c.vu); if (K.length > 40) delete c.vu[K[0]]; } } return r; }
function demande0(A, ip, q, t) { const N = net(A), local = !surPoste(A) && (/^127\./.test(ip) || ip === N.srv.ip), m = local ? { k: 'srv' } : touche(A, ip); if (!m) return { rc: 'delai', R: [] }; if (m.k === 'srv') return service(A, 'DNS') && (local || WsNet.passe(A, 'srv', 'UDP', 53)) ? repond(A, q, t) : { rc: 'delai', R: [] }; if (m.k === 'box' || m.k === 'pub' && pont(A) && DNSPUB.test(ip)) return /\.in-addr\.arpa$/i.test(q) || lc(q).endsWith('.lan') ? { rc: 'nx', aut: 0, R: [] } : pont(A) && WsNet.pont.ext(q, t) || internet(q, t); return { rc: 'delai', R: [] }; }
/* les suffixes ajoutés à un nom court */
const suffixes = A => { const N = net(A); if (!surPoste(A)) return [DOM]; return [...new Set([N.cli.dom ? DOM : '', N.cli.suf].filter(Boolean))]; };
const noms = (A, q) => /\.$/.test(q) ? [q.slice(0, -1)] : q.includes('.') ? [q] : suffixes(A).map(x => `${q}.${x}`);
/* résolution comme le fait Windows : le cache, puis les serveurs DNS dans l'ordre. Un « nom inexistant » arrête la recherche : le serveur suivant n'est pas essayé. */
function resout(A, q, t = 'A', o = {}) { const m = moi(A); q = String(q).trim(); if (n(q) != null && t === 'A') return { rc: 'ok', nom: q, R: [{ n: q, t: 'A', d: s(n(q)), ttl: 0 }], dir: 1 }; const lui = lc(nomDe(A)); if (t === 'A' && !o.reseau && [lui, ...suffixes(A).map(x => lui + '.' + x), 'localhost'].includes(lc(q))) return { rc: 'ok', nom: q.includes('.') || lc(q) === 'localhost' || !suffixes(A)[0] ? q : `${q}.${suffixes(A)[0]}`, R: [{ n: q, t: 'A', d: lc(q) === 'localhost' ? '127.0.0.1' : m.ip || '127.0.0.1', ttl: 1200 }], soi: 1 };
  let der = { rc: 'nx', R: [], nom: q }; for (const nom of noms(A, q).length ? noms(A, q) : [q]) { const c = cache(A).find(x => lc(x.n) === lc(nom) && x.t === t); if (c && !o.reseau) return { rc: 'ok', nom, R: c.R, cache: 1 };
    let r = { rc: m.dns.length ? 'delai' : 'aucun', R: [] }, sv = ''; for (const ip of o.sur ? [o.sur] : m.dns) { sv = ip; r = demande(A, ip, nom, t); if (r.rc === 'ok' || r.rc === 'nx') break; }
    der = Object.assign({ nom, sv }, r); if (r.rc === 'ok') { if (r.R.length && !o.reseau) garde(A, nom, t, r.R); return der; } if (r.rc !== 'nx') return der; } return der; }
const cache = A => { const m = moi(A), T = WsAD.now(); m.cache = (m.cache || []).filter(x => x.f > T); return m.cache; };
const garde = (A, nom, t, R) => { const c = cache(A), ttl = Math.min(...R.map(r => r.ttl || 60)); c.push({ n: nom, t, R, f: WsAD.now() + ttl * 1000 }); if (c.length > 40) c.shift(); };
const adresse = (A, q) => { const r = resout(A, q, 'A'), a = r.R.find(x => x.t === 'A'); return a ? { ip: a.d, nom: r.R.length > 1 && r.R[0].t === 'CNAME' ? a.n : r.nom, dir: r.dir } : null; };

/* ---------- Gérer le DNS ---------- */
const NOMH = /^(@|\*|[a-z0-9_]([a-z0-9_-]*[a-z0-9_])?(\.[a-z0-9_]([a-z0-9_-]*[a-z0-9_])?)*)$/i;
const court = (h, z) => { h = String(h == null ? '' : h).trim().replace(/\.$/, ''); if (!h || lc(h) === lc(z.n)) return '@'; return lc(h).endsWith('.' + lc(z.n)) ? h.slice(0, -z.n.length - 1) : h; };
const nomLong = (d, z) => { d = String(d || '').trim(); if (!d) throw E('Le nom de destination est vide', 'Donne le nom complet de la machine, par exemple srv-dc1.tssr.lan.'); return d.replace(/\.$/, ''); };
const dns = {
  zone(A, { n: nom, ip, px, maj = 'Secure' }) { const N = net(A); if (ip) { ipOk(ip, 'Un identifiant de réseau'); if (px % 8 || px < 8 || px > 24) throw E('L’identificateur de réseau n’est pas valide', 'Ici, une zone de recherche inversée couvre un réseau en /8, /16 ou /24.'); nom = inverse(ip).split('.').slice(4 - px / 8).join('.'); }
    nom = String(nom || '').trim().replace(/\.$/, ''); if (!nom) throw E('Le nom de la zone est vide', 'Exemple : agence.lan'); if (!/^[a-z0-9_-]+(\.[a-z0-9_-]+)*$/i.test(nom)) throw E('Le nom DNS contient un caractère non valide', 'Lettres, chiffres, tirets et points.', 9560); if (zone(A, nom)) throw E('La zone DNS existe déjà', `« ${nom} » est déjà sur ce serveur.`, 9609);
    const z = { n: lc(nom), maj, r: [enr('@', 'NS', `srv-dc1.${DOM}`)] }; if (/in-addr\.arpa$/i.test(nom)) z.inv = 1; N.dns.z.push(z); return z; },
  retire(A, z) { if (/^(_msdcs\.)?tssr\.lan$/.test(z.n)) throw E('Opération DNS refusée', 'Sans cette zone, plus personne ne trouve le contrôleur de domaine : le simulateur la protège.', 9005); net(A).dns.z = net(A).dns.z.filter(x => x !== z); },
  maj(A, z, v) { z.maj = v; },
  /* ptr : crée aussi l'enregistrement inverse ; rend { r, ptr: 1, 0 ou null } */
  ajoute(A, z, { h, t, d, ttl = 3600, ptr, pref }) { h = court(h, z); if (!NOMH.test(h)) throw E('Le nom DNS contient un caractère non valide', `« ${h} » ne peut pas être un nom : lettres, chiffres et tirets, sans espace ni accent.`, 9560);
    if (t === 'A') { d = ipOk(d, 'Une adresse IPv4'); if (z.inv) throw E('Opération DNS refusée', 'Une zone de recherche inversée contient des PTR. L\'enregistrement A va dans la zone du nom, par exemple tssr.lan.', 9005); }
    if (['CNAME', 'PTR', 'MX', 'NS', 'SRV'].includes(t)) d = nomLong(d, z); if (t === 'PTR' && !z.inv) throw E('Opération DNS refusée', 'Un PTR se crée dans une zone de recherche inversée (in-addr.arpa).', 9005); if (t === 'MX') d = `${pref ?? 10} ${d}`;
    const L = z.r.filter(r => lc(r.h) === lc(h)); if (t === 'CNAME') { if (h === '@') throw E('Opération DNS refusée', 'La racine d\'une zone a déjà des enregistrements : pas d\'alias à cet endroit.', 9005); if (L.length) throw E(L.some(r => r.t === 'CNAME') ? 'Un enregistrement CNAME existe déjà pour le nom donné' : 'L’enregistrement DNS existe déjà', `« ${h} » a déjà un enregistrement ${L[0].t}. Un alias doit être le seul enregistrement de son nom.`, L.some(r => r.t === 'CNAME') ? 9709 : 9711); }
    else if (L.some(r => r.t === 'CNAME')) throw E('Un enregistrement CNAME existe déjà pour le nom donné', `« ${h} » est un alias : supprime-le d'abord.`, 9709); if (L.some(r => r.t === t && lc(r.d) === lc(d))) throw E('L’enregistrement DNS existe déjà', `« ${h} » a déjà cet enregistrement ${t}.`, 9711);
    const r = enr(h, t, d, { ttl }); z.r.push(r); let p = null; if (ptr && t === 'A') { const zi = zoneDe(A, inverse(d)); p = 0; if (zi && zi.inv) { const k = court(inverse(d), zi), c = `${fq(h, z)}`; if (!zi.r.some(x => x.h === k && x.t === 'PTR' && lc(x.d) === lc(c))) zi.r.push(enr(k, 'PTR', c, { ttl })); p = 1; } } return { r, ptr: p }; },
  ote(A, z, r) { if (r.t === 'NS' && r.h === '@' || lc(z.n) === DOM && /^(srv-dc1|_ldap\._tcp|_kerberos\._tcp)$/i.test(r.h) || /^_msdcs/.test(z.n)) throw E('Opération DNS refusée', 'Le domaine a besoin de cet enregistrement : le simulateur le protège.', 9005); z.r = z.r.filter(x => x !== r); },
  redir(A, L) { L = L.map(x => ipOk(x, 'Un redirecteur')); if (L.includes(net(A).srv.ip) || L.some(x => /^127\./.test(x))) throw E('Paramètre incorrect', 'Un serveur ne se renvoie pas les questions à lui-même : donne l\'adresse d\'un autre serveur DNS.', 87); net(A).dns.fwd = [...new Set(L)]; },
  /* mise à jour dynamique : la machine jointe inscrit elle-même son nom, si la zone l'accepte */
  inscrit(A) { const c = net(A).cli, z = zone(A, DOM); if (!z || z.maj === 'None' || !c.dom || c.att && 0 || !c.ip || apipa(c.ip) || !c.dns.some(x => (touche(poste(A), x) || {}).k === 'srv') || !service(A, 'DNS')) return false; if (z.maj === 'Secure' && !confiance(A)) return false; const h = lc(c.nom); z.r = z.r.filter(r => !(lc(r.h) === h && r.t === 'A')); z.r.push(enr(h, 'A', c.ip, { ttl: 1200, ts: WsAD.now() })); const zi = zoneDe(A, inverse(c.ip)); if (zi && zi.inv && zi.maj !== 'None') { const k = court(inverse(c.ip), zi); zi.r = zi.r.filter(r => !(r.t === 'PTR' && (r.h === k || lc(r.d) === `${h}.${DOM}`) && r.ts)); if (!zi.r.some(r => r.t === 'PTR' && r.h === k)) zi.r.push(enr(k, 'PTR', `${h}.${DOM}`, { ttl: 1200, ts: WsAD.now() })); } return true; }
};

/* ---------- Serveur DHCP ---------- */
const OPT = { 3: ['Routeur', 'IPv4Address'], 6: ['Serveurs DNS', 'IPv4Address'], 15: ['Nom de domaine DNS', 'String'] };
const etendue = (A, id) => net(A).dhcp.sc.find(x => x.id === (n(id) == null ? id : s(n(id)))) || null;
const dansPl = (ip, a, z) => n(ip) >= n(a) && n(ip) <= n(z);
const baux = A => { const d = net(A).dhcp; d.b = d.b.filter(b => b.f > WsAD.now()); return d.b; };
const dhcpMarche = A => { const d = net(A).dhcp; return !!(d.on && service(A, 'DHCPServer')); };
const dhcp = {
  role(A, on, outils) { const d = net(A).dhcp; if (on) { d.on = 1; if (outils) d.outils = 1; const m = vrai(A).m && vrai(A).m['SRV-DC1']; if (m && m.svc) delete m.svc.DHCPServer; } else { d.on = 0; d.outils = 0; } },
  etendue(A, { n: nom, a, z, px, on = 1, dur = 8 * JOUR, desc }) { nom = String(nom || '').trim(); if (!nom) throw E('Le nom de l’étendue est vide', 'Donne un nom clair, par exemple « Postes ».'); a = ipOk(a, 'La première adresse'); z = ipOk(z, 'La dernière adresse'); if (!(px >= 8 && px <= 30)) throw E('Le masque de sous-réseau n’est pas valide', 'Exemple pour un réseau en /24 : 255.255.255.0.'); if (n(a) > n(z)) throw E('La plage d’adresses spécifiée n’est pas valide', 'La première adresse est plus grande que la dernière : inverse-les.'); if (!meme(a, z, px)) throw E('La plage d’adresses spécifiée n’est pas valide', `Avec le masque ${masque(px)}, ${a} et ${z} ne sont pas dans le même réseau.`); const id = reseau(a, px); if (a === id || z === diff(a, px)) throw E('La plage d’adresses spécifiée n’est pas valide', `${a === id ? a + ' est l\'adresse du réseau' : z + ' est l\'adresse de diffusion'} : aucune machine ne peut la porter.`);
    const d = net(A).dhcp; if (d.sc.some(x => meme(x.a, a, Math.min(px, x.px)))) throw E('L’étendue spécifiée existe déjà, ou elle recouvre une autre étendue', `Il y a déjà une étendue pour le réseau ${id}.`); const e = { id, n: nom, px, a, z, on: on ? 1 : 0, dur, ex: [], opt: {}, res: [] }; if (desc) e.desc = desc; d.sc.push(e); return e; },
  change(A, e, x) { const a = x.a ? ipOk(x.a) : e.a, z = x.z ? ipOk(x.z) : e.z; if (n(a) > n(z) || !meme(a, e.id, e.px) || !meme(z, e.id, e.px)) throw E('La plage d’adresses spécifiée n’est pas valide', `La plage doit rester dans le réseau ${e.id}/${e.px}.`); Object.assign(e, { a, z }, x.n ? { n: x.n } : {}, x.on != null ? { on: x.on ? 1 : 0 } : {}, x.dur ? { dur: x.dur } : {}); },
  retire(A, e, force) { if (!force && baux(A).some(b => b.sc === e.id && !b.mal)) throw E('L’étendue spécifiée contient des baux actifs', 'Des postes utilisent encore ces adresses. -Force supprime quand même.'); const d = net(A).dhcp; d.sc = d.sc.filter(x => x !== e); d.b = d.b.filter(b => b.sc !== e.id); },
  exclut(A, e, a, z) { a = ipOk(a); z = ipOk(z || a); if (n(a) > n(z) || !dansPl(a, e.a, e.z) || !dansPl(z, e.a, e.z)) throw E('La plage d’exclusion n’est pas valide', `Une exclusion se prend dans la plage de l'étendue, de ${e.a} à ${e.z}. En dehors, rien n'est distribué : inutile de l'exclure.`); if (e.ex.some(x => n(a) <= n(x[1]) && n(z) >= n(x[0]))) throw E('La plage d’exclusion recouvre une exclusion existante', 'Regarde les exclusions déjà en place.'); if (baux(A).some(b => b.sc === e.id && !b.mal && dansPl(b.ip, a, z))) throw E('Un bail actif utilise une adresse de cette plage', 'Supprime d\'abord ce bail, ou attends sa fin : ipconfig /release sur le poste.'); e.ex.push([a, z]); e.ex.sort((x, y) => n(x[0]) - n(y[0])); },
  reintegre(A, e, a, z) { const k = e.ex.findIndex(x => x[0] === a && x[1] === (z || a)); if (k < 0) throw E('La plage d’exclusion spécifiée n’existe pas', 'Donne exactement le début et la fin de l\'exclusion.'); e.ex.splice(k, 1); },
  /* e nul : options du serveur, pour toutes les étendues */
  option(A, e, id, v, force) { const o = e ? e.opt : net(A).dhcp.opt; if (v == null) { delete o[id]; return; } v = [].concat(v).map(x => String(x).trim()).filter(Boolean); if (!v.length) throw E('La valeur de l’option est vide', ''); if (id !== 15) v = v.map(x => ipOk(x, id === 3 ? 'La passerelle' : 'Un serveur DNS')); if (id === 6 && !force) { const m = v.find(ip => !['srv', 'box', 'soi'].includes((touche(vrai(A), ip) || {}).k)); if (m) throw E(`L’adresse IP ${m} n’est pas celle d’un serveur DNS valide`, 'Windows interroge l\'adresse avant de l\'accepter, et personne n\'a répondu. -Force passe outre.'); } o[id] = v; },
  reserve(A, e, { ip, mac: m, n: nom, desc }) { ip = ipOk(ip); const c = mac(m); if (!c) throw E('L’identificateur du client n’est pas valide', 'L\'adresse MAC a 12 chiffres hexadécimaux, par exemple 00-15-5D-0A-0A-32. Sur le poste : ipconfig /all, ligne « Adresse physique ».'); if (!meme(ip, e.id, e.px) || ip === e.id || ip === diff(ip, e.px)) throw E('L’adresse IP spécifiée n’appartient pas à l’étendue', `Choisis une adresse du réseau ${e.id}/${e.px}.`); const d = e.res.find(r => r.ip === ip || r.mac === c); if (d) throw E('L’adresse IP ou l’adresse matérielle spécifiée est déjà utilisée par une autre réservation', `${d.ip} est réservée à ${d.mac}.`); e.res.push(Object.assign({ ip, mac: c, n: String(nom || '').trim() || c }, desc ? { desc } : {})); },
  dereserve(A, e, r) { e.res = e.res.filter(x => x !== r); },
  bailFin(A, ip) { const d = net(A).dhcp; d.b = d.b.filter(b => b.ip !== ip); },
  /* un poste demande une adresse (Discover, Offer, Request, Ack). k : { mac, nom }. Rend le bail complet, ou { non: raison }. */
  dora(A, k) { const N = net(A), d = N.dhcp; if (!d.on) return { non: 'role' }; if (!dhcpMarche(A)) return { non: 'service' }; if (!d.aut) return { non: 'aut' }; const e = d.sc.find(x => meme(x.id, N.srv.ip, x.px) && meme(N.srv.ip, x.id, N.srv.px)); if (!e) return { non: d.sc.length ? 'autre' : 'etendue' }; if (!e.on) return { non: 'inactive', e };
    const B = baux(A), r = e.res.find(x => x.mac === k.mac), pris = ip => B.some(b => b.ip === ip && b.mac !== k.mac) || e.res.some(x => x.ip === ip && x.mac !== k.mac) || e.ex.some(x => dansPl(ip, x[0], x[1])); let ip = null; const av = B.find(b => b.mac === k.mac && b.sc === e.id && !b.mal);
    /* une adresse déjà portée par une autre machine est refusée par le poste (test ARP) : le serveur la note BAD_ADDRESS */
    const occupe = x => pont(A) && WsNet.pont.pris(x, k.mac) || x === N.srv.ip || x === N.box.ip || N.hot.some(h => h.ip === x && h.mac !== k.mac) || k.mac !== N.cli.mac && N.cli.ip === x;
    if (r) ip = r.ip; else if (av && dansPl(av.ip, e.a, e.z) && !pris(av.ip)) ip = av.ip; else for (let v = n(e.a); v <= n(e.z); v++) { const x = s(v); if (pris(x)) continue; if (occupe(x)) { d.b.push({ ip: x, sc: e.id, mac: '', n: 'BAD_ADDRESS', f: WsAD.now() + 36e5, mal: 1 }); continue; } ip = x; break; }
    if (!ip) return { non: 'plein', e }; d.b = d.b.filter(b => b.mac !== k.mac); const o = id => e.opt[id] || d.opt[id] || [], b = { ip, sc: e.id, mac: k.mac, n: k.nom, d: WsAD.now(), f: WsAD.now() + e.dur }; if (r) b.res = 1; d.b.push(b); return { ip, px: e.px, gw: o(3)[0] || '', dns: [...o(6)], suf: o(15)[0] || '', d: b.d, f: b.f, srv: N.srv.ip, e }; }
};
/* groupes locaux de domaine créés par Add-DhcpServerSecurityGroup */
const dhcpGroupes = A => { const V = vrai(A); for (const [nom, desc] of [['Administrateurs DHCP', 'Membres disposant d\'un accès d\'administration au service DHCP'], ['Utilisateurs DHCP', 'Membres disposant d\'un accès en lecture seule au service DHCP']]) if (!D.bySam(V, nom)) D.op.group(V, { n: nom, p: 5, scope: 'DomainLocal', desc }); net(A).dhcp.grp = 1; };
const NON = { reseau: 'Aucun serveur DHCP n\'a répondu : la demande du poste n\'arrive pas jusqu\'à SRV-DC1.', role: 'Le rôle Serveur DHCP n\'est pas installé sur SRV-DC1.', service: 'Le service Serveur DHCP est arrêté sur SRV-DC1.', aut: 'Le serveur DHCP n\'est pas autorisé dans Active Directory : il ne répond à personne.', etendue: 'Le serveur DHCP n\'a aucune étendue.', autre: 'Aucune étendue ne correspond au réseau du serveur.', inactive: 'L\'étendue existe, mais elle est inactive.', plein: 'L\'étendue n\'a plus d\'adresse libre.' };

/* ---------- Poste client : adresses ---------- */
const cli = {
  /* rend '' ou la raison de l'échec */
  renouvelle(A) { const c = net(A).cli; if (!c.dhcp) return 'fixe'; const r = pont(A) && !WsNet.pont.memeLan(A) ? { non: 'reseau' } : dhcp.dora(A, { mac: c.mac, nom: c.dom ? `${c.nom}.${DOM}` : c.nom }); if (r.non) { if (!c.f || !c.ip || apipa(c.ip) || c.f < WsAD.now()) Object.assign(c, { ip: `169.254.${20 + n('0.0.0.' + parseInt(c.mac.slice(-2), 16)) % 200}.${parseInt(c.mac.slice(-5, -3), 16) + 7}`, px: 16, gw: '', suf: '', srv: '', d: 0, f: 0, dns: c.dnsFixe ? c.dns : [] }); return r.non; }
    Object.assign(c, { ip: r.ip, px: r.px, gw: r.gw, suf: r.suf, srv: r.srv, d: r.d, f: r.f }); if (!c.dnsFixe) c.dns = r.dns; dns.inscrit(A); return ''; },
  libere(A) { const c = net(A).cli; if (!c.dhcp) return 'fixe'; if (!apipa(c.ip) && c.ip) net(A).dhcp.b = net(A).dhcp.b.filter(b => b.mac !== c.mac); Object.assign(c, { ip: '', px: 0, gw: '', suf: '', srv: '', d: 0, f: 0, dns: c.dnsFixe ? c.dns : [] }); return ''; },
  auto(A) { const c = net(A).cli; if (c.dhcp) return; Object.assign(c, { dhcp: 1, ip: '', px: 0, gw: '', d: 0, f: 0 }); cli.renouvelle(A); },
  fixe(A, { ip, px, gw }) { const c = net(A).cli; ip = ipOk(ip); if (!(px >= 1 && px <= 32)) throw E('Paramètre incorrect', 'La longueur du préfixe va de 1 à 32. Pour 255.255.255.0, c\'est 24.', 87); if (gw) { gw = ipOk(gw, 'La passerelle'); if (!meme(ip, gw, px)) throw E('Paramètre incorrect', `La passerelle ${gw} n'est pas dans le réseau de ${ip}/${px} : le poste ne pourrait pas la joindre.`, 87); } if (px < 31 && (ip === reseau(ip, px) || ip === diff(ip, px))) throw E('Paramètre incorrect', `${ip} est l'adresse ${ip === reseau(ip, px) ? 'du réseau' : 'de diffusion'} : une machine ne peut pas la porter.`, 87); if (ip === net(A).srv.ip || ip === net(A).box.ip || net(A).hot.some(h => h.ip === ip) || pont(A) && WsNet.pont.pris(ip, c.mac)) throw E('L’objet existe déjà', `${ip} est déjà prise par une autre machine du réseau : ce serait un conflit d'adresses.`, 5010); if (c.dhcp) { cli.libere(A); c.dnsFixe = 1; } Object.assign(c, { dhcp: 0, ip, px, gw: gw || '', srv: '', d: 0, f: 0, suf: '' }); dns.inscrit(A); },
  /* L vide : obtenir les serveurs DNS par DHCP */
  dns(A, L) { const c = net(A).cli; L = (L || []).filter(Boolean).map(x => ipOk(x, 'Un serveur DNS')); if (L.length) { c.dns = L; c.dnsFixe = 1; } else { delete c.dnsFixe; c.dns = []; if (c.dhcp && !apipa(c.ip)) { const e = etendue(A, reseau(c.ip, c.px || 24)), o = e && e.opt[6] || net(A).dhcp.opt[6]; if (o && e) c.dns = [...o]; } } c.cache = []; dns.inscrit(A); },

  /* ---------- Domaine ---------- */
  /* o : { dom, qui, mdp, ou (chemin LDAP), nom, groupe (quitter), sansCompte } */
  joint(A, o) { const V = vrai(A), N = net(A), c = N.cli, P = poste(A), dom = lc(String(o.dom || '').trim()).replace(/\.$/, ''); if (!dom) throw E('Le nom du domaine est vide', 'Le domaine de ce labo s\'appelle tssr.lan.', 1355);
    if (c.att && c.att.dom) throw E('Cet ordinateur est déjà lié à un domaine', 'La jonction est faite : il reste à redémarrer le poste.', 2691); if (c.dom && [DOM, 'tssr'].includes(dom)) throw E('Cet ordinateur est déjà lié à un domaine', 'Le poste est déjà membre de tssr.lan.', 2691);
    const srv = resout(P, '_ldap._tcp.dc._msdcs.' + (dom === 'tssr' ? DOM : dom), 'SRV', { reseau: 1 }), dc = srv.rc === 'ok' && srv.R[0] && resout(P, srv.R[0].d.split(' ').pop(), 'A', { reseau: 1 });
    if (!dc || dc.rc !== 'ok' || !dc.R.length || !touche(P, dc.R[dc.R.length - 1].d)) throw E('Le domaine spécifié n’existe pas ou n’a pas pu être contacté', !c.dns.length ? 'Le poste n\'a aucun serveur DNS. Il doit utiliser celui du domaine.' : srv.rc === 'nx' && c.dns[0] === N.srv.ip && zone(A, dom) ? `La zone ${dom} existe, mais elle ne contient pas les enregistrements d'un contrôleur de domaine.` : c.dns.some(x => x === N.srv.ip) && dom !== DOM && dom !== 'tssr' ? `Le serveur DNS répond, mais il ne connaît pas « ${dom} ». Vérifie l'orthographe.` : `Le poste cherche le domaine en posant la question à son serveur DNS : ${c.dns.join(', ')}. Est-ce bien celui du domaine ?`, 1355);
    const w = String(o.qui || '').trim(), x = D.logon(V, w, o.mdp == null ? '' : o.mdp); if (/\\/.test(w) && !/^tssr\\/i.test(w) || !x.ok && x.k !== 'must') throw E(x.k === 'lock' ? 'Le compte référencé est actuellement verrouillé et il se peut qu’il ne soit pas possible de s’y connecter' : x.k === 'dis' ? 'Ce compte est actuellement désactivé' : 'Le nom d’utilisateur ou le mot de passe est incorrect', x.k === 'faux' ? 'Il faut un compte du domaine, par exemple TSSR\\Administrateur, et pas un compte du poste.' : x.aide, x.k === 'lock' ? 1909 : x.k === 'dis' ? 1331 : 1326); if (!x.ok) throw E('Le mot de passe de l’utilisateur doit être modifié avant la première connexion', '', 1907);
    const u = x.o, admin = D.allGroups(V, u).some(g => [512, 519, 544].includes(g.i)), nom = cli.nomOk(o.nom || c.nom), par = o.ou ? D.byDn(V, o.ou) : V.o[3]; if (!par || !['ou', 'cont'].includes(par.c)) throw E('Le fichier spécifié est introuvable', `« ${o.ou} » n'est pas une OU de l'annuaire. Exemple : OU=Postes,DC=tssr,DC=lan`, 2);
    let k = D.bySam(V, nom + '$'); if (k) { if (k.i === 600) throw E('Le compte existe déjà', 'C\'est le nom du contrôleur de domaine.', 2224); if (!admin && k.par !== u.i) throw E('Un compte portant le même nom existe dans Active Directory. La réutilisation du compte a été bloquée par la stratégie de sécurité', 'Seuls un administrateur du domaine et la personne qui a créé ce compte peuvent le réutiliser.', 2732); if (o.ou && k.p !== par.i) throw E('Le compte existe déjà', `Le compte « ${nom} » est déjà dans l'annuaire, à un autre endroit. Déplace-le, ou joins le domaine sans -OUPath.`, 2224); k.en = 1; }
    else { if (!admin) { if (o.ou) throw E('Accès refusé', 'Un utilisateur sans délégation ne peut pas créer un compte d\'ordinateur dans une OU.', 5); if (D.all(V).filter(z => z.c === 'computer' && z.par === u.i).length >= N.quota) throw E('Votre ordinateur n’a pas pu joindre le domaine. Vous avez dépassé le nombre maximal de comptes d’ordinateur que vous êtes autorisé à créer dans ce domaine', `La limite est de ${N.quota} (attribut ms-DS-MachineAccountQuota).`, 8557); } k = { i: ++V.n, c: 'computer', p: par.i, n: nom, sam: nom + '$', en: 1, cr: WsAD.now(), par: u.i }; V.o[k.i] = k; }
    k.os = 'Windows 11 Professionnel'; k.pwd = WsAD.now(); delete c.ses; c.att = { dom: 1, cpt: k.i, nom }; return { nom, k, admin }; },
  nomOk(x) { x = String(x || '').trim(); if (!x || x.length > 15 || /^\d+$/.test(x) || !/^[a-z0-9-]+$/i.test(x) || /^-|-$/.test(x)) throw E('Le format du nom d’ordinateur spécifié n’est pas valide', 'Un nom d\'ordinateur a 15 caractères au plus : lettres, chiffres et tirets, et pas seulement des chiffres.', 1210); return x; },
  renomme(A, x) { const V = vrai(A), c = net(A).cli; x = cli.nomOk(x); if (lc(x) === 'srv-dc1') throw E('Le compte existe déjà', 'Ce nom est celui du serveur.', 2224); if (c.dom) { const k = V.o[c.cpt], d = D.bySam(V, x + '$'); if (d && d !== k) throw E('Le compte existe déjà', `« ${x} » est déjà dans l'annuaire.`, 2224); if (k) { k.n = x; k.sam = x + '$'; } } else if (c.att && c.att.dom) { const k = V.o[c.att.cpt]; if (k) { k.n = x; k.sam = x + '$'; } } c.att = Object.assign({}, c.att, { nom: x }); },
  quitte(A, groupe) { const V = vrai(A), c = net(A).cli; if (c.att && c.att.dom) { delete c.att.dom; const k = V.o[c.att.cpt]; if (k) k.en = 0; delete c.att.cpt; return; } if (!c.dom) throw E('Cet ordinateur n’est actuellement pas lié à un domaine', 'Le poste est déjà dans un groupe de travail.', 2692); const k = V.o[c.cpt]; if (k) k.en = 0; c.att = Object.assign({}, c.att, { quitte: 1, wg: String(groupe || 'WORKGROUP').toUpperCase() }); },
  redemarre(A) { const c = net(A).cli, a = c.att; WsDr.sort(A); if (a) { if (a.nom) { const z = zone(A, DOM); if (z) z.r = z.r.filter(r => !(r.ts && r.t === 'A' && lc(r.h) === lc(c.nom) && lc(a.nom) !== lc(c.nom))); c.nom = a.nom; } if (a.dom) { c.dom = 1; c.cpt = a.cpt; delete c.wg; } if (a.quitte) { c.dom = 0; c.cpt = 0; c.wg = a.wg; } delete c.att; } c.cache = []; if (c.dhcp) cli.renouvelle(A); else dns.inscrit(A); WsGpo.demarre(A); }
};
/* le poste et le domaine se font-ils confiance ? (compte d'ordinateur présent et actif) */
const confiance = A => { const V = vrai(A), c = net(A).cli; if (!c.dom) return false; if (!c.cpt) return true; const k = V.o[c.cpt]; return !!(k && k.en); };
/* le poste trouve-t-il un contrôleur de domaine ? */
const dcTrouve = A => { const P = poste(A), r = resout(P, '_ldap._tcp.dc._msdcs.' + DOM, 'SRV', { reseau: 1 }); return r.rc === 'ok' && r.R.length > 0 && [88, 389].every(p => WsNet.passe(P, 'srv', 'TCP', p)); };
const LOCAUX = { admin: 'Tssr2026!' };
/* ouverture de session sur le poste : compte du domaine ou compte local (.\nom) */
function session(A, who, p, neu) { const V = vrai(A), c = net(A).cli, w = String(who || '').trim(), loc = /^(\.|[^\\@]+)\\(.+)$/.exec(w), hote = loc && !/^tssr$/i.test(loc[1]); if (hote && loc[1] !== '.' && lc(loc[1]) !== lc(c.nom)) return { ok: 0, k: 'faux', m: 'Le nom d\'utilisateur ou le mot de passe est incorrect. Réessayez.', aide: `« ${loc[1]} » n'est ni le domaine TSSR, ni le nom de ce poste.` };
  if (hote || !c.dom && !/^tssr\\|@/i.test(w)) { const u = lc(hote ? loc[2] : w); if (LOCAUX[u] && LOCAUX[u] === p) { WsDr.sort(A); return { ok: 1, k: 'local', u }; } const d = !hote && !c.dom && D.bySam(V, u, 'user'); return { ok: 0, k: 'faux', m: 'Le nom d\'utilisateur ou le mot de passe est incorrect. Réessayez.', aide: d ? 'Ce compte est dans le domaine, mais ce poste n\'en fait pas partie : il ne connaît que ses comptes locaux.' : 'Compte local de ce poste : admin.' }; }
  if (!c.dom) return { ok: 0, k: 'hors', m: 'Le nom d\'utilisateur ou le mot de passe est incorrect. Réessayez.', aide: 'Ce poste est dans un groupe de travail : il faut d\'abord le joindre au domaine.' };
  if (!dcTrouve(A)) return { ok: 0, k: 'dc', m: 'Nous n’avons pas pu vous connecter avec ces informations d’identification, car votre domaine n’est pas disponible. Vérifiez que votre appareil est connecté au réseau de votre organisation, puis réessayez.', aide: 'Le poste ne trouve pas le contrôleur de domaine : regarde son adresse et son serveur DNS.' };
  if (!confiance(A)) return { ok: 0, k: 'conf', m: 'La relation d’approbation entre cette station de travail et le domaine principal a échoué.', aide: 'Le compte de cet ordinateur a été supprimé ou désactivé dans Active Directory.' };
  const r = D.logon(V, w, p, neu); if (r.ok && c.cpt && V.o[c.cpt]) V.o[c.cpt].last = WsAD.now(); if (r.ok) { c.ses = r.o.sam; WsDr.sort(A); WsDr.entre(A, r.o); WsGpo.ouvre(A); } return r; }

/* le pare-feu laisse-t-il passer ? WsPf (2i-) remplace cette fonction */
const passe = () => true;
return { passe, lien, net, depart, poste, surPoste, moi, nomDe, vrai, n, s, masque, pxDe, reseau, diff, meme, ipOk, inverse, deInverse, mac, apipa, chemin, machine, touche, ping, zone, zoneDe, fq, court, repond, demande, resout, adresse, suffixes, noms, cache, dns, OPT, etendue, dansPl, baux, dhcpMarche, dhcp, dhcpGroupes, NON, cli, confiance, dcTrouve, session, service, JOUR, PUB, E };
})();
