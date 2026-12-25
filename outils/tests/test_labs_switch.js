/* Labs « sécurité des switchs » (7-securite-des-switchs.js) : rien de validé au départ, la réponse affichée valide tout, les autres bonnes solutions aussi,
   et chaque erreur classique donne le bon retour sans valider l'objectif. */
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
const S = CiscoSim, ID = ['l-snoop', 'l-dai', 'l-bpdu', 'l-psec'];
let N, G, E, V; const D = i => N.devs[i];
const ouvre = (id, v) => { E = NetExos.E.find(e => e.id === id); V = v || NetExos.vals(E); N = NetExos.start(E, V); G = E.f(V).goals; };
const joue = (d, L) => { if (N.devs[d].kind !== 'pc') D(d).mode = 'priv'; for (const c of L.split(';')) { const o = String(S.exec(N, d, c.trim()).out || ''); if (/^\s*% (Inv|Inc|Amb)|\^$|Simulateur/m.test(o)) say(E.id, d, c, '→', o); } if (N.devs[d].kind !== 'pc') D(d).mode = 'priv'; };
const etat = () => G.map(g => { try { return g[1](N) ? '1' : '0'; } catch (e) { return 'E' + e.message; } }).join('');
const est = (nom, veut) => { const e = etat(); if (e.length !== veut.length || [...veut].some((c, i) => c !== '.' && c !== e[i])) say(E.id, nom, ': objectifs', e, 'au lieu de', veut); };
const dit = (nom, i, re) => { const t = (G[i][4] || {}).d ? G[i][4].d(N) : ''; if (re ? !re.test(t) : t) say(E.id, nom, ': retour', i + 1, '→', t || '(rien)'); };
const lien = (...l) => { N.links.push(l); S.surveille(N); }, ote = (a, b) => { N.links = N.links.filter(l => !(l[0] === a && l[2] === b) && !(l[0] === b && l[2] === a)); S.surveille(N); };
/* La réponse affichée, objectif par objectif, tapée telle quelle. Les gestes sur le plan sont faits à la main. */
const reponse = (g, plan) => { let ou = (g[0].match(/\b[A-Z]+\d\b/g) || []).filter(x => N.devs[x]); for (const l of g[3].split('\n')) { const m = /^\(([^)]*)\)\s*(.*)$/.exec(l), c = m ? m[2] : l; if (m) { if (/sur le plan/.test(m[1])) { plan(); continue; } ou = m[1].match(/[A-Z]+\d+/g); } if (c) for (const d of ou) { if (c === 'configure terminal') D(d).mode = 'priv'; const o = String(S.exec(N, d, c).out || ''); if (/^\s*% (Inv|Inc|Amb)|Simulateur/m.test(o)) say(E.id, 'réponse', d, c, '→', o); if (/^copy run/.test(c)) S.exec(N, d, ''); if (/^(show|copy)/.test(c)) continue; } else if (m) for (const d of ou) if (N.devs[d].kind !== 'pc') D(d).mode = 'priv'; } for (const d of Object.values(N.devs)) if (d.kind !== 'pc') { d.mode = 'priv'; d.cur = null; } };

for (const id of ID) for (let k = 0; k < 6; k++) {
  const e = NetExos.E.find(x => x.id === id); ouvre(id, NetExos.vals(e, k > 0)); const nom = k ? 'variante ' + JSON.stringify(V) : 'version guidée', DEF = E.f(V);
  if (etat() !== '0'.repeat(G.length)) say(id, nom, ': validé au départ', etat()); dit(nom + ', au départ', 0, null);
  for (const g of G.slice(0, -1)) if (!g[4] || !g[4].q) say(id, 'objectif sans question :', g[0]);
  for (const c of ['notion', 'piege', 'vrai', 'learn', 'dem', 'plan']) if (!DEF[c] || !DEF[c].length && !DEF[c].p) say(id, 'partie manquante :', c);
  let pas = 0;
  G.forEach((g, i) => { reponse(g, () => { pas++; if (id === 'l-bpdu') { ote('SW9', 'SW2'); ote('PC3', 'SW9'); lien('PC3', 'nic', 'SW2', 'FastEthernet0/' + V.k); } else if (pas === 1) { ote('PC1', 'SW1'); lien('PC3', 'nic', 'SW1', 'FastEthernet0/' + V.k); } else { ote('PC3', 'SW1'); lien('PC1', 'nic', 'SW1', 'FastEthernet0/' + V.k); } });
    if (!g[1](N)) say(id, nom, ': la réponse ne valide pas l\'objectif', i + 1, g[0], g[4] && g[4].d ? '→ ' + g[4].d(N) : ''); });
  if (etat() !== '1'.repeat(G.length)) say(id, nom, ': à la fin', etat());
}

/* --- DHCP snooping : erreurs et autres solutions --- */
const base1 = 'conf t;ip dhcp snooping;ip dhcp snooping vlan 10;int g0/1;ip dhcp snooping trust;end', base2 = 'conf t;ip dhcp snooping;ip dhcp snooping vlan 10;int f0/1;ip dhcp snooping trust;end';
ouvre('l-snoop'); joue('SW1', 'conf t;ip dhcp snooping vlan 10;end'); est('VLAN sans la commande globale', '.0000..'); dit('VLAN seul', 1, /deux commandes/);
ouvre('l-snoop'); joue('SW1', 'conf t;ip dhcp snooping;end'); est('globale seule', '.0000..'); dit('globale seule', 1, /aucun VLAN/); joue('SW1', 'conf t;ip dhcp snooping vlan 1;end'); dit('mauvais VLAN', 1, /dans un autre/);
ouvre('l-snoop'); joue('SW1', 'conf t;ip dhcp snooping;ip dhcp snooping vlan 10;end'); dit('avant de réessayer', 2, null); joue('PC1', 'ipconfig /release;ipconfig /renew'); dit('aucun port sûr', 2, /même celles de SRV1/); joue('SW1', 'conf t;int range f0/1-24,g0/1;ip dhcp snooping trust;end'); est('tout sûr', '.1000..'); dit('tout sûr', 2, /Fa0\/1.*Fa0\/24|Fa0\/24/);
ouvre('l-snoop'); joue('SW1', base1); joue('SW2', base2); est('option 82', '.1100..'); dit('option 82', 3, /option 82/);
for (const c of ['conf t;ip dhcp snooping information option allow-untrusted;end', 'conf t;int g0/1;ip dhcp snooping trust;end']) { ouvre('l-snoop'); joue('SW1', base1); joue('SW2', base2); joue('SW2', c); joue('PC1', 'ipconfig /renew'); joue('PC2', 'ipconfig /renew'); est('autre réponse à l\'option 82', '.1111..'); }
ouvre('l-snoop'); joue('SW1', base1 + ';conf t;no ip dhcp snooping information option;end'); joue('SW2', 'conf t;ip dhcp snooping;ip dhcp snooping vlan 10;end'); dit('port de SRV1 oublié', 3, /réponses de SRV1/); joue('SW2', base2); joue('SW2', 'conf t;int f0/9;ip dhcp snooping trust;end'); dit('port sûr de trop sur SW2', 3, /Fa0\/9/);
ouvre('l-snoop'); joue('SW1', base1 + ';conf t;no ip dhcp snooping information option;end'); joue('SW2', base2); dit('pas de renouvellement', 4, /PC1 et PC2 : l'adresse vient encore de la box/); ote('SRV9', 'SW1'); joue('PC1', 'ipconfig /renew'); joue('PC2', 'ipconfig /renew'); est('box débranchée', '.1110..'); dit('box débranchée', 4, /débranchée ou éteinte/);

/* --- Inspection ARP --- */
const sn = 'conf t;ip dhcp snooping;ip dhcp snooping vlan 10;int f0/24;ip dhcp snooping trust;end', da = 'conf t;int range g0/1,f0/24;ip arp inspection trust;exit;ip arp inspection vlan 10;end', renew = () => ['PC1', 'PC2', 'PC3'].forEach(p => joue(p, 'ipconfig /release;ipconfig /renew'));
ouvre('l-dai'); joue('SW1', sn); est('table vide', '..0000.'); dit('table vide', 2, /pas encore dans la table/); joue('SW1', 'conf t;ip arp inspection vlan 10;end'); dit('inspection avec une table vide', 3, /question ARP de PC1/);
renew(); est('table remplie', '..10...'); dit('port de R1 oublié', 3, /R1 est réglée à la main/); joue('SW1', da); est('inspection bonne', '..1100.'); dit('imprimante coupée', 4, /IMP1 est réglée à la main/);
joue('SW1', 'conf t;int f0/9;ip arp inspection trust;end'); est('prise de l\'imprimante sûre', '..100..'); dit('prise sûre', 4, /débrancher l'imprimante/);
ouvre('l-dai'); joue('SW1', sn); renew(); joue('SW1', da + ';conf t;arp access-list TOUT;permit ip any mac any;exit;ip arp inspection filter TOUT vlan 10;end'); est('liste trop large', '..10...'); dit('liste trop large', 3, /permit ip any mac any/);
ouvre('l-dai'); joue('SW1', sn); renew(); joue('SW1', da + ';conf t;arp access-list F;permit ip host 192.168.10.40 mac any;end'); dit('liste pas appliquée', 4, /appliquée à aucun VLAN/); joue('SW1', 'conf t;ip arp inspection filter F vlan 10;end'); est('liste avec mac any', '..111..');
ouvre('l-dai'); joue('SW1', sn); renew(); joue('SW1', `conf t;ip arp inspection vlan 10;arp access-list F;permit ip host 192.168.10.40 mac host ${D('IMP1').mac};permit ip host 192.168.10.254 mac host ${S.macOf('R1:GigabitEthernet0/0')};permit ip host 192.168.10.5 mac host ${D('SRV1').mac};exit;ip arp inspection filter F vlan 10;end`); est('sans aucun port sûr, tout dans la liste', '..111..');
ouvre('l-dai'); joue('SW1', sn); renew(); joue('SW1', da + ';conf t;int f0/3;ip arp inspection trust;end'); est('prise du menteur sûre', '..100..'); dit('prise du menteur sûre', 3, /Fa0\/3 est sûr/);

/* --- BPDU guard --- */
ouvre('l-bpdu'); { const o = S.exec(N, 'SW2', 'show spanning-tree vlan 10'); joue('SW2', 'show spanning-tree vlan 10'); if (S.stpV(N, 10).R.SW2.root !== 'SW9') say('l-bpdu : SW9 devrait être la racine', S.stpV(N, 10).R.SW2.root); }
joue('SW2', 'conf t;spanning-tree portfast bpduguard default;end'); est('défaut sans PortFast', '.0000..'); dit('défaut sans PortFast', 2, /n'agit que sur les prises en PortFast/); joue('SW2', 'conf t;spanning-tree portfast default;end'); est('réglages par défaut', '.110...'); if (S.stpV(N, 10).R.SW2.root !== 'SW1') say('l-bpdu : SW1 devrait redevenir la racine');
joue('SW2', 'conf t;int f0/5;shutdown;no shutdown;end'); dit('rallumée trop tôt', 4, /coupée de nouveau/); ote('SW9', 'SW2'); ote('PC3', 'SW9'); lien('PC3', 'nic', 'SW2', 'FastEthernet0/5'); dit('cause enlevée', 4, /ne la rallume pas tout seul/); joue('SW2', 'conf t;int f0/5;shutdown;end'); dit('éteinte', 4, /reste à la rallumer/); joue('SW2', 'conf t;int f0/5;no shutdown;end'); est('réparée', '.11.1..');
joue('SW2', 'conf t;int range f0/3-4,f0/6-10;shutdown;end'); dit('prises libres en partie', 5, /Il reste 15 prises libres allumées, dont Fa0\/11/); joue('SW2', 'conf t;int range f0/1-24,g0/2;shutdown;end'); dit('tout éteint', 5, /Fa0\/1, Fa0\/2 et Fa0\/5 est éteinte/);
ouvre('l-bpdu'); joue('SW2', 'conf t;int range f0/1-24,g0/1;spanning-tree portfast;spanning-tree bpduguard enable;end'); est('garde sur le lien vers SW1', '..0....'); dit('garde sur le lien vers SW1', 2, /normal entre deux switchs/);
ouvre('l-bpdu'); joue('SW2', 'conf t;int f0/1;spanning-tree portfast;end'); dit('une seule prise', 1, /manque la prise Fa0\/2/); joue('SW2', 'conf t;int range f0/1-2;spanning-tree portfast;spanning-tree bpduguard enable;end'); est('prise du bureau oubliée', '.10....'); dit('prise du bureau oubliée', 2, /Fa0\/5 : pas encore protégée/);
ouvre('l-bpdu'); joue('SW2', 'conf t;int range f0/1-24;spanning-tree portfast;spanning-tree bpduguard enable;end;conf t;errdisable recovery cause bpduguard;errdisable recovery interval 30;end'); ote('SW9', 'SW2'); ote('PC3', 'SW9'); lien('PC3', 'nic', 'SW2', 'FastEthernet0/5'); D('SW2').sec.err['FastEthernet0/5'].t -= 31000; S.surveille(N); est('reprise automatique', '.11.1..');

/* --- Sécurité des ports --- */
ouvre('l-psec'); joue('SW1', 'conf t;int f0/1;switchport port-security maximum 1;switchport port-security mac-address sticky;end'); est('sans l\'interrupteur', '0.....'); dit('sans l\'interrupteur', 0, /toute seule/); joue('SW1', 'conf t;int f0/1;switchport port-security;end'); est('sticky', '1.....');
ouvre('l-psec'); joue('SW1', 'conf t;int range f0/1-2;switchport port-security;end'); est('sans sticky', '00....'); dit('sans sticky', 0, /seulement en mémoire/); joue('SW1', `conf t;int f0/1;switchport port-security mac-address ${D('PC1').mac};int f0/2;switchport port-security mac-address ${D('PC2').mac};switchport port-security violation protect;end`); est('adresse écrite à la main', '10....'); dit('protect', 1, /personne ne le saura/);
ote('PC1', 'SW1'); lien('PC3', 'nic', 'SW1', 'FastEthernet0/7'); dit('mauvaise prise', 2, /Fa0\/7, une prise sans protection/); ote('PC3', 'SW1'); lien('PC3', 'nic', 'SW1', 'FastEthernet0/1'); est('violation', '1.1...'); ote('PC3', 'SW1'); lien('PC1', 'nic', 'SW1', 'FastEthernet0/1'); est('pas rallumée', '1.10..'); dit('pas rallumée', 3, /Secure-shutdown/);
ouvre('l-psec'); ote('PC1', 'SW1'); lien('PC3', 'nic', 'SW1', 'FastEthernet0/1'); joue('SW1', 'conf t;int f0/1;switchport port-security;switchport port-security mac-address sticky;end'); est('mauvaise machine retenue', '0.....'); dit('mauvaise machine retenue', 0, /celle de PC3/);
/* « restrict » : le portable sur la prise de PC2 est bloqué, la prise reste allumée */
ouvre('l-psec'); joue('SW1', 'conf t;int f0/2;switchport port-security;switchport port-security violation restrict;switchport port-security mac-address sticky;end'); ote('PC2', 'SW1'); lien('PC3', 'nic', 'SW1', 'FastEthernet0/2'); if (S.ping(N, 'PC3', '192.168.10.5').ok || S.ifStatus(N, 'SW1', 'FastEthernet0/2')[1] !== 'up') say('l-psec : restrict'); est('restrict', '.1....');
console.log(fails ? fails + ' échec(s)' : 'Labs de sécurité des switchs : tout est bon'); if (fails) process.exit(1);
