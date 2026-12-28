/* Labs de pannes combinées (7-pannes-combinees.js) : chaque version, toutes les pannes en place.
   Rien n'est validé au départ et aucun retour ne s'affiche ; chaque réponse affichée répare son ticket ; une seule panne oubliée garde un ticket ouvert ;
   aucune phrase ne nomme une cause avant la fin ; les contournements ne passent pas ; d'autres bonnes solutions passent. */
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
const S = CiscoSim, ID = Object.keys(NetExos.PANNES);
let N, G, E, V, DEF; const D = i => N.devs[i];
const ouvre = (id, v) => { E = NetExos.E.find(e => e.id === id); V = Object.assign({}, E.def, v || {}); N = NetExos.start(E, V); DEF = E.f(V); G = DEF.goals; };
const etat = () => G.map(g => { try { return g[1](N) ? '1' : '0'; } catch (e) { return 'E' + e.stack; } }).join('');
const est = (nom, veut) => { const e = etat(); if (e.length !== veut.length || [...veut].some((c, i) => c !== '.' && c !== e[i])) say(E.id, nom, ': objectifs', e, 'au lieu de', veut); };
const mot = i => { try { return (G[i][4] || {}).d ? G[i][4].d(N) : ''; } catch (e) { say(E.id, 'retour en panne', e.stack); return ''; } };
const dit = (nom, i, re) => { const t = mot(i); if (re ? !re.test(t) : t) say(E.id, nom, ': retour', i + 1, '→', t || '(rien)'); };
const tape = (d, c) => { let r = String(S.exec(N, d, c).out || ''), k = 0; while (D(d).pend && k++ < 6) r += String(S.exec(N, d, '').out || ''); return r; };
const MAL = /^\s*% (Inv|Inc|Amb)|Simulateur|^\s*\^$/m, joue = (d, L) => { if (D(d).kind !== 'pc') D(d).mode = 'priv'; for (const c of L.split(';')) { const r = tape(d, c.trim()); if (MAL.test(r)) say(E.id, d, c, '→', r); } if (D(d).kind !== 'pc') D(d).mode = 'priv'; };
/* Une réponse affichée : commandes « (R1 et R2) … », ou gestes dans une fenêtre */
const reponse = t => { let ou = []; for (const l of t.split('\n')) { let m;
  if ((m = /^(\w+), onglet « Services », DHCP : dernière adresse (\S+), puis/.exec(l))) { NetExos.setSrv(D(m[1]), { dhcp: Object.assign({}, D(m[1]).dhcpC, { last: m[2] }) }); S.surveille(N); continue; }
  if ((m = /^(\w+), onglet « Configuration IP » : adresse (\S+), masque (\S+), passerelle (\S+)$/.exec(l))) { Object.assign(D(m[1]), { ip: S.ip2n(m[2]), mask: S.ip2n(m[3]), gw: S.ip2n(m[4]) }); S.surveille(N); continue; }
  if ((m = /^\(([^)]*)\)$/.exec(l))) { ou = m[1].match(/[A-Z]+\d+/g); for (const d of ou) if (D(d).kind !== 'pc') D(d).mode = 'priv'; continue; }
  if (/^copy run/.test(l)) { for (const d of G[G.length - 1][0].match(/(R|SW)\d/g)) { D(d).mode = 'priv'; tape(d, l); } continue; }
  if (!ou.length) { say(E.id, 'réponse illisible', l); continue; } for (const d of ou) { const r = tape(d, l); if (MAL.test(r)) say(E.id, 'réponse', d, l, '→', r); } } };
/* Mots qui donneraient la cause : un ticket ou un retour décrit ce que l'on voit */
const CAUSE = /masque|route|natif|trunk|boucle|spanning|bail|doublon|en double|ACL|NAT\b|générique|passerelle de R/i;

const vus = {};
for (const id of ID) for (let c = 0; c < NetExos.PANNES[id]; c++) for (const a of c ? [10, 11 + 7 * c] : [10]) {
  ouvre(id, { c, a }); const nm = `version ${c}, a = ${a}`, K = G.length - 1, zero = '0'.repeat(G.length);
  const M = { devs: {}, links: [], pos: {} }, er = NetExos.apply(M, DEF.start); if (er.length) say(id, nm, 'départ', er.join(' | '));
  if (etat() !== zero) say(id, nm, ': validé au départ', etat()); G.forEach((g, i) => dit(nm + ', au départ', i, null));
  for (const t of [DEF.ctx, ...DEF.dem, ...G.map(g => g[0])]) if (/masque (faux|de R)|en double|bail épuisé|route de retour|boucle|trop large|natif différent/i.test(t)) say(id, nm, 'une cause est nommée :', t);
  for (const g of G.slice(0, -1)) for (const [k, x] of [['question', g[4] && g[4].q], ['méthode', g[2]], ['réponse', g[3]]]) if (!x) say(id, nm, k + ' manquante', g[0]);
  for (const k of ['notion', 'piege', 'vrai', 'learn', 'dem', 'plan']) if (!DEF[k] || !DEF[k].length && !DEF[k].p) say(id, 'partie manquante :', k); if (DEF.learn.filter(x => /^Ticket \d : /.test(x)).length !== K) say(id, nm, 'une cause par ticket dans le bilan');
  const depart = JSON.stringify(N), rejoue = () => { N = JSON.parse(depart); S.fixup(N); };
  /* toutes les réponses, dans l'ordre puis à l'envers */
  for (const ordre of [[...Array(K).keys()], [...Array(K).keys()].reverse()]) { rejoue(); ordre.forEach((i, q) => { reponse(G[i][3]); if (q < K - 1) for (let j = 0; j < K; j++) { const t = mot(j); vus[t] = 1; if (CAUSE.test(t.replace(/VLAN \d+ circule sans étiquette/, ''))) say(id, nm, 'le retour nomme une cause :', t); } }); if (etat() !== '1'.repeat(K) + '0') say(id, nm, 'après les réponses', ordre.join(), etat(), G.map((g, i) => mot(i)).join(' / ')); G.forEach((g, i) => dit(nm + ', réparé', i, null)); }
  reponse(G[K][3]); if (etat() !== '1'.repeat(K + 1)) say(id, nm, 'sauvegarde', etat());
  /* une réponse oubliée : son ticket reste ouvert */
  for (let o = 0; o < K; o++) { rejoue(); for (let i = 0; i < K; i++) if (i !== o) reponse(G[i][3]); if (G[o][1](N)) say(id, nm, `le ticket ${o + 1} se ferme sans sa réparation`); }
  { const Q = NetExos.start(E, V), x = NetExos.apply(Q, DEF.sol); if (x.length) say(id, nm, 'solution', x.join(' | ')); const T = N; N = Q; if (etat() !== '1'.repeat(K + 1)) say(id, nm, 'solution', etat()); N = T; }
}

/* --- p-adr : réparations incomplètes, contournements, autres bonnes solutions --- */
const plage = (de, a) => { const c = Object.assign({}, D('SRV1').dhcpC, { first: de }); if (a) c.last = a; else delete c.last; NetExos.setSrv(D('SRV1'), { dhcp: c }); S.surveille(N); }, fixe = (d, ip, m, g) => { Object.assign(D(d), { dhcp: false, ip: S.ip2n(ip), mask: S.ip2n(m || '255.255.255.0'), gw: S.ip2n(g || '192.168.10.254') }); S.surveille(N); }, libere = nom => { D('SRV1').leases = D('SRV1').leases.filter(l => l.pc !== nom); S.surveille(N); };
ouvre('p-adr'); { const p = S.plageDhcp(N, D('SRV1')); if (p.libres !== 0 || p.total !== 6 || p.baux.length !== 6) say('p-adr plage', JSON.stringify(p)); if ((D('PC3').ip >>> 16) !== 0xA9FE) say('PC3 a une adresse'); if (D('PC2').ip !== S.ip2n('192.168.10.193')) say('PC2', S.n2ip(D('PC2').ip)); }
libere('PC-STAGE1'); dit('un bail libéré', 0, /PC3 peut de nouveau recevoir une adresse/); joue('PC3', 'ipconfig /renew'); if (D('PC3').ip !== S.ip2n('192.168.10.189')) say('bail libéré pas repris', S.n2ip(D('PC3').ip)); dit('rien en réserve', 0, /il n'en reste que 0/); est('un bail libéré ne suffit pas', '0000');
ouvre('p-adr'); fixe('PC3', '192.168.10.60'); dit('adresse à la main', 0, /écrite à la main/); est('adresse à la main', '0000');
ouvre('p-adr'); plage('192.168.10.188'); joue('PC3', 'ipconfig /renew'); dit('plage sans fin', 0, null); est('sans dernière adresse', '1000');   // sans fin écrite, le serveur saute les adresses des appareils allumés
ouvre('p-adr'); plage('192.168.10.2', '192.168.10.193'); joue('PC3', 'ipconfig /renew'); dit('plage sur les adresses fixes', 0, /192\.168\.10\.5 et 192\.168\.10\.20, déjà pris/); est('plage sur les adresses fixes', '0000');
ouvre('p-adr'); plage('192.168.10.100', '192.168.10.193'); joue('PC3', 'ipconfig /renew'); est('plage commencée plus bas', '1000');
ouvre('p-adr'); fixe('IMP1', '192.168.10.21'); dit('mauvaise adresse', 1, /IMP1 est maintenant en 192\.168\.10\.21\. Les postes impriment vers 192\.168\.10\.20/); dit('un seul poste sort', 2, /PC2 ouvre le site, mais pas PC1 et PC3/); fixe('IMP1', '192.168.10.20', '255.0.0.0'); dit('mauvais masque', 1, /Relis le reste/); fixe('IMP1', '192.168.10.20'); est('imprimante seule', '0100');
joue('R1', 'conf t;int g0/0;ip address 192.168.10.253 255.255.255.0;end'); dit('passerelle déplacée', 1, /R1 n'a plus l'adresse 192\.168\.10\.254/); est('passerelle déplacée', '0000');
/* L'appareil qui répond, vu du poste ; le message de R1 */
ouvre('p-adr'); joue('PC1', 'ping 192.168.10.254'); { const m = x => S.macOf(x).replace(/\./g, '').replace(/(..)(?=.)/g, '$1-'), t = tape('PC1', 'arp -a'); if (!t.includes(m('IMP1:nic')) || t.includes(m('R1:GigabitEthernet0/0'))) say('arp -a', t); fixe('IMP1', '192.168.10.20'); joue('PC1', 'ping 192.168.10.254'); const u = tape('PC1', 'arp -a'); if (!u.includes(m('R1:GigabitEthernet0/0'))) say('arp -a après réparation', u); }

/* --- p-etage --- */
ouvre('p-etage'); joue('SW1', 'conf t;spanning-tree vlan 10;end'); dit('un seul switch', 0, /PC1 ouvre l'intranet.*SW2 n'a pas encore/); est('un seul switch', '0000');
ouvre('p-etage'); joue('SW1', 'conf t;int g0/2;shutdown;end'); dit('un lien coupé', 0, /plus qu'un lien/); est('un lien coupé', '0000');
ouvre('p-etage'); joue('SW1', 'conf t;spanning-tree vlan 1-4094;end'); joue('SW2', 'conf t;spanning-tree vlan 10;end'); est('tous les VLAN', '1000'); joue('SW1', 'conf t;int f0/23;no switchport trunk allowed vlan;end'); est('trunk ouvert', '1100'); dit('PC4 avance ?', 2, null);
joue('SW3', 'conf t;int g0/1;no switchport trunk native vlan;end'); joue('SW1', 'conf t;int f0/23;no switchport trunk native vlan;end'); est('VLAN natif 1 des deux côtés', '1110');
joue('SW3', 'conf t;int g0/1;switchport trunk native vlan 11;end'); joue('SW1', 'conf t;int f0/23;switchport trunk native vlan 11;end'); dit('VLAN des postes', 2, /des postes s'en servent/); est('VLAN des postes', '1100');
ouvre('p-etage', { c: 1 }); joue('SW1', 'conf t;spanning-tree vlan 10;end'); joue('SW2', 'conf t;spanning-tree vlan 10;end'); joue('SW3', 'conf t;no spanning-tree vlan 11,99;end'); joue('SW1', 'conf t;no spanning-tree vlan 11,99;end'); if (G[0][1](N) || G[2][1](N)) say('spanning-tree arrêté pour ouvrir le lien', etat());

/* --- p-sites --- */
ouvre('p-sites'); dit('rien', 0, null); joue('R1', 'conf t;int g0/0;no ip access-group FILTRE out;end'); dit('filtre retiré, PC2', 0, null); est('filtre retiré', '0100'); joue('R1', 'conf t;access-list 1 permit 192.168.70.0 0.0.0.255;ip route 192.168.30.0 255.255.255.0 10.0.0.2;end'); est('filtre retiré, tout ouvert', '1100'); dit('visiteurs au siège', 2, /il joint aussi le siège/);
joue('R1', 'conf t;int g0/0;ip access-group FILTRE out;exit;no ip access-list extended FILTRE;access-list 150 deny ip 192.168.70.0 0.0.0.255 any;access-list 150 permit ip any any;int g0/0;ip access-group 150 out;end'); est('autre ACL', '1110');
joue('R1', 'conf t;int g0/0;no ip access-group 150 out;end'); joue('R3', 'conf t;access-list 120 deny ip any 192.168.10.0 0.0.0.255;access-list 120 permit ip any any;int g0/2;ip access-group 120 in;end'); est('filtre sur R3', '1110');
joue('R3', 'conf t;int g0/2;no ip access-group 120 in;end'); joue('R2', 'conf t;no ip route 192.168.70.0 255.255.255.0 10.0.0.6;end'); est('visiteurs coupés', '1100');
ouvre('p-sites', { c: 1 }); joue('R1', 'conf t;ip route 192.168.0.0 255.255.0.0 10.0.0.2;end'); if (!G[0][1](N)) say('route plus large refusée', mot(0)); joue('R3', 'conf t;ip route 192.168.10.0 255.255.255.0 10.0.0.5;end'); if (G[1][1](N)) say('caisse sans Internet acceptée'); dit('caisse sans Internet', 1, /mais pas www/);

/* --- p-tout --- */
ouvre('p-tout'); fixe('PC2', '192.168.10.50'); dit('PC2 à la main', 0, /PC2 a une adresse écrite à la main/); est('PC2 à la main', '00000');
ouvre('p-tout', { c: 1 }); joue('R1', 'conf t;no access-list 1;access-list 1 permit 192.168.0.0 0.0.255.255;ip route 192.168.50.0 255.255.255.0 10.0.0.2;end'); joue('SW1', 'conf t;int range g0/1-2;no switchport trunk allowed vlan;end'); est('ACL du NAT réécrite', '01100'); dit('il reste PC2', 3, /PC1, PC3 et PC4 ouvrent le site\. Il reste PC2/);
ouvre('p-tout'); joue('R1', 'conf t;int g0/0.30;no ip access-group SERVEURS out;end'); dit('filtre retiré', 2, /les invités \(192\.168\.66\.0\/24\) aussi/); est('filtre retiré', '00000');
if (!fails) console.log('Labs de pannes combinées : OK,', Object.keys(vus).filter(Boolean).length, 'retours différents');
