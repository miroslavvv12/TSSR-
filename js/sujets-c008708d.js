/* =====================================================================
   L'entreprise d'un sujet d'examen : tout vient d'un numéro de tirage. Le même numéro rend toujours le même sujet.
   Aucun DOM ici.

   Societe.tire(no, ad) → v : les valeurs du sujet (nom, réseaux, VLAN, personnes, demandes, panne). ad : 1 avec Active Directory.
   Societe.monte(v) → P : l'entreprise en marche, au format du pont (pme/1-pont.js) : { N : le réseau, A : SRV-DC1 et CLI-W11, L : SRV-WEB }.
   Societe.sauve(P), Societe.ouvre(o) : enregistrer, reprendre.
   Ce qui ne change jamais : SRV-DC1, CLI-W11, SRV-WEB et le domaine tssr.lan. Les simulateurs de Windows et de Linux les portent en dur.
   Ajouter un tirage : à la FIN de tire(), sinon tous les numéros déjà joués changent de sujet.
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
const PANNES = ['port', 'vlan', 'dns', 'stop', 'passe'];

const ajoute = (a, k) => C.n2ip(C.ip2n(a) + k), masque = p => C.n2ip(C.pmask(p));
function tire(no, ad) {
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
  casse(p, v); for (const d of Object.values(N.devs)) { if (d.kind !== 'pc') C.execRaw(N, d.id, 'write memory'); delete d.adm; delete d.jour; delete d.alertes; d.logq = []; d.mode = d.kind === 'pc' ? d.mode : 'user'; if (d.out) d.out = ''; } N.lock = ['NET1']; C.surveille(N); return p;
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
return { tire, monte, sauve, ouvre, noms, sw, rec, masque, ajoute, MAX, PANNES };
})();
/* =====================================================================
   Les demandes d'un sujet d'examen, leurs critères et leur corrigé. Aucun DOM ici.

   Une demande : { id, t: titre, l: lieu de travail, dem(v) → [phrases] (ce que veut le client, jamais la commande), q: [critères], rep(v) → [[machine, [lignes]]] (une solution qui marche), piege }
   Un critère : { n: ce qui est attendu, p: points, s: savoir-faire à retravailler, f(o) → de 0 à 1, d(o) → pourquoi des points manquent, d'après l'état }
     o = { P: l'entreprise rendue, Q: une copie que l'on peut abîmer, v }.
   On juge l'état obtenu, jamais les commandes : toute solution qui donne le résultat est acceptée. Une copie blanche vaut 0 : un critère du type « rien d'autre ne passe »
   ne compte que si le reste marche. Ce qui a été cassé retire des points (CASSE).
   rep() est joué par test_sujets.js sur chaque tirage : le corrigé montré à l'écran est donc toujours une solution complète.
   ===================================================================== */
const Demandes = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, D = WsAD, R = WsDr, S = Societe, M24 = '255.255.255.0', nm = S.noms;
const lie = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1], min = s => String(s).toLowerCase(), nu = s => min(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const part = L => L.filter(Boolean).length / L.length;
const ap = (P, h) => ({ 'CLI-W11': 'cli', 'SRV-DC1': 'srv', 'SRV-WEB': 'lin' }[h] || h);
const tcp = (P, h, ip, port) => { const r = Pont.va(ap(P, h), ip, { proto: 'tcp', dport: port }); return r.ok || r.why === 'svc'; }, ping = (P, h, ip) => Pont.va(ap(P, h), ip).ok;
const page = (P, h, u, t) => { const r = Pont.web(ap(P, h), u); return r.k === 'page' && r.c === 200 && (!t || nu(r.b).includes(nu(t))); }, INTRA = 'http://intranet.tssr.lan', NET = 'http://www.exemple.fr';
const ifs = d => Object.entries(d ? d.ifs : {}), dev = (o, k) => o.P.N.devs[nm(o.v)[k]], sauve = d => !!d && C.saved(d);
/* Le chemin vers l'intranet : le DNS du poste, le port 53 de SRV-DC1 et le port 80 de SRV-WEB. Sans regarder si nginx tourne : c'est peut-être la panne, comptée ailleurs. */
const chemin = (o, x) => { const d = o.P.N.devs[x], b = o.v.b; return !!d && d.dns === C.ip2n(b + '.10') && (r => r.ok || r.why === 'svc')(Pont.va(x, b + '.10', { proto: 'udp', dport: 53 })) && tcp(o.P, x, b + '.30', 80); };
const port = (P, sw, pc) => { const l = P.N.links.find(l => l[0] === sw && l[2] === pc || l[2] === sw && l[0] === pc); return l ? l[0] === sw ? l[1] : l[3] : ''; };
const court = p => p ? C.shortIf(p) : '';
/* Une commande Linux jouée sur la copie, sous un autre compte */
const comme = (o, u, c) => { const st = o.Q.L; st.pend = null; st.user = u; st.sh = X.shell(st, u); return X.exec(st, c); };
const compte = (o, sam) => D.bySam(o.P.A, sam, 'user'), groupe = (o, g) => D.bySam(o.P.A, g, 'group');

/* ---------- 1. Un nouveau réseau ---------- */
const nouveaux = o => [nm(o.v).n1, nm(o.v).n2];
const sous = o => ifs(dev(o, 'r')).find(([, i]) => i.encap === o.v.vn || i.encap && i.encap.vlan === o.v.vn);
const RESEAU = { id: 'reseau', t: 'Créer un nouveau réseau', l: 'Plan du réseau',
  dem: v => [`L'entreprise ouvre une salle « ${v.nv.toLowerCase()} » avec deux postes, déjà branchés mais pas encore réglés. Elle doit avoir son propre réseau, séparé de celui des bureaux.`,
    `VLAN ${v.vn}, nommé ${v.nv}, sur les deux switchs. Les postes ${nm(v).n1} et ${nm(v).n2} sont sur ${nm(v).s2}, ports Fa0/${v.pa} et Fa0/${v.pb}.`,
    `Adresses : découpe ${v.g}/24 en sous-réseaux /${v.px} et prends le ${v.rang}e (le premier commence à ${v.g}). Le routeur ${nm(v).r} porte la dernière adresse utilisable. Les deux postes prennent les deux premières, dans l'ordre, en adresses fixes. Leur DNS est SRV-DC1.`,
    'La salle doit aussi avoir Internet.', 'Tes réglages doivent rester après une coupure de courant.'],
  q: [
    { n: 'Le VLAN existe sur les deux switchs, avec le bon nom', p: 3, s: 'vlan', f: o => part(['s1', 's2'].map(k => min(dev(o, k).vlans[o.v.vn] || '') === min(o.v.nv))), d: o => ['s1', 's2'].filter(k => min(dev(o, k).vlans[o.v.vn] || '') !== min(o.v.nv)).map(k => { const d = dev(o, k), x = d.vlans[o.v.vn]; return x ? `Sur ${d.id}, le VLAN ${o.v.vn} s'appelle « ${x} » au lieu de ${o.v.nv}.` : `Sur ${d.id}, le VLAN ${o.v.vn} n'existe pas.`; }).join(' ') },
    { n: 'Les deux postes sont dans ce VLAN', p: 4, s: 'vlan', f: o => part(nouveaux(o).map(x => { const i = dev(o, 's2').ifs[port(o.P, nm(o.v).s2, x)]; return i && i.mode === 'access' && i.vlan === o.v.vn && dev(o, 's2').vlans[o.v.vn] && !i.shut; })), d: o => nouveaux(o).map(x => { const p = port(o.P, nm(o.v).s2, x), i = dev(o, 's2').ifs[p]; return !i ? `${x} n'est plus branché sur ${nm(o.v).s2}.` : i.shut ? `Le port ${court(p)} de ${x} est éteint.` : i.mode !== 'access' ? `Le port ${court(p)} de ${x} est en trunk : un poste se branche sur un port access.` : i.vlan !== o.v.vn ? `Le port ${court(p)} de ${x} est dans le VLAN ${i.vlan}.` : ''; }).filter(Boolean).join(' ') || 'Les ports sont réglés, mais le VLAN n\'existe pas sur ce switch : ils sont inactifs.' },
    { n: 'Le VLAN passe d\'un switch à l\'autre et jusqu\'au routeur', p: 4, s: 'trunk', f: o => part(TR(o).map(passe(o))), d: o => { const L = TR(o).filter(x => !passe(o)(x)); return `Le VLAN ${o.v.vn} ne passe pas sur ${lie(L.map(([k, p]) => `${court(p)} de ${dev(o, k).id}`))}. Ces liens portent une liste de VLAN autorisés : il faut l'y ajouter, des deux côtés.`; } },
    { n: 'Le routeur a une passerelle dans ce réseau', p: 5, s: 'intervlan', f: o => { const x = sous(o); return x ? part([1, x[1].ip === C.ip2n(o.v.gw), x[1].mask === C.ip2n(o.v.masq), C.ifStatus(o.P.N, nm(o.v).r, x[0])[1] === 'up']) * (x[1].ip == null ? .5 : 1) : 0; },
      d: o => { const x = sous(o), R0 = nm(o.v).r; if (!x) return `Aucune sous-interface de ${R0} ne porte l'étiquette du VLAN ${o.v.vn} (encapsulation dot1Q ${o.v.vn}).`; const i = x[1], L = []; if (i.ip == null) return `${court(x[0])} n'a pas d'adresse.`; if (i.ip !== C.ip2n(o.v.gw)) L.push(`${court(x[0])} porte ${C.n2ip(i.ip)}. La dernière adresse utilisable du ${o.v.rang}e /${o.v.px} est ${o.v.gw}.`); if (i.mask !== C.ip2n(o.v.masq)) L.push(`Son masque est ${C.n2ip(i.mask)}. Un /${o.v.px} s'écrit ${o.v.masq}.`); if (C.ifStatus(o.P.N, R0, x[0])[1] !== 'up') L.push('Elle est éteinte.'); return L.join(' '); } },
    { n: 'Les deux postes ont la bonne adresse, le bon masque, la passerelle et le DNS', p: 4, s: 'sousreseaux', f: o => part(nouveaux(o).flatMap((x, i) => poste(o, x, i).map(y => !y))), d: o => nouveaux(o).map((x, i) => (L => L.length ? `${x} : ${L.join(', ')}.` : '')(poste(o, x, i).filter(Boolean))).filter(Boolean).join(' ') },
    { n: 'Depuis la salle, on joint l\'intranet et le DNS', p: 4, s: 'intervlan', f: o => part(nouveaux(o).map(x => chemin(o, x))), d: o => { const x = nouveaux(o).find(x => !chemin(o, x)); return !ping(o.P, x, o.v.gw) ? `${x} ne joint pas sa passerelle, ${o.v.gw}.` : !tcp(o.P, x, o.v.b + '.30', 80) ? `${x} joint sa passerelle, mais pas SRV-WEB.` : `${x} joint SRV-WEB, mais n'a pas de réponse du DNS de SRV-DC1 : il ne connaît aucun nom.`; } },
    { n: 'Depuis la salle, Internet répond', p: 4, s: 'nat', f: o => part(nouveaux(o).map(x => ping(o.P, x, '8.8.8.8'))), d: o => { const x = nouveaux(o).find(x => !ping(o.P, x, '8.8.8.8')), s = sous(o); return !ping(o.P, x, o.v.gw) ? `${x} ne sort même pas de son réseau.` : s && !s[1].nat ? `${court(s[0])} n'est pas déclarée « ip nat inside » : ses paquets partent sur Internet avec une adresse privée, et rien ne revient.` : `Le réseau ${o.v.net}/${o.v.px} n'est pas traduit : la liste du NAT, sur ${nm(o.v).r}, ne contient que les bureaux.`; } },
    { n: 'Les trois appareils garderont leurs réglages après une coupure', p: 2, s: 'ios', si: o => !!sous(o) || !!dev(o, 's2').vlans[o.v.vn], f: o => part(['r', 's1', 's2'].map(k => sauve(dev(o, k)))), d: o => `La configuration n'est pas enregistrée sur ${lie(['r', 's1', 's2'].filter(k => !sauve(dev(o, k))).map(k => dev(o, k).id))}.` }],
  rep: v => { const n = nm(v), vl = ['vlan ' + v.vn, 'name ' + v.nv, 'exit'], tr = p => ['interface ' + p, `switchport trunk allowed vlan add ${v.vn}`, 'exit'], inv = C.n2ip(2 ** (32 - v.px) - 1), pc = ip => [`IP : ${ip}`, `Masque : ${v.masq}`, `Passerelle : ${v.gw}`, `DNS : ${v.b}.10`];
    return [[n.s1, [...vl, ...tr('g0/1'), ...tr('g0/2')]], [n.s2, [...vl, ...tr('g0/1'), `interface range f0/${v.pa}, f0/${v.pb}`, 'switchport mode access', `switchport access vlan ${v.vn}`, 'exit']], [n.r, [`interface g0/0.${v.vn}`, `encapsulation dot1Q ${v.vn}`, `ip address ${v.gw} ${v.masq}`, 'ip nat inside', 'exit', `access-list 1 permit ${v.net} ${inv}`]], [n.n1, pc(v.p1)], [n.n2, pc(v.p2)]]; },
  piege: 'Le VLAN peut être parfait sur chaque switch et ne passer nulle part : les liens entre switchs ne laissent passer que les VLAN de leur liste. Et « switchport trunk allowed vlan 20 », sans « add », efface les autres.' };
const TR = o => { const n = nm(o.v), L = (a, b) => (l => l ? l[0] === a ? l[1] : l[3] : '')(o.P.N.links.find(l => l[0] === a && l[2] === b || l[2] === a && l[0] === b)); return [['s1', L(n.s1, n.r)], ['s1', L(n.s1, n.s2)], ['s2', L(n.s2, n.s1)]]; };
const passe = o => ([k, p]) => { const i = dev(o, k).ifs[p]; return !!i && i.mode === 'trunk' && (i.allowed == null || i.allowed.includes(o.v.vn)) && !!dev(o, k).vlans[o.v.vn]; };
function poste(o, x, i) { const d = o.P.N.devs[x], v = o.v, a = i ? v.p2 : v.p1, n = C.n2ip; if (!d || d.ip == null) return ['aucune adresse', 'aucun masque', 'aucune passerelle', 'aucun DNS'];
  return [d.ip === C.ip2n(a) ? '' : `adresse ${n(d.ip)} au lieu de ${a}`, d.mask === C.ip2n(v.masq) ? '' : `masque ${n(d.mask)} au lieu de ${v.masq}`, d.gw === C.ip2n(v.gw) ? '' : d.gw == null ? 'pas de passerelle' : `passerelle ${n(d.gw)} au lieu de ${v.gw}`, d.dns === C.ip2n(v.b + '.10') ? '' : d.dns == null ? 'pas de DNS' : `DNS ${n(d.dns)} au lieu de ${v.b}.10`]; }

/* ---------- 2a. Filtrer ce réseau ---------- */
const INTERDITS = o => { const v = o.v, b = v.b; return [['SSH vers SRV-WEB', x => tcp(o.P, x, b + '.30', 22)], ['les dossiers partagés de SRV-DC1', x => tcp(o.P, x, b + '.10', 445)], ['le ping vers SRV-DC1', x => ping(o.P, x, b + '.10')], ['le ping vers PC-ADMIN', x => ping(o.P, x, b + '.20')], ['le ping vers SRV-WEB', x => ping(o.P, x, b + '.30')]]; };
const FILTRE = { id: 'filtre', t: 'Limiter ce que la salle peut joindre', l: 'Plan du réseau',
  dem: v => [`Des personnes de passage utiliseront la salle « ${v.nv.toLowerCase()} ». Depuis ce réseau, vers celui des bureaux, deux choses seulement sont permises : ouvrir l'intranet (HTTP, sur SRV-WEB) et poser des questions au DNS de SRV-DC1.`, 'Tout le reste vers les bureaux est refusé : partages, SSH, ping.', 'Internet reste ouvert.'],
  q: [
    { n: 'L\'intranet et le DNS restent ouverts à la salle, avec un filtre en place', p: 3, s: 'acl', si: o => filtre(o), f: o => part(nouveaux(o).map(x => chemin(o, x))), d: () => 'Le filtre bloque aussi l\'intranet ou les questions DNS. Il faut autoriser le port 80 vers SRV-WEB et le port 53 vers SRV-DC1, avant la ligne qui refuse.' },
    { n: 'Le reste du réseau des bureaux est refusé', p: 6, s: 'acl', si: o => nouveaux(o).some(x => ping(o.P, x, '8.8.8.8') || chemin(o, x)), f: o => part(nouveaux(o).flatMap(x => INTERDITS(o).map(([, f]) => !f(x)))), d: o => (L => L.length ? `Depuis la salle, on atteint encore : ${lie(L)}.` : '')(INTERDITS(o).filter(([, f]) => nouveaux(o).some(f)).map(([n]) => n)) || 'La salle ne joint rien du tout : on ne peut pas dire que le filtre marche.' },
    { n: 'Internet reste ouvert, avec un filtre en place', p: 3, s: 'acl', si: o => filtre(o), f: o => part(nouveaux(o).map(x => tcp(o.P, x, '203.0.113.80', 80) && ping(o.P, x, '8.8.8.8'))), d: () => 'Le filtre bloque aussi Internet. Une liste d\'accès finit toujours par un refus invisible : il faut une dernière ligne qui autorise le reste.' }],
  rep: v => { const inv = C.n2ip(2 ** (32 - v.px) - 1), s = `${v.net} ${inv}`; return [[nm(v).r, [`access-list 110 permit tcp ${s} host ${v.b}.30 eq 80`, `access-list 110 permit udp ${s} host ${v.b}.10 eq 53`, `access-list 110 deny ip ${s} ${v.b}.0 0.0.0.255`, `access-list 110 permit ip ${s} any`, `interface g0/0.${v.vn}`, 'ip access-group 110 in', 'exit']]]; },
  piege: 'L\'ordre des lignes compte : la première qui correspond décide. Les permissions précises d\'abord, le refus ensuite, « permit ip … any » à la fin.' };
const filtre = o => nouveaux(o).some(x => INTERDITS(o).some(([, f]) => !f(x))) && nouveaux(o).some(x => chemin(o, x) || ping(o.P, x, '8.8.8.8'));

/* ---------- 2b. Administrer un switch par SSH ---------- */
const acl = (o, ip) => { const d = dev(o, 's1'); return d.vty.acl ? C.aclPermit(d, d.vty.acl, { src: C.ip2n(ip), dst: C.ip2n(o.v.b + '.2'), proto: 'tcp', dport: 22 }) : true; };
const SSH = { id: 'ssh', t: 'Administrer un switch à distance', l: 'Plan du réseau',
  dem: v => [`Aujourd'hui, il faut un câble console pour régler ${nm(v).s1}. Rends-le réglable à distance, à son adresse ${v.b}.2, avec un échange chiffré.`, `Compte « ${v.usr} », avec un mot de passe de ton choix, qui ne doit pas se lire dans la configuration.`, 'SSH version 2, avec une clé d\'au moins 2048 bits. Telnet est refusé.', 'Seul PC-ADMIN peut se connecter.'],
  q: [
    { n: 'Le compte existe, son mot de passe est caché, et les lignes distantes le demandent', p: 4, s: 'sshcisco', f: o => { const d = dev(o, 's1'), u = d.users[o.v.usr]; return u ? part([1, u.secret, d.vty.login === 'local', d.vty.login === 'local']) : 0; }, d: o => { const d = dev(o, 's1'), u = d.users[o.v.usr]; return !u ? `Le compte « ${o.v.usr} » n'existe pas sur ${d.id}.` : [!u.secret && 'Son mot de passe est écrit avec « password » : il se lit dans la configuration. « secret » garde une empreinte.', d.vty.login !== 'local' && 'Les lignes vty ne demandent pas ce compte (login local).'].filter(Boolean).join(' '); } },
    { n: 'SSH version 2, avec une clé d\'au moins 2048 bits', p: 3, s: 'sshcisco', f: o => { const d = dev(o, 's1'); return d.rsa ? part([1, d.rsa >= 2048, d.ssh.v === 2]) : 0; }, d: o => { const d = dev(o, 's1'); return !d.rsa ? 'Aucune clé : SSH ne démarre pas.' : [d.rsa < 2048 && `La clé fait ${d.rsa} bits.`, d.ssh.v !== 2 && 'La version 2 n\'est pas imposée : l\'ancienne version 1 reste acceptée.'].filter(Boolean).join(' '); } },
    { n: 'Telnet est refusé', p: 2, s: 'sshcisco', f: o => dev(o, 's1').vty.transport === 'ssh' ? 1 : 0, d: () => 'Les lignes vty acceptent encore Telnet, qui envoie les mots de passe en clair.' },
    { n: 'Seul PC-ADMIN peut se connecter', p: 3, s: 'acl', si: o => !!dev(o, 's1').vty.acl, f: o => acl(o, o.v.b + '.20') && !acl(o, o.v.b + '.101') && !acl(o, o.v.p1) ? 1 : 0, d: o => !dev(o, 's1').vty.acl ? 'Aucune liste d\'accès sur les lignes vty : tous les postes peuvent essayer.' : acl(o, o.v.b + '.20') ? 'La liste laisse aussi passer d\'autres postes.' : 'La liste bloque PC-ADMIN lui-même.' }],
  rep: v => [[nm(v).s1, ['ip domain-name tssr.lan', `username ${v.usr} secret Tssr-2026-Ecf`, 'crypto key generate rsa modulus 2048', 'ip ssh version 2', `access-list 10 permit host ${v.b}.20`, 'line vty 0 15', 'login local', 'transport input ssh', 'access-class 10 in', 'exit']]],
  piege: 'Sans nom de domaine, le switch refuse de créer la clé. Et SSH ne marche qu\'avec « login local » : il lui faut un nom de compte, pas seulement un mot de passe.' };

/* ---------- 3. Une arrivée ---------- */
const ARRIVEE = { id: 'arrivee', t: 'Préparer l\'arrivée d\'une personne', l: 'SRV-DC1',
  dem: v => [`${v.neuf.p} ${v.neuf.n} arrive lundi au service ${v.neuf.s}. Crée son compte dans l'annuaire, à la même place que ses collègues.`, `Nom d'ouverture de session : ${v.neuf.sam}.`, 'Son mot de passe est provisoire : il faudra en choisir un autre à la première connexion.', 'Mêmes accès que le reste du service.'],
  q: [
    { n: 'Le compte existe, avec le bon nom et un mot de passe', p: 3, s: 'annuaire', f: o => { const u = compte(o, o.v.neuf.sam); return u ? part([1, nu(u.n).includes(nu(o.v.neuf.n)) && nu(u.n).includes(nu(o.v.neuf.p)), u.en]) : 0; }, d: o => { const u = compte(o, o.v.neuf.sam); return !u ? `Aucun compte ${o.v.neuf.sam} dans l'annuaire.` : [!(nu(u.n).includes(nu(o.v.neuf.n)) && nu(u.n).includes(nu(o.v.neuf.p))) && `Le compte s'appelle « ${u.n} ».`, !u.en && 'Le compte est désactivé.'].filter(Boolean).join(' '); } },
    { n: 'Il est rangé avec ses collègues', p: 2, s: 'annuaire', f: o => { const u = compte(o, o.v.neuf.sam); return u && D.dn(o.P.A, o.P.A.o[u.p]) === `OU=${o.v.neuf.s},${D.ROOT}` ? 1 : 0; }, d: o => { const u = compte(o, o.v.neuf.sam); return u ? `Il est dans ${D.dn(o.P.A, o.P.A.o[u.p])}, au lieu de l'OU ${o.v.neuf.s}.` : 'Pas de compte.'; } },
    { n: 'Le mot de passe devra changer à la première connexion', p: 2, s: 'annuaire', f: o => { const u = compte(o, o.v.neuf.sam); return u && u.must ? 1 : 0; }, d: () => 'Le compte garde le mot de passe provisoire, que tu connais.' },
    { n: 'Il a les accès du service, par le groupe', p: 3, s: 'groupes', f: o => { const u = compte(o, o.v.neuf.sam), g = groupe(o, 'GG_' + o.v.neuf.s); return u && g && (g.m || []).includes(u.i) ? 1 : 0; }, d: o => `Il n'est pas membre de GG_${o.v.neuf.s}, le groupe de ses collègues.` }],
  rep: v => [['SRV-DC1', [`New-ADUser -Name "${v.neuf.p} ${v.neuf.n}" -GivenName "${v.neuf.p}" -Surname "${v.neuf.n}" -SamAccountName ${v.neuf.sam} -UserPrincipalName ${v.neuf.sam}@tssr.lan -Path "OU=${v.neuf.s},${D.ROOT}" -AccountPassword (ConvertTo-SecureString "Provisoire-2026!" -AsPlainText -Force) -ChangePasswordAtLogon $true -Enabled $true`, `Add-ADGroupMember -Identity GG_${v.neuf.s} -Members ${v.neuf.sam}`]]],
  piege: 'Un compte neuf n\'a accès à rien : c\'est le groupe du service qui donne les accès. Regarde toujours les groupes d\'un collègue avant de finir.' };

/* ---------- 4. Un dossier partagé ---------- */
const DOS = v => 'C:\\Partages\\' + v.dos, GES = ['lire', 'ecrire', 'supprimer'];
const peut = (o, i, g) => R.acces(o.Q.A, o.v.gens[i].sam, DOS(o.v) + '\\essai.txt', g, o.v.dos);
const partage = o => { const x = WsFs.trouve(o.P.A, DOS(o.v)), p = R.part(o.P.A, o.v.dos); return x && p ? p : null; };
const directes = o => { const x = WsFs.trouve(o.P.A, DOS(o.v)); if (!x) return []; const a = R.fiche(o.P.A, x), L = [...(a.l || []), ...((partage(o) || {}).a || [])]; return L.map(e => o.P.A.o[e.q]).filter(Boolean); };
const PARTAGE = { id: 'partage', t: 'Ouvrir un dossier à deux services', l: 'SRV-DC1',
  dem: v => [`Les services ${v.ser[0]} et ${v.ser[1]} ont besoin d'un dossier commun, sur SRV-DC1 : ${DOS(v)}, partagé sous le nom « ${v.dos} ».`, `Le service ${v.ser[0]} crée, modifie et supprime les fichiers. Le service ${v.ser[1]} les lit, sans pouvoir y toucher.`, 'Personne d\'autre ne doit l\'ouvrir, sauf les administrateurs.', 'Les droits passent par des groupes, selon la règle de l\'entreprise : la personne dans un groupe de service (GG_), ce groupe dans un groupe de droit (DL_), et le droit donné au DL_.'],
  q: [
    { n: 'Le dossier existe et il est partagé sous le bon nom', p: 2, s: 'partage', f: o => part([WsFs.trouve(o.P.A, DOS(o.v)), partage(o)]), d: o => !WsFs.trouve(o.P.A, DOS(o.v)) ? `Le dossier ${DOS(o.v)} n'existe pas.` : `Aucun partage « ${o.v.dos} » : le dossier n'est pas visible sur le réseau.` },
    { n: v => `Le service ${v.ser[0]} lit, modifie et supprime`, p: 4, s: 'ntfs', f: o => partage(o) ? part([0, 1].flatMap(i => GES.map(g => peut(o, i, g)))) : 0, d: o => { const g = GES.filter(g => !peut(o, 0, g)); return !partage(o) ? 'Pas de partage à essayer.' : `${o.v.gens[0].p} ne peut pas ${lie(g.map(x => ({ lire: 'lire', ecrire: 'modifier', supprimer: 'supprimer' }[x])))} un fichier. Compare les droits du dossier et ceux du partage : le plus strict des deux gagne.`; } },
    { n: v => `Le service ${v.ser[1]} lit, sans modifier`, p: 4, s: 'ntfs', f: o => partage(o) && peut(o, 2, 'lire') ? part([1, !peut(o, 2, 'ecrire'), !peut(o, 2, 'supprimer'), !peut(o, 3, 'ecrire')]) : 0, d: o => !partage(o) ? 'Pas de partage à essayer.' : !peut(o, 2, 'lire') ? `${o.v.gens[2].p} ne peut pas ouvrir les fichiers.` : `${o.v.gens[2].p} peut aussi modifier ou supprimer.` },
    { n: 'Les autres services n\'entrent pas', p: 3, s: 'ntfs', si: o => partage(o) && peut(o, 0, 'lire'), f: o => peut(o, 4, 'lire') ? 0 : 1, d: o => partage(o) ? `${o.v.gens[4].p}, du service Informatique, ouvre le dossier. Un dossier neuf hérite des droits de C:\\ : tout le monde y lit. Il faut couper cet héritage, puis retirer « Utilisateurs ».` : 'Pas de partage à essayer.' },
    { n: 'Les droits sont donnés à des groupes DL_, qui contiennent les GG_', p: 3, s: 'groupes', f: o => { const L = directes(o), g = L.filter(x => x.c === 'group' && x.scope === 'DomainLocal' && x.i > 1000), ok = s => g.some(x => D.members(o.P.A, x).some(m => m.sam === 'GG_' + s)); return L.some(x => x.c === 'user' && x.i > 1000) ? 0 : part(o.v.ser.map(ok)); }, d: o => { const u = directes(o).find(x => x.c === 'user' && x.i > 1000), g = directes(o).find(x => /^GG_/.test(x.sam || '')); return u ? `Un droit est donné directement à ${u.n}. Au départ de cette personne, il faudra le retrouver.` : g ? `Le droit est donné à ${g.sam}, sans groupe DL_ : ça marche, mais ce n'est pas la règle demandée.` : 'Aucun groupe DL_ contenant les groupes de service ne porte les droits.'; } }],
  rep: v => { const d = DOS(v), m = `DL_${v.dos}_M`, l = `DL_${v.dos}_L`, ou = `"OU=Groupes,${D.ROOT}"`; return [['SRV-DC1', [`New-Item -Path ${d} -ItemType Directory`, `New-ADGroup -Name ${m} -GroupScope DomainLocal -Path ${ou}`, `New-ADGroup -Name ${l} -GroupScope DomainLocal -Path ${ou}`, `Add-ADGroupMember -Identity ${m} -Members GG_${v.ser[0]}`, `Add-ADGroupMember -Identity ${l} -Members GG_${v.ser[1]}`, `icacls ${d} /inheritance:d`, `icacls ${d} /remove:g Utilisateurs`, `icacls ${d} /grant "TSSR\\${m}:(OI)(CI)M" "TSSR\\${l}:(OI)(CI)RX"`, `New-SmbShare -Name ${v.dos} -Path ${d} -FullAccess Administrateurs -ChangeAccess TSSR\\${m} -ReadAccess TSSR\\${l}`]]]; },
  piege: 'Deux portes l\'une derrière l\'autre : le partage, puis le dossier. Et un dossier neuf hérite de C:\\, donc « Utilisateurs » peut lire tant que tu n\'as rien coupé.' };

/* ---------- 3 bis. Sans Active Directory : adresses et noms ---------- */
const sc = o => W.etendue(o.P.A, o.v.b + '.0'), plage = v => [`${v.b}.${v.ex}`, `${v.b}.${v.ex + 9}`], RES = v => `${v.b}.${115 + v.imp % 30}`;
const donne = (o, h) => { const e = sc(o), ip = `${o.v.b}.${h}`; return !!e && e.on && W.dansPl(ip, e.a, e.z) && !e.ex.some(x => W.dansPl(ip, x[0], x[1])); };
const ADRESSES = { id: 'adresses', t: 'Ranger les adresses et les noms', l: 'SRV-DC1',
  dem: v => [`Des écrans d'affichage vont prendre les adresses ${plage(v)[0]} à ${plage(v)[1]}. SRV-DC1 ne doit plus les distribuer, mais il continue à distribuer toutes les autres.`, `Le poste ${nm(v).a} doit toujours recevoir la même adresse de SRV-DC1 : ${RES(v)}. Il reste en DHCP. À la fin, il doit l'avoir.`, `Une imprimante arrive en ${v.b}.${v.imp}. Les gens la chercheront sous le nom imprimante.tssr.lan : prépare ce nom.`],
  q: [
    { n: 'Les adresses des écrans ne sont plus distribuées', p: 4, s: 'dhcp', f: o => part(Array.from({ length: 10 }, (_, i) => !donne(o, o.v.ex + i))) === 1 ? part([1, donne(o, 100) || donne(o, 101), donne(o, 199), donne(o, o.v.ex - 1)]) : 0, d: o => { const L = Array.from({ length: 10 }, (_, i) => o.v.ex + i).filter(h => donne(o, h)); return L.length ? `SRV-DC1 peut encore donner ${o.v.b}.${L[0]}${L.length > 1 ? ` (et ${L.length - 1} autre${L.length > 2 ? 's' : ''})` : ''}.` : 'SRV-DC1 ne donne plus non plus des adresses qui devaient rester libres pour les postes.'; } },
    { n: v => `L'adresse de ${nm(v).a} est réservée`, p: 4, s: 'dhcp', f: o => { const e = sc(o), r = e && e.res.find(r => r.ip === RES(o.v)); return r && r.mac === W.mac(o.P.N.devs[nm(o.v).a].mac) ? 1 : 0; }, d: o => { const e = sc(o), r = e && e.res.find(r => r.ip === RES(o.v)); return r ? 'La réservation existe, mais pas avec l\'adresse MAC de ce poste.' : 'Aucune réservation pour cette adresse.'; } },
    { n: 'Le poste a bien reçu cette adresse, en DHCP', p: 3, s: 'dhcp', f: o => { const d = o.P.N.devs[nm(o.v).a]; return d.dhcp && d.ip === C.ip2n(RES(o.v)) ? 1 : 0; }, d: o => { const d = o.P.N.devs[nm(o.v).a]; return !d.dhcp ? 'Le poste a une adresse fixe : elle ne vient pas de SRV-DC1.' : d.ip == null || /^169\.254/.test(C.n2ip(d.ip)) ? 'Il n\'a aucune adresse de SRV-DC1. L\'appel à la fin du dossier parlait peut-être de lui : une urgence se traite avant une réservation.' : `Il a ${C.n2ip(d.ip)}. Une réservation ne sert qu'à la demande suivante : ipconfig /renew.`; } },
    { n: 'Le nom de l\'imprimante mène à son adresse', p: 3, s: 'dns', f: o => { const r = W.resout(W.poste(o.P.A), 'imprimante.tssr.lan', 'A'), L = r.R.filter(x => x.t === 'A').map(x => x.d); return L.length === 1 && L[0] === `${o.v.b}.${o.v.imp}` ? 1 : 0; }, d: o => { const r = W.resout(W.poste(o.P.A), 'imprimante.tssr.lan', 'A'), a = r.R.filter(x => x.t === 'A').map(x => x.d); return a.length ? `imprimante.tssr.lan mène à ${lie(a)}.` : 'Le nom imprimante.tssr.lan n\'existe pas dans le DNS.'; } }],
  rep: (v, P) => [['SRV-DC1', [`Add-DhcpServerv4ExclusionRange -ScopeId ${v.b}.0 -StartRange ${plage(v)[0]} -EndRange ${plage(v)[1]}`, `Add-DhcpServerv4Reservation -ScopeId ${v.b}.0 -IPAddress ${RES(v)} -ClientId ${W.mac(P ? P.N.devs[nm(v).a].mac : C.macOf(nm(v).a))} -Name ${nm(v).a}`, `Add-DnsServerResourceRecordA -ZoneName tssr.lan -Name imprimante -IPv4Address ${v.b}.${v.imp}`]], [nm(v).a, ['ipconfig /release', 'ipconfig /renew']]],
  piege: 'Une réservation se fait avec l\'adresse MAC, lue sur le poste (ipconfig /all). Le poste garde son ancienne adresse tant qu\'il n\'en redemande pas une.' };

/* ---------- 5. Un site web ---------- */
const url = v => `http://${v.site[0]}.tssr.lan`;
const SITE = { id: 'site', t: 'Publier un site interne', l: 'SRV-WEB, et le DNS de SRV-DC1',
  dem: v => [`La direction veut un deuxième site interne, à côté de l'intranet, sur le même serveur : ${url(v)}.`, `Une seule page suffit pour l'instant, avec ce titre : « ${v.site[1]} ». Range-la dans /var/www/${v.site[0]}.`, 'L\'intranet continue de marcher à son adresse.', 'Le site doit revenir tout seul si le serveur redémarre.'],
  q: [
    { n: 'Le nom du site mène à SRV-WEB', p: 3, s: 'dns', f: o => { const r = Pont.web('cli', url(o.v)); return r.ip === o.v.b + '.30' ? 1 : 0; }, d: o => { const r = Pont.web('cli', url(o.v)); return r.ip ? `${o.v.site[0]}.tssr.lan mène à ${r.ip}, et SRV-WEB est en ${o.v.b}.30.` : `Le nom ${o.v.site[0]}.tssr.lan n'existe pas dans le DNS.`; } },
    { n: 'La page demandée s\'ouvre depuis un poste', p: 5, s: 'lxweb', f: o => page(o.P, 'CLI-W11', url(o.v), o.v.site[1]) ? 1 : sert(o.P, o.v) ? .5 : 0, d: o => { const r = Pont.web('cli', url(o.v)); return sert(o.P, o.v) ? 'nginx sert la bonne page, mais un poste n\'y arrive pas : regarde le nom et le réseau.' : r.k === 'page' ? r.c === 200 ? 'Une page s\'ouvre, mais ce n\'est pas la bonne : nginx répond avec un autre site. Vérifie server_name et le lien dans sites-enabled.' : `nginx répond avec l'erreur ${r.c}.` : 'nginx ne sert pas ce site.'; } },
    { n: v => `La page est dans /var/www/${v.site[0]}`, p: 2, s: 'lxfichiers', f: o => nu(X.lis(o.P.L, `/var/www/${o.v.site[0]}/index.html`)).includes(nu(o.v.site[1])) ? 1 : 0, d: o => `Le fichier /var/www/${o.v.site[0]}/index.html ne contient pas le titre demandé.` },
    { n: 'Le site revient après un redémarrage du serveur', p: 3, s: 'lxservices', si: o => sert(o.P, o.v), f: o => { comme(o, 'root', 'systemctl restart nginx'); return X.auDemarrage(o.P.L, 'nginx.service') === 'enabled' && sert(o.Q, o.v) ? 1 : 0; }, d: o => !sert(o.P, o.v) ? 'Le site ne marche pas encore.' : X.auDemarrage(o.P.L, 'nginx.service') !== 'enabled' ? 'nginx tourne, mais il n\'est pas prévu au démarrage (systemctl enable nginx).' : 'nginx ne redémarre pas avec cette configuration (nginx -t dit où est l\'erreur).' }],
  rep: v => { const h = v.site[0]; return [['SRV-DC1', [`Add-DnsServerResourceRecordCName -ZoneName tssr.lan -Name ${h} -HostNameAlias srv-web.tssr.lan`]], ['SRV-WEB', [`mkdir -p /var/www/${h}`, `echo "<h1>${v.site[1]}</h1>" > /var/www/${h}/index.html`, `printf 'server {\\n    listen 80;\\n    server_name ${h}.tssr.lan;\\n    root /var/www/${h};\\n    index index.html;\\n}\\n' > /etc/nginx/sites-available/${h}`, `ln -s /etc/nginx/sites-available/${h} /etc/nginx/sites-enabled/${h}`, 'nginx -t', 'systemctl enable --now nginx', 'systemctl reload nginx']]]; },
  piege: 'Un fichier dans sites-available ne fait rien tout seul : c\'est le lien dans sites-enabled que nginx lit, et seulement après un rechargement.' };
const sert = (P, v) => { const r = X.sert(P.L, { h: v.site[0] + '.tssr.lan', port: 80, p: '/', ip: v.b + '.20', dst: v.b + '.30', m: 'GET', ag: 'examen' }); return !!r && r.c === 200 && nu(r.b).includes(nu(v.site[1])); };

/* ---------- 6a. Un dossier d'équipe sous Linux ---------- */
const membres = o => o.v.lu.map(u => X.U(o.P.L, u) && X.gidsOf(o.P.L, X.U(o.P.L, u)).includes((X.G(o.P.L, o.v.lg) || {}).gid));
const EQUIPE = { id: 'equipe', t: 'Un dossier d\'équipe sur SRV-WEB', l: 'SRV-WEB',
  dem: v => [`${v.lu.map(x => x[0].toUpperCase() + x.slice(1)).join(' et ')} vont déposer des fichiers sur SRV-WEB. Crée leurs comptes, « ${v.lu[0]} » et « ${v.lu[1]} », et leur groupe, « ${v.lg} ».`, `Ils travaillent dans ${v.ld} : tous les deux y créent des fichiers.`, `Un fichier créé là appartient automatiquement au groupe ${v.lg}.`, 'Les autres comptes n\'y entrent pas.'],
  q: [
    { n: 'Les deux comptes existent, dans le bon groupe', p: 3, s: 'lxcomptes', f: o => part([...o.v.lu.map(u => X.U(o.P.L, u)), ...membres(o)]), d: o => !X.G(o.P.L, o.v.lg) ? `Le groupe ${o.v.lg} n'existe pas.` : o.v.lu.map((u, i) => !X.U(o.P.L, u) ? `Le compte ${u} n'existe pas.` : membres(o)[i] ? '' : `${u} n'est pas dans le groupe ${o.v.lg}.`).filter(Boolean).join(' ') },
    { n: 'Chacun peut créer un fichier dans le dossier', p: 3, s: 'lxdroits', f: o => part(depose(o)), d: o => !X.noeud(o.P.L, o.v.ld) ? `Le dossier ${o.v.ld} n'existe pas.` : `${lie(o.v.lu.filter((_, i) => !depose(o)[i]))} ne peut pas y créer de fichier.` },
    { n: 'Les fichiers créés prennent le groupe de l\'équipe', p: 2, s: 'lxdroits', f: o => part(o.v.lu.map((u, i) => depose(o)[i] && X.gname(o.Q.L, X.noeud(o.Q.L, `${o.v.ld}/ecf-${u}`).g) === o.v.lg)), d: () => 'Un nouveau fichier prend le groupe personnel de celui qui le crée. Le droit setgid du dossier (chmod g+s) transmet le groupe.' },
    { n: 'Les autres comptes n\'entrent pas', p: 2, s: 'lxdroits', si: o => depose(o).some(Boolean), f: o => /ecf-/.test(comme(o, 'nobody', `ls ${o.v.ld} 2>/dev/null`).out || '') || (comme(o, 'nobody', `touch ${o.v.ld}/ecf-intrus 2>/dev/null`), X.noeud(o.Q.L, o.v.ld + '/ecf-intrus')) ? 0 : 1, d: () => 'Un compte qui n\'est pas dans l\'équipe peut entrer dans le dossier.' }],
  rep: v => [['SRV-WEB', [`groupadd ${v.lg}`, ...v.lu.map(u => `useradd -m -s /bin/bash -G ${v.lg} ${u}`), `mkdir -p ${v.ld}`, `chgrp ${v.lg} ${v.ld}`, `chmod 2770 ${v.ld}`]]],
  piege: 'Sans le « 2 » de 2770, chaque fichier garde le groupe de son auteur, et le collègue ne peut plus rien en faire.' };
function depose(o) { if (o.dep) return o.dep; return o.dep = o.v.lu.map(u => { if (!X.U(o.Q.L, u)) return false; const f = `${o.v.ld}/ecf-${u}`; comme(o, u, `touch ${f}`); return !!X.noeud(o.Q.L, f); }); }

/* ---------- 6b. Une sauvegarde planifiée ---------- */
const HH = v => `${v.cr.h} h ${String(v.cr.m).padStart(2, '0')}`;
/* On fait passer deux nuits à la copie, et on regarde ce qui est arrivé dans le dossier */
function nuits(o) {
  if (o.nui) return o.nui; const st = o.Q.L, { h, m, d } = o.v.cr, liste = () => (r => (r.out || '').split('\n').map(x => x.trim()).filter(Boolean))(comme(o, 'root', `find ${d} -type f 2>/dev/null`)), t = new Date(X.now(st)); t.setHours(h, m, 0, 0); t.setDate(t.getDate() + 1);
  const L = [liste()], va = (a, b) => { st.cronT = a; st.dec = Math.round((b - Date.now()) / 1000); X.tic(st); }; va(+t - 3e4, +t + 3e4); L.push(liste()); t.setDate(t.getDate() + 1); va(+t - 3e4, +t + 3e4); L.push(liste());
  const n1 = L[1].filter(x => !L[0].includes(x)), n2 = L[2].filter(x => !L[1].includes(x)), f = n1[0] || L[1].find(x => /\.(tar|tgz|tar\.\w+|zip)$/.test(x)) || '', c = f ? comme(o, 'root', `tar tf ${f} 2>/dev/null`).out || '' : '';
  /* Encore des archives dans l'heure qui suit, ou à midi ? Une archive refaite sous le même nom compte aussi. */
  const dates = () => liste().map(x => x + (X.noeud(st, x) || {}).mt).join(), quand = (a, b) => { const av = dates(); va(a, b); return dates() !== av; }, q = new Date(+t); q.setHours(12, m, 0, 0); const autre = quand(+t + 3e4, +t + 34e5) || quand(+q - 3e4, +q + 3e4);
  return o.nui = { n1, n2, f, plein: /intranet\/index\.html/.test(c), autre, avant: L[0].length };
}
const CRON = { id: 'cron', t: 'Sauvegarder les sites toutes les nuits', l: 'SRV-WEB',
  dem: v => [`Le contenu de /var/www n'est sauvegardé nulle part. Chaque nuit à ${HH(v)}, SRV-WEB doit en faire une archive (tar) dans ${v.cr.d}.`, 'Une archive par jour : celle de la veille ne doit pas être écrasée.'],
  q: [
    { n: v => `Une archive arrive dans ${v.cr.d}, la nuit, à l'heure demandée`, p: 4, s: 'taches', f: o => { const x = nuits(o); return x.n1.length ? x.autre ? .5 : 1 : 0; }, d: o => nuits(o).n1.length ? 'Une archive arrive aussi à d\'autres heures.' : `On a fait passer une nuit au serveur : rien de neuf dans ${o.v.cr.d} à ${HH(o.v)}. ${X.noeud(o.P.L, o.v.cr.d) ? 'Vérifie l\'heure de la tâche, le compte qui la lance, et le signe % (dans une crontab, il s\'écrit \\%).' : 'Ce dossier n\'existe pas.'}` },
    { n: 'L\'archive contient les sites', p: 3, s: 'sauvegarde', f: o => nuits(o).plein ? 1 : 0, d: o => nuits(o).f ? 'On a ouvert l\'archive : la page de l\'intranet n\'y est pas.' : 'Pas d\'archive à ouvrir.' },
    { n: 'L\'archive du lendemain n\'écrase pas celle de la veille', p: 3, s: 'sauvegarde', si: o => nuits(o).n1.length, f: o => nuits(o).n2.length ? 1 : 0, d: o => nuits(o).n1.length ? 'La deuxième nuit, le fichier de la veille a été remplacé : son nom ne contient pas la date.' : 'Pas d\'archive.' }],
  rep: v => [['SRV-WEB', [`mkdir -p ${v.cr.d}`, `echo '${v.cr.m} ${v.cr.h} * * * root tar czf ${v.cr.d}/www-$(date +\\%F).tar.gz /var/www' > /etc/cron.d/sauve-www`]]],
  piege: 'Dans une crontab, % veut dire « fin de ligne ». La date s\'écrit donc $(date +\\%F). La même commande marche dans le terminal, et échoue la nuit sans rien dire.' };

/* ---------- 7. La panne ---------- */
const PAN = {
  port: { m: /port|interface|shutdown|eteint|desactiv/, c: v => `Le port Fa0/1 de ${nm(v).s2}, celui de ${nm(v).a}, était éteint.`, k: ['vlan', 'diag'], rep: v => [[nm(v).s2, ['interface f0/1', 'no shutdown', 'exit']], [nm(v).a, ['ipconfig /renew']]] },
  vlan: { m: /vlan/, c: v => `Le port Fa0/1 de ${nm(v).s2}, celui de ${nm(v).a}, était dans le VLAN 1 au lieu du ${v.vb}.`, k: ['vlan', 'diag'], rep: v => [[nm(v).s2, ['interface f0/1', `switchport access vlan ${v.vb}`, 'exit']], [nm(v).a, ['ipconfig /renew']]] },
  dns: { m: /dns|enregistrement|\bnom\b/, c: v => `Dans le DNS, srv-web menait à ${v.b}.${v.faux} au lieu de ${v.b}.30.`, k: ['dns', 'diag'], rep: v => [['SRV-DC1', [`Remove-DnsServerResourceRecord -ZoneName tssr.lan -Name srv-web -RRType A -Force`, `Add-DnsServerResourceRecordA -ZoneName tssr.lan -Name srv-web -IPv4Address ${v.b}.30`]], ['CLI-W11', ['ipconfig /flushdns']]] },
  stop: { m: /nginx|service|web|arret/, c: () => 'Sur SRV-WEB, le service nginx était arrêté, et retiré du démarrage.', k: ['lxservices', 'diag'], rep: () => [['SRV-WEB', ['systemctl enable --now nginx']]] },
  passe: { m: /passerelle|routeur|dhcp|option|253/, c: v => `Le serveur DHCP donnait la passerelle ${v.b}.253 au lieu de ${v.b}.254.`, k: ['dhcp', 'diag'], rep: v => [['SRV-DC1', [`Set-DhcpServerv4OptionValue -ScopeId ${v.b}.0 -Router ${v.b}.254`]], ['CLI-W11', ['ipconfig /renew']], [nm(v).a, ['ipconfig /renew']]] }
};
const seul = v => v.pan === 'port' || v.pan === 'vlan', plaignant = v => v.gens[seul(v) ? 1 : 0], posteP = v => seul(v) ? nm(v).a : 'CLI-W11';
/* Ce qui ne marchait plus, pour les deux postes en DHCP */
const remarche = o => [nm(o.v).a, 'CLI-W11'].map(h => o.v.pan === 'passe' ? page(o.P, h, NET) : page(o.P, h, INTRA));
const PROPRE = { port: o => !(dev(o, 's2').ifs[port(o.P, nm(o.v).s2, nm(o.v).a)] || { shut: 1 }).shut, vlan: o => (dev(o, 's2').ifs[port(o.P, nm(o.v).s2, nm(o.v).a)] || {}).vlan === o.v.vb && sauve(dev(o, 's2')), dns: o => { const L = W.zone(o.P.A, 'tssr.lan').r.filter(r => min(r.h) === 'srv-web' && r.t === 'A'); return L.length === 1 && L[0].d === o.v.b + '.30'; }, stop: o => X.auDemarrage(o.P.L, 'nginx.service') === 'enabled' && X.active(o.P.L, 'nginx.service'), passe: o => { const e = sc(o), x = e && e.opt[3] || W.net(o.P.A).dhcp.opt[3]; return !!x && x[0] === o.v.b + '.254'; } };
const PROPRE_N = { port: 'Le port de ce poste est encore éteint.', vlan: 'Le port n\'est pas dans le bon VLAN, ou ce réglage n\'est pas enregistré sur le switch.', dns: 'L\'enregistrement srv-web du DNS n\'est toujours pas juste.', stop: 'nginx ne repartira pas au prochain démarrage du serveur.', passe: 'Le serveur DHCP donne toujours une mauvaise passerelle : le problème reviendra au prochain renouvellement.' };
const PANNE = { id: 'panne', t: 'Répondre à un appel', l: 'À toi de trouver', texte: 1,
  dem: v => { const g = plaignant(v); return [`Pendant ton intervention, ${g.p} ${g.n} (service ${g.s}, poste ${posteP(v)}) appelle : « ${v.pan === 'passe' ? 'Internet ne marche plus depuis ce matin. L\'intranet, si.' : seul(v) ? 'Plus rien ne marche sur mon poste depuis ce matin. Mes collègues, eux, travaillent.' : 'L\'intranet ne s\'ouvre plus depuis ce matin, chez personne. Internet, si.'} »`, 'Trouve la cause, répare, vérifie.', 'Écris un compte rendu : la cause, ce que tu as changé, comment tu as vérifié.']; },
  q: [
    { n: 'La personne peut de nouveau travailler, et ses collègues aussi', p: 5, s: 'diag', si: (o, dep) => !dep.marche.every(Boolean), f: o => part(remarche(o)) === 1 ? 1 : 0, d: o => { const L = [nm(o.v).a, 'CLI-W11'].filter((_, i) => !remarche(o)[i]); return `Ça ne marche toujours pas sur ${lie(L)}.`; } },
    { n: 'La cause est réparée, pas contournée', p: 3, s: v => PAN[v.pan].k[0], f: o => PROPRE[o.v.pan](o) ? 1 : 0, d: o => PROPRE_N[o.v.pan] },
    { n: 'Le compte rendu dit la cause', p: 2, s: 'tickets', f: o => PAN[o.v.pan].m.test(nu(o.t)) && nu(o.t).length > 30 ? 1 : 0, d: o => nu(o.t).length > 30 ? 'On ne trouve pas la cause dans ton texte. La correction cherche des mots : si tu l\'as dit autrement, compte ces points toi-même.' : 'Pas de compte rendu, ou trop court.' },
    { n: 'Le compte rendu dit comment tu as vérifié', p: 2, s: 'tickets', f: o => /verifi|teste|essay|ouvre|ouvert|ping|repond|fonctionne|recharg/.test(nu(o.t)) && nu(o.t).length > 30 ? 1 : 0, d: o => nu(o.t).length > 30 ? 'On ne trouve pas de vérification dans ton texte.' : 'Pas de compte rendu, ou trop court.' }],
  rep: v => PAN[v.pan].rep(v), cause: v => PAN[v.pan].c(v), piege: 'Avant de toucher : une personne, ou tout le monde ? L\'intranet, Internet, ou les deux ? Ces deux questions éliminent déjà les trois quarts des causes.' };

/* ---------- Ce qui marchait au départ et ne marche plus ---------- */
const CASSE = [
  ['Les postes des bureaux n\'ont plus l\'intranet', o => page(o.P, 'CLI-W11', INTRA) && page(o.P, 'PC-ADMIN', INTRA)], ['Les postes des bureaux n\'ont plus Internet', o => ping(o.P, 'CLI-W11', '8.8.8.8') && ping(o.P, 'PC-ADMIN', '8.8.8.8')],
  ['SRV-DC1 ne répond plus aux postes', o => tcp(o.P, 'PC-ADMIN', o.v.b + '.10', 53) && W.service(o.P.A, 'DNS') && W.dhcpMarche(o.P.A)], [`Un compte de l'annuaire ne peut plus ouvrir de session`, o => o.v.gens.every(g => { const u = compte(o, g.sam); return u && u.en && !u.lock; })],
  ['Un appareil est éteint', o => Object.values(o.P.N.devs).every(d => !d.off)]];

const TOUT = { reseau: RESEAU, filtre: FILTRE, ssh: SSH, arrivee: ARRIVEE, partage: PARTAGE, adresses: ADRESSES, site: SITE, equipe: EQUIPE, cron: CRON, panne: PANNE };
/* Les demandes d'un sujet, dans l'ordre du dossier */
const liste = v => ['reseau', v.deux, ...(v.ad ? ['arrivee', 'partage'] : ['adresses']), 'site', v.lin, 'panne'].map(k => TOUT[k]);
return { liste, TOUT, CASSE, remarche, page, ping, tcp, lie, PAN };
})();
/* =====================================================================
   Corriger une copie d'après l'état de l'entreprise rendue. Aucun DOM ici.

   Correction.depart(v) → ce qui marchait au début, pour ne compter que ce que l'élève a cassé.
   Correction.note(P, v, t) → { L: [{ id, t, got, max, Q: [{ n, p, got, d, s }] }], casse: [phrases], moins, got, max, sur20 }. t : le compte rendu.
   Correction.joue(P, v, D) : joue le corrigé d'une demande. Le corrigé montré à l'écran est celui-là.
   ===================================================================== */
const Correction = (() => {
const S = Societe, G = Demandes, dit = (x, v) => typeof x === 'function' ? x(v) : x, demi = x => Math.round(x * 2) / 2, PERTE = 3, PERTE_MAX = 9;
const vue = (P, v, t) => ({ P, v, t: t || '' });
const etat = (P, v) => { const o = vue(P, v); Pont.lie(P); return { marche: G.remarche(o), sain: G.CASSE.map(([, f]) => !!f(o)) }; };
const depart = v => etat(S.monte(v), v);
/* Une vérification ne fait jamais tomber la correction : au pire, le critère vaut 0 et l'appli le dit */
const sur = (f, r) => { try { return f(); } catch (e) { console.error(e); return r; } };
function note(P, v, t, dep) {
  dep = dep || depart(v); const L = G.liste(v).map(D => {
    const Q = S.ouvre(S.sauve(P)); if (D.id === 'partage') sur(() => { const d = 'C:\\Partages\\' + v.dos; if (WsFs.trouve(Q.A, d)) WsFs.pose(Q.A, { [d + '\\essai.txt']: 'essai\n' }); });
    const o = Object.assign(vue(P, v, t), { Q }); Pont.lie(P);
    const q = D.q.map(c => { const ok = !c.si || sur(() => !!c.si(o, dep), false), r = ok ? Math.max(0, Math.min(1, +sur(() => c.f(o), 0) || 0)) : 0, got = demi(r * c.p); return { n: dit(c.n, v), p: c.p, got, d: got < c.p ? sur(() => c.d(o), '') || 'Ce point dépend du reste de la demande, qui ne marche pas encore.' : '', s: dit(c.s, v) }; });
    return { id: D.id, t: D.t, got: q.reduce((a, x) => a + x.got, 0), max: q.reduce((a, x) => a + x.p, 0), Q: q };
  });
  const o = vue(P, v); Pont.lie(P); const casse = G.CASSE.filter(([, f], i) => dep.sain[i] && !sur(() => f(o), false)).map(x => x[0]), moins = Math.min(PERTE_MAX, casse.length * PERTE), max = L.reduce((a, x) => a + x.max, 0), got = Math.max(0, L.reduce((a, x) => a + x.got, 0) - moins);
  return { L, casse, moins, got, max, sur20: demi(20 * got / max) };
}
function joue(P, v, D) {
  Pont.lie(P); const E = [];
  for (const [m, L] of D.rep(v, P)) {
    const d = P.N.devs[m];
    if (m === 'SRV-WEB') E.push(Tickets.root(P, L)); else if (m === 'SRV-DC1' || m === 'CLI-W11') { const sh = new WsSh.Shell(() => m === 'CLI-W11' ? WsNet.poste(P.A) : P.A, { vite: 1, out: (t, c) => { if (c === 'er') E.push(t); }, clear() {}, gui() {}, maj() {}, ask() {} }); L.forEach(c => sh.joue(c, [])); }
    else if (/^(R|SW)-/.test(m)) { d.mode = 'priv'; for (const c of ['configure terminal', ...L, 'end', 'write memory']) { const x = (CiscoSim.execRaw(P.N, m, c) || {}).out || ''; if (/Invalid|Incomplete|Ambiguous|Unknown command/.test(x)) E.push(`erreur : ${c} : ${x}`); } d.mode = 'user'; } else if (/^IP : /.test(L[0])) { const x = L.map(y => CiscoSim.ip2n(y.split(' : ')[1])); Object.assign(d, { dhcp: false, ip: x[0], mask: x[1], gw: x[2], dns: x[3] }); } else L.forEach(c => CiscoSim.exec(P.N, m, c));
  }
  return E.filter(Boolean);
}
return { depart, note, joue };
})();
/* =====================================================================
   La page « Examen pratique » : choisir un sujet, travailler dans les simulateurs, rendre, lire la correction.

   Le sujet vient de son numéro (1-societe.js). Les machines s'ouvrent dans les écrans des labs, prêtés à cette page (pme/5-ecrans.js).
   Pendant l'épreuve : rien ne dit si une demande est réussie, l'Assistant est retiré, et le temps continue si l'appli est fermée.
   Enregistré dans tssr2-sujet : { v, ad : dernier choix, e : épreuve en cours { no, ad, t0, p : l'entreprise, t : compte rendu }, r : dernière copie rendue { no, ad, min, tout, p, t, n : la note }, h : [{ no, ad, d, s, min }] }.
   ===================================================================== */
const SujetUI = (() => {
const KEY = PROG.nom('sujet'), sec = document.getElementById('sujets'), pick = document.getElementById('sjPick'); if (!sec) return {};
const esc = LabUI.esc, tx = s => typo(esc(s)), par = s => String(s).split('\n').map(tx).join('<br>'), G = Demandes, K = Correction, DUR = 135, MIN = 6e4;
let S = null, P = null, v = null, att = 0, arme = '', no = 0; const ouv = new Set();

/* ---------- Enregistrer, reprendre ---------- */
const lit = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const garde = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
/* L'entreprise de l'épreuve en cours, ou de la dernière copie rendue. Illisible : on repart du sujet neuf, sans rien inventer. */
function charge() {
  if (S) return; S = Object.assign({ v: 1, ad: 0, e: null, r: null, h: [] }, lit()); P = null; const x = S.e || S.r; document.body.classList.toggle('sans-aide', !!S.e); if (!x) { v = null; return; }
  v = Societe.tire(x.no, x.ad); try { P = Societe.ouvre(x.p); } catch (e) { console.error(e); if (S.e) { P = Societe.monte(v); toast('Les machines n\'ont pas pu être relues : elles sont comme au début du sujet.'); } else S.r = null; }
}
const ecrit = () => { clearTimeout(att); att = 0; if (!S || !S.e || !P) return; S.e.p = Societe.sauve(P); garde(); };
const note = () => { if (S && S.e && !att) att = setTimeout(ecrit, 400); };
addEventListener('pagehide', () => { if (att) ecrit(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && att) ecrit(); });
/* Une autre fenêtre a continué l'épreuve : elle a raison */
PROG.partage(KEY, {}, [], () => { clearTimeout(att); att = 0; EC.quitte(); S = null; charge(); if (!sec.hidden) accueil(); return false; });

/* ---------- Le temps ---------- */
const reste = () => S.e.t0 + DUR * MIN - Date.now(), deux = n => String(n).padStart(2, '0');
const heure = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 3600)} h ${deux(Math.floor(s % 3600 / 60))} min ${deux(s % 60)} s`; };
const duree = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${deux(m % 60)}`;
setInterval(() => { if (!S || !S.e) return; if (reste() <= 0) return rendre(1); const t = heure(reste()); document.querySelectorAll('[data-sj]').forEach(e => { if (e.textContent !== t) e.textContent = t; }); }, 500);

/* ---------- Les écrans ---------- */
const SOUS = { net: () => 'Routeur, switchs, câbles et les autres postes', srv: () => 'Annuaire, DNS, DHCP · Windows Server', cli: () => `Poste de ${v.gens[0].p} ${v.gens[0].n} · Windows 11`, lin: () => 'Intranet · Debian 12' };
const EC = Ecrans({ sec, pick, nom: 'L\'examen', P: () => P, sous: k => SOUS[k](), brief: B => colonne(B), fait() {}, note, revient: () => accueil(), seul: () => !!(S && S.e) });

/* ---------- Le dossier ---------- */
const tab = T => `<div class="nl-tw"><table class="pm-t"><tr>${T[0].map(x => `<th>${esc(x)}</th>`).join('')}</tr>${T.slice(1).map(l => `<tr>${l.map((x, i) => `<td data-l="${esc(T[0][i])}"${x ? '' : ' class="pm-nul"'}>${tx(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
function doc() {
  const n = Societe.noms(v), b = v.b + '.', g = v.gens, h = x => `<h3 class="pm-h4">${x}</h3>`, li = L => `<ul>${L.map(x => `<li>${tx(x)}</li>`).join('')}</ul>`;
  return h('Machines') + tab([['Machine', 'Adresse', 'Rôle', 'Branchée sur'], [n.r, b + '254', 'Routeur, sortie vers Internet', `${n.s1}, Gi0/1`], [n.s1, b + '2', 'Switch des bureaux', ''], [n.s2, b + '3', 'Switch de l\'étage', `${n.s1}, Gi0/2`], ['SRV-DC1', b + '10', 'Annuaire tssr.lan, DNS, DHCP (Windows Server)', `${n.s1}, Fa0/1`], ['SRV-WEB', b + '30', 'Intranet : nginx, site dans /var/www/intranet (Debian 12)', `${n.s1}, Fa0/2`], ['CLI-W11', 'DHCP', `Poste de ${g[0].p} ${g[0].n}`, `${n.s1}, Fa0/3`], ['PC-ADMIN', b + '20', 'Ton poste', `${n.s1}, Fa0/4`], [n.a, 'DHCP', `Poste de ${g[1].p} ${g[1].n}`, `${n.s2}, Fa0/1`], [`${n.n1}, ${n.n2}`, '', 'Postes neufs, pas encore réglés', `${n.s2}, Fa0/${v.pa} et Fa0/${v.pb}`]])
    + h('Réseau des bureaux') + li([`VLAN ${v.vb}, ${b}0/24, passerelle ${b}254.`, `SRV-DC1 donne les adresses ${b}100 à ${b}199.`, 'Les liens entre les switchs et vers le routeur sont des trunks avec une liste de VLAN autorisés.', 'Le routeur traduit les adresses privées vers Internet (NAT).'])
    + h('Noms du DNS') + tab([['Nom', 'Type', 'Mène à'], ['srv-web.tssr.lan', 'A', b + '30'], ['intranet.tssr.lan', 'CNAME (alias)', 'srv-web.tssr.lan']])
    + h('Personnes') + tab([['Nom', 'Service', 'Compte'], ...g.map(x => [`${x.p} ${x.n}`, x.s, x.sam])])
    + h('Accès') + li(['SRV-DC1 : la session Administrateur est déjà ouverte.', `CLI-W11 : le compte d'une personne, mot de passe ${P.mdp} (donné pour la simulation). PowerShell y est ouvert sans session.`, 'SRV-WEB : compte dimitri, mot de passe tssr (sudo le demande).', 'Routeur et switchs : console, sans mot de passe dans cette simulation.']);
}
const lieu = D => D.l === 'Plan du réseau' ? 'Sur le plan du réseau' : D.l === 'À toi de trouver' ? D.l : 'Sur ' + D.l;
const dem = D => D.dem(v).map(x => `<p>${tx(x)}</p>`).join('');
const cr = () => `<label class="pm-l">Compte rendu de l'appel<textarea class="castx" rows="4" data-cr placeholder="Cause, ce que tu as changé, comment tu as vérifié.">${esc(S.e.t)}</textarea></label>`;
/* La colonne d'une machine ouverte */
function colonne(B) {
  const y = B.scrollTop, L = G.liste(v), e = S.e;
  B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(v.soc)}</h2><p class="lb-m"><span>Sujet n° ${v.no}</span>${e ? `<span data-sj>${heure(reste())}</span>` : '<span>Copie rendue</span>'}</p></header>${EC.allers()}${e ? '' : '<p class="empty">Tu relis tes machines. Ce que tu changes ici ne compte plus et n\'est pas enregistré.</p>'}
   ${L.map((D, i) => `<details class="ci-notion" data-d="${D.id}"><summary><b class="sj-n">${i + 1}</b><span>${tx(D.t)}</span></summary>${dem(D)}${D.texte && e ? cr() : ''}</details>`).join('')}
   <details class="ci-notion" data-d="doc"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`;
  B.querySelectorAll('details').forEach(d => { d.open = ouv.has(d.dataset.d); d.ontoggle = () => { d.open ? ouv.add(d.dataset.d) : ouv.delete(d.dataset.d); }; }); B.scrollTop = y; cable(B);
}
function cable(B) {
  B.querySelectorAll('[data-va]').forEach(b => { b.onclick = () => EC.va(b.dataset.va); });
  B.querySelectorAll('[data-cr]').forEach(t => { t.oninput = () => { S.e.t = t.value; note(); }; });
}

/* ---------- Commencer, rendre, abandonner ---------- */
const hasard = () => 1 + Math.floor(Math.random() * Societe.MAX);
function commence(n, ad) {
  EC.quitte(); S = Object.assign({ h: [] }, S, { ad: ad ? 1 : 0, r: null }); v = Societe.tire(n, ad); P = Societe.monte(v); S.e = { no: n, ad: ad ? 1 : 0, t0: Date.now(), p: null, t: '' }; ouv.clear(); no = 0; arme = '';
  document.body.classList.add('sans-aide'); const x = document.getElementById('bipV'); if (x && !x.hidden) x.querySelector('.bv-x').click(); ecrit(); accueil(); vHaut();
}
function rendre(tout) {
  if (!S || !S.e) return; const e = S.e; EC.quitte(); clearTimeout(att); att = 0; arme = '';
  const n = K.note(P, v, e.t), min = Math.min(DUR, Math.max(1, Math.round((Date.now() - e.t0) / MIN))), cas = v.no * 2 + v.ad;
  S.r = { no: v.no, ad: v.ad, min, tout: tout ? 1 : 0, p: Societe.sauve(P), t: e.t, n }; S.e = null; S.h.unshift({ no: v.no, ad: v.ad, d: PROG.jour(), s: n.sur20, min }); S.h.length = Math.min(S.h.length, 60); document.body.classList.remove('sans-aide'); garde();
  /* Une demande entièrement juste est une preuve. Ensuite le corrigé est ouvert : refaire le même sujet le jour même ne prouve plus rien. */
  for (const x of n.L) { if (x.id === 'panne' ? x.Q.slice(0, 2).every(q => q.got === q.p) : x.got === x.max) PREUVE('sujet', x.id, 0, { v: cas }); AIDE('sujet', x.id, cas); }
  if (sec.hidden) return toast('Le temps de l\'examen est écoulé : ta copie est rendue.'); accueil(); vHaut(); if (tout) toast('Le temps est écoulé : ta copie est rendue.');
}
function abandonne() { EC.quitte(); clearTimeout(att); att = 0; S.e = null; P = null; v = null; arme = ''; document.body.classList.remove('sans-aide'); garde(); accueil(); vHaut(); }

/* ---------- Les trois états de la page ---------- */
const nb = x => String(x).replace('.', ','), pts = (a, b) => `${nb(a)} sur ${b}`, jour = d => new Date(d * 864e5).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
function choix() {
  if (!no) no = hasard(); const c = (k, t) => `<button data-ad="${k}" aria-pressed="${S.ad === k}">${t}</button>`;
  return `<div class="card sj-choix"><h3>Nouveau sujet</h3><p>Une entreprise inventée, ${S.ad ? 'sept' : 'six'} demandes, ${duree(DUR)}. Tu travailles sur un routeur, des switchs, un serveur Windows, un serveur Linux et des postes simulés. C'est la partie pratique du bloc 2, et la durée est celle du titre.</p>
    <div class="sj-r"><div><span class="sj-l" id="sjA">Active Directory</span><div class="seg" role="group" aria-labelledby="sjA">${c(0, 'Sans')}${c(1, 'Avec')}</div></div>
    <label class="sj-l"><span class="sj-l">Numéro du sujet</span><span><input type="text" inputmode="numeric" id="sjNo" value="${no}" maxlength="4" autocomplete="off"><button class="btn mini" data-de type="button">${svgI('dice')}Un autre</button></span></label></div>
    <p class="empty">Le numéro décide de tout : noms, adresses, VLAN, demandes et panne. Le même numéro redonne le même sujet. ${S.ad ? '' : 'Choisis « Avec » quand tu auras vu les comptes et les partages Active Directory en cours.'}</p>
    <ul class="sj-reg"><li>Aucune aide, et rien ne te dit si c'est juste. L'Assistant est retiré.</li><li>Le chronomètre continue si tu fermes l'appli. À la fin du temps, ta copie est rendue comme elle est.</li><li>La correction regarde le résultat, pas tes commandes : toute solution qui marche est acceptée.</li></ul>
    <div class="actions"><button class="btn primary" data-go>Commencer l'épreuve</button></div></div>`;
}
const hist = () => S.h.length ? `<div class="card pm-doc"><h3>Tes copies</h3><div class="nl-tw"><table class="pm-t"><tr><th>Sujet</th><th>Note</th><th>Temps</th><th>Jour</th><th></th></tr>${S.h.slice(0, 12).map(x => `<tr><td>n° ${x.no}${x.ad ? ', avec Active Directory' : ''}</td><td><b>${nb(x.s)} sur 20</b></td><td>${duree(x.min)}</td><td>${jour(x.d)}</td><td><button class="link" data-re="${x.no}:${x.ad}">Refaire ce sujet</button></td></tr>`).join('')}</table></div></div>` : '';
function epreuve() {
  const L = G.liste(v);
  return `<div class="card sj-bar"><div><b>${tx(v.soc)}</b><small>Sujet n° ${v.no}</small></div><p role="timer" aria-label="Temps restant" data-sj>${heure(reste())}</p><button class="btn primary" data-rend>${arme === 'rend' ? 'Confirmer : rendre maintenant' : 'Rendre ma copie'}</button></div>
   <div class="pm-jour"><div class="pm-main">
    <div class="card sj-dos"><h3>Ta mission</h3><p>${tx(`${v.soc} ${v.act}. Tu y passes la journée comme technicien. Fais les demandes dans l'ordre que tu veux : l'appel de la fin peut être plus pressé que le reste.`)}</p>
     <ol class="sj-dem">${L.map((D, i) => `<li><b class="sj-n">${i + 1}</b><div><h4>${tx(D.t)}</h4><small>${tx(lieu(D))}</small>${dem(D)}${D.texte ? cr() : ''}</div></li>`).join('')}</ol></div>
    <p class="foot"><button class="link" data-stop>${arme === 'stop' ? 'Confirmer : abandonner, sans note' : 'Abandonner ce sujet'}</button></p></div>
    <div class="sj-cote"><div class="card pm-cote">${EC.cartes()}</div><div class="card pm-doc">${doc()}</div></div></div>`;
}
/* Ce qu'il faut retravailler : les savoir-faire qui ont coûté le plus de points */
const reprises = n => { const T = {}; n.L.forEach(D => D.Q.forEach(q => { if (q.got < q.p) T[q.s] = (T[q.s] || 0) + q.p - q.got; })); return Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 4); };
const etat = q => q.got === q.p ? ['ok', 'check', 'Juste'] : q.got ? ['mi', 'info', 'En partie'] : ['ko', 'x', 'Manqué'];
function sol(D) { return D.rep(v, P).map(([m, L]) => `<div class="sj-sol"><b>${esc(m)}</b><pre>${esc(L.join('\n'))}</pre></div>`).join(''); }
function corrige() {
  const r = S.r, n = r.n, L = G.liste(v), R = reprises(n), meil = Math.max(...S.h.map(x => x.s));
  return `<div class="card sj-note"><div class="sj-20"><b>${nb(n.sur20)}</b><span>sur 20</span></div><div><h3>${tx(v.soc)}, sujet n° ${r.no}</h3><p>${pts(n.got, n.max)} points, en ${duree(r.min)}${r.tout ? ' : le temps était écoulé' : ''}. ${S.h.length > 1 ? `Ta meilleure note : ${nb(meil)} sur 20.` : 'C\'est ta première copie.'}</p>
     <p class="empty">Ce barème est celui de l'appli, pas celui du jury. Un vrai jury écoute aussi tes explications.</p><div class="actions"><button class="btn primary" data-nv>Nouveau sujet</button><button class="btn" data-re="${r.no}:${r.ad}">Refaire celui-ci</button></div></div></div>
   ${n.casse.length ? `<div class="pm-al">${svgI('alert')}<div><p><b>Quelque chose qui marchait au début ne marche plus : ${nb(n.moins)} points en moins.</b></p>${n.casse.map(x => `<p>${tx(x)}.</p>`).join('')}</div></div>` : ''}
   <div class="pm-jour"><div class="pm-main">${n.L.map((D, i) => { const X = L[i]; return `<div class="card sj-cor"><header><h3>${i + 1}. ${tx(D.t)}</h3><b>${pts(D.got, D.max)}</b></header>
     <ul>${D.Q.map(q => { const [c, ic, t] = etat(q); return `<li data-e="${c}">${svgI(ic)}<div><span class="sr-only">${t}. </span><b>${tx(q.n)}</b>${q.d ? `<p>${tx(q.d)}</p>` : ''}</div><i>${pts(q.got, q.p)}</i></li>`; }).join('')}</ul>
     ${X.texte && r.t ? `<details class="ci-notion"><summary>${svgI('pen')}<span>Ton compte rendu</span></summary><p>${par(r.t)}</p></details>` : ''}
     <details class="ci-notion"><summary>${svgI('list')}<span>${D.id === 'panne' ? 'La cause, et une réparation' : 'La demande, et une solution'}</span></summary>${X.cause ? `<p>${tx(X.cause(v))}</p>` : dem(X)}${sol(X)}<p><b>Le piège.</b> ${tx(X.piege)}</p><p class="empty">C'est une solution parmi d'autres. Les fenêtres de Windows, ou une autre façon de faire, valent autant si le résultat est le même.</p></details></div>`; }).join('')}</div>
    <div class="sj-cote"><div class="card"><h3>À retravailler</h3>${R.length ? `<div class="sj-rep">${R.map(([k, p]) => `<button class="link" data-sav="${k}">${tx(window.SAVOIR_NOM(k))}</button><span>${window.SAVOIR_HC(k) ? 'hors cours, ' : ''}${nb(p)} point${p > 1 ? 's' : ''} perdu${p > 1 ? 's' : ''}</span>`).join('')}</div><p class="empty">Chaque lien ouvre le savoir-faire, avec les labs qui le font travailler.</p>` : '<p>Rien : tout est juste.</p>'}</div><div class="card pm-cote">${EC.cartes()}<p class="empty">Tes machines, comme tu les as rendues.</p></div></div></div>`;
}
function accueil() {
  charge(); if (EC.vue) return; if (S.e && reste() <= 0) return rendre(1); if (P) Pont.lie(P); pick.hidden = false; const f = pick.contains(document.activeElement);
  pick.innerHTML = S.e ? LabUI.tete('Examen pratique', 'L\'épreuve est en cours. La correction arrive quand tu rends ta copie.') + epreuve()
    : S.r ? LabUI.tete('Examen pratique', 'Ta copie est corrigée. Lis d\'abord les points perdus : chacun dit pourquoi.') + corrige() + hist()
    : LabUI.tete('Examen pratique', 'Un sujet neuf à chaque fois, corrigé d\'après ce que tu as vraiment obtenu sur les machines.') + choix() + hist();
  const un = (s, g) => pick.querySelectorAll(s).forEach(b => { b.onclick = () => g(b); }), sur = (k, b, t, ok) => { if (arme === k) return ok(); arme = k; b.textContent = t; setTimeout(() => { if (arme === k) { arme = ''; if (b.isConnected) b.textContent = k === 'rend' ? 'Rendre ma copie' : 'Abandonner ce sujet'; } }, 5000); };
  cable(pick); if (f && !pick.contains(document.activeElement)) Volet.corps().focus({ preventScroll: true });
  const N = document.getElementById('sjNo'), lu = () => { const x = N ? +N.value.replace(/\D/g, '') : 0; return x >= 1 && x <= Societe.MAX ? x : 0; };
  un('[data-ad]', b => { no = lu() || no; S.ad = +b.dataset.ad; garde(); accueil(); pick.querySelector(`[data-ad="${S.ad}"]`).focus(); }); un('[data-de]', () => { N.value = no = hasard(); });
  un('[data-go]', () => { const x = lu(); if (!x) { N.focus(); return toast(`Écris un numéro entre 1 et ${Societe.MAX}.`); } commence(x, S.ad); });
  un('[data-re]', b => { const [n, a] = b.dataset.re.split(':'); S.r = null; S.ad = +a; no = +n; garde(); accueil(); vHaut(); }); un('[data-nv]', () => { S.r = null; P = null; no = 0; garde(); accueil(); vHaut(); });
  un('[data-rend]', b => sur('rend', b, 'Confirmer : rendre maintenant', () => rendre(0))); un('[data-stop]', b => sur('stop', b, 'Confirmer : abandonner, sans note', abandonne)); un('[data-sav]', b => window.SAVOIR_VOIR(b.dataset.sav));
}
pick.addEventListener('labs', () => { EC.quitte(); accueil(); });
charge();
return { accueil, commence, rendre, va: EC.va, quitte: EC.quitte, get S() { return S; }, get P() { return P; }, get v() { return v; }, get vue() { return EC.vue; }, ecrit };
})();
window.SUJETS_RENDER = () => SujetUI.accueil();
