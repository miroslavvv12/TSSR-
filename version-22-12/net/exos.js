/* =====================================================================
   Constructeur de réseau : exercices de mise en place
   f(v) → { ctx, plan, goals:[texte, vérification, méthode, commandes], sol } ; v = valeurs (réseaux), tirées au hasard pour refaire l'exercice.
   La solution sert aussi au test automatique de chaque exercice.
   ===================================================================== */
const NetExos = (() => {
const S = CiscoSim, ip = S.ip2n, M24 = '255.255.255.0', M30 = '255.255.255.252';
const D = (N, id) => N.devs[id], has = (N, ...l) => l.every(i => D(N, i));
const lk = (N, a, b) => N.links.find(l => (l[0] === a && l[2] === b) || (l[0] === b && l[2] === a));
const port = (N, sw, d) => { const l = lk(N, sw, d); return l ? (l[0] === sw ? l[1] : l[3]) : null; };
const cab = (N, ...p) => p.every(([a, b]) => !!lk(N, a, b));
const pc = (N, id, a, m, g) => { const d = D(N, id); return !!d && d.ip === ip(a) && d.mask === ip(m || M24) && (g === undefined || d.gw === ip(g)); };
const ping = (N, a, b) => { const d = D(N, b); return has(N, a, b) && d.ip != null && S.ping(N, a, d.ip).ok; };
const pingIp = (N, a, x) => has(N, a) && S.ping(N, a, x).ok;
const ifIp = (N, r, a, m) => { const d = D(N, r); return !!d && Object.entries(d.ifs).some(([n, i]) => i.ip === ip(a) && i.mask === ip(m || M24) && S.ifStatus(N, r, n)[1] === 'up'); };
const acc = (N, sw, d, v) => { const p = port(N, sw, d), i = p && D(N, sw).ifs[p]; return !!i && i.mode === 'access' && i.vlan === v && !!D(N, sw).vlans[v]; };
const trk = (N, sw, d) => { const p = port(N, sw, d); return !!p && D(N, sw).ifs[p].mode === 'trunk'; };
const sav = (N, ...l) => l.every(i => D(N, i) && S.saved(D(N, i)));
const lease = (N, id, a) => { const d = D(N, id); return !!d && d.dhcp && d.ip != null && S.netOf(d.ip, ip(M24)) === ip(a) && !!d.dhcpSrv; };
const web = (N, id, nom) => { const d = D(N, id); if (!d) return false; const r = S.dnsAsk(N, d, nom); return !!r && r.ip != null && S.ping(N, id, r.ip, { proto: 'tcp', dport: 80 }).ok; };
const nat = (N, r) => Object.values(D(N, r).ifs).some(i => i.nat === 'inside') && Object.values(D(N, r).ifs).some(i => i.nat === 'outside');
const natRule = (N, r) => D(N, r).nat.dyn.some(x => x.overload && D(N, r).acls[x.acl]);
const rv = () => 2 + Math.floor(Math.random() * 180);
const abc = () => { const s = new Set(); while (s.size < 4) s.add(rv()); const [a, b, c, d] = [...s]; return { a, b, c, d }; };
const n = (x, h) => `192.168.${x}.${h}`;
const T_PC = 'Clique sur le PC, onglet « Configuration IP » : choisis « Adresse fixe », remplis les champs, puis « Appliquer ».';
const T_CAB = 'Choisis un câble dans la barre d\'outils, clique sur le premier appareil et son port, puis sur le second et son port. Câble : droit entre appareils différents (PC–switch, switch–routeur), croisé entre deux switchs, deux routeurs, ou un PC et un routeur.';
const T_POSE = 'Clique sur un appareil dans la barre d\'outils (ou fais-le glisser sur le plan). Les noms sont donnés dans l\'ordre : PC1, PC2…';
const gPose = (t, ...l) => [`Pose les appareils : ${t}.`, N => has(N, ...l), T_POSE, l.join(', ')];
const gCab = (t, ...p) => [t, N => cab(N, ...p), T_CAB, p.map(([a, b]) => a + ' ↔ ' + b).join('\n')];
const gPc = (id, a, g, d) => [`Règle ${id} : ${a}/24` + (g ? `, passerelle ${g}` : '') + (d ? `, DNS ${d}` : '') + '.', N => pc(N, id, a, M24, g || undefined) && (!d || D(N, id).dns === ip(d)), T_PC, `Adresse ${a}, masque ${M24}` + (g ? `, passerelle ${g}` : '') + (d ? `, DNS ${d}` : '')];
const gSave = (...l) => [`Sauvegarde la configuration de ${l.join(', ')}.`, N => sav(N, ...l), 'Sans sauvegarde, tout est perdu au redémarrage. Il faut copier la configuration en cours (running) vers la configuration de démarrage (startup).', 'copy running-config startup-config'];
const int = (i, a, m) => [`interface ${i}`, `ip address ${a} ${m || M24}`, 'no shutdown', 'exit'];
const accs = (p, v) => [`interface ${p}`, 'switchport mode access', `switchport access vlan ${v}`, 'exit'];
const trunk = p => [`interface ${p}`, 'switchport mode trunk', 'exit'];
const sub = (v, a) => [`interface g0/0.${v}`, `encapsulation dot1q ${v}`, `ip address ${a} ${M24}`, 'exit'];
const P = (x, y) => ({ x, y });
const st = (a, g, dns) => ({ ip: a, mask: M24, gw: g || null, dns: dns || null });

const E = [
{ id: 'lan', niv: 1, min: 10, t: 'Ton premier réseau local', def: { a: 10 }, f: v => ({
  ctx: 'Une petite association a deux PC à relier pour échanger des fichiers. Il n\'y a pas d\'Internet, donc pas besoin de routeur.',
  plan: [['Poste', 'Adresse', 'Masque'], ['PC1', n(v.a, 10), M24], ['PC2', n(v.a, 20), M24]],
  goals: [gPose('2 PC et 1 switch', 'PC1', 'PC2', 'SW1'), gCab('Branche les deux PC sur le switch.', ['PC1', 'SW1'], ['PC2', 'SW1']), gPc('PC1', n(v.a, 10)), gPc('PC2', n(v.a, 20)),
   ['Vérifie : PC1 et PC2 communiquent (outil « Envoyer un ping »).', N => ping(N, 'PC1', 'PC2') && pc(N, 'PC1', n(v.a, 10)) && pc(N, 'PC2', n(v.a, 20)), 'Deux postes d\'un même LAN communiquent s\'ils ont le même masque et la même adresse réseau. Si le ping échoue, compare les deux configurations.', `Sur PC1 : ping ${n(v.a, 20)}`]],
  sol: { devs: { PC1: P(250, 330), PC2: P(750, 330), SW1: P(500, 130) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2']], pc: { PC1: st(n(v.a, 10)), PC2: st(n(v.a, 20)) } },
  learn: ['Un switch relie des postes d\'un même réseau, sans configuration.', 'Même réseau = même masque et même adresse réseau.', 'Pas besoin de passerelle tant qu\'on reste dans le LAN.'] }) },

{ id: 'adr', niv: 2, min: 12, t: 'Choisis toi-même les adresses', def: { a: 15, k: 2 }, rnd: () => ({ a: rv(), k: 1 + Math.floor(Math.random() * 6) }), f: v => { const b = 32 * v.k, net = ip(n(v.a, b)), m = '255.255.255.224', L = ['PC1', 'PC2', 'PC3'], ok = (N, i) => { const d = D(N, i); return !!d && d.mask === ip(m) && d.ip > net && d.ip < net + 31; }; return {
  ctx: `L'administrateur t'a réservé un seul sous-réseau pour l'atelier : ${n(v.a, b)}/27. À toi de calculer le masque et de choisir trois adresses valides.`,
  plan: [['Élément', 'Valeur'], ['Sous-réseau', n(v.a, b) + '/27'], ['Masque', 'à calculer'], ['Adresses des PC', 'à choisir']],
  goals: [gPose('3 PC et 1 switch', ...L, 'SW1'), gCab('Branche les trois PC sur le switch.', ...L.map(x => [x, 'SW1'])),
   ...L.map(i => [`Donne à ${i} une adresse utilisable du sous-réseau, avec le bon masque.`, N => ok(N, i) && L.every(o => o === i || !D(N, o) || D(N, o).ip !== D(N, i).ip), `/27 = 27 bits à 1, donc 3 bits dans le dernier octet. Pas = 256 − (valeur du masque). L'adresse réseau et le broadcast ne sont pas utilisables, et chaque adresse doit être unique.`, `Masque ${m}. Adresses utilisables : ${n(v.a, b + 1)} à ${n(v.a, b + 30)} (broadcast ${n(v.a, b + 31)}).`]),
   ['Les trois PC communiquent entre eux.', N => L.every(i => ok(N, i)) && ping(N, 'PC1', 'PC2') && ping(N, 'PC2', 'PC3') && ping(N, 'PC1', 'PC3'), 'Teste avec l\'outil « Envoyer un ping » entre chaque paire de PC.', 'ping depuis PC1 vers PC2 et PC3']],
  sol: { devs: { PC1: P(200, 340), PC2: P(500, 360), PC3: P(800, 340), SW1: P(500, 130) }, links: L.map((x, i) => [x, '', 'SW1', 'f0/' + (i + 1)]), pc: Object.fromEntries(L.map((x, i) => [x, { ip: n(v.a, b + 1 + i), mask: m, gw: null, dns: null }])) },
  learn: ['/27 = 255.255.255.224 : 32 adresses, 30 utilisables.', 'La première (réseau) et la dernière (broadcast) ne se donnent jamais à un poste.'] }; } },

{ id: 'swadm', niv: 2, min: 15, t: 'Un switch administrable à distance', def: { a: 20 }, f: v => ({
  ctx: 'Le service informatique veut administrer le switch depuis son poste, sans se déplacer avec un câble console.',
  plan: [['Appareil', 'Adresse', 'Masque'], ['PC1', n(v.a, 10), M24], ['SW1 (interface vlan 1)', n(v.a, 2), M24]],
  goals: [gPose('1 PC et 1 switch', 'PC1', 'SW1'), gCab('Branche PC1 sur le switch.', ['PC1', 'SW1']), gPc('PC1', n(v.a, 10)),
   ['Nomme le switch SW-ADMIN.', N => D(N, 'SW1').hostname === 'SW-ADMIN', 'Mode privilégié (enable), puis configuration globale (configure terminal), puis la commande qui change le nom.', 'enable\nconfigure terminal\nhostname SW-ADMIN'],
   ['Protège le mode privilégié avec le mot de passe chiffré « class ».', N => { const s = D(N, 'SW1').secret; return !!s && (s === 'class' || s.pw === 'class' || JSON.stringify(s).includes('class')); }, 'En configuration globale : la version chiffrée de « enable password ».', 'enable secret class'],
   [`Donne au switch l'adresse d'administration ${n(v.a, 2)}/24.`, N => ifIp(N, 'SW1', n(v.a, 2)), 'Un switch de couche 2 n\'a pas d\'adresse sur ses ports : elle se met sur l\'interface virtuelle vlan 1, qui est éteinte au départ.', `interface vlan 1\nip address ${n(v.a, 2)} ${M24}\nno shutdown`],
   ['PC1 joint l\'adresse du switch.', N => ifIp(N, 'SW1', n(v.a, 2)) && pingIp(N, 'PC1', n(v.a, 2)), 'Depuis PC1, onglet « Invite de commandes ».', `ping ${n(v.a, 2)}`], gSave('SW1')],
  sol: { devs: { PC1: P(300, 330), SW1: P(650, 150) }, links: [['PC1', '', 'SW1', 'f0/1']], pc: { PC1: st(n(v.a, 10)) }, cli: { SW1: ['hostname SW-ADMIN', 'enable secret class', ...int('vlan 1', n(v.a, 2))] } },
  learn: ['L\'adresse d\'un switch se met sur l\'interface vlan 1.', 'enable secret chiffre le mot de passe, contrairement à enable password.'] }) },

{ id: 'rout', niv: 2, min: 15, t: 'Relier deux réseaux avec un routeur', def: { a: 1, b: 2 }, f: v => ({
  ctx: 'L\'accueil et l\'atelier ont chacun leur réseau. Ils doivent maintenant pouvoir se joindre.',
  plan: [['Appareil', 'Adresse', 'Passerelle'], ['PC1 (accueil)', n(v.a, 10) + '/24', n(v.a, 254)], ['PC2 (atelier)', n(v.b, 10) + '/24', n(v.b, 254)], ['R1 côté accueil', n(v.a, 254) + '/24', '—'], ['R1 côté atelier', n(v.b, 254) + '/24', '—']],
  goals: [gPose('2 PC, 2 switchs et 1 routeur', 'PC1', 'PC2', 'SW1', 'SW2', 'R1'), gCab('Câble : PC1 et R1 sur SW1, PC2 et R1 sur SW2.', ['PC1', 'SW1'], ['R1', 'SW1'], ['PC2', 'SW2'], ['R1', 'SW2']),
   gPc('PC1', n(v.a, 10), n(v.a, 254)), gPc('PC2', n(v.b, 10), n(v.b, 254)),
   [`Configure l'interface de R1 côté accueil : ${n(v.a, 254)}/24.`, N => ifIp(N, 'R1', n(v.a, 254)), 'Repère sur le plan le port branché vers SW1. Les interfaces d\'un routeur sont éteintes au départ : il faut une adresse ET les allumer.', int('g0/0', n(v.a, 254)).join('\n')],
   [`Configure l'interface de R1 côté atelier : ${n(v.b, 254)}/24.`, N => ifIp(N, 'R1', n(v.b, 254)), 'Même chose sur le port branché vers SW2.', int('g0/1', n(v.b, 254)).join('\n')],
   ['PC1 et PC2 communiquent.', N => ping(N, 'PC1', 'PC2'), 'Sur R1, « show ip route » doit montrer les deux réseaux avec un C (directement connecté).', `Sur PC1 : ping ${n(v.b, 10)}`], gSave('R1')],
  sol: { devs: { PC1: P(120, 350), SW1: P(280, 200), R1: P(500, 100), SW2: P(720, 200), PC2: P(880, 350) }, links: [['PC1', '', 'SW1', 'f0/1'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'SW2', 'g0/1'], ['PC2', '', 'SW2', 'f0/1']], pc: { PC1: st(n(v.a, 10), n(v.a, 254)), PC2: st(n(v.b, 10), n(v.b, 254)) }, cli: { R1: [...int('g0/0', n(v.a, 254)), ...int('g0/1', n(v.b, 254))] } },
  learn: ['La passerelle d\'un poste = l\'adresse du routeur dans SON réseau.', 'Un routeur connaît tout seul les réseaux branchés sur lui (C dans show ip route).'] }) },

{ id: 'vlan', niv: 3, min: 20, t: 'Séparer deux services avec des VLAN', def: { a: 10, b: 20 }, f: v => ({
  ctx: 'La comptabilité et les ventes partagent le même switch. La direction veut que les deux services ne se voient plus, sans acheter un deuxième switch.',
  plan: [['VLAN', 'Postes', 'Réseau'], ['10 COMPTA', 'PC1 .1, PC2 .2', n(v.a, 0) + '/24'], ['20 VENTES', 'PC3 .1, PC4 .2', n(v.b, 0) + '/24']],
  goals: [gPose('4 PC et 1 switch', 'PC1', 'PC2', 'PC3', 'PC4', 'SW1'), gCab('Branche les quatre PC sur SW1.', ...[1, 2, 3, 4].map(i => ['PC' + i, 'SW1'])),
   ['Règle l\'adresse des quatre PC (sans passerelle).', N => pc(N, 'PC1', n(v.a, 1)) && pc(N, 'PC2', n(v.a, 2)) && pc(N, 'PC3', n(v.b, 1)) && pc(N, 'PC4', n(v.b, 2)), T_PC, `PC1 ${n(v.a, 1)} · PC2 ${n(v.a, 2)} · PC3 ${n(v.b, 1)} · PC4 ${n(v.b, 2)} · masque ${M24}`],
   ['Crée le VLAN 10 nommé COMPTA et le VLAN 20 nommé VENTES.', N => { const V = D(N, 'SW1').vlans; return /^compta$/i.test(V[10] || '') && /^ventes$/i.test(V[20] || ''); }, 'En configuration globale : entre dans chaque VLAN, puis donne-lui un nom.', 'vlan 10\nname COMPTA\nvlan 20\nname VENTES'],
   ['Mets les ports de PC1 et PC2 dans le VLAN 10.', N => acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC2', 10), 'Regarde sur le plan le port de chaque PC. Sur chaque port : mode access, puis le numéro du VLAN.', [...accs('f0/1', 10), ...accs('f0/2', 10)].join('\n')],
   ['Mets les ports de PC3 et PC4 dans le VLAN 20.', N => acc(N, 'SW1', 'PC3', 20) && acc(N, 'SW1', 'PC4', 20), 'Même chose avec le VLAN 20.', [...accs('f0/3', 20), ...accs('f0/4', 20)].join('\n')],
   ['PC1 joint PC2, PC3 joint PC4, mais PC1 ne joint pas PC3.', N => ping(N, 'PC1', 'PC2') && ping(N, 'PC3', 'PC4') && !ping(N, 'PC1', 'PC3') && acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC3', 20), '« show vlan brief » montre quels ports sont dans quel VLAN.', 'show vlan brief'], gSave('SW1')],
  sol: { devs: { PC1: P(130, 350), PC2: P(370, 380), PC3: P(630, 380), PC4: P(870, 350), SW1: P(500, 130) }, links: [1, 2, 3, 4].map(i => ['PC' + i, '', 'SW1', 'f0/' + i]), pc: { PC1: st(n(v.a, 1)), PC2: st(n(v.a, 2)), PC3: st(n(v.b, 1)), PC4: st(n(v.b, 2)) }, cli: { SW1: ['vlan 10', 'name COMPTA', 'vlan 20', 'name VENTES', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 10), ...accs('f0/3', 20), ...accs('f0/4', 20)] } },
  learn: ['Un VLAN = un réseau séparé dans le même switch.', 'Un port vers un poste est en mode access, dans un seul VLAN.', 'Pour passer d\'un VLAN à l\'autre, il faut un routeur.'] }) },

{ id: 'trunk', niv: 3, min: 20, t: 'Les mêmes VLAN sur deux étages', def: { a: 10, b: 20 }, f: v => ({
  ctx: 'La comptabilité et les ventes ont chacune un poste à chaque étage. Il y a un switch par étage et un seul câble entre les deux.',
  plan: [['VLAN', 'Étage 1 (SW1)', 'Étage 2 (SW2)'], ['10', 'PC1 ' + n(v.a, 1), 'PC2 ' + n(v.a, 2)], ['20', 'PC3 ' + n(v.b, 1), 'PC4 ' + n(v.b, 2)]],
  goals: [gPose('4 PC et 2 switchs', 'PC1', 'PC2', 'PC3', 'PC4', 'SW1', 'SW2'), gCab('Câble : PC1 et PC3 sur SW1, PC2 et PC4 sur SW2, et SW1 avec SW2.', ['PC1', 'SW1'], ['PC3', 'SW1'], ['PC2', 'SW2'], ['PC4', 'SW2'], ['SW1', 'SW2']),
   ['Règle l\'adresse des quatre PC (masque /24).', N => pc(N, 'PC1', n(v.a, 1)) && pc(N, 'PC2', n(v.a, 2)) && pc(N, 'PC3', n(v.b, 1)) && pc(N, 'PC4', n(v.b, 2)), T_PC, `PC1 ${n(v.a, 1)} · PC2 ${n(v.a, 2)} · PC3 ${n(v.b, 1)} · PC4 ${n(v.b, 2)}`],
   ['Sur SW1 : crée les VLAN 10 et 20, et place PC1 et PC3.', N => acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC3', 20), 'Crée les VLAN, puis mets chaque port en access dans le bon VLAN.', ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20)].join('\n')],
   ['Sur SW2 : crée les VLAN 10 et 20, et place PC2 et PC4.', N => acc(N, 'SW2', 'PC2', 10) && acc(N, 'SW2', 'PC4', 20), 'Les VLAN doivent exister sur les deux switchs.', ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20)].join('\n')],
   ['Mets le lien entre les deux switchs en trunk, des deux côtés.', N => trk(N, 'SW1', 'SW2') && trk(N, 'SW2', 'SW1'), 'Un port access ne transporte qu\'un VLAN. Pour en faire passer plusieurs sur un seul câble, il faut un trunk (802.1Q).', trunk('g0/1').join('\n')],
   ['PC1 joint PC2 et PC3 joint PC4, d\'un étage à l\'autre.', N => ping(N, 'PC1', 'PC2') && ping(N, 'PC3', 'PC4'), '« show interfaces trunk » montre les trunks et les VLAN qui y passent.', 'show interfaces trunk'], gSave('SW1', 'SW2')],
  sol: { devs: { PC1: P(120, 370), PC3: P(360, 390), SW1: P(250, 150), SW2: P(750, 150), PC2: P(640, 390), PC4: P(880, 370) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC3', '', 'SW1', 'f0/2'], ['PC2', '', 'SW2', 'f0/1'], ['PC4', '', 'SW2', 'f0/2'], ['SW1', 'g0/1', 'SW2', 'g0/1']], pc: { PC1: st(n(v.a, 1)), PC2: st(n(v.a, 2)), PC3: st(n(v.b, 1)), PC4: st(n(v.b, 2)) }, cli: Object.fromEntries(['SW1', 'SW2'].map(s => [s, ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20), ...trunk('g0/1')]])) },
  learn: ['Un trunk transporte plusieurs VLAN sur un seul câble, avec une étiquette 802.1Q.', 'Chaque VLAN doit être créé sur chaque switch.'] }) },

{ id: 'ros', niv: 4, min: 25, t: 'Faire communiquer les VLAN (router-on-a-stick)', def: { a: 10, b: 20 }, f: v => ({
  ctx: 'Finalement, la comptabilité (VLAN 10) et les ventes (VLAN 20) doivent échanger des fichiers. Tu as un routeur, avec un seul câble vers le switch.',
  plan: [['VLAN', 'Poste', 'Passerelle (R1)'], ['10', 'PC1 ' + n(v.a, 1) + '/24', n(v.a, 254)], ['20', 'PC2 ' + n(v.b, 1) + '/24', n(v.b, 254)]],
  goals: [gPose('2 PC, 1 switch et 1 routeur', 'PC1', 'PC2', 'SW1', 'R1'), gCab('Branche PC1, PC2 et R1 sur SW1.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['R1', 'SW1']), gPc('PC1', n(v.a, 1), n(v.a, 254)), gPc('PC2', n(v.b, 1), n(v.b, 254)),
   ['Sur SW1 : VLAN 10 pour PC1, VLAN 20 pour PC2.', N => acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC2', 20), 'Crée les deux VLAN, puis règle les deux ports en access.', ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20)].join('\n')],
   ['Sur SW1 : mets le port vers R1 en trunk.', N => trk(N, 'SW1', 'R1'), 'Les deux VLAN passent par le même câble.', trunk('g0/1').join('\n')],
   [`Sur R1 : une sous-interface par VLAN (${n(v.a, 254)} et ${n(v.b, 254)}).`, N => ifIp(N, 'R1', n(v.a, 254)) && ifIp(N, 'R1', n(v.b, 254)), 'Allume d\'abord l\'interface physique (sans adresse). Puis, pour chaque VLAN : la sous-interface, l\'étiquette (encapsulation dot1q), et enfin l\'adresse.', ['interface g0/0', 'no shutdown', 'exit', ...sub(10, n(v.a, 254)), ...sub(20, n(v.b, 254))].join('\n')],
   ['PC1 et PC2 communiquent.', N => ping(N, 'PC1', 'PC2') && acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC2', 20), 'Sur R1, « show ip interface brief » : les deux sous-interfaces doivent être up / up.', `Sur PC1 : ping ${n(v.b, 1)}`], gSave('SW1', 'R1')],
  sol: { devs: { PC1: P(250, 380), PC2: P(750, 380), SW1: P(500, 260), R1: P(500, 90) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0']], pc: { PC1: st(n(v.a, 1), n(v.a, 254)), PC2: st(n(v.b, 1), n(v.b, 254)) }, cli: { SW1: ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20), ...trunk('g0/1')], R1: ['interface g0/0', 'no shutdown', 'exit', ...sub(10, n(v.a, 254)), ...sub(20, n(v.b, 254))] } },
  learn: ['Une sous-interface par VLAN ; elle sert de passerelle aux postes du VLAN.', 'L\'encapsulation se tape avant l\'adresse IP.'] }) },

{ id: 'dhcp', niv: 3, min: 20, t: 'Distribuer les adresses avec DHCP', def: { a: 30 }, f: v => ({
  ctx: 'L\'entreprise grandit et en a assez de régler chaque PC à la main. Le routeur doit donner les adresses automatiquement.',
  plan: [['Élément', 'Valeur'], ['Réseau', n(v.a, 0) + '/24'], ['Passerelle (R1)', n(v.a, 254)], ['Adresses réservées', n(v.a, 1) + ' à ' + n(v.a, 20)], ['DNS à donner', '8.8.8.8']],
  goals: [gPose('2 PC, 1 switch et 1 routeur', 'PC1', 'PC2', 'SW1', 'R1'), gCab('Branche PC1, PC2 et R1 sur SW1.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['R1', 'SW1']),
   [`Configure l'interface de R1 : ${n(v.a, 254)}/24.`, N => ifIp(N, 'R1', n(v.a, 254)), 'Adresse, masque, puis no shutdown.', int('g0/0', n(v.a, 254)).join('\n')],
   [`Exclus les adresses ${n(v.a, 1)} à ${n(v.a, 20)} de la distribution.`, N => D(N, 'R1').dhcp.excl.some(([x, y]) => x <= ip(n(v.a, 1)) && y >= ip(n(v.a, 20))), 'Les adresses réservées (serveurs, imprimantes) s\'excluent en configuration globale, avant de créer le pool.', `ip dhcp excluded-address ${n(v.a, 1)} ${n(v.a, 20)}`],
   ['Crée le pool DHCP : réseau, passerelle et DNS.', N => Object.values(D(N, 'R1').dhcp.pools).some(p => p.net === ip(n(v.a, 0)) && p.mask === ip(M24) && p.gw === ip(n(v.a, 254)) && p.dns === ip('8.8.8.8')), 'Dans le pool, trois informations : le réseau à distribuer, la passerelle (default-router) et le serveur DNS (dns-server).', `ip dhcp pool LAN\nnetwork ${n(v.a, 0)} ${M24}\ndefault-router ${n(v.a, 254)}\ndns-server 8.8.8.8`],
   ['Mets PC1 et PC2 en DHCP : ils reçoivent une adresse.', N => lease(N, 'PC1', n(v.a, 0)) && lease(N, 'PC2', n(v.a, 0)) && D(N, 'PC1').ip > ip(n(v.a, 20)) && D(N, 'PC2').ip > ip(n(v.a, 20)), 'Onglet « Configuration IP » : choisis « Automatique (DHCP) ». Une adresse en 169.254… veut dire qu\'aucun serveur n\'a répondu.', 'Sur chaque PC : ipconfig /renew\nSur R1 : show ip dhcp binding'], gSave('R1')],
  sol: { devs: { PC1: P(250, 380), PC2: P(750, 380), SW1: P(500, 260), R1: P(500, 90) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0']], pc: { PC1: 'dhcp', PC2: 'dhcp' }, cli: { R1: [...int('g0/0', n(v.a, 254)), `ip dhcp excluded-address ${n(v.a, 1)} ${n(v.a, 20)}`, 'ip dhcp pool LAN', `network ${n(v.a, 0)} ${M24}`, `default-router ${n(v.a, 254)}`, 'dns-server 8.8.8.8', 'exit'] } },
  learn: ['Un pool DHCP = réseau + passerelle + DNS.', '169.254.x.x (APIPA) = aucun serveur DHCP n\'a répondu.'] }) },

{ id: 'stat', niv: 3, min: 25, t: 'Relier deux sites (routes statiques)', def: { a: 1, b: 2, c: 1 }, f: v => { const w = h => `10.0.${v.c}.${h}`; return {
  ctx: 'Le siège et l\'agence sont reliés par une liaison entre leurs deux routeurs. Les postes des deux sites doivent communiquer.',
  plan: [['Appareil', 'Adresse', 'Passerelle'], ['PC1 (siège)', n(v.a, 10) + '/24', n(v.a, 254)], ['PC2 (agence)', n(v.b, 10) + '/24', n(v.b, 254)], ['R1 – liaison', w(1) + '/30', '—'], ['R2 – liaison', w(2) + '/30', '—']],
  goals: [gPose('2 PC, 2 switchs et 2 routeurs', 'PC1', 'PC2', 'SW1', 'SW2', 'R1', 'R2'), gCab('Câble PC1–SW1–R1, puis R1–R2, puis R2–SW2–PC2.', ['PC1', 'SW1'], ['SW1', 'R1'], ['R1', 'R2'], ['R2', 'SW2'], ['PC2', 'SW2']),
   gPc('PC1', n(v.a, 10), n(v.a, 254)), gPc('PC2', n(v.b, 10), n(v.b, 254)),
   ['Configure les deux interfaces de R1.', N => ifIp(N, 'R1', n(v.a, 254)) && ifIp(N, 'R1', w(1), M30), '/30 = 255.255.255.252 : juste deux adresses, idéal entre deux routeurs. L\'interface reste « down » tant que l\'autre côté est éteint.', [...int('g0/0', n(v.a, 254)), ...int('g0/1', w(1), M30)].join('\n')],
   ['Configure les deux interfaces de R2.', N => ifIp(N, 'R2', n(v.b, 254)) && ifIp(N, 'R2', w(2), M30), 'Même chose avec les adresses de R2.', [...int('g0/0', n(v.b, 254)), ...int('g0/1', w(2), M30)].join('\n')],
   ['Sur R1, ajoute la route vers le réseau de l\'agence.', N => D(N, 'R1').routes.some(r => S.netOf(ip(n(v.b, 0)), r.mask) === r.net), 'R1 ne connaît que ses réseaux branchés. Une route statique = réseau à atteindre, son masque, et le prochain routeur.', `ip route ${n(v.b, 0)} ${M24} ${w(2)}`],
   ['Sur R2, ajoute la route de retour vers le siège.', N => D(N, 'R2').routes.some(r => S.netOf(ip(n(v.a, 0)), r.mask) === r.net), 'Un ping fait un aller et un retour : sans route sur R2, la réponse se perd.', `ip route ${n(v.a, 0)} ${M24} ${w(1)}`],
   ['PC1 et PC2 communiquent.', N => ping(N, 'PC1', 'PC2'), '« show ip route » sur chaque routeur : tu dois voir une ligne S vers l\'autre site.', `Sur PC1 : tracert ${n(v.b, 10)}`], gSave('R1', 'R2')],
  sol: { devs: { PC1: P(90, 380), SW1: P(200, 220), R1: P(370, 100), R2: P(630, 100), SW2: P(800, 220), PC2: P(910, 380) }, links: [['PC1', '', 'SW1', 'f0/1'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 'g0/0', 'SW2', 'g0/1'], ['PC2', '', 'SW2', 'f0/1']], pc: { PC1: st(n(v.a, 10), n(v.a, 254)), PC2: st(n(v.b, 10), n(v.b, 254)) }, cli: { R1: [...int('g0/0', n(v.a, 254)), ...int('g0/1', w(1), M30), `ip route ${n(v.b, 0)} ${M24} ${w(2)}`], R2: [...int('g0/0', n(v.b, 254)), ...int('g0/1', w(2), M30), `ip route ${n(v.a, 0)} ${M24} ${w(1)}`] } },
  learn: ['Une route statique se met dans les deux sens.', 'Le prochain saut est l\'adresse du routeur voisin, sur la liaison commune.'] }; } },

{ id: 'serv', niv: 3, min: 20, t: 'Un intranet avec serveur DNS et web', def: { a: 40 }, f: v => ({
  ctx: 'L\'entreprise veut un site intranet que les salariés ouvrent par son nom : intranet.tssr.local. Un seul serveur fera le web et le DNS.',
  plan: [['Appareil', 'Adresse', 'DNS'], ['SRV1', n(v.a, 5) + '/24', n(v.a, 5)], ['PC1', n(v.a, 10) + '/24', n(v.a, 5)], ['PC2', n(v.a, 11) + '/24', n(v.a, 5)]],
  goals: [gPose('2 PC, 1 serveur et 1 switch', 'PC1', 'PC2', 'SRV1', 'SW1'), gCab('Branche les deux PC et le serveur sur SW1.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['SRV1', 'SW1']),
   gPc('SRV1', n(v.a, 5)), gPc('PC1', n(v.a, 10), '', n(v.a, 5)), gPc('PC2', n(v.a, 11), '', n(v.a, 5)),
   ['Sur SRV1, active le service web.', N => !!D(N, 'SRV1').web, 'Clique sur SRV1, onglet « Services ».', 'SRV1 → Services → Web : activé'],
   [`Sur SRV1, active le DNS et crée l'enregistrement A : intranet.tssr.local → ${n(v.a, 5)}.`, N => { const s = D(N, 'SRV1'); return s.dnsOn && (s.recs || []).some(r => r[0] === 'intranet.tssr.local' && r[1] === n(v.a, 5)); }, 'Un enregistrement A associe un nom à une adresse IPv4.', `SRV1 → Services → DNS : activé, nom intranet.tssr.local, adresse ${n(v.a, 5)}`],
   ['PC1 et PC2 ouvrent http://intranet.tssr.local.', N => web(N, 'PC1', 'intranet.tssr.local') && web(N, 'PC2', 'intranet.tssr.local'), 'Teste le nom avec nslookup, puis la page avec curl. Si le nom ne marche pas mais que l\'adresse IP marche, c\'est le DNS.', 'nslookup intranet.tssr.local\ncurl http://intranet.tssr.local']],
  sol: { devs: { PC1: P(200, 370), PC2: P(500, 390), SRV1: P(800, 370), SW1: P(500, 140) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SRV1', '', 'SW1', 'g0/1']], pc: { SRV1: st(n(v.a, 5), null, n(v.a, 5)), PC1: st(n(v.a, 10), null, n(v.a, 5)), PC2: st(n(v.a, 11), null, n(v.a, 5)) }, srv: { SRV1: { web: true, dnsOn: true, recs: [['intranet.tssr.local', n(v.a, 5)]] } } },
  learn: ['Le poste demande d\'abord l\'adresse au DNS, puis se connecte au serveur web (port 80).', 'Ping vers l\'IP qui marche + nom qui échoue = problème de DNS.'] }) },

{ id: 'relais', niv: 4, min: 25, t: 'Un seul serveur DHCP pour deux réseaux (relais)', def: { a: 50, b: 60 }, f: v => ({
  ctx: 'Le serveur DHCP est dans le réseau des serveurs. Les PC sont dans un autre réseau, derrière le routeur : leurs demandes DHCP ne le traversent pas toutes seules.',
  plan: [['Appareil', 'Adresse', 'Passerelle'], ['SRV1', n(v.a, 5) + '/24', n(v.a, 254)], ['R1 côté serveurs', n(v.a, 254) + '/24', '—'], ['R1 côté PC', n(v.b, 254) + '/24', '—'], ['PC1, PC2', 'par DHCP, à partir de ' + n(v.b, 100), n(v.b, 254)]],
  goals: [gPose('2 PC, 1 serveur, 2 switchs et 1 routeur', 'PC1', 'PC2', 'SRV1', 'SW1', 'SW2', 'R1'), gCab('Câble : SRV1 et R1 sur SW1 ; PC1, PC2 et R1 sur SW2.', ['SRV1', 'SW1'], ['R1', 'SW1'], ['PC1', 'SW2'], ['PC2', 'SW2'], ['R1', 'SW2']),
   gPc('SRV1', n(v.a, 5), n(v.a, 254)),
   ['Configure les deux interfaces de R1.', N => ifIp(N, 'R1', n(v.a, 254)) && ifIp(N, 'R1', n(v.b, 254)), 'Repère sur le plan quel port va vers quel switch.', [...int('g0/0', n(v.a, 254)), ...int('g0/1', n(v.b, 254))].join('\n')],
   [`Sur SRV1, active le DHCP pour le réseau ${n(v.b, 0)}/24, à partir de ${n(v.b, 100)}.`, N => { const s = D(N, 'SRV1'), p = s.dhcp && s.dhcpOn && Object.values(s.dhcp.pools)[0]; return !!p && p.net === ip(n(v.b, 0)) && p.gw === ip(n(v.b, 254)) && s.dhcp.excl.some(([x, y]) => y === ip(n(v.b, 99))); }, 'Clique sur SRV1, onglet « Services ». La plage distribuée est celle du réseau des PC, pas celle du serveur.', `SRV1 → Services → DHCP : réseau ${n(v.b, 0)}, masque ${M24}, passerelle ${n(v.b, 254)}, première adresse ${n(v.b, 100)}`],
   ['Sur R1, configure le relais DHCP du côté des PC.', N => { const p = port(N, 'R1', 'SW2'); return !!p && Object.entries(D(N, 'R1').ifs).some(([k, i]) => k.split('.')[0] === p && i.helper === ip(n(v.a, 5))); }, 'Une demande DHCP est un broadcast : un routeur ne la transmet pas. Sur l\'interface qui reçoit la demande (côté PC), on indique l\'adresse du serveur.', `interface g0/1\nip helper-address ${n(v.a, 5)}`],
   ['PC1 et PC2 reçoivent leur adresse du serveur.', N => lease(N, 'PC1', n(v.b, 0)) && lease(N, 'PC2', n(v.b, 0)) && D(N, 'PC1').dhcpSrv === 'SRV1', 'Mets les PC en « Automatique (DHCP) ».', 'ipconfig /renew'], gSave('R1')],
  sol: { devs: { SRV1: P(120, 360), SW1: P(270, 200), R1: P(500, 100), SW2: P(720, 200), PC1: P(630, 390), PC2: P(880, 370) }, links: [['SRV1', '', 'SW1', 'f0/1'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'SW2', 'g0/1'], ['PC1', '', 'SW2', 'f0/1'], ['PC2', '', 'SW2', 'f0/2']], pc: { SRV1: st(n(v.a, 5), n(v.a, 254)), PC1: 'dhcp', PC2: 'dhcp' }, srv: { SRV1: { dhcp: { net: n(v.b, 0), mask: M24, gw: n(v.b, 254), dns: '', first: n(v.b, 100) } } }, cli: { R1: [...int('g0/0', n(v.a, 254)), 'interface g0/1', `ip address ${n(v.b, 254)} ${M24}`, `ip helper-address ${n(v.a, 5)}`, 'no shutdown', 'exit'] } },
  learn: ['Un routeur bloque les broadcasts, donc les demandes DHCP.', 'ip helper-address se met sur l\'interface côté clients.', 'Le serveur a besoin d\'une passerelle pour répondre.'] }) },

{ id: 'ospf', niv: 5, min: 35, t: 'Trois sites en triangle avec OSPF', def: { a: 1, b: 2, c: 3 }, f: v => { const X = [v.a, v.b, v.c], L = [1, 2, 3];
  const cli = i => { const A = { 1: [['g0/1', '10.0.0.1', '10.0.0.0'], ['g0/2', '10.0.0.10', '10.0.0.8']], 2: [['g0/1', '10.0.0.2', '10.0.0.0'], ['g0/2', '10.0.0.5', '10.0.0.4']], 3: [['g0/1', '10.0.0.6', '10.0.0.4'], ['g0/2', '10.0.0.9', '10.0.0.8']] }[i]; return [...int('g0/0', n(X[i - 1], 254)), ...A.flatMap(([p, a]) => int(p, a, M30)), 'router ospf 1', `network ${n(X[i - 1], 0)} 0.0.0.255 area 0`, ...A.map(([, , w]) => `network ${w} 0.0.0.3 area 0`), 'exit']; };
  return {
  ctx: 'Trois agences sont reliées en triangle. Si une liaison tombe, le trafic doit passer par l\'autre chemin sans que personne n\'intervienne : le routage statique ne suffit plus.',
  plan: [['Lien / LAN', 'Réseau', 'Adresses'], ...L.map(i => [`LAN de R${i}`, n(X[i - 1], 0) + '/24', `R${i} .254 · PC${i} .10`]), ['R1–R2', '10.0.0.0/30', 'R1 .1 · R2 .2'], ['R2–R3', '10.0.0.4/30', 'R2 .5 · R3 .6'], ['R3–R1', '10.0.0.8/30', 'R3 .9 · R1 .10']],
  goals: [gPose('3 routeurs et 3 PC', 'R1', 'R2', 'R3', 'PC1', 'PC2', 'PC3'), gCab('Câble le triangle R1–R2–R3, et chaque PC sur son routeur.', ['R1', 'R2'], ['R2', 'R3'], ['R3', 'R1'], ['PC1', 'R1'], ['PC2', 'R2'], ['PC3', 'R3']),
   ['Règle les trois PC (.10, passerelle .254).', N => L.every(i => pc(N, 'PC' + i, n(X[i - 1], 10), M24, n(X[i - 1], 254))), T_PC, L.map(i => `PC${i} : ${n(X[i - 1], 10)}, passerelle ${n(X[i - 1], 254)}`).join('\n')],
   ...L.map(i => [`Configure les trois interfaces de R${i}.`, N => ifIp(N, 'R' + i, n(X[i - 1], 254)) && { 1: ['10.0.0.1', '10.0.0.10'], 2: ['10.0.0.2', '10.0.0.5'], 3: ['10.0.0.6', '10.0.0.9'] }[i].every(a => ifIp(N, 'R' + i, a, M30)), 'Regarde les ports sur le plan. Les liaisons passent en « up » quand les deux côtés sont allumés.', cli(i).slice(0, 12).join('\n')]),
   ['Active OSPF (zone 0) : chaque routeur a deux voisins.', N => { const nb = S.build(N).ospf.nb; return ['R1', 'R2', 'R3'].every(r => (nb[r] || []).length === 2); }, 'Sur chaque routeur : router ospf 1, puis une ligne network par réseau branché, avec le masque générique (inverse du masque) et area 0. /30 → 0.0.0.3.', 'Sur R1 :\n' + cli(1).slice(12, -1).join('\n')],
   ['Les trois PC communiquent.', N => ping(N, 'PC1', 'PC2') && ping(N, 'PC2', 'PC3') && ping(N, 'PC1', 'PC3') && ['R1', 'R2', 'R3'].every(r => D(N, r).ospf && !D(N, r).routes.length), 'Les LAN doivent aussi être annoncés dans OSPF. « show ip route » : les réseaux appris ont un O. N\'ajoute pas de route statique.', 'show ip route'], gSave('R1', 'R2', 'R3')],
  sol: { devs: { R1: P(500, 90), R2: P(280, 280), R3: P(720, 280), PC1: P(760, 80), PC2: P(120, 400), PC3: P(880, 400) }, links: [['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 'g0/2', 'R3', 'g0/1'], ['R3', 'g0/2', 'R1', 'g0/2'], ['PC1', '', 'R1', 'g0/0'], ['PC2', '', 'R2', 'g0/0'], ['PC3', '', 'R3', 'g0/0']], pc: Object.fromEntries(L.map(i => ['PC' + i, st(n(X[i - 1], 10), n(X[i - 1], 254))])), cli: { R1: cli(1), R2: cli(2), R3: cli(3) } },
  learn: ['OSPF apprend les routes tout seul et trouve un autre chemin en cas de panne. Essaie : supprime le câble R1–R2, puis renvoie un ping.', 'Le masque générique est l\'inverse du masque : /30 → 0.0.0.3.'] }; } },

{ id: 'nat', niv: 4, min: 25, t: 'Donner Internet à tout le réseau (PAT)', def: { a: 1 }, f: v => ({
  ctx: 'Le fournisseur d\'accès a installé son routeur (FAI) et te donne une seule adresse publique. Tous les postes doivent sortir avec cette adresse. L\'appareil WEB représente un site sur Internet ; FAI et WEB sont déjà réglés et verrouillés.',
  plan: [['Appareil', 'Adresse', 'Passerelle'], ['PC1', n(v.a, 10) + '/24', n(v.a, 254)], ['PC2', n(v.a, 11) + '/24', n(v.a, 254)], ['R1 côté LAN', n(v.a, 254) + '/24', '—'], ['R1 côté Internet', '203.0.113.2/30', '203.0.113.1 (FAI)'], ['WEB (Internet)', '198.51.100.10', '—']],
  start: { devs: { FAI: P(720, 90), WEB: P(910, 90) }, links: [['FAI', 'g0/1', 'WEB', '']], pc: { WEB: { ip: '198.51.100.10', mask: M24, gw: '198.51.100.1', dns: null } }, srv: { WEB: { web: true } }, cli: { FAI: ['hostname FAI', ...int('g0/0', '203.0.113.1', M30), ...int('g0/1', '198.51.100.1')] }, lock: ['FAI', 'WEB'] },
  goals: [gPose('2 PC, 1 switch et 1 routeur', 'PC1', 'PC2', 'SW1', 'R1'), gCab('Câble : PC1, PC2 et R1 sur SW1, puis R1 vers FAI.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['R1', 'SW1'], ['R1', 'FAI']), gPc('PC1', n(v.a, 10), n(v.a, 254)), gPc('PC2', n(v.a, 11), n(v.a, 254)),
   ['Configure les deux interfaces de R1.', N => ifIp(N, 'R1', n(v.a, 254)) && ifIp(N, 'R1', '203.0.113.2', M30), '/30 = 255.255.255.252 côté FAI.', [...int('g0/0', n(v.a, 254)), ...int('g0/1', '203.0.113.2', M30)].join('\n')],
   ['Sur R1, ajoute la route par défaut vers le FAI.', N => D(N, 'R1').routes.some(r => r.net === 0 && r.mask === 0), '0.0.0.0 0.0.0.0 = « tout ce que je ne connais pas ».', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1'],
   ['Sur R1, indique le côté intérieur et le côté extérieur du NAT.', N => nat(N, 'R1'), 'Une commande sur chaque interface : inside côté LAN, outside côté FAI.', 'interface g0/0\nip nat inside\ninterface g0/1\nip nat outside'],
   ['Sur R1, active le PAT : PC1 et PC2 ouvrent le site 198.51.100.10.', N => natRule(N, 'R1') && ['PC1', 'PC2'].every(p => has(N, p) && S.ping(N, p, '198.51.100.10', { proto: 'tcp', dport: 80 }).ok), 'D\'abord une ACL qui désigne les adresses à traduire, puis la règle NAT avec « overload » : plusieurs postes partagent une seule adresse, grâce aux numéros de port.', `access-list 1 permit ${n(v.a, 0)} 0.0.0.255\nip nat inside source list 1 interface g0/1 overload`], gSave('R1')],
  sol: { devs: { PC1: P(90, 380), PC2: P(330, 390), SW1: P(210, 220), R1: P(460, 90) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'FAI', 'g0/0']], pc: { PC1: st(n(v.a, 10), n(v.a, 254)), PC2: st(n(v.a, 11), n(v.a, 254)) }, cli: { R1: ['interface g0/0', `ip address ${n(v.a, 254)} ${M24}`, 'ip nat inside', 'no shutdown', 'exit', 'interface g0/1', `ip address 203.0.113.2 ${M30}`, 'ip nat outside', 'no shutdown', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', `access-list 1 permit ${n(v.a, 0)} 0.0.0.255`, 'ip nat inside source list 1 interface g0/1 overload'] } },
  learn: ['Une adresse privée (192.168…) ne circule pas sur Internet : le NAT la remplace.', 'overload = PAT : un numéro de port par connexion.', 'show ip nat translations montre les traductions.'] }) },

{ id: 'pme', niv: 5, min: 60, t: 'Projet : le réseau complet d\'une PME', def: { a: 10, b: 20, c: 30 }, f: v => { const A = n(v.a, 254), B = n(v.b, 254), C = n(v.c, 254), s = n(v.c, 5); return {
  ctx: 'Une PME emménage. Deux services (administration et production) sur deux étages, un serveur intranet, et Internet pour tout le monde. Tu montes tout, de la prise au site web. FAI et WEB sont déjà réglés et verrouillés.',
  plan: [['VLAN', 'Réseau', 'Passerelle (R1)'], ['10 Administration (PC1, SW1)', n(v.a, 0) + '/24 · DHCP', A], ['20 Production (PC2, SW2)', n(v.b, 0) + '/24 · DHCP', B], ['30 Serveurs (SRV1, SW1)', 'SRV1 = ' + s + '/24', C], ['R1 vers FAI', '203.0.113.2/30', '203.0.113.1']],
  start: { devs: { FAI: P(720, 80), WEB: P(910, 80) }, links: [['FAI', 'g0/1', 'WEB', '']], pc: { WEB: { ip: '198.51.100.10', mask: M24, gw: '198.51.100.1', dns: null } }, srv: { WEB: { web: true } }, cli: { FAI: ['hostname FAI', ...int('g0/0', '203.0.113.1', M30), ...int('g0/1', '198.51.100.1')] }, lock: ['FAI', 'WEB'] },
  goals: [gPose('2 PC, 1 serveur, 2 switchs et 1 routeur', 'PC1', 'PC2', 'SRV1', 'SW1', 'SW2', 'R1'), gCab('Câble : PC1, SRV1, SW2 et R1 sur SW1 ; PC2 sur SW2 ; R1 vers FAI.', ['PC1', 'SW1'], ['SRV1', 'SW1'], ['SW2', 'SW1'], ['R1', 'SW1'], ['PC2', 'SW2'], ['R1', 'FAI']),
   ['VLAN 10, 20 et 30 : chaque poste dans le bon VLAN.', N => acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'SRV1', 30) && acc(N, 'SW2', 'PC2', 20), 'Crée les VLAN sur les deux switchs, puis mets les ports des postes en access.', ['vlan 10', 'vlan 20', 'vlan 30', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 30)].join('\n')],
   ['Trunks : SW1–SW2 (des deux côtés) et SW1–R1.', N => trk(N, 'SW1', 'SW2') && trk(N, 'SW2', 'SW1') && trk(N, 'SW1', 'R1'), 'Tout lien qui transporte plusieurs VLAN est un trunk.', trunk('g0/1').concat(trunk('g0/2')).join('\n')],
   ['Sur R1 : une sous-interface par VLAN, et l\'interface vers le FAI.', N => ifIp(N, 'R1', A) && ifIp(N, 'R1', B) && ifIp(N, 'R1', C) && ifIp(N, 'R1', '203.0.113.2', M30), 'Allume l\'interface physique, puis encapsulation et adresse sur chaque sous-interface.', ['interface g0/0', 'no shutdown', 'exit', ...sub(10, A), ...sub(20, B), ...sub(30, C), ...int('g0/1', '203.0.113.2', M30)].join('\n')],
   [`Règle SRV1 : ${s}/24, passerelle ${C}. Active le web et le DNS (intranet.pme.local → ${s}).`, N => { const d = D(N, 'SRV1'); return pc(N, 'SRV1', s, M24, C) && d.web && d.dnsOn && (d.recs || []).some(r => r[0] === 'intranet.pme.local' && r[1] === s); }, 'Onglets « Configuration IP » et « Services » de SRV1.', `Adresse ${s}, masque ${M24}, passerelle ${C} ; web activé ; DNS activé + enregistrement A`],
   [`Sur R1 : un pool DHCP pour chaque VLAN de postes, avec SRV1 comme DNS. PC1 et PC2 ont une adresse.`, N => lease(N, 'PC1', n(v.a, 0)) && lease(N, 'PC2', n(v.b, 0)) && D(N, 'PC1').dns === ip(s) && D(N, 'PC2').dns === ip(s), 'Deux pools : R1 choisit le bon selon la sous-interface par laquelle arrive la demande.', [`ip dhcp pool ADMIN`, `network ${n(v.a, 0)} ${M24}`, `default-router ${A}`, `dns-server ${s}`, 'exit', 'ip dhcp pool PROD', `network ${n(v.b, 0)} ${M24}`, `default-router ${B}`, `dns-server ${s}`].join('\n')],
   ['PC1 et PC2 ouvrent http://intranet.pme.local.', N => web(N, 'PC1', 'intranet.pme.local') && web(N, 'PC2', 'intranet.pme.local'), 'Avance par étapes : ping de la passerelle, ping de SRV1, nslookup, puis curl.', 'curl http://intranet.pme.local'],
   ['PC1 et PC2 ouvrent le site Internet 198.51.100.10 (route par défaut et PAT).', N => natRule(N, 'R1') && ['PC1', 'PC2'].every(p => has(N, p) && S.ping(N, p, '198.51.100.10', { proto: 'tcp', dport: 80 }).ok), 'inside sur chaque sous-interface, outside vers le FAI, une ACL qui autorise les réseaux internes, la règle overload et la route par défaut.', ['interface g0/0.10', 'ip nat inside', 'interface g0/0.20', 'ip nat inside', 'interface g0/1', 'ip nat outside', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'access-list 1 permit 192.168.0.0 0.0.255.255', 'ip nat inside source list 1 interface g0/1 overload'].join('\n')], gSave('R1', 'SW1', 'SW2')],
  sol: { devs: { R1: P(480, 80), SW1: P(330, 230), SW2: P(680, 260), PC1: P(110, 330), SRV1: P(320, 410), PC2: P(850, 400) }, links: [['PC1', '', 'SW1', 'f0/1'], ['SRV1', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['SW1', 'g0/2', 'SW2', 'g0/1'], ['PC2', '', 'SW2', 'f0/1'], ['R1', 'g0/1', 'FAI', 'g0/0']], pc: { SRV1: st(s, C, s), PC1: 'dhcp', PC2: 'dhcp' }, srv: { SRV1: { web: true, dnsOn: true, recs: [['intranet.pme.local', s]] } },
   cli: { SW1: ['vlan 10', 'vlan 20', 'vlan 30', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 30), ...trunk('g0/1'), ...trunk('g0/2')], SW2: ['vlan 10', 'vlan 20', 'vlan 30', 'exit', ...accs('f0/1', 20), ...trunk('g0/1')],
    R1: ['interface g0/0', 'no shutdown', 'exit', ...[[10, A], [20, B], [30, C]].flatMap(([k, a]) => [...sub(k, a).slice(0, -1), 'ip nat inside', 'exit']), 'interface g0/1', `ip address 203.0.113.2 ${M30}`, 'ip nat outside', 'no shutdown', 'exit', 'ip dhcp pool ADMIN', `network ${n(v.a, 0)} ${M24}`, `default-router ${A}`, `dns-server ${s}`, 'exit', 'ip dhcp pool PROD', `network ${n(v.b, 0)} ${M24}`, `default-router ${B}`, `dns-server ${s}`, 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'access-list 1 permit 192.168.0.0 0.0.255.255', 'ip nat inside source list 1 interface g0/1 overload'] } },
  learn: ['Un réseau d\'entreprise se monte par couches : câbles, VLAN, trunks, adresses, services, puis Internet.', 'Tester après chaque étape évite de chercher une panne dans tout le réseau à la fin.'] }; } }
];
E.sort((x, y) => x.niv - y.niv);

/* Construction d'un réseau à partir d'une description (départ d'un exercice, solution, tests) */
const kindOf = id => /^R\d|^FAI/.test(id) ? 'router' : /^SW/.test(id) ? 'switch' : /^SRV|^WEB/.test(id) ? 'srv' : 'pc';
function mk(id, k) { if (k === 'router') return S.newDev('router', id, '2911'); if (k === 'switch') return S.newDev('switch', id); const d = S.newPC(id); d.dhcp = false; if (k === 'srv') { d.role = 'srv'; d.recs = []; d.dhcpC = null; } return d; }
function setSrv(d, o) { if ('web' in o) d.web = !!o.web; if ('dnsOn' in o) d.dnsOn = !!o.dnsOn; if (o.recs) d.recs = o.recs.map(r => r.slice()); if (o.dhcp) { const p = o.dhcp, nt = ip(p.net), f = ip(p.first); d.dhcpOn = true; d.dhcpC = p; d.leases = d.leases || []; d.dhcp0 = 0; d.dhcpPool = 1; d.dhcp = { pools: { P: { net: nt, mask: ip(p.mask), gw: ip(p.gw), dns: ip(p.dns) } }, excl: f > nt + 1 ? [[nt + 1, f - 1]] : [] }; } }
function apply(N, o) {
  N.pos = N.pos || {}; for (const [id, p] of Object.entries(o.devs || {})) { if (!N.devs[id]) N.devs[id] = mk(id, kindOf(id)); N.pos[id] = { x: p.x, y: p.y }; }
  for (const [a, ia, b, ib] of o.links || []) N.links.push([a, ia ? S.parseIf(ia).base : 'nic', b, ib ? S.parseIf(ib).base : 'nic']);
  for (const [id, c] of Object.entries(o.pc || {})) { const d = N.devs[id]; if (c === 'dhcp') { d.dhcp = true; continue; } if (d.role !== 'srv') d.dhcp = false; d.ip = ip(c.ip); d.mask = ip(c.mask); d.gw = c.gw ? ip(c.gw) : null; d.dns = c.dns ? ip(c.dns) : null; }
  for (const [id, c] of Object.entries(o.srv || {})) setSrv(N.devs[id], c);
  const errs = []; for (const [id, L] of Object.entries(o.cli || {})) { const d = N.devs[id]; d.mode = 'priv'; for (const l of ['configure terminal', ...L, 'end']) { const r = S.execRaw(N, id, l); if (/^\s*[%^]|Invalid|Incomplete/m.test((r.out || '').replace(/^%(LINK|LINEPROTO|SYS|OSPF|DUAL|DHCP)[^\n]*$/gm, ''))) errs.push(id + ' : ' + l + ' → ' + r.out); d.pend = null; } d.mode = 'user'; d.cur = null; d.seen = {}; d.startup = S.snap(d); }
  for (const d of Object.values(N.devs)) if (d.kind === 'pc' && d.role !== 'srv' && d.dhcp) S.execRaw(N, d.id, 'ipconfig /renew');
  if (o.lock) N.lock = o.lock.slice(); return errs;
}
const vals = (e, rnd) => rnd ? (e.rnd ? e.rnd() : abc()) : Object.assign({}, e.def);
function start(e, v) { const N = { devs: {}, links: [], pos: {}, v }, d = e.f(v); if (d.start) apply(N, d.start); return N; }
return { E, start, vals, apply, mk, setSrv, kindOf };
})();
