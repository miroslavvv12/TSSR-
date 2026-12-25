/* Labs IPv6 (7-reseau-ipv6.js) : rien de validé au départ, la réponse affichée valide tout, les autres bonnes solutions aussi,
   et chaque erreur classique donne le bon retour sans valider l'objectif. */
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
const S = CiscoSim, V6 = S.V6, ID = ['l-v6', 'l-v6dhcp', 'l-v6rt', 'l-ospf6'];
let N, G, E, V; const D = i => N.devs[i];
const ouvre = (id, v) => { E = NetExos.E.find(e => e.id === id); V = v || NetExos.vals(E); N = NetExos.start(E, V); G = E.f(V).goals; };
const tape = (d, c) => { let r = String(S.exec(N, d, c).out || ''), k = 0; while (D(d).pend && k++ < 6) r += String(S.exec(N, d, '').out || ''); return r; };
const joue = (d, L) => { if (D(d).kind !== 'pc') D(d).mode = 'priv'; for (const c of L.split(';')) { const r = tape(d, c.trim()); if (/^\s*% (Inv|Inc|Amb)|\^$|Simulateur/m.test(r) && !/Simulateur : (attention|\w+ utilise déjà)/.test(r)) say(E.id, d, c, '→', r); } if (D(d).kind !== 'pc') D(d).mode = 'priv'; };
const etat = () => G.map(g => { try { return g[1](N) ? '1' : '0'; } catch (e) { return 'E' + e.message; } }).join('');
const est = (nom, veut) => { const e = etat(); if (e.length !== veut.length || [...veut].some((c, i) => c !== '.' && c !== e[i])) say(E.id, nom, ': objectifs', e, 'au lieu de', veut); };
const dit = (nom, i, re) => { let t; try { t = (G[i][4] || {}).d ? G[i][4].d(N) : ''; } catch (e) { return say(E.id, nom, 'retour en panne', e.stack); } if (re ? !re.test(t) : t) say(E.id, nom, ': retour', i + 1, '→', t || '(rien)'); };
const d6 = (p, dns, on = 1) => NetExos.setSrv(D('SRV1'), { d6: { on, p, dns } });
const reponse = g => { let ou = []; for (const l of g[3].split('\n')) { const m = /^\(([^)]*)\)\s*(.*)$/.exec(l), c = m ? m[2] : l; if (m) { if (/Services/.test(m[1])) { const [, p, x] = /préfixe (\S+), DNS (\S+)/.exec(c); d6(p, x); continue; } ou = m[1].match(/[A-Z]+\d+/g); for (const d of ou) if (D(d).kind !== 'pc') D(d).mode = 'priv'; }
  if (c) for (const d of ou.length ? ou : (g[0].match(/\bR\d\b/g) || [])) { if (/^copy run\S* start/.test(c)) D(d).mode = 'priv'; const r = tape(d, c); if (/^\s*% (Inv|Inc|Amb)|Simulateur/m.test(r)) say(E.id, 'réponse', d, c, '→', r); } } S.surveille(N); };

for (const id of ID) for (let k = 0; k < 6; k++) {
  const e = NetExos.E.find(x => x.id === id); ouvre(id, NetExos.vals(e, k > 0)); const nom = k ? 'variante ' + JSON.stringify(V) : 'version guidée', DEF = E.f(V);
  const M = { devs: {}, links: [], pos: {} }, er = NetExos.apply(M, DEF.start); if (er.length) say(id, nom, 'départ', er.join(' | '));
  if (etat() !== '0'.repeat(G.length)) say(id, nom, ': validé au départ', etat()); G.forEach((g, i) => dit(nom + ', au départ', i, null));
  for (const g of G.slice(0, -1)) if (!g[4] || !g[4].q) say(id, 'objectif sans question :', g[0]);
  for (const c of ['notion', 'piege', 'vrai', 'learn', 'dem', 'plan']) if (!DEF[c] || !DEF[c].length && !DEF[c].p) say(id, 'partie manquante :', c);
  G.forEach((g, i) => { reponse(g); if (!g[1](N)) say(id, nom, ': la réponse ne valide pas l\'objectif', i + 1, g[0], g[4] && g[4].d ? '→ ' + g[4].d(N) : ''); });
  if (etat() !== '1'.repeat(G.length)) say(id, nom, ': à la fin', etat()); G.forEach((g, i) => dit(nom + ', à la fin', i, null));
}

/* --- Adresses et SLAAC --- */
const A1 = 'conf t;int g0/0;ipv6 address 2001:db8:10:1::1/64;int g0/1;ipv6 address 2001:db8:10:2::1/64;end';
ouvre('l-v6'); joue('R1', 'conf t;int g0/0;ipv6 address 2001:db8:10:1::1/64;end'); est('un seul côté', '.0.....'); dit('un seul côté', 1, /Gi0\/1, côté l'atelier/); dit('pas de routage', 2, /simple poste.*FF02::2/);
joue('R1', 'conf t;int g0/1;ipv6 address 2001:db8:10:1::2/64'.replace('10:1::2', '10:3::1') + ';end'); dit('mauvais réseau', 1, /2001:db8:10:3::1\/64\. Le plan prévoit 2001:db8:10:2::1/); joue('R1', 'conf t;int g0/1;no ipv6 address;ipv6 address 2001:db8:10:2::1/48;end'); dit('mauvaise longueur', 1, /\/48/);
ouvre('l-v6'); joue('R1', 'conf t;ipv6 unicast-routing;end'); dit('routage sans adresse', 2, /pas encore d'adresse à annoncer/); joue('R1', A1); est('adresses et routage', '.11.0..'); joue('R1', 'conf t;int g0/1;ipv6 nd ra suppress all;end'); est('annonces coupées', '.10....'); dit('annonces coupées', 2, /ra suppress/); joue('R1', 'conf t;int g0/1;no ipv6 nd ra suppress all;end');
joue('PC2', 'netsh interface ipv6 add address "Ethernet" 2001:db8:10:1::22/64'); est('adresse à la main', '..0....'); dit('adresse à la main', 2, /PC2 a une adresse écrite à la main/); joue('PC2', 'netsh interface ipv6 delete address "Ethernet" 2001:db8:10:1::22');
joue('R1', 'conf t;int g0/0;ipv6 address fe80::1 link-local;end'); dit('une passerelle sur deux', 3, /Gi0\/0 s'appelle fe80::1/); joue('R1', 'conf t;int g0/1;ipv6 address fe80::2 link-local;end'); dit('fe80::2', 3, /fe80::2, pas fe80::1/); joue('R1', 'conf t;int g0/1;ipv6 address fe80::1 link-local;end'); est('passerelles', '..11...');
joue('SRV1', 'netsh interface ipv6 add address "Ethernet" 2001:db8:10:1::11/64'); dit('mauvaise adresse de SRV1', 4, /::11\. Le plan prévoit/); joue('SRV1', 'netsh interface ipv6 add address "Ethernet" 2001:db8:10:1::10/128'); dit('/128', 4, /\/128/); NetExos.apply(N, { v6: { SRV1: { a: '2001:db8:10:1::10/64', gw: '2001:db8:10:1::1' } } }); est('passerelle écrite en 2001:', '..111..');
joue('PC3', 'curl http://[2001:db8:10:1::99]/'); est('autre adresse', '.....0.'); joue('PC3', 'tnc 2001:db8:10:1::10 -port 80'); est('tnc accepté', '.....1.'); joue('R1', 'conf t;int g0/0;no ip address;end'); est('IPv4 cassée', '.....0.'); 
ouvre('l-v6'); joue('R1', A1); joue('PC3', 'curl http://[2001:db8:10:1::10]/'); dit('essai trop tôt', 5, /sans réponse/);

/* --- DHCPv6 --- */
ouvre('l-v6dhcp'); est('au départ', '000000'); d6('2001:db8:10:2::/64', '2001:db8:10:1::10'); dit('mauvais préfixe', 1, /2001:db8:10:2::\/64, mais il est branché/); joue('R1', 'conf t;int g0/0;ipv6 nd managed-config-flag;end'); dit('personne ne répond', 2, /personne ne répond/);
d6('2001:db8:10:1::/64'.replace('/64', '') + '/64', null); dit('sans DNS', 1, /pas de DNS/); est('sans DNS', '.00...'); d6('2001:db8:10:1::/64', '2001:db8:10:1::10', 0); dit('service arrêté', 1, /arrêté/); d6('2001:db8:10:1::/64', '2001:db8:10:1::10'); est('deux adresses', '.110..'); dit('deux adresses', 3, /deux adresses/);
joue('R1', 'conf t;int g0/0;no ipv6 nd managed-config-flag;ipv6 nd other-config-flag;end'); est('drapeau O', '.100..'); dit('drapeau O', 2, /drapeau « other »/); joue('R1', 'conf t;int g0/0;no ipv6 nd other-config-flag;ipv6 nd prefix default 2592000 604800 no-autoconfig;end'); dit('plus d\'adresse', 3, /plus aucune adresse/); joue('R1', 'conf t;int g0/0;ipv6 nd managed-config-flag;end'); est('prefix default accepté', '.1110.');
joue('R1', 'conf t;int g0/1;ipv6 nd prefix default 2592000 604800 no-autoconfig;end'); est('atelier cassé', '...0..'); dit('atelier cassé', 3, /PC3.*a perdu/);
ouvre('l-v6dhcp'); d6('2001:db8:10:1::/64', '2001:db8:10:1::10'); joue('R1', 'conf t;int g0/1;ipv6 nd managed-config-flag;end'); dit('drapeau du mauvais côté', 2, /côté atelier/); joue('PC1', 'ipconfig /all'); est('ipconfig trop tôt', '....0.');

/* --- Routes --- */
const W = '2001:db8:ffff:1::80', RA = 'conf t;ipv6 route 2001:db8:10:2::/64 2001:db8:10:12::2;end', RD = 'conf t;ipv6 route ::/0 g0/2 fe80::1;end';
ouvre('l-v6rt'); joue('R1', 'conf t;ipv6 route 2001:db8:10:2::/64 2001:db8:10:12::1;end'); dit('soi-même', 1, /c'est R1 lui-même/); joue('R1', 'conf t;no ipv6 route 2001:db8:10:2::/64 2001:db8:10:12::1;ipv6 route 2001:db8:10:3::/64 2001:db8:10:12::2;end'); dit('mauvais réseau', 1, /2001:db8:10:3::\/64/); joue('R1', RA); est('aller seul', '.1000..'); dit('retour absent', 2, /réponse ne revient pas.*R2 n'a pas de route/);
joue('R2', 'conf t;ipv6 route 2001:db8:10:1::/64 2001:db8:10:12::1;end'); est('retour précis', '.1100..'); joue('R1', 'conf t;ipv6 route ::/0 g0/1 fe80::1;end'); dit('mauvaise interface', 3, /sort par Gi0\/1/); joue('R1', 'conf t;no ipv6 route ::/0 g0/1 fe80::1;ipv6 route ::/0 2001:db8:10:12::2;end'); dit('mauvais voisin', 3, /a donné fe80::1/); joue('R1', 'conf t;no ipv6 route ::/0 2001:db8:10:12::2;end;' + RD); est('PC1 sort', '.1110..'); dit('pas de défaut sur R2', 4, /route par défaut/); joue('PC2', 'tracert ' + W); est('tracert raté', '.....0.'); dit('tracert raté', 5, /s'arrête en route/); joue('R2', 'conf t;ipv6 route ::/0 2001:db8:10:12::1;end'); est('tout passe', '.11110.'); dit('à refaire', 5, /recommence/); joue('PC2', 'tracert ' + W); est('tracert', '.11111.');
ouvre('l-v6rt'); joue('R1', RD + ';conf t;ipv6 route 2001:db8:10:2::/64 g0/1 ' + V6.ecris(V6.llDe(D('R2'), 'GigabitEthernet0/0')) + ';end'); joue('R2', 'conf t;ipv6 route ::/0 g0/0 ' + V6.ecris(V6.llDe(D('R1'), 'GigabitEthernet0/1')) + ';end'); est('tout par les adresses lien-local', '.11110.');

/* --- OSPFv3 --- */
const trois = (f, L = ['R1', 'R2', 'R3']) => L.forEach((r, k) => joue(r, 'conf t;' + f(k + 1, r) + ';end')), nid = k => `ipv6 router ospf 1;router-id ${k}.${k}.${k}.${k}`, sur = (j, z = 0) => `int g0/${j};ipv6 ospf 1 area ${z}`;
ouvre('l-ospf6'); S.exec(N, 'R1', 'enable'); S.exec(N, 'R1', 'conf t'); S.exec(N, 'R1', 'ipv6 router ospf 1'); D('R1').mode = 'priv'; dit('sans identifiant', 1, /R1 n'a pas d'identifiant/); joue('R1', 'conf t;' + nid(1) + ';end'); dit('il en reste', 1, /R2 et R3/); trois(() => nid(1), ['R2', 'R3']); est('même identifiant', '.0.....'); dit('même identifiant', 1, /même identifiant/); trois(nid);
est('processus', '.10....'); joue('R1', 'conf t;' + sur(1) + ';end'); dit('un bout', 2, /du côté de R1\. Il manque l'interface de R2/); trois(() => sur(1) + ';' + sur(2)); est('délais différents', '.10....'); dit('délais différents', 2, /R1 et R3 n'ont pas les mêmes délais.*10 secondes contre 30/);
trois(() => sur(0)); est('le détour cache la panne', '.101...'); joue('R3', 'conf t;int g0/1;ipv6 ospf hello-interval 10;end'); est('10 écrit à la main', '.111...'); joue('R3', 'conf t;' + sur(1, 1) + ';end'); dit('mauvaise zone', 2, /zone.*0 et 1/); joue('R3', 'conf t;' + sur(1) + ';end');
trois(() => 'ipv6 router ospf 1;passive-interface g0/1'); dit('mauvaise passive', 2, /passive/); dit('mauvaise passive (postes)', 4, /pas celle des postes/); trois(() => 'ipv6 router ospf 1;no passive-interface g0/1;passive-interface default;no passive-interface g0/1;no passive-interface g0/2'); est('passive default', '.1111..');
joue('R1', 'conf t;ipv6 route 2001:db8:10:3::/64 g0/2 fe80::1;end'); est('route écrite', '...0...'); dit('route écrite', 3, /à la main/); joue('R1', 'conf t;no ipv6 route 2001:db8:10:3::/64 g0/2 fe80::1;end');
{ const l = N.links.find(l => l.includes('R1') && l.includes('R3')); l[4] = 1; S.surveille(N); est('lien coupé : le détour marche', '.1011..'); l[4] = 0; S.surveille(N); est('lien rétabli', '.1111..'); }
ouvre('l-ospf6'); trois(k => nid(k) + ';' + sur(1) + ';' + sur(2)); dit('postes oubliés', 3, /postes de R1, R2 et R3/);
console.log(fails ? fails + ' échec(s)' : 'Labs IPv6 : tout est bon'); if (fails) process.exit(1);
