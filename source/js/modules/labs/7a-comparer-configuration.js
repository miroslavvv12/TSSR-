/* =====================================================================
   Comparer une vraie configuration (show running-config) à l'objectif d'un lab. Sans page.
   Le principe : le lab est résolu dans une copie, l'appareil choisi y est remplacé par la configuration collée, et on regarde quels objectifs tiennent.
   Un écart n'est une erreur que s'il empêche un objectif : on remet les écarts un par un, et ceux qui ne gênent rien sont annoncés « sans conséquence ».
   - CompareIOS.cisco(lab, N) et CompareIOS.reseau(exercice, valeurs) : le lab résolu, ses objectifs, ses appareils ;
   - CompareIOS.compare(lab résolu, appareil, texte) : le rapport.
   Les phrases sont dans 7b-expliquer-un-ecart.js.
   ===================================================================== */
const CompareIOS = (() => {
const S = CiscoSim, { ip2n, n2ip } = S, X = S._;
const sansPend = (k, v) => k === 'pend' ? undefined : v, copie = N => { const c = JSON.parse(JSON.stringify(N, sansPend)); S.fixup(c); return c; };
const essai = (f, N) => { try { return !!f(N); } catch (e) { return false; } };
const reglable = d => (d.kind === 'router' && !d.fw && d.role !== 'net') || d.kind === 'switch';

/* ---------- Le lab résolu ---------- */
/* Les pings, telnet et curl des postes sont refaits : leur ancien résultat ne prouve rien sur la nouvelle configuration. */
function rejoue(N, postes) {
  for (const d of Object.values(N.devs)) { const s = d.seen || {}, K = Object.keys(s).filter(k => /^(ping|curl|telnet|ssh|via|pingKO) /.test(k)); if (d.kind === 'pc') for (const k of K) delete s[k];
    else for (const k of K) if (/^ping \d/.test(k) && s[k]) { const m = d.mode, c = d.cur; d.mode = 'priv'; S.exec(N, d.id, k); d.pend = null; d.mode = m; d.cur = c; } }
  for (const [id, L] of postes) if (L.some(l => /renew/.test(l)) && N.devs[id].dhcp) S.exec(N, id, 'ipconfig /release');   // chacun redemande une adresse, comme au départ
  for (const [id, L] of postes) for (const l of L) S.exec(N, id, l);
  for (const d of Object.values(N.devs)) d.pend = null;
}
function cisco(lab, N0) {
  const sol = CiscoLabs.modele(lab), T = lab.tasks; if (!sol || !T.length) return null;
  const N = CiscoLabs.depart(lab, N0), av = {}; for (const id of lab.devs) av[id] = N.devs[id] && S.snap(N.devs[id]);
  for (const [id, L] of sol) for (const l of L) { S.exec(N, id, l); T.forEach(t => essai(t[2], N)); }
  const postes = sol.filter(([id]) => N.devs[id].kind === 'pc');
  return fini({ N, postes, buts: T.map(t => ({ t: t[0], ok: t[2] })) }, lab.devs, id => av[id]);
}
/* Un objectif de « Monter un réseau » qui se tape (afficher, tester) : ses commandes sont dans sa réponse, « (PC1) ping … ». Rend celles des postes. */
function geste(N, g) {
  const o = [], L = s => (s.match(/\b[A-Z]+\d+\b/g) || []).filter(x => N.devs[x]); let ou = L(g[0]);
  for (const l of g[3].split('\n')) { const m = /^\(([^)]*)\)\s*(.*)$/.exec(l), c = m ? m[2] : l; if (m) ou = L(m[1]); if (!c.trim()) continue;
    for (const id of ou) { const d = N.devs[id], K = [c]; if (/^copy run/.test(c)) K.push(''); if (/^ssh /.test(c)) K.push('Tssr-2026', 'exit'); if (d.kind !== 'pc') d.mode = 'priv'; else o.push([id, K]); for (const x of K) S.exec(N, id, x); } }
  return o;
}
function reseau(e, v) {
  const E = NetExos, d = e.f(v), N0 = E.start(e, v), N = E.start(e, v); E.apply(N, d.sol);
  const postes = Object.values(N.devs).filter(p => p.kind === 'pc' && p.role !== 'srv' && p.dhcp).map(p => [p.id, ['ipconfig /renew']]);
  for (const g of d.goals) if (!essai(g[1], N)) postes.push(...geste(N, g));
  return fini({ N, postes, buts: d.goals.map(g => ({ t: g[0], ok: g[1] })) }, Object.keys(N.devs).filter(i => !(N.lock || []).includes(i)), id => N0.devs[id] ? S.snap(N0.devs[id]) : '');
}
/* Les appareils à comparer : ceux dont dépend un objectif, d'abord ceux que le lab demande de régler */
function fini(R, ids, avant) {
  R.base = R.buts.map(b => essai(b.ok, R.N)); R.appareils = [];
  for (const id of ids) { const d = R.N.devs[id]; if (!d || !reglable(d)) continue; const vide = evalue(R, installe(R, id, 'version 15.1').N), tient = vide.map((x, i) => R.base[i] && !x); if (tient.some(Boolean)) R.appareils.push({ id, kind: d.kind, nom: d.hostname, regle: avant(id) !== S.snap(d), tient }); }
  R.appareils.sort((a, b) => b.regle - a.regle); return R;
}

/* ---------- Installer une configuration dans une copie du lab résolu ---------- */
function installe(R, id, texte) {
  const N = copie(R.N), m = N.devs[id], d = S.newDev(m.kind, id, m.model); d.seen = m.seen; if (m.nom) d.nom = m.nom; N.devs[id] = d; const note = {}; if (m.rsa) { d.rsa = m.rsa; note.rsa = !/crypto key generate/i.test(texte); } const r = S.charge(N, id, texte); d.seen = Object.assign({}, m.seen);
  /* Ce qu'une configuration ne montre pas : les mots de passe chiffrés, la clé RSA, les adresses MAC apprises */
  const cache = (o, k, w, quoi) => { const p = o && o[k]; if (!p || !X.dejaCh(p)) return; const x = w && w[k]; if (x && X.pwOk(p, x)) { o[k] = x; return; } if (/Qb5LzN9Xm0$/.test(p)) return; if (x) o[k] = x; (note.mdp = note.mdp || []).push(quoi); };
  cache(d, 'secret', m, 'enable secret'); cache(d, 'enpw', m, 'enable password'); cache(d.con, 'pw', m.con, 'console'); cache(d.vty, 'pw', m.vty, 'lignes vty'); for (const u of Object.keys(d.users || {})) cache(d.users[u], 'pw', (m.users || {})[u] || {}, 'utilisateur ' + u);
  for (const [n, i] of Object.entries(d.ifs)) if (i.ps && i.ps.macs && i.ps.macs.length) { const j = (m.ifs[n] || {}).ps; i.ps.macs = j ? j.macs.slice() : []; }
  /* Les utilisateurs SNMP version 3 n'y sont pas écrits non plus. Une sauvegarde TFTP suit l'appareil : elle est refaite avec la configuration collée. */
  const us = ((m.plus || {}).snmp || {}).u; if (us) { (d.plus = d.plus || {}).snmp = Object.assign({}, d.plus.snmp, { u: us }); note.snmp = 1; }
  const av = X.ADM.texte(R.N, m), ap = X.ADM.texte(N, d); for (const s of Object.values(N.devs)) for (const f of Object.values(s.fich || {})) if (f.x === av && f.de === id) f.x = ap;
  S.surveille(N); d.startup = S.snap(d); return { N, d, r, note };
}
function evalue(R, N) { rejoue(N, R.postes); return R.buts.map(b => essai(b.ok, N)); }

/* ---------- Découper une configuration en éléments : un réglage = une clé, ses lignes ---------- */
const VIDE = /^(version|building|current|using|!|end$|no service |service timestamps debug|ip classless|no ip address|duplex auto|speed auto|log-adjacency|description$|line aux)/i;
const SEUL = [/^tunnel (?:source|mode|destination|protection)/, /^crypto map(?= \S+$)/, /^ipv6 route \S+/, /^ipv6 nd (?:prefix \S+|ra suppress)/, /^ipv6 ospf (?:cost|priority|hello-interval|dead-interval|\d+ area)/, /^service timestamps log/, /^clock (?:timezone|summer-time)/, /^ntp (?:master|source|server \S+)/, /^logging (?:trap|buffered|console|facility|source-interface)/, /^snmp-server (?:location|contact|community \S+|host \S+|group \S+ v3 \S+|enable traps snmp)/, /^ip dhcp snooping (?:vlan|limit rate)/, /^ip arp inspection (?:vlan|validate|filter \S+|limit)/, /^errdisable recovery interval/, /^spanning-tree portfast (?:bpduguard )?default/, /^spanning-tree (?:portfast|bpduguard)/, /^ip route \S+ \S+/, /^(no )?ip domain-lookup/, /^enable \S+/, /^username \S+/, /^ip nat inside source list \S+/, /^ip nat pool \S+/, /^ip nat inside source static (?:(?:tcp|udp) \S+ \S+|\S+)/, /^access-list \S+/, /^spanning-tree vlan \S+ priority/, /^spanning-tree mode/, /^banner \S+/, /^ip (?:default-gateway|domain-name|ssh version)/, /^hostname/, /^login block-for/, /^security passwords min-length/, /^service password-encryption/, /^ip routing/,
  /^ip address \S+ \S+ secondary/, /^ip address/, /^encapsulation/, /^switchport (?:access vlan|mode|trunk native vlan|trunk allowed vlan|voice vlan|port-security (?:maximum|violation|mac-address sticky)|port-security)/, /^ip access-group \S+ (?:in|out)/, /^ip nat (?=inside|outside)/, /^standby \d+ (?:ip|priority|preempt|track \S+)/, /^standby version/, /^glbp \d+ (?:ip|priority|preempt|load-balancing)/, /^(?:clock rate|bandwidth|description|duplex|speed|channel-group|name)/, /^ip ospf (?:cost|priority|hello-interval|dead-interval|\d+ area)/, /^ip helper-address/,
  /^version/, /^router-id/, /^eigrp router-id/, /^network \S+/, /^(?:password|login|logging synchronous|exec-timeout|history size|transport input|access-class)/];
const cle = l => { if (/^crypto isakmp key/.test(l)) return 'crypto isakmp key address ' + l.replace(/^.* address /, ''); if (/^ip access-group/.test(l)) return 'ip access-group ' + l.split(' ')[3]; if (/^ip nat (inside|outside)$/.test(l)) return 'ip nat'; if (/^ipv6 address \S+ link-local/.test(l)) return 'ipv6 address link-local'; if (/^switchport port-security mac-address sticky \S/.test(l)) return ''; for (const r of SEUL) { const m = r.exec(l); if (m) return m[0].trim(); } return l; };
const TETES = [[/^interface (.+)/, m => 'interface ' + m[1]], [/^router (rip|ospf|eigrp)/, m => 'router ' + m[1]], [/^ipv6 router ospf/, () => 'ipv6 router ospf'], [/^line con/, () => 'line con'], [/^line vty/, () => 'line vty']], ENTIER = /^(vlan \d+|arp access-list \S+|ip access-list \S+ \S+|ip dhcp pool \S+|crypto (isakmp policy|ipsec|map|ikev2 \w+) \S+ ?.*)$/, cleE = l => /^crypto ipsec transform-set/.test(l) ? l.split(' ').slice(0, 4).join(' ') : l;
/* clé → { b : bloc, h : ligne d'en-tête, k : réglage, L : lignes } */
function elements(N, d) {
  const clair = Object.assign({}, d, { pwenc: false }), T = X.runCfg(N, clair).split('\n'), M = new Map(); let b = '', h = '', ent = null;
  const met = (k, l) => { const c = b + '|' + k; if (!M.has(c)) M.set(c, { c, b, h, k, L: [] }); M.get(c).L.push(l); };
  if (d.pwenc) met('service password-encryption', 'service password-encryption');
  for (const brut of T) {
    let l = brut.trim(); if (!l || l === '!') continue; const ind = brut[0] === ' ';
    if (!ind) { b = h = ''; ent = null; const t = TETES.find(([r]) => r.test(l)); if (t) { b = t[1](t[0].exec(l)); h = l; const phys = /^interface (Gig|Fast|Ser)[^.]*$|^interface Vlan1$|^line con/.test(l); if (!phys) met('#', l); continue; } if (ENTIER.test(l)) { ent = cleE(l); met(ent, l); continue; } }
    else if (ent) { const b0 = b; b = ''; met(ent, ' ' + l); b = b0; continue; }
    if (VIDE.test(l) && !(b && /^version/.test(l)) || /^line aux/.test(h)) continue;
    if (d.secret && /^enable secret/.test(l) && !X.dejaCh(d.secret)) l = 'enable secret ' + d.secret;
    const u = /^username (\S+)(.*) secret 5 /.exec(l); if (u && d.users[u[1]] && !X.dejaCh(d.users[u[1]].pw)) l = `username ${u[1]}${u[2]} secret ${d.users[u[1]].pw}`;
    const k = cle(l); if (k) met(k, l);
  }
  return M;
}
/* L'inverse : un texte que le simulateur peut relire. Une interface de routeur est éteinte d'origine : son en-tête suffit à dire qu'elle est allumée. */
const RB = [/^\|/, /^interface /, /^router rip/, /^router ospf/, /^router eigrp/, /^ipv6 router ospf/, /^line con/, /^line vty/], APRES = /^\|(ipv6 route|ip (default-gateway|route|nat|access-list)|access-list|banner|login|ip routing)/;
const RI = [/^encapsulation/, /^no switchport/, /^ip address (?!.*secondary)/, /^ip address/, /^switchport trunk/, /^switchport access/, /^switchport mode/, /^switchport port-security$/, /^switchport/, /^standby version/, /^standby \d+ ip/, /^glbp \d+ ip/, /^(?!shutdown|channel-group)/, /^channel-group/, /^shutdown/];
const RG = [/^hostname/, /^ip routing|^ipv6 unicast-routing/, /^vlan /, /^crypto isakmp/, /^crypto ikev2 proposal/, /^crypto ikev2 policy/, /^crypto ikev2 keyring/, /^crypto ikev2/, /^crypto ipsec transform/, /^crypto ipsec/, /^crypto map/, /^(?!ip nat|ip route|access-list|ip access-list)/, /^ip nat pool/, /^ip route/, /^ip access-list|^access-list/, /^ip nat/];
const rang = (R, x) => { const k = R.findIndex(r => r.test(x)); return k < 0 ? R.length : k; };
function compose(M, d) {
  const E = [...M.values()], blocs = [...new Set(E.map(e => e.b))]; if (d) for (const n of Object.keys(d.ifs)) if (/^(Gig|Ser)[^.]*$/.test(n) && d.kind === 'router' && !blocs.includes('interface ' + n) || n === 'Vlan1' && !blocs.includes('interface Vlan1')) blocs.push('interface ' + n);
  blocs.sort((a, b) => rang(RB, a ? a : '|') - rang(RB, b ? b : '|') || (/^interface/.test(a) && /^interface/.test(b) ? X.ifSort(a.slice(10), b.slice(10)) : 0)); const o = ['version 15.1'], fin = [];
  for (const b of blocs) { const L = E.filter(e => e.b === b).sort((x, y) => (x.k === '#' ? -1 : 0) - (y.k === '#' ? -1 : 0) || rang(b ? RI : RG, x.k) - rang(b ? RI : RG, y.k)); if (!b) { for (const e of L) (APRES.test('|' + e.k) ? fin : o).push(...e.L); continue; } if (/^line/.test(b)) { o.push('!', ...fin.splice(0)); } const t = L.find(e => e.k === '#'); o.push('!', t ? t.L[0] : /^line con/.test(b) ? 'line con 0' : b, ...L.filter(e => e.k !== '#').flatMap(e => e.L.map(x => ' ' + x))); }
  return o.concat(fin.length ? ['!', ...fin] : [], 'end').join('\n');
}

/* ---------- Le texte collé ---------- */
const ENT_VLAN = /^VLAN\s+Name\s+Status/i, LIG_VLAN = /^\s*(\d{1,4})\s+(\S+)\s+(active|act\/|suspended|sus\/)/i;
/* « show vlan brief » collé avec la configuration : ses VLAN deviennent des lignes de configuration */
function nettoie(texte) {
  const out = [], vl = []; let tab = false; for (const l of String(texte).replace(/\r/g, '').replace(/ *--More-- *(?:[\b]+ *[\b]*)?/gi, '').split('\n')) { if (ENT_VLAN.test(l.trim())) { tab = true; out.push(''); continue; } const m = LIG_VLAN.exec(l); if (m) { if (+m[1] > 1 && +m[1] < 1002) vl.push([+m[1], m[2]]); tab = true; out.push(''); continue; }
    if (tab && (/^[\s-]*$/.test(l) || /^\s+(Fa|Gi|Po|Et)/.test(l))) { out.push(''); continue; } tab = false; out.push(l); }
  return { L: out, vl };
}
/* Le vrai appareil n'a pas toujours les mêmes noms de ports que celui du lab (Fa0/0, Gi0/0/0, Gi1/0/1…) : si le lab a le port de même numéro, on le lit comme lui. Rend [[préfixe lu, préfixe du lab]]. */
const PREF = { router: [[/^(?:Ethernet0\/|FastEthernet0\/|GigabitEthernet0\/0\/)$/, 'GigabitEthernet0/'], [/^Serial(?:\d\/|\d\/\d\/)$/, 'Serial0/0/']], switch: [[/^(?:Ethernet0\/|FastEthernet1\/0\/|GigabitEthernet1\/0\/)$/, 'FastEthernet0/'], [/^(?:GigabitEthernet1\/1\/|TenGigabitEthernet1\/1\/)$/, 'GigabitEthernet0/']] };
const ligneIf = l => { const m = /^\s*interface\s+([a-z]+)\s*([\d\/]+?)(\d+)(?:\.\d+)?\s*$/i.exec(l); if (!m) return null; const t = ['Ethernet', 'FastEthernet', 'GigabitEthernet', 'TenGigabitEthernet', 'Serial'].filter(x => x.toLowerCase().startsWith(m[1].toLowerCase())); return t.length === 1 && /\/$/.test(m[2]) ? { p: t[0] + m[2], n: m[3] } : null; };
function adapte(L, m) {
  L = L.map(l => /^\s*(enable|username)\b/i.test(l) ? l.replace(/\bsecret [489] \S+/i, 'secret 5 $1$0000$0000000000000000000000') : l);   // chiffrement récent : illisible lui aussi
  const P = {}; for (const l of L) { const i = ligneIf(l); if (i) (P[i.p] = P[i.p] || []).push(i.n); } const o = [];
  for (const p of Object.keys(P)) { if (P[p].some(n => m.ifs[p + n])) continue; const x = PREF[m.kind].find(([re]) => re.test(p)); if (x && !P[x[1]] && !o.some(y => y[1] === x[1]) && P[p].some(n => m.ifs[x[1] + n])) o.push([p, x[1]]); }
  if (!o.length) return { L, noms: o };
  const COURT = { Ethernet: 'e(?:thernet)?', FastEthernet: 'f(?:a(?:stethernet)?)?', GigabitEthernet: 'g(?:i(?:gabitethernet)?)?', TenGigabitEthernet: 'te(?:ngigabitethernet)?', Serial: 's(?:e(?:rial)?)?' }, re = o.map(([a, b]) => { const k = /^(\D+)(.*)$/.exec(a); return [new RegExp('\\b' + COURT[k[1]] + '\\s*' + k[2].replace(/\//g, '\\/') + '(?=\\d+(?:\\.\\d+)?(?:\\s|$))', 'gi'), b]; });
  return { L: L.map(l => /^\s*(description|banner|hostname|remark|name)\b/i.test(l) ? l : re.reduce((t, [x, b]) => t.replace(x, b), l)), noms: o };
}
const estRun = L => L.some(l => /^(building|current) configuration|^version \d/i.test(l.trim())), nomDe = L => { const m = L.map(l => /^\s*(?:\S+[>#]\s*)?hostname\s+(\S+)/i.exec(l)).filter(Boolean); return m.map(x => x[1]); };
/* Quel appareil du lab est-ce ? D'après son nom, sinon d'après le genre de ses ports */
function devine(R, texte) {
  const L = nettoie(texte).L, n = nomDe(L)[0], A = R.appareils; if (n) { const a = A.find(a => a.nom.toLowerCase() === n.toLowerCase() || a.id.toLowerCase() === n.toLowerCase()); if (a) return { id: a.id, sur: 1 }; }
  const g = genre(L), a = A.find(a => a.kind === g) || A[0]; return a ? { id: a.id, sur: 0 } : null;
}
const genre = L => L.some(l => /^\s*(switchport|spanning-tree portfast|interface (fa|fastethernet) ?0\/([5-9]|[12]\d))/i.test(l)) ? 'switch' : L.some(l => /^\s*(router (rip|ospf|eigrp)|crypto|interface tunnel|ipv6 (router|unicast-routing|nd)|ip nat|encapsulation|clock rate|interface ser)/i.test(l)) ? 'router' : '';
/* Numéro de la ligne collée qui a donné ce réglage */
function situe(L, b, l) {
  const nu = x => x.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^\S+[>#] ?/, ''), v = nu(l), can = x => { const m = /^interface (.+)$/.exec(nu(x)); return m ? 'interface ' + LectureIOS.canonIf(m[1]) : nu(x).replace(/^line con(sole)? 0.*/, 'line con').replace(/^line vty.*/, 'line vty').replace(/^((?:ipv6 )?router \w+).*/, '$1'); }, B = b ? can(b.replace(/^line con$/, 'line con 0')) : ''; let c = '';
  for (let k = 0; k < L.length; k++) { const x = L[k]; if (!x.trim()) continue; if (/^\s*!/.test(x)) { c = ''; continue; } const t = nu(x); if (/^(interface|router|ipv6 router|line|vlan \d+|ip access-list|arp access-list|ip dhcp pool)(?: |$)/.test(t)) c = can(x); else if (!/^\s/.test(x) && L.some(y => /^\s+\S/.test(y))) c = ''; if (t === v && (!B || c === B)) return k + 1; }
  return 0;
}

/* ---------- Comparer ---------- */
function ecarts(A, B) {   // A : le modèle, B : la configuration collée. Un bloc absent d'un côté = un seul écart.
  const o = [], vus = new Set(), aBloc = (M, b) => [...M.values()].some(e => e.b === b);
  for (const c of new Set([...A.keys(), ...B.keys()])) { if (vus.has(c)) continue; const a = A.get(c), b = B.get(c), e = a || b; if (a && b && a.L.join('\n') === b.L.join('\n') || !a && /^service timestamps/.test(e.k)) continue;
    if (e.k === '#' && !(a && b)) { const K = [...(a ? A : B).keys()].filter(x => (a ? A : B).get(x).b === e.b); K.forEach(x => vus.add(x)); o.push({ K, bloc: e.b, k: '#', type: a ? 'manque' : 'trop', a: K.map(x => A.get(x)).filter(Boolean), b: K.map(x => B.get(x)).filter(Boolean) }); continue; }
    vus.add(c); o.push({ K: [c], bloc: e.b, k: e.k, type: !b ? 'manque' : !a ? 'trop' : 'change', a: a ? [a] : [], b: b ? [b] : [] }); }
  return o;
}
function compare(R, id, texte) {
  const { L: L0, vl } = nettoie(texte), { L, noms } = adapte(L0, R.N.devs[id]), ap = R.appareils.find(a => a.id === id), m = R.N.devs[id]; if (!L.join('').trim()) return { vide: 1 };
  if (new Set(nomDe(L)).size > 1) return { plusieurs: nomDe(L) }; const g = genre(L); if (g && g !== m.kind) return { genre: g, attendu: m.kind };
  const run = estRun(L), src = L.concat(vl.length ? ['!', ...vl.flatMap(([v, n]) => ['vlan ' + v, ' name ' + n, '!'])] : []).join('\n');
  const P = installe(R, id, src), A = elements(R.N, m), B = elements(P.N, P.d), note = P.note;
  if (!P.r.ok.length) return { illisible: 1, non: P.r.non };
  /* Un vrai switch garde ses VLAN dans vlan.dat : absents de show running-config, ils ne sont pas jugés */
  if (m.kind === 'switch' && run && !L.some(l => /^\s*vlan \d/i.test(l)) && !vl.length) { const V = [...A.values()].filter(e => /^vlan /.test(e.k)); if (V.length) { for (const k of [...B.keys()]) if (/^\|vlan /.test(k)) B.delete(k); for (const e of V) B.set(e.c, e); note.vlan = V.map(e => +e.k.slice(5)); } }
  const E = ecarts(A, B), avec = G => { const M = new Map(A); for (const e of G) for (const c of e.K) { const b = B.get(c); if (b) M.set(c, b); else M.delete(c); } return M; }, juge = G => { const N = installe(R, id, compose(avec(G), m)).N; return evalue(R, N); }, tient = r => r.every((x, i) => x || !base[i]);
  const base = juge([]), final = juge(E); let ok = [], ko = [];
  /* On garde les écarts tant que les objectifs tiennent. Ce qui reste est à corriger. */
  const trie = G => { if (!G.length) return; if (tient(juge(ok.concat(G)))) { ok = ok.concat(G); return; } if (G.length === 1) { ko.push(G[0]); return; } const k = G.length >> 1; trie(G.slice(0, k)); trie(G.slice(k)); };
  const ordre = { trop: 0, change: 1, manque: 2 }; trie(E.slice().sort((a, b) => ordre[a.type] - ordre[b.type]));
  for (let k = 0; k < ko.length && ko.length > 1 && ko.length < 9; k++) for (let j = k + 1; j < ko.length; j++) if (tient(juge(ok.concat([ko[k], ko[j]])))) { ok.push(ko[k], ko[j]); ko.splice(j, 1); ko.splice(k, 1); k = -1; break; }   // deux écarts qui vont ensemble : une ACL renommée et son emploi
  /* Une adresse différente du plan se dit toujours, même quand aucun objectif du lab ne la teste */
  let plan = ok.filter(e => e.k === 'ip address' && e.type !== 'trop'); ok = ok.filter(e => !plan.includes(e));
  /* Deux appareils avec la même adresse : le simulateur ne reproduit pas ce conflit, un vrai réseau en souffre. C'est toujours une erreur. */
  const double = plan.filter(e => e.b.length && ExpliqueIOS.chezQui({ M: R.N, id }, e.b[0].L[0].split(' ')[2])); double.forEach(e => { e.conflit = 1; }); plan = plan.filter(e => !e.conflit); ko.push(...double);
  for (const e of ko.concat(plan)) { const r = juge(ok.concat([e])); e.buts = r.map((x, i) => base[i] && !x ? i : -1).filter(i => i >= 0); e.lignes = e.b.flatMap(x => x.L.map(l => { const n = situe(L, x.k === '#' || !x.b ? '' : x.b, l); return { l: n ? L0[n - 1].trim() : l, n }; })); }
  const tout = [...B.values()], C = { R, id, m, M: R.N, B: tout, A: [...A.values()], brut: L, non: P.r.non.filter(x => x.genre === 'refus') };
  /* Les explications reprennent les noms de ports de l'appareil collé */
  const rend = t => noms.reduce((t, [a, b]) => t.split(b).join(a).replace(new RegExp('\\b' + ExpliqueIOS.nomCourt(b).replace(/\//g, '\\/') + '(?=\\d)', 'g'), ExpliqueIOS.nomCourt(a)), t);
  const habille = e => { const x = ExpliqueIOS.ecart(e, C); for (const k of ['t', 'p', 'v']) x[k] = rend(x[k]); x.att = x.att.map(rend); x.cor = x.cor.map(rend); e.lignes.forEach(l => { if (!l.n) l.l = rend(l.l); }); return Object.assign(e, x); };
  const non = P.r.non.map(x => { const l = L0[x.n - 1]; return Object.assign({}, x, { l: l && l.trim() || x.l, pourquoi: rend(x.pourquoi) }); });
  return { id, run, coupe: run && !L.some(l => /^\s*end\s*$/i.test(l)), noms, buts: R.buts.map((b, i) => ({ i, t: b.t, ici: ap ? ap.tient[i] : false, ok: final[i] || !base[i] })).filter(b => b.ici || !b.ok), ko: groupe(suite(ko.sort((a, b) => a.buts[0] - b.buts[0]))).map(habille), plan: groupe(plan).map(habille), sans: groupe(ok).map(e => Object.assign(e, { t: rend(ExpliqueIOS.court(e)) })), non, lues: P.r.ok.length, note, sauve: R.buts.some(b => /sauvegarde/i.test(b.t)) };
}
/* Les blocs d'un VPN se citent l'un l'autre : on corrige d'abord celui qui est cité */
function suite(E) { const v = e => !e.bloc && /^crypto/.test(e.k), n = e => rang(RG, e.k), V = E.filter(v).sort((a, b) => n(a) - n(b)), I = E.filter(e => e.bloc); return I.length && V.length ? [...V, ...E.filter(e => !v(e))] : E.map(e => v(e) ? V.shift() : e); }
/* Le même écart sur plusieurs ports : une seule explication */
function groupe(E) {
  const o = []; for (const e of E) { const v = JSON.stringify([e.k, e.type, e.a.map(x => x.L), e.b.map(x => x.L)]), g = /^interface (Fast|Gigabit)/.test(e.bloc) && !/\./.test(e.bloc) && e.k !== '#' && o.find(x => x.v === v && x.f === e.bloc.replace(/\d+$/, '')); if (g) { g.ports.push(e.bloc.slice(10)); g.K.push(...e.K); g.buts = [...new Set([...(g.buts || []), ...(e.buts || [])])]; } else o.push(Object.assign(e, { v, f: e.bloc.replace(/\d+$/, ''), ports: /^interface /.test(e.bloc) ? [e.bloc.slice(10)] : [] })); }
  o.forEach(e => e.ports.sort(X.ifSort)); return o;
}
return { cisco, reseau, geste, compare, devine, elements, compose, installe, evalue, _: { nettoie, situe, ecarts, adapte } };
})();
