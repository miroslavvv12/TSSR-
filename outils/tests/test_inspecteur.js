/* Inspecteur de paquets (5c-inspecteur.js).
   1. Dans chaque lab, au départ, résolu et abîmé : le trajet raconté est celui du ping, sans trou, et chaque table montre la ligne utilisée.
   2. Cas précis : VLAN, NAT, ACL, pare-feu, passerelle absente, boucle, route de retour, port fermé, ARP. */
const I = InspecteurIOS, S = CiscoSim, mal = (...a) => console.log('ÉCHEC', ...a), vrai = (t, v, d) => { if (!v) mal(t, d == null ? '' : d); };
const EXO = id => { const e = NetExos.E.find(e => e.id === id); return CompareIOS.reseau(e, NetExos.vals(e)).N; }, LAB = id => { const L = CiscoLabs.LABS.find(l => l.id === id); return CompareIOS.cisco(L, L.make()).N; };
const cop = N => { const M = JSON.parse(JSON.stringify(N, (k, v) => k === 'pend' ? undefined : v)); S.fixup(M); for (const d of Object.values(M.devs)) d.pend = null; return M; };

/* ---------- 1. Partout ---------- */
const nb = { trajets: 0, echecs: 0, etapes: 0 }, vus = {}, fautes = {}, note = (t, d) => { (fautes[t] = fautes[t] || []).push(d); };
function controle(nom, N, de, ip, o) {
  const p = S.ping(N, de, ip, o), t = I.suit(N, de, ip, o), ou = `${nom} ${de}→${S.n2ip(ip)}${o.dport ? ':' + o.dport : ''}`, E = t.etapes; nb.trajets++; nb.etapes += E.length; if (!t.ok) nb.echecs++;
  if (t.ok !== p.ok || t.r.why !== p.why || t.r.bwhy !== p.bwhy) note('pas le résultat du ping', ou);
  if (!E.length) return note('aucune étape', ou);
  if (E.slice(0, -1).some(e => e.fin)) note('fin avant la fin', ou); if (E[E.length - 1].fin !== (t.ok ? 'ok' : 'ko')) note('dernière étape sans la bonne fin', ou + ' ' + E[E.length - 1].fin);
  if (!t.ok) { if (!t.pourquoi) note('échec sans explication', ou); vus[t.r.aller && t.r.why !== 'svc' ? 'retour ' + t.r.bwhy : t.r.why] = 1; }
  const s = JSON.stringify({ ...t, r: 0 }); if (/undefined|NaN|null\/|\[object/.test(s)) note('texte abîmé', ou + ' ' + /.{60}(undefined|NaN|null\/|\[object).{20}/.exec(s));
  let ttl = null;
  E.forEach((e, k) => {
    vus[e.genre] = 1; const a = E[k - 1];
    if (e.leg && (e.leg[1] !== e.dev || a.dev !== e.leg[0])) note('trou dans le trajet', ou + ' étape ' + k); if (!e.leg && k && a.dev !== e.dev) note('saut sans câble', ou);
    if (e.leg && !N.links.some(l => (l[0] === e.leg[0] && l[2] === e.leg[1]) || (l[2] === e.leg[0] && l[0] === e.leg[1])) && !S.LK(N).some(l => l.includes(e.leg[0]) && l.includes(e.leg[1]))) note('câble inexistant', ou);
    if (!e.titre || !e.decide.length) note('étape vide', ou + ' ' + e.dev);
    if (e.entree && a.sortie && a.sortie.trame && JSON.stringify({ ...e.entree, port: 0 }) !== JSON.stringify({ ...a.sortie.trame, port: 0 })) note('la trame change sur le câble', ou);
    const r = /routeur|parefeu|internet/.test(e.genre) && e.sortie && e.sortie.trame && e.entree; if (r && e.sortie.trame.ttl !== e.entree.ttl - 1) note('TTL faux', ou + ' ' + e.dev); if (e.genre === 'switch' && e.sortie.trame.ttl !== e.entree.ttl) note('un switch change le TTL', ou);
    if (r && !e.entree.serie && !e.sortie.trame.serie && e.entree.ms === e.sortie.trame.ms) note('MAC inchangée après un routeur', ou);
    if (e.genre === 'switch' && (e.entree.ms !== e.sortie.trame.ms || e.entree.md !== e.sortie.trame.md)) note('un switch change une MAC', ou);
    for (const d of e.decide) if (d.table) { const q = d.table; if (q.ix >= q.lignes.length || q.lignes.some(l => l.length !== q.tetes.length)) note('table mal formée', ou + ' ' + q.titre);
      if (q.ix < 0 && !d.ko && !e.fin && !/ARP/.test(q.titre)) note('ligne utilisée absente', ou + ' ' + q.titre);
      if (/adresses MAC/.test(q.titre) && e.genre === 'switch') { const L = S._.sMac(N, N.devs[e.dev]).split('\n').map(l => l.trim().split(/\s+/)).filter(c => c[0] === q.lignes[q.ix][0] && c[1] === e.entree.md); if (L.length && !L.some(c => c[3] === q.lignes[q.ix][2])) note('port différent de show mac address-table', ou + ' ' + e.dev + ' ' + q.lignes[q.ix] + ' ≠ ' + L.map(c => c[3])); } }
  });
}
/* peu : pour les réseaux abîmés, un échantillon suffit */
function partout(nom, N, peu) {
  const D = Object.values(N.devs), A = D.flatMap(d => d.role === 'net' ? [S.ip2n('198.51.100.10')] : d.kind === 'pc' ? d.ip != null ? [d.ip] : [] : Object.values(d.ifs).filter(i => i.ip != null).map(i => i.ip).slice(0, 3)), PC = D.filter(d => d.kind === 'pc' && d.ip != null), src = PC.length ? PC.concat(D.filter(d => d.kind !== 'pc').slice(0, 1)) : D;
  for (const d of src.slice(0, peu ? 2 : 4)) for (const ip of [...A.filter(a => !(d.kind === 'pc' ? d.ip === a : Object.values(d.ifs).some(i => i.ip === a))).slice(0, peu ? 6 : 9), S.ip2n('10.99.99.9')]) for (const o of peu ? [{}] : [{}, { proto: 'tcp', dport: 80 }]) controle(nom, N, d.id, ip, o);
}
for (const L of CiscoLabs.LABS) { partout(L.id + ' départ', L.make()); if (L.tasks.length) partout(L.id + ' résolu', CompareIOS.cisco(L, L.make()).N); }
for (const e of NetExos.E) { const v = NetExos.vals(e); partout(e.id + ' départ', NetExos.start(e, v)); const N = CompareIOS.reseau(e, v).N; partout(e.id + ' résolu', N);
  /* pannes : un appareil abîmé à la fois */
  const D = Object.values(N.devs); for (const d of D.slice(0, 5)) for (const f of [x => { x.off = true; }, x => { if (x.kind === 'pc') x.gw = null; else x.routes = []; }, x => { if (x.kind === 'pc') x.mask = S.pmask(16); else for (const i of Object.values(x.ifs)) if (i.mode === 'trunk') i.native = 77; else if (i.vlan) i.vlan = 66; }]) { const M = cop(N); f(M.devs[d.id]); partout(e.id + ' abîmé ' + d.id, M, true); } }
for (const t in fautes) mal(t, fautes[t].length + ' fois :', [...new Set(fautes[t])].slice(0, 6).join(' ; '));
for (const g of ['depart', 'switch', 'routeur', 'parefeu', 'internet', 'borne', 'destination', 'porteur', 'vpn', 'acl', 'fw', 'l2', 'arp', 'noroute', 'drop', 'svc', 'retour arp', 'retour drop']) vrai('situation jamais rencontrée : ' + g, vus[g]);

/* ---------- 2. Cas précis ---------- */
/* D : { PC1: [ip, /, passerelle], R1: ['router', lignes], SW1: ['switch', lignes] } */
const net = (D, links) => { const N = S.mkNet(Object.entries(D).map(([id, x]) => /^(router|switch)$/.test(x[0]) ? S.newDev(x[0], id, x[2]) : S.newPC(id, x[0], S.n2ip(S.pmask(x[1])), x[2])), links); for (const [id, x] of Object.entries(D)) if (/^(router|switch)$/.test(x[0])) for (const l of ['enable', 'configure terminal', ...x[1], 'end']) S.exec(N, id, l); return N; };
const noms = t => t.etapes.map(e => (e.sens === 'retour' ? '<' : '') + e.dev).join(' '), et = (t, dev, sens = 'aller') => t.etapes.find(e => e.dev === dev && e.sens === sens), chg = (e, q) => (e.change.find(c => c[0] === q) || []).slice(1).join(' > ');
const dec = (e, re) => e.decide.find(d => re.test(d.t)), ligne = d => d && d.table && d.table.ix >= 0 ? d.table.lignes[d.table.ix].join(' ') : '';
const A = S.ip2n, dbl = (N, id) => { const L = S._.sMac(N, N.devs[id]).split('\n').slice(5).map(l => l.trim().split(/\s+/)); return L.filter((c, i) => L.some((x, j) => j !== i && x[0] === c[0] && x[1] === c[1])).map(c => c.join(' ')); };
const IF = (n, ip, m, plus = []) => ['interface ' + n, `ip address ${ip} ${m}`, ...plus, 'no shutdown'], M24 = '255.255.255.0', M30 = '255.255.255.252';

{ /* deux routeurs, série, ARP connue ou non */
  const D = { PC1: ['192.168.1.10', 24, '192.168.1.1'], PC2: ['192.168.2.10', 24, '192.168.2.1'], R1: ['router', [...IF('g0/0', '192.168.1.1', M24), ...IF('s0/0/0', '10.0.0.1', M30, ['clock rate 64000']), 'ip route 192.168.2.0 255.255.255.0 10.0.0.2']], R2: ['router', [...IF('g0/0', '192.168.2.1', M24), ...IF('s0/0/0', '10.0.0.2', M30), 'ip route 192.168.1.0 255.255.255.0 10.0.0.1']] };
  const Lk = [['PC1', 'nic', 'R1', 'g0/0'], ['R1', 's0/0/0', 'R2', 's0/0/0'], ['PC2', 'nic', 'R2', 'g0/0']]; let N = net(D, Lk), t = I.suit(N, 'PC1', A('192.168.2.10'));
  vrai('deux routeurs : trajet', t.ok && noms(t) === 'PC1 R1 R2 PC2 <PC2 <R2 <R1 <PC1', noms(t)); vrai('TTL 128, 127, 126', t.etapes[0].sortie.trame.ttl === 128 && et(t, 'R2').sortie.trame.ttl === 126);
  vrai('série : aucune adresse MAC', et(t, 'R1').sortie.trame.ms === null && /aucune/.test(chg(et(t, 'R1'), 'Adresses MAC')) && /^aucune/.test(chg(et(t, 'R2'), 'Adresses MAC')) && !dec(et(t, 'R1'), /ARP/));
  vrai('R1 lit la route statique', /^S 192.168.2.0\/24 10.0.0.2/.test(ligne(dec(et(t, 'R1'), /Prochain routeur/))), ligne(et(t, 'R1').decide[0]));
  vrai('ARP inconnue, puis connue au retour', dec(t.etapes[0], /ne connaît pas/) && dec(et(t, 'R2'), /ne connaît pas/) && dec(et(t, 'PC2', 'retour'), /connaît déjà/));
  vrai('suivre un paquet ne remplit aucune table', !Object.keys(N.devs.PC1.arp || {}).length && !N.devs.R1.arpc);
  S.exec(N, 'PC1', 'ping 192.168.2.10'); t = I.suit(N, 'PC1', A('192.168.2.10')); vrai('après un vrai ping, ARP connue', dec(t.etapes[0], /connaît déjà/));
  t = I.suit(N, 'R1', A('192.168.2.10')); vrai('paquet d\'un routeur : TTL 255', t.ok && t.etapes[0].sortie.trame.ttl === 255 && t.etapes[0].change.some(c => c[0] === 'TTL' && c[2] === '255'));
  /* route de retour absente */
  N = net({ ...D, R2: ['router', D.R2[1].slice(0, -1)] }, Lk); t = I.suit(N, 'PC1', A('192.168.2.10')); const f = t.etapes[t.etapes.length - 1];
  vrai('retour sans route : R2 jette au retour', !t.ok && f.dev === 'R2' && f.sens === 'retour' && f.fin === 'ko' && /Aucune ligne/.test(f.decide[0].t) && f.decide[0].table.ix === -1 && /réponse ne revient pas/.test(t.pourquoi), t.pourquoi);
  /* boucle : chacun a sa route par défaut vers l'autre */
  N = net({ ...D, R1: ['router', [...D.R1[1].slice(0, -1), 'ip route 0.0.0.0 0.0.0.0 10.0.0.2']], R2: ['router', [...D.R2[1].slice(0, -1), 'ip route 0.0.0.0 0.0.0.0 10.0.0.1']] }, Lk); t = I.suit(N, 'PC1', A('172.20.0.1')); const b = t.etapes[t.etapes.length - 1];
  vrai('boucle : arrêt au deuxième passage', !t.ok && b.fin === 'ko' && noms(t) === 'PC1 R1 R2 R1 R2' && /déjà passé/.test(b.decide[0].t) && dec(b, /TTL/) && /tourne en rond/.test(t.pourquoi), noms(t) + ' ' + t.pourquoi);
  /* passerelle absente, puis fausse */
  N = net({ ...D, PC1: ['192.168.1.10', 24, null] }, Lk); t = I.suit(N, 'PC1', A('192.168.2.10')); vrai('sans passerelle', noms(t) === 'PC1' && t.etapes[0].fin === 'ko' && ligne(t.etapes[0].decide[0]) === 'Passerelle aucune', ligne(t.etapes[0].decide[0]));
  N = net({ ...D, PC1: ['192.168.1.10', 24, '192.168.1.9'] }, Lk); t = I.suit(N, 'PC1', A('192.168.2.10')); vrai('passerelle fausse : la demande ARP arrive à R1, qui ne répond pas', noms(t) === 'PC1' && t.etapes[0].vus.join() === 'R1' && dec(t.etapes[0], /Personne ne répond/) && /aucun appareil n'a cette adresse/.test(t.pourquoi), t.pourquoi);
  /* masque faux : PC1 croit que PC2 est dans son réseau */
  N = net({ ...D, PC1: ['192.168.1.10', 16, '192.168.1.1'] }, Lk); t = I.suit(N, 'PC1', A('192.168.2.10')); vrai('masque faux : envoi direct, donc pas de réponse', noms(t) === 'PC1' && /masque \/16.*aussi : il l'envoie directement/.test(t.etapes[0].decide[0].t));
  /* ACL : la ligne qui décide, puis la ligne cachée */
  const acl = L => { const M = net({ ...D, R1: ['router', [...D.R1[1], ...L, 'interface g0/0', 'ip access-group 110 in']] }, Lk); return I.suit(M, 'PC1', A('192.168.2.10'), { proto: 'tcp', dport: 80 }); };
  t = acl(['access-list 110 remark essai', 'access-list 110 permit icmp any any', 'access-list 110 deny tcp any any eq 80', 'access-list 110 permit ip any any']); vrai('ACL : ligne 20', et(t, 'R1').fin === 'ko' && /^20 deny tcp/.test(ligne(et(t, 'R1').decide[0])), ligne(et(t, 'R1').decide[0]));
  t = acl(['access-list 110 permit icmp any any']); vrai('ACL : ligne cachée', /cachée/.test(ligne(et(t, 'R1').decide[0])) && et(t, 'R1').decide[0].table.lignes.length === 2);
  t = acl([]); vrai('ACL posée mais absente : tout passe', dec(et(t, 'R1'), /n'existe pas : tout passe/) && et(t, 'PC2').fin === 'ko' && /port 80/.test(et(t, 'PC2').decide[1].t) && t.r.why === 'svc');
}
{ /* VLAN : trunk, VLAN natif, VLAN différents, natif différent */
  const sw = (a, b, nat) => ['switch', ['vlan 10', 'vlan 20', 'vlan 99', `interface ${a}`, 'switchport mode access', `switchport access vlan ${b}`, 'interface g0/1', 'switchport mode trunk', `switchport trunk native vlan ${nat}`]];
  const mk = (v1, v2, n1, n2) => net({ PC1: ['10.0.0.1', 24, null], PC2: ['10.0.0.2', 24, null], SW1: sw('f0/1', v1, n1), SW2: sw('f0/1', v2, n2) }, [['PC1', 'nic', 'SW1', 'f0/1'], ['SW1', 'g0/1', 'SW2', 'g0/1'], ['PC2', 'nic', 'SW2', 'f0/1']]);
  let t = I.suit(mk(10, 10, 99, 99), 'PC1', A('10.0.0.2')); vrai('trunk : étiquette ajoutée puis retirée', t.ok && chg(et(t, 'SW1'), 'Étiquette 802.1Q') === 'aucune > VLAN 10' && chg(et(t, 'SW2'), 'Étiquette 802.1Q') === 'VLAN 10 > aucune', JSON.stringify(et(t, 'SW1').change));
  t = I.suit(mk(99, 99, 99, 99), 'PC1', A('10.0.0.2')); vrai('VLAN natif : pas d\'étiquette', t.ok && !et(t, 'SW1').change.length && /VLAN natif/.test(et(t, 'SW1').decide[1].t) && /VLAN natif du trunk/.test(et(t, 'SW2').lit[1][1]));
  t = I.suit(mk(10, 20, 99, 99), 'PC1', A('10.0.0.2')); vrai('VLAN différents : la demande s\'arrête aux switchs', !t.ok && t.etapes[0].vus.join() === 'SW1,SW2' && /même réseau de niveau 2/.test(t.pourquoi), t.etapes[0].vus + ' ' + t.pourquoi);
  let M = mk(10, 20, 10, 20); t = I.suit(M, 'PC1', A('10.0.0.2')); vrai('VLAN natif différent : les deux VLAN sont bloqués sur le lien', !t.ok && t.etapes[0].vus.join() === 'SW1', noms(t));
  for (const s of ['SW1', 'SW2']) M.devs[s].stp.no = [10, 20]; t = I.suit(M, 'PC1', A('10.0.0.2')); vrai('sans spanning-tree : la trame change de VLAN', t.ok && et(t, 'SW1').lit[1][1].startsWith('10') && et(t, 'SW2').lit[1][1].startsWith('20'), noms(t));
}
{ /* trois switchs en triangle : le port bloqué ne transporte rien */
  const id = ['SW1', 'SW2', 'SW3'], N = net({ PC1: ['10.0.0.1', 24, null], PC2: ['10.0.0.2', 24, null], PC3: ['10.0.0.3', 24, null], ...Object.fromEntries(id.map((s, k) => [s, ['switch', k === 2 ? ['spanning-tree vlan 1 priority 4096'] : []]])) }, [['SW1', 'g0/1', 'SW2', 'g0/1'], ['SW2', 'g0/2', 'SW3', 'g0/2'], ['SW1', 'g0/2', 'SW3', 'g0/1'], ...id.map((s, k) => ['PC' + (k + 1), 'nic', s, 'f0/1'])]);
  const t = I.suit(N, 'PC1', A('10.0.0.2')); vrai('triangle : on passe par la racine SW3', t.ok && noms(t) === 'PC1 SW1 SW3 SW2 PC2 <PC2 <SW2 <SW3 <SW1 <PC1', noms(t));
  for (const s of id) vrai('show mac address-table : une adresse, un seul port (' + s + ')', !dbl(N, s).length, dbl(N, s).join(' ; '));
}
{ /* HSRP : adresse MAC virtuelle */
  const g = (n, p) => ['router', [...IF('g0/0', `192.168.1.${n}`, M24, ['standby 1 ip 192.168.1.254', `standby 1 priority ${p}`, 'standby 1 preempt']), ...IF('g0/1', `10.0.0.${n}`, M24)]], N = net({ PC1: ['192.168.1.10', 24, '192.168.1.254'], PC2: ['10.0.0.10', 24, '10.0.0.2'], R1: g(1, 90), R2: g(2, 150), SW1: ['switch', []], SW2: ['switch', []] }, [['PC1', 'nic', 'SW1', 'f0/1'], ['R1', 'g0/0', 'SW1', 'g0/1'], ['R2', 'g0/0', 'SW1', 'g0/2'], ['R1', 'g0/1', 'SW2', 'g0/1'], ['R2', 'g0/1', 'SW2', 'g0/2'], ['PC2', 'nic', 'SW2', 'f0/1']]), t = I.suit(N, 'PC1', A('10.0.0.10'));
  vrai('HSRP : l\'adresse MAC virtuelle mène au routeur actif', t.ok && noms(t).startsWith('PC1 SW1 R2 SW2 PC2') && t.etapes[0].sortie.trame.md === '0000.0c07.ac01' && /virtuelle/.test(et(t, 'R2').lit[0][1]) && /MAC virtuelle/.test(t.etapes[0].decide[1].t), noms(t) + JSON.stringify(t.etapes[0].sortie)); }
{ /* NAT : adresse changée à l'aller, remise au retour ; sans NAT, la réponse se perd */
  const N = LAB('nat'), t = I.suit(N, 'PC1', A('198.51.100.10')); vrai('NAT', t.ok && chg(et(t, 'R1'), 'IP source') === '192.168.1.10 > 203.0.113.2' && chg(et(t, 'R1', 'retour'), 'IP destination') === '203.0.113.2 > 192.168.1.10');
  const w = I.suit(N, 'PC1', A('198.51.100.10'), { proto: 'tcp', dport: 80 }); vrai('NAT : les ports sont montrés en TCP', /:49152/.test(et(w, 'R1').entree.src) && /:80$/.test(et(w, 'R1').entree.dst), et(w, 'R1').entree.src);
  const M = cop(N); M.devs.R1.nat.dyn = []; M.devs.R1.nat.statics = []; const s = I.suit(M, 'PC1', A('198.51.100.10')); vrai('sans règle de NAT, c\'est dit', !s.ok && dec(et(s, 'R1'), /aucune règle de NAT/) && s.etapes[s.etapes.length - 1].sens === 'retour', s.pourquoi); }
/* une sous-interface a l'adresse MAC de son interface, partout */
{ const N = LAB('ros'); vrai('arp -a du PC et table du switch d\'accord', S._.sMac(N, N.devs.SW1).includes(Object.values(N.devs.PC1.arp)[0]), JSON.stringify(N.devs.PC1.arp)); }
{ /* Sécurité des switchs : usurpation, message ARP jeté, trame refusée */
  const E = NetExos.E.find(e => e.id === 'l-dai'), N = NetExos.start(E, NetExos.vals(E)), gw = S.ip2n('192.168.10.254'); let t = I.suit(N, 'PC1', gw); const m = t.etapes.find(e => e.dev === 'PC3');
  vrai('usurpation : PC1 croit PC3', t.ok && t.etapes[0].decide.some(d => /R1 répond, mais PC3 répond aussi/.test(d.t)), JSON.stringify(t.etapes[0].decide)); vrai('usurpation : PC3 intercepte', m && /intercepte/.test(m.titre) && m.decide.some(d => /croire|répondu à la place/.test(d.t)), JSON.stringify(m));
  for (const c of ['enable', 'conf t', 'ip arp inspection vlan 10', 'end']) S.exec(N, 'SW1', c); t = I.suit(N, 'PC1', gw); const f = t.etapes[t.etapes.length - 1]; vrai('question ARP jetée', !t.ok && f.titre === 'SW1 jette le message ARP' && /SW1 \(port Fa0\/1\) jette la question ARP de PC1/.test(t.pourquoi) && /ip dhcp snooping binding/.test(t.pourquoi), f.titre + ' ' + t.pourquoi);
  const P = NetExos.E.find(e => e.id === 'l-psec'), Q = NetExos.start(P, NetExos.vals(P)); for (const c of ['enable', 'conf t', 'int f0/1', 'switchport port-security violation restrict', 'switchport port-security mac-address 0000.0000.0009', 'switchport port-security', 'end']) S.exec(Q, 'SW1', c); t = I.suit(Q, 'PC1', S.ip2n('192.168.10.5')); vrai('port-security : trame jetée', !t.ok && /sécurité des ports n'autorise pas/.test(t.pourquoi), t.pourquoi); }
console.log(JSON.stringify(nb), Object.keys(vus).join(' '));
