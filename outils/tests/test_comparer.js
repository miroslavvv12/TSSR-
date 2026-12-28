/* Comparer une vraie configuration à l'objectif d'un lab (7a et 7b).
   1. Le modèle de chaque lab ne donne aucun écart. 2. Chaque erreur classique est trouvée et expliquée.
   3. Chaque réglage abîmé (retiré, ou valeur changée) qui empêche un objectif est signalé, et les commandes proposées suffisent à réparer.
   4. Les solutions équivalentes et les vraies formes de texte sont acceptées. */
const X = CompareIOS, S = CiscoSim, mal = (...a) => console.log('ÉCHEC', ...a), vrai = (t, v, d) => { if (!v) mal(t, d == null ? '' : d); };
const LAB = id => { const L = CiscoLabs.LABS.find(l => l.id === id); return X.cisco(L, L.make()); }, EXO = id => { const e = NetExos.E.find(e => e.id === id); return X.reseau(e, NetExos.vals(e)); };
const run = (R, id) => S._.runCfg(R.N, Object.assign({}, R.N.devs[id], { pwenc: false })), dit = r => r.ko ? r.ko.map(e => e.t).join(' | ') || 'aucun écart' : JSON.stringify(r);
/* Suite longue : moteurs.py la joue en trois parties, en même temps ; ensemble, elles essaient tous les labs. Les points 2 et 4 sont dans la première. */
const PART = typeof PARTIE === 'undefined' ? 0 : PARTIE, part = PART ? 3.6 : 1;
const TOUS = [...CiscoLabs.LABS.filter(l => l.tasks.length).map(l => ['cisco:' + l.id, () => X.cisco(l, l.make())]), ...NetExos.E.map(e => ['net:' + e.id, () => X.reseau(e, NetExos.vals(e))])].filter((x, i) => !PART || i % 3 === PART - 1).map(([n, f]) => [n, f()]);

/* ---------- 1. Le modèle ---------- */
let nM = 0; for (const [nom, R] of TOUS) for (const a of R.appareils) { nM++; { const m = R.N.devs[a.id], z = X.evalue(R, X.installe(R, a.id, X.compose(X.elements(R.N, m), m)).N); if (z.some((x, i) => R.base[i] && !x)) mal(nom, a.id, 'le modèle recomposé ne tient plus ses objectifs', z.map(Number).join('')); } const r = X.compare(R, a.id, S._.runCfg(R.N, R.N.devs[a.id])); if (!r.ko || r.ko.length || r.plan.length || r.buts.some(b => !b.ok) || r.non.some(x => x.genre === 'refus')) mal(nom, a.id, 'le modèle a des écarts :', dit(r), JSON.stringify(r.non)); }
vrai('assez d\'appareils comparés', nM > 120 / part, nM);

/* ---------- 2. Erreurs classiques : [lab, appareil, texte cherché, remplacé par, titre attendu, mot de l'explication] ---------- */
const CAS = [
  ['ros', 'R1', /( ip address 192.168.10.\d+) 255.255.255.0/, '$1 255.255.0.0', /masque faux, \/16 au lieu de \/24/, /voisines directes/],
  ['ospf', 'R1', /( ip address 10.0.0.)1/, '$12', /10.0.0.2 est déjà l'adresse de R2/, /même adresse/],
  ['ospf', 'R1', /( ip address 192.168.1.254[^\n]*)/, '$1\n shutdown', /G0\/0.*éteint/, /./],
  ['ospf', 'R1', /passive-interface GigabitEthernet0\/0/, 'passive-interface GigabitEthernet0/1', /G0\/1 : interface passive en trop/, /voisins/],
  ['ospf', 'R2', /(network 10.0.0.4 0.0.0.3 area) 0/, '$1 1', /zone 1 au lieu de 0/, /même zone/],
  ['static', 'R1', /ip route 192.168.2.0 [^\n]*\n/, '', /Route vers 192.168.2.0\/24 absente/, /retour/],
  ['static', 'R1', /(ip route 192.168.2.0 255.255.255.0) 10.0.0.2/, '$1 10.0.0.9', /10.0.0.9 au lieu de 10.0.0.2/, /Personne n'a l'adresse/],
  ['vlan', 'SW1', /switchport access vlan 10/, 'switchport access vlan 20', /VLAN 20 au lieu du VLAN 10/, /./],
  ['trunk', 'SW1', /switchport trunk native vlan 99/, 'switchport trunk native vlan 1', /VLAN natif 1 au lieu de 99/, /des deux côtés/],
  ['trunk', 'SW1', /(switchport trunk allowed vlan 10),20/, '$1', /VLAN autorisés 10,99, attendu 10,20,99/, /remplace toute la liste/],
  ['ros', 'R1', /encapsulation dot1Q 10/, 'encapsulation dot1Q 30', /VLAN 30 au lieu de 10/, /numéro de VLAN/],
  ['acl', 'R1', /access-list 110 permit ip any any\n/, '', /« permit ip any any » manque/, /invisible/],
  ['acl', 'R1', /(access-list 10 deny [^\n]*\n)(access-list 10 permit any\n)/, '$2$1', /pas dans le bon ordre/, /haut en bas/],
  ['nat', 'R1', / overload/, '', /overload|NAT/, /./],
  ['nat', 'R1', /ip nat inside\n/, 'ip nat outside\n', /NAT outside au lieu de inside/, /inversés/],
  ['nat', 'R1', /access-list 1 permit 192.168.1.0 0.0.0.255/, 'access-list 1 permit 0.0.0.0 255.255.255.0', /ACL 1/, /masque générique/],
  ['base', 'R1', /(line con 0\n[^!]*?) login\n/, '$1', /« login » absent/, /jamais demandé/],
];
for (const [lab, id, a, b, t, p] of PART > 1 ? [] : CAS) { const R = LAB(lab), x = run(R, id), y = x.replace(a, b); if (x === y) { mal(lab, id, 'texte introuvable dans le modèle', a); continue; } const r = X.compare(R, id, y), e = r.ko && r.ko.find(e => t.test(e.t)); if (!e) mal(lab, id, String(a), '→', dit(r)); else { vrai(`${lab} : explication de « ${e.t} »`, p.test(e.p), e.p); vrai(`${lab} : la ligne collée est située`, !e.lignes.length || e.lignes.every(l => l.n > 0 && y.split('\n')[l.n - 1].trim() === l.l), JSON.stringify(e.lignes)); } }

{ const R = EXO('l-vpn'), t = run(R, 'R1'), R2 = EXO('l-vpntun'), t2 = run(R2, 'R2'), voit = (R, id, x, nom, re, p) => { const r = X.compare(R, id, x), e = r.ko && r.ko.find(e => re.test(e.t)); if (!e) mal('VPN,', nom, '→', dit(r)); else vrai('VPN, ' + nom + ' : explication', p.test(e.p), e.p); return r; };
  voit(R, 'R1', t.replace(' hash sha256', ' hash md5'), 'hachage', /hachage « md5 » au lieu de « sha256 »/, /phase 1 échoue/); voit(R, 'R1', t.replace(/ group 14\n/, ''), 'groupe oublié', /pas de groupe \(« 14 » attendu\)/, /groupe 1/); voit(R, 'R1', t.replace(/ deny ip[^\n]*\n/, ''), 'NAT pas exclu', /ACL NAT/, /NAT passe avant IPsec/); voit(R, 'R1', t.replace('Quai-', 'quai-'), 'clé', /Clé partagée pour 203.0.113.6 différente/, /majuscules/); voit(R, 'R1', t.replace(/ crypto map VPN\n/, ''), 'map pas posée', /G0\/1 : crypto map pas posée/, /en clair/); voit(R2, 'R2', t2.replace(/ tunnel mode[^\n]*\n/, ''), 'GRE', /mode GRE/, /même mode/);
  { const r = voit(R2, 'R2', t2.replace(/crypto ikev2 keyring[^]*?(?=crypto ikev2 profile)/, ''), 'trousseau absent', /Trousseau IKEv2 CLES absent/, /même des deux côtés/); vrai('VPN : le trousseau se corrige avant le profil qui le cite', r.ko[0] && /^Trousseau/.test(r.ko[0].t), dit(r)); }
  { const n = t.replace(/\bVPN\b/g, 'TUNNEL').replace(/VERS-AGENCE/g, '150').replace('ip access-list extended 150\n permit', 'access-list 150 permit').replace('policy 10', 'policy 7').replace(/\bTS\b/g, 'PROTEGE'), r = X.compare(R, 'R1', n); vrai('VPN : autres noms, autres numéros', r.ko && !r.ko.length, dit(r)); } }

/* ---------- 3. Abîmer, comparer, corriger ---------- */
const varie = l => { const o = [null], m = /(\d+)(?!.*\d)/.exec(l); if (/^ ip address/.test(l)) o.push(l.replace(/(\d+)( 255\S+)/, (x, a, b) => ((+a + 1) % 254 || 1) + b), l.replace(/255\.255\.255\.0$/, '255.255.0.0')); else if (m && !/^interface/.test(l)) o.push(l.slice(0, m.index) + (+m[1] + 1) + l.slice(m.index + m[1].length)); return o; };
let nA = 0, nD = 0; for (const [nom, R] of TOUS) for (const a of R.appareils.filter(a => a.regle)) { const L = run(R, a.id).split('\n'); L.forEach((l, k) => {
  if (!l.trim() || l === '!' || /^(Building|Current|version|end|no service|line|interface [GFSV][^.]*$)/.test(l) || /duplex|speed|no ip address|classless|log-adj/.test(l)) return;
  for (const v of varie(l)) { const T = L.slice(); if (v == null) T.splice(k, 1); else T[k] = v; const t = T.join('\n'), q = `${nom} ${a.id} « ${l.trim()} » → ${v == null ? 'retiré' : v.trim()} :`; nA++;
    const r = X.compare(R, a.id, t); if (!r.ko) { mal(q, dit(r)); continue; } if (!!r.ko.filter(e => !e.conflit).length !== r.buts.some(b => !b.ok)) { mal(q, 'écart et objectif ne vont pas ensemble', dit(r)); continue; } if (!r.ko.length) continue; nD++;
    for (const e of r.ko) if (!e.t || !e.p || !e.v || /undefined|NaN|\bnull\b|Ce réglage empêche/.test(e.t + e.p + e.v + e.cor)) mal(q, 'explication incomplète', e.t, e.p);
    const I = X.installe(R, a.id, t); I.d.mode = 'priv'; I.d.pend = null; for (const e of r.ko) for (const c of e.cor) { const o = String((S.exec(I.N, a.id, c) || {}).out || ''); I.d.pend = null; if (/% ?(Invalid|Incomplete|Ambig|Bad|Not\b|Unrec)|Command rejected|overlaps/i.test(o)) mal(q, 'la correction est refusée :', c, o.trim().slice(0, 90)); }
    I.d.mode = 'user'; I.d.cur = null; I.d.startup = S.snap(I.d); const f = X.evalue(R, I.N).map((y, i) => R.base[i] && !y ? i + 1 : 0).filter(Boolean); if (f.length) mal(q, 'la correction ne suffit pas, objectifs', f.join(), dit(r)); } }); }
vrai('assez d\'erreurs essayées', nA > 2000 / part && nD > 1200 / part, nA + ' ' + nD);
if (PART > 1) return console.log(`${nM} appareils, ${nA} configurations abîmées dont ${nD} à corriger`);

/* ---------- 4. Solutions équivalentes et vraies formes ---------- */
const juste = (t, r) => vrai(t, r.ko && !r.ko.length && !r.plan.length && r.buts.every(b => b.ok), dit(r));
{ const R = LAB('ospf'), t = run(R, 'R1');
  juste('OSPF : un autre numéro de processus', X.compare(R, 'R1', t.replace('router ospf 1', 'router ospf 10')));
  juste('OSPF : activé sur l\'interface', X.compare(R, 'R1', t.replace(/ network 192.168.1.0[^\n]*\n/, '').replace(/( ip address 192.168.1[^\n]*)/, '$1\n ip ospf 1 area 0')));
  juste('OSPF : masque générique 0.0.0.0', X.compare(R, 'R1', t.replace('network 192.168.1.0 0.0.0.255', 'network 192.168.1.254 0.0.0.0')));
  juste('ports nommés autrement (GNS3)', X.compare(R, 'R1', t.replace(/GigabitEthernet0\//g, 'FastEthernet0/').replace(/Serial0\/0\//g, 'Serial1/')));
  juste('ports nommés autrement (ISR 4000)', X.compare(R, 'R1', t.replace(/GigabitEthernet0\//g, 'GigabitEthernet0/0/').replace(/Serial0\/0\//g, 'Serial0/1/')));
  juste('invite, retours Windows et --More--', X.compare(R, 'R1', ('R1#show running-config\n' + t + '\nR1#').replace(/\n/g, '\r\n').replace('interface GigabitEthernet0/1', ' --More-- \b\b\b\b\b\b\b\b\b        \b\b\b\b\b\b\b\b\binterface GigabitEthernet0/1')));
  vrai('un texte coupé avant la fin est signalé', X.compare(R, 'R1', t.split('\n').slice(0, 20).join('\n')).coupe && !X.compare(R, 'R1', t).coupe);
  { const z = X.compare(R, 'R1', t.replace('ip address 10.0.0.1 ', 'ip address 10.0.0.2 ')); vrai('un doublon d\'adresse est toujours une erreur', z.ko.some(e => /10.0.0.2 est déjà l'adresse de R2/.test(e.t)), dit(z)); }
  juste('indentation perdue à la copie', X.compare(R, 'R1', t.replace(/^ +/gm, '')));
  const d = X.compare(R, 'R1', t.replace(/GigabitEthernet0\//g, 'FastEthernet0/').replace('192.168.1.254', '192.168.1.253')); vrai('la correction reprend les noms de ports collés', d.ko.length === 1 && d.ko[0].cor.includes('interface FastEthernet0/0') && /^Fa0\/0/.test(d.ko[0].t), dit(d));
  const m = X.compare(R, 'R2', run(R, 'R2').replace('192.168.2.254 255.255.255.0', '192.168.2.254 255.255.0.0')); vrai('un masque faux que le lab ne teste pas est dit quand même', !m.ko.length && m.plan.length === 1, dit(m));
  /* Les lignes qu'un vrai routeur ajoute tout seul (Packet Tracer, 1941) */
  const PT = t.replace(/^!\n/m, '!\nno service timestamps log datetime msec\nno service timestamps debug datetime msec\n').replace(/ip classless/, 'ip classless\n!\nip flow-export version 9\n!').replace(/^hostname R1/m, 'hostname R1\n!\n!\n!\nip cef\nno ipv6 cef\n!\nlicense udi pid CISCO1941/K9 sn FTX1524ABCD-\n!\nspanning-tree mode pvst\n!');
  const q = X.compare(R, 'R1', PT); juste('configuration de Packet Tracer', q); vrai('aucune ligne d\'origine n\'est annoncée comme une faute de frappe', !q.non.some(x => x.genre === 'refus'), JSON.stringify(q.non)); }
{ const R = LAB('secu'), t = run(R, 'R1'); for (const [n, h] of [['5', '$1$abcd$Zk3hYt7rPNoS4wqbXKX7m0'], ['9', '$9$nhEmQVczB7dqsO$X.HsgL6x1il0RxkOSSvyQYwucySCt7qFm4v7pqCxkKM'], ['8', '$8$dsYGNam3K1SIJO$7nv/35M/qr6t.dVc7UY9zrJDWRVqncHub1PE9UlMQFs']]) { const r = X.compare(R, 'R1', t.replace(/secret 5 \S+/g, `secret ${n} ${h}`)); juste('mot de passe chiffré de type ' + n, r); vrai('type ' + n + ' : on dit qu\'il n\'est pas vérifié', r.note.mdp && r.note.rsa, JSON.stringify(r.note)); } }
{ const R = LAB('vlan'), id = R.appareils[0].id, t = run(R, id).replace(/vlan \d+\n name [^\n]*\n!?\n?/g, ''), VB = l => `\nSW1#show vlan brief\n\nVLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------\n1    default                          active    Fa0/3, Fa0/4\n                                                Fa0/7\n${l}1002 fddi-default                     act/unsup \n`, vl = (n, x) => `${n}   ${x.padEnd(32)} active    \n`;
  const a = X.compare(R, id, t); juste('switch : les VLAN ne sont pas dans show running-config', a); vrai('et on le dit', a.note.vlan && a.note.vlan.length === 3, JSON.stringify(a.note));
  const M = R.N.devs[id].vlans, bon = Object.keys(M).filter(v => v > 1 && v < 1002); juste('switch : show vlan brief collé en dessous', X.compare(R, id, t + VB(bon.map(v => vl(v, M[v])).join(''))));
  const b = X.compare(R, id, t + VB(vl(bon[0], M[bon[0]]))); vrai('un VLAN absent de show vlan brief est un écart', b.ko.some(e => /VLAN 99 absent/.test(e.t)), dit(b));
  juste('ports d\'un Catalyst récent', X.compare(R, id, t.replace(/FastEthernet0\//g, 'GigabitEthernet1/0/').replace(/^interface GigabitEthernet0\//gm, 'interface GigabitEthernet1/1/')));
  vrai('un routeur collé à la place d\'un switch', X.compare(R, id, run(LAB('ospf'), 'R1')).genre === 'router'); vrai('deux appareils collés', !!X.compare(R, id, t + '\nhostname AUTRE\n').plusieurs); vrai('un texte quelconque', !!X.compare(R, id, 'Bonjour tout le monde').illisible); vrai('rien', !!X.compare(R, id, ' \n ').vide); }
{ const R = LAB('ospf'); vrai('appareil reconnu à son nom', X.devine(R, 'hostname r2').id === 'R2' && X.devine(R, 'hostname r2').sur === 1); vrai('nom inconnu : on le dit', X.devine(R, 'hostname Router').sur === 0); }
console.log(`${nM} appareils, ${CAS.length} erreurs classiques, ${nA} configurations abîmées dont ${nD} à corriger`);
