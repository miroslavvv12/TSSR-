/* =====================================================================
   L'entreprise d'un sujet d'examen : tout vient d'un numéro de tirage. Le même numéro rend toujours le même sujet.
   Aucun DOM ici.

   Societe.tire(no, ad, bl) → v : les valeurs du sujet (nom, réseaux, VLAN, personnes, demandes, panne). ad : 1 avec Active Directory. bl : le bloc du titre, 1 à 3 (2 si absent).
   Societe.monte(v) → P : l'entreprise en marche, au format du pont (pme/1-pont.js) : { N : le réseau, A : SRV-DC1 et CLI-W11, L : SRV-WEB }.
   Societe.sauve(P), Societe.ouvre(o) : enregistrer, reprendre.
   Ce qui ne change jamais : SRV-DC1, CLI-W11, SRV-WEB et le domaine tssr.lan. Les simulateurs de Windows et de Linux les portent en dur.
   Ajouter un tirage : à la FIN de tire(), sinon tous les numéros déjà joués changent de sujet. Les blocs 1 et 3 ont leur propre tirage en plus (PLUS) : le bloc 2 n'en dépend pas.
   AVANT[bl](p, v) : ce que le bloc change dans l'entreprise avant la panne (2a- et 2b-).
   ===================================================================== */
const Societe = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, D = WsAD, E = NetExos, M24 = '255.255.255.0', JOUR = 864e5, MDP = 'Bienvenue2026!';
const suite = c => { let a = (c * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const MAX = 9999;

/* Noms inventés */
const SOC = [['Cartonnerie Vauclerc', 'fabrique des emballages', 'VAU'], ['Laiterie des Orvelles', 'transforme le lait de trente fermes', 'ORV'], ['Transports Quérignac', 'livre des colis dans la région', 'QUE'], ['Imprimerie Delmontet', 'imprime des livres et des affiches', 'DEL'], ['Pépinières Fauvrelle', 'vend des arbres aux communes', 'FAU'], ['Ateliers Brissonneux', 'répare des machines agricoles', 'BRI'], ['Verrerie Tancarel', 'fabrique des flacons', 'TAN'], ['Clinique vétérinaire Montaval', 'soigne les animaux de quatre cantons', 'MON']];
const PRE = ['Camille', 'Yanis', 'Lucie', 'Mehdi', 'Clara', 'Hugo', 'Sarah', 'Antoine', 'Nora', 'Simon', 'Elise', 'Karim', 'Manon', 'Victor', 'Aline', 'Bruno'], NOM = ['Vasseur', 'Lambert', 'Cherif', 'Marchand', 'Delorme', 'Fontaine', 'Bouvier', 'Rolland', 'Salmon', 'Perrot', 'Guerin', 'Texier', 'Navarro', 'Colin', 'Humbert', 'Lacaze'];
const SER = ['Achats', 'Ventes', 'Production', 'Logistique', 'Marketing', 'Juridique'], VLN = ['FORMATION', 'ATELIER', 'ACCUEIL', 'LABO', 'STOCK'], DOSS = ['Devis', 'Contrats', 'Plans', 'Catalogue', 'Tarifs'];
const SITES = [['planning', 'Planning des livraisons'], ['menu', 'Menu de la cantine'], ['annonces', 'Petites annonces internes'], ['qualite', 'Manuel qualité'], ['securite', 'Consignes de sécurité']];
const PANNES = ['port', 'vlan', 'dns', 'stop', 'passe'], AVANT = {};

const ajoute = (a, k) => C.n2ip(C.ip2n(a) + k), masque = p => C.n2ip(C.pmask(p));
/* Ce que les blocs 1 et 3 tirent en plus */
const PLUS = {
  1: (v, n, un) => { v.ec = 60 + n(30); v.dp = un(['spouleur', 'service', 'regle']); const h = 7 + n(3), f = h + 1 + n(2); v.an = { j: un(['mardi', 'mercredi', 'jeudi', 'vendredi']), h, f }; v.part = 2 + n(2); },
  3: (v, n, un) => {
    v.pg = un([['tarifs', 'Tarifs 2027'], ['conges', 'Dates des congés'], ['astreintes', 'Planning des astreintes'], ['procedures', 'Procédures internes']]); v.sv = { d: un(['/srv/archives', '/var/archives', '/opt/archives']), n: un([7, 10, 14]), nom: un(['archive-sites', 'copie-sites', 'garde-sites']), f: n(2) };
    v.d3 = un(['surveille', 'journal']); v.jl = { app: un(['planning', 'badges', 'exports']), n: un([5, 7, 10]), mo: 600 + 100 * n(7) }; v.at = { h: 120 + n(60), u: un(['root', 'admin', 'sauvegarde']) };
    const pris = [...v.gens, v.neuf], p = un(PRE.filter(x => !pris.some(g => g.p === x))), q = un(NOM.filter(x => !pris.some(g => g.n === x))); v.pre = { p, n: q, sam: (p[0] + q).toLowerCase() }; if (pris.some(g => g.sam === v.pre.sam)) v.pre.sam += '2'; v.tr = n(4); }
};
function tire(no, ad, bl) {
  const h = suite(no), n = k => Math.floor(h() * k), un = L => L[n(L.length)], prend = (L, k) => { const R = L.slice(), S = []; while (S.length < k) S.push(R.splice(n(R.length), 1)[0]); return S; };
  const [soc, act, code] = un(SOC), v = { no, ad: ad ? 1 : 0, soc, act, code };
  /* Le réseau des bureaux et celui à créer */
  const o = 1 + n(200), a = [() => `10.${10 + n(200)}`, () => `172.${16 + n(16)}`, () => '192.168'][n(3)](); v.b = `${a}.${o}`; const g = `${a}.${o + 1 + n(40)}`;
  v.px = 26 + n(3); const pas = 2 ** (32 - v.px), rang = 1 + n(256 / pas - 1); v.rang = rang + 1; v.g = g + '.0'; v.net = `${g}.${rang * pas}`; v.masq = masque(v.px); v.gw = ajoute(v.net, pas - 2); v.p1 = ajoute(v.net, 1); v.p2 = ajoute(v.net, 2);
  v.vb = un([5, 10, 12, 15]); v.vn = un([20, 30, 40, 50, 60, 70]); v.nv = un(VLN); const pt = prend([3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2).sort((x, y) => x - y); v.pa = pt[0]; v.pb = pt[1];
  /* Les gens : deux services, et une arrivée */
  const S = prend(SER, 2), P = prend(PRE, 7), Q = prend(NOM, 7), sam = i => (P[i][0] + Q[i]).toLowerCase(); v.ser = S; v.gens = [0, 1, 2, 3, 4].map(i => ({ p: P[i], n: Q[i], sam: sam(i), s: i < 2 ? S[0] : i < 4 ? S[1] : 'Informatique' })); v.neuf = { p: P[5], n: Q[5], sam: sam(5), s: un(S) };
  v.dos = un(DOSS); v.site = un(SITES); v.lu = [P[6].toLowerCase(), P[4].toLowerCase()]; v.lg = un(['redaction', 'exploit', 'depot']); v.ld = un(['/srv/partage', '/srv/echange', '/srv/commun']);
  v.cr = { h: 1 + n(5), m: 5 * n(12), d: un(['/var/sauvegardes', '/srv/sauvegardes', '/var/backups/web']) };
  v.ex = 150 + 10 * n(4); v.imp = 200 + n(40); v.deux = un(['filtre', 'ssh']); v.lin = un(['equipe', 'cron']); v.usr = un(['netadmin', 'support', 'exploit']); v.pan = un(PANNES); v.faux = un([13, 31, 33, 130]);
  v.bl = PLUS[bl] ? bl : 2; if (PLUS[bl]) { const g = suite(no * 6151 + bl), m = k => Math.floor(g() * k); PLUS[bl](v, m, L => L[m(L.length)]); }
  return v;
}

/* ---------- Le monter ---------- */
const COURT = { Production: 'Prod', Logistique: 'Logis', Marketing: 'Market', Juridique: 'Jurid', FORMATION: 'FORMA', ATELIER: 'ATEL', ACCUEIL: 'ACC' };
const POSTES = v => ({ a: 'PC-' + (COURT[v.ser[0]] || v.ser[0]).toUpperCase(), n1: `PC-${COURT[v.nv] || v.nv}1`, n2: `PC-${COURT[v.nv] || v.nv}2` });
const noms = v => Object.assign({ r: 'R-' + v.code, s1: `SW-${v.code}-1`, s2: `SW-${v.code}-2`, adm: 'PC-ADMIN' }, POSTES(v));
const acc = (p, vl, d) => [`interface ${p}`, `description ${d}`, 'switchport mode access', `switchport access vlan ${vl}`, 'exit'], trunk = (p, vl, d) => [`interface ${p}`, `description ${d}`, 'switchport mode trunk', `switchport trunk allowed vlan ${vl}`, 'exit'];
function reseau(v) {
  const n = noms(v), b = v.b, P = (x, y) => ({ x, y }), vl = [`vlan ${v.vb}`, 'name BUREAUX', 'exit'], fixe = h => ({ ip: `${b}.${h}`, mask: M24, gw: b + '.254', dns: b + '.10' });
  return { devs: { NET1: P(560, 40), [n.r]: P(560, 170), [n.s1]: P(400, 300), [n.s2]: P(860, 300), 'SRV-DC1': P(130, 220), 'SRV-WEB': P(130, 380), 'CLI-W11': P(300, 480), 'PC-ADMIN': P(470, 480), [n.a]: P(700, 480), [n.n1]: P(880, 480), [n.n2]: P(1060, 480) },
    links: [[n.r, 'g0/1', 'NET1', 'g0/0'], [n.r, 'g0/0', n.s1, 'g0/1'], [n.s1, 'g0/2', n.s2, 'g0/1'], ['SRV-DC1', '', n.s1, 'f0/1'], ['SRV-WEB', '', n.s1, 'f0/2'], ['CLI-W11', '', n.s1, 'f0/3'], ['PC-ADMIN', '', n.s1, 'f0/4'], [n.a, '', n.s2, 'f0/1'], [n.n1, '', n.s2, 'f0/' + v.pa], [n.n2, '', n.s2, 'f0/' + v.pb]],
    nom: { 'SRV-DC1': 'Annuaire, DNS, DHCP', 'SRV-WEB': 'Intranet', 'CLI-W11': `${v.gens[0].p} ${v.gens[0].n}`, 'PC-ADMIN': 'Ton poste', [n.a]: `${v.gens[1].p} ${v.gens[1].n}`, [n.n1]: 'À installer', [n.n2]: 'À installer', NET1: 'Internet' }, zones: [[60, 110, 1110, 460, v.soc]],
    cli: {
      [n.r]: ['hostname ' + n.r, 'no ip domain-lookup', 'interface g0/0', 'description Vers ' + n.s1, 'no shutdown', 'exit', `interface g0/0.${v.vb}`, `encapsulation dot1Q ${v.vb}`, `ip address ${b}.254 ${M24}`, 'ip nat inside', 'exit', 'interface g0/1', 'description Vers Internet', 'ip address 203.0.113.2 255.255.255.252', 'ip nat outside', 'no shutdown', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', `access-list 1 permit ${b}.0 0.0.0.255`, 'ip nat inside source list 1 interface g0/1 overload'],
      [n.s1]: ['hostname ' + n.s1, ...vl, ...trunk('g0/1', v.vb, 'Vers ' + n.r), ...trunk('g0/2', v.vb, 'Vers ' + n.s2), ...acc('f0/1', v.vb, 'SRV-DC1'), ...acc('f0/2', v.vb, 'SRV-WEB'), ...acc('f0/3', v.vb, 'CLI-W11'), ...acc('f0/4', v.vb, 'PC-ADMIN'), `interface vlan ${v.vb}`, `ip address ${b}.2 ${M24}`, 'no shutdown', 'exit', `ip default-gateway ${b}.254`],
      [n.s2]: ['hostname ' + n.s2, ...vl, ...trunk('g0/1', v.vb, 'Vers ' + n.s1), ...acc('f0/1', v.vb, n.a), `interface vlan ${v.vb}`, `ip address ${b}.3 ${M24}`, 'no shutdown', 'exit', `ip default-gateway ${b}.254`] },
    pc: { 'PC-ADMIN': fixe(20) }, puis: [{ pc: { [n.a]: 'dhcp' } }] };
}
function windows(v) {
  const A = D.vide(), S = `${v.b}.10`, x = WsMis.x; A.net = W.depart(A, { res: v.b }); for (const s of [...v.ser, 'Informatique']) x.mkOu(A, s); x.mkOu(A, 'Groupes', 1, { desc: 'Groupes de domaine local (droits)' });
  v.gens.forEach(g => x.mkU(A, g.p, g.n, g.sam, g.s)); for (const s of [...v.ser, 'Informatique']) D.op.group(A, { n: 'GG_' + s, p: x.top(A, s).i, scope: 'Global', desc: 'Personnel du service ' + s }).m = v.gens.filter(g => g.s === s).map(g => D.bySam(A, g.sam).i);
  const c = ++A.n; A.o[c] = { i: c, c: 'computer', p: 3, n: 'CLI-W11', sam: 'CLI-W11$', en: 1, os: 'Windows 11 Professionnel', cr: D.now(), last: D.now() - JOUR }; A.net.cli.cpt = c; WsFs.M(A); D.cale(A); A.pont = 1;
  const N = W.net(A), z = W.zone(A, 'tssr.lan'); N.dns.fwd = ['8.8.8.8']; for (const [h, t, d] of [['srv-web', 'A', v.b + '.30'], ['intranet', 'CNAME', 'srv-web.tssr.lan']]) W.dns.ajoute(A, z, { h, t, d });
  Object.assign(N.dhcp, { on: 1, outils: 1, aut: 1, grp: 1, b: [], sc: [{ id: v.b + '.0', n: 'Postes des bureaux', px: 24, a: v.b + '.100', z: v.b + '.199', on: 1, dur: 8 * JOUR, ex: [], opt: { 3: [v.b + '.254'], 6: [S], 15: ['tssr.lan'] }, res: [] }] });
  WsFs.dossier(A, 'C:\\Partages'); return A;
}
/* SRV-WEB part de celui de l'entreprise simulée : on change ses adresses, son nom d'entreprise et sa page */
const VIEUX = '192.168.10.';
function linux(v) {
  const L = X.newSys('srv-web'), nd = p => X.noeud(L, p), change = (p, L2) => { const n = nd(p); for (const [a, b] of L2) n.d = n.d.split(a).join(b); }, b = v.b + '.';
  change('/etc/network/interfaces', [[VIEUX, b]]); change('/etc/resolv.conf', [[VIEUX, b]]); change('/etc/motd', [['de la Menuiserie Lorvanel', `(${v.soc})`]]); change('/etc/nginx/sites-available/intranet', [['de la menuiserie', 'de l\'entreprise']]);
  X.installe(L, '/var/www/intranet/index.html', `<!DOCTYPE html>\n<html lang="fr">\n<head><meta charset="utf-8"><title>Intranet ${v.soc}</title></head>\n<body>\n<h1>Intranet ${v.soc}</h1>\n<p>Annuaire interne, notes de service.</p>\n</body>\n</html>\n`);
  L.net.ifs.enp0s3.ad = [[b + '30', 24]]; L.net.rt.forEach(r => { if (r.via) r.via = b + '254'; }); Object.assign(L, { ici: 'srv-web', pont: 1, lan: { r: b + '0/24', gw: b + '254', adm: b + '20' } }); return L;
}
function monte(v) {
  const p = { v: 1, N: { devs: {}, links: [], pos: {}, pont: 1 }, A: windows(v), L: linux(v), mdp: MDP }, N = p.N, R = reseau(v), H = { 'SRV-DC1': 'srv', 'CLI-W11': 'cli', 'SRV-WEB': 'lin' }; Pont.lie(p);
  for (const id in R.devs) { N.devs[id] = /^R-/.test(id) ? C.newDev('router', id, '2911') : E.mk(id, E.kindOf(id)); N.pos[id] = Object.assign({}, R.devs[id]); if (H[id]) N.devs[id].hote = H[id]; }
  const err = E.apply(N, R); if (err.length) throw new Error(err.join('\n')); delete W.net(p.A).cli.dnsFixe; W.cli.auto(p.A); C.exec(N, noms(v).a, 'ipconfig /renew'); D.cale(p.A);
  if (AVANT[v.bl]) AVANT[v.bl](p, v); casse(p, v); for (const d of Object.values(N.devs)) { if (d.kind !== 'pc') C.execRaw(N, d.id, 'write memory'); delete d.adm; delete d.jour; delete d.alertes; d.logq = []; d.mode = d.kind === 'pc' ? d.mode : 'user'; if (d.out) d.out = ''; } N.lock = ['NET1']; C.surveille(N); return p;
}

/* ---------- La panne du sujet ---------- */
const sw = (p, id, L) => { const e = E.apply(p.N, { cli: { [id]: L } }); if (e.length) throw new Error(e.join('\n')); p.N.devs[id].mode = 'user'; };
const rec = (p, h) => W.zone(p.A, 'tssr.lan').r.find(r => r.h.toLowerCase() === h && r.t === 'A');
function casse(p, v) {
  const n = noms(v), k = v.pan; if (k === 'port') sw(p, n.s2, ['interface f0/1', 'shutdown']); if (k === 'vlan') sw(p, n.s2, ['interface f0/1', 'switchport access vlan 1']);
  if (k === 'dns') { rec(p, 'srv-web').d = `${v.b}.${v.faux}`; W.net(p.A).cli.cache = []; } if (k === 'stop') Tickets.root(p, ['systemctl disable --now nginx > /dev/null 2>&1'], 1);
  if (k === 'passe') { W.etendue(p.A, v.b + '.0').opt[3] = [v.b + '.253']; W.cli.renouvelle(p.A); C.exec(p.N, n.a, 'ipconfig /renew'); }
}

const sauve = p => ({ v: 1, N: C.pack(p.N), A: JSON.stringify({ A: p.A }), L: X.sauve(p.L) });
function ouvre(o) { const A = JSON.parse(o.A).A, p = { v: 1, N: C.unpack(o.N), A, L: X.charge(o.L), mdp: MDP }; D.cale(A); Pont.lie(p); return p; }
return { tire, monte, sauve, ouvre, noms, sw, rec, masque, ajoute, suite, MAX, PANNES, AVANT };
})();
