/* Les sujets d'examen tirés au sort (sujets/) : même numéro, même sujet ; copie blanche = 0 ; le corrigé montré donne tous les points ; d'autres solutions passent ; chaque erreur classique perd ses points, avec la raison. */
let mal = 0, n = 0;
const ok = (v, t) => { n++; if (!v) { mal++; console.log('ÉCHEC ' + t); } };
const S = Societe, G = Demandes, K = Correction, C = CiscoSim, W = WsNet, D = WsAD, X = LinuxSim, J = JSON.stringify, nm = S.noms;
const CR = 'La cause : le port, le VLAN, le DNS, le service nginx ou la passerelle. Réparé, puis vérifié : la page s\'ouvre.';
const tout = (N, id) => N.L.find(x => x.id === id), perdu = N => N.L.flatMap(x => x.Q.filter(q => q.got < q.p).map(q => `${x.id} « ${q.n} » ${q.got}/${q.p} : ${q.d}`));

for (let no = 1; no <= 24; no++) for (const ad of [1, 0]) {
  const v = S.tire(no, ad); ok(J(v) === J(S.tire(no, ad)), no + ' : même numéro, même sujet');
  const P = S.monte(v), dep = K.depart(v), T = `${no}/${ad}/${v.pan}`; ok(dep.sain.slice(2).every(Boolean), `${T} : départ sain : ${dep.sain}`); ok(!dep.marche.every(Boolean), T + ' : la panne se voit');
  const B = K.note(P, v, '', dep); ok(B.got === 0, `${T} : copie blanche ${B.got} : ${J(B.L.flatMap(x => x.Q.filter(q => q.got).map(q => x.id + ' ' + q.n)))}`); ok(B.L.every(x => x.Q.every(q => q.d.length > 8)), T + ' : chaque point perdu a sa raison');
  for (const d of G.liste(v).reverse()) { const e = K.joue(P, v, d); ok(!e.some(x => /erreur|error|introuvable|refus/i.test(x)), `${T} : corrigé ${d.id} : ${e.join(' ').slice(0, 300)}`); }
  const Q = S.ouvre(S.sauve(P)), N = K.note(Q, v, CR, dep); ok(N.got === N.max && !N.casse.length, `${T} : corrigé ${N.got}/${N.max} ${N.casse} ${perdu(N).join(' | ')}`);
}

/* ---------- D'autres solutions, puis les erreurs classiques. On cherche un tirage qui contient la demande. ---------- */
const cherche = f => { for (let no = 1; no < 400; no++) { const v = S.tire(no, 1); if (f(v)) return v; } }, ios = (P, m, L) => { const e = K.joue(P, S.tire(1, 1), { rep: () => [[m, L]] }); ok(!e.length, `${m} : ${e}`); };
const ps = (P, m, L) => K.joue(P, S.tire(1, 1), { rep: () => [[m, L]] }), lx = (P, L) => Tickets.root(P, L);
/* avant : demandes à résoudre d'abord ; joue : ce que l'élève fait ; rend la note */
function copie(id, avant, f, t, choix) { const v = choix || (id === 'adresses' ? S.tire(3, 0) : cherche(v => G.liste(v).some(d => d.id === id))), dep = K.depart(v), P = S.monte(v); avant.forEach(k => K.joue(P, v, G.TOUT[k])); f(P, v, nm(v)); const N = K.note(P, v, t || '', dep); return { v, P, N, x: tout(N, id) }; }
const bien = (nom, id, avant, f, t, c) => { const { x, N } = copie(id, avant, f, t, c); ok(x.got === x.max && !N.casse.length, `${id}, autre solution « ${nom} » : ${x.got}/${x.max} ${N.casse} ${x.Q.filter(q => q.got < q.p).map(q => q.n + ' : ' + q.d).join(' | ')}`); };
const faux = (nom, id, avant, f, k, re, t, c) => { const { x, N } = copie(id, avant, f, t, c), q = x.Q[k]; ok(q.got < q.p && re.test(q.d), `${id}, erreur « ${nom} » : ${q.n} ${q.got}/${q.p} : ${q.d}`); return N; };
const sauf = (id, f) => (P, v) => { const D = G.TOUT[id]; K.joue(P, v, { rep: (a, b) => D.rep(a, b).map(([m, L]) => [m, L.map(l => f(l, m, v)).flat().filter(Boolean)]) }); };

const sansStop = cherche(v => v.pan === 'port'), stop = cherche(v => v.pan === 'stop');
bien('sans liste sur les trunks, sous-interface d\'un autre nom', 'reseau', [], (P, v, x) => { const p = 'no switchport trunk allowed vlan'; for (const [s, L] of [[x.s1, ['g0/1', 'g0/2']], [x.s2, ['g0/1']]]) ios(P, s, [`vlan ${v.vn}`, `name ${v.nv.toLowerCase()}`, 'exit', ...L.flatMap(i => ['interface ' + i, 'switchport trunk allowed vlan all', 'exit'])]); for (const q of [v.pa, v.pb]) ios(P, x.s2, [`interface f0/${q}`, 'switchport mode access', `switchport access vlan ${v.vn}`, 'exit']);
  ios(P, x.r, ['interface g0/0.777', `encapsulation dot1Q ${v.vn}`, `ip address ${v.gw} ${v.masq}`, 'ip nat inside', 'exit', 'access-list 1 permit any']); sauf('reseau', (l, m) => /^PC/.test(m) ? l : '')(P, v); });
faux('trunk oublié', 'reseau', [], sauf('reseau', l => /allowed vlan add/.test(l) ? 'description oubli' : l), 2, /ne passe pas sur G/);
{ const { N } = copie('reseau', [], sauf('reseau', l => l.replace('vlan add', 'vlan')), '', sansStop); ok(N.casse.some(x => /bureaux/.test(x)) && N.moins >= 3, 'sans « add » : les bureaux sont coupés, et ça se paie : ' + J(N.casse)); }
faux('étiquette fausse', 'reseau', [], sauf('reseau', (l, m, v) => l.replace('dot1Q ' + v.vn, 'dot1Q ' + (v.vn + 1))), 3, /Aucune sous-interface/);
faux('première adresse au lieu de la dernière', 'reseau', [], sauf('reseau', (l, m, v) => l.replace('ip address ' + v.gw, 'ip address ' + S.ajoute(v.net, 5))), 3, /dernière adresse utilisable/);
faux('masque /24', 'reseau', [], sauf('reseau', (l, m, v) => /^ip address/.test(l) ? l.replace(v.masq, '255.255.255.0') : l), 3, /s'écrit 255/);
faux('postes en /24', 'reseau', [], sauf('reseau', l => /^Masque/.test(l) ? 'Masque : 255.255.255.0' : l), 4, /masque 255\.255\.255\.0 au lieu/);
faux('NAT : interface', 'reseau', [], sauf('reseau', l => l === 'ip nat inside' ? '' : l), 6, /ip nat inside/);
faux('NAT : liste', 'reseau', [], sauf('reseau', l => /^access-list/.test(l) ? '' : l), 6, /n'est pas traduit/);
faux('pas enregistré', 'reseau', [], (P, v, x) => { K.joue(P, v, G.TOUT.reseau); ios(P, x.s1, ['hostname ' + x.s1]); CiscoSim.execRaw(P.N, x.s1, 'enable'); P.N.devs[x.s1].startup = null; }, 7, /enregistrée sur SW-\w+-1/);

bien('liste nommée', 'filtre', ['reseau'], (P, v, x) => { const s = `${v.net} ${C.n2ip(2 ** (32 - v.px) - 1)}`; ios(P, x.r, ['ip access-list extended SALLE', `permit tcp ${s} host ${v.b}.30 eq 80`, `permit udp ${s} host ${v.b}.10 eq 53`, `deny ip any ${v.b}.0 0.0.0.255`, 'permit ip any any', 'exit', `interface g0/0.${v.vn}`, 'ip access-group SALLE in', 'exit']); });
faux('refus d\'abord', 'filtre', ['reseau'], (P, v, x) => ios(P, x.r, [`access-list 110 deny ip any ${v.b}.0 0.0.0.255`, `access-list 110 permit tcp any host ${v.b}.30 eq 80`, 'access-list 110 permit ip any any', `interface g0/0.${v.vn}`, 'ip access-group 110 in', 'exit']), 0, /port 80/);
faux('refus invisible', 'filtre', ['reseau'], sauf('filtre', l => / any$/.test(l) ? '' : l), 2, /dernière ligne/);
faux('écrite, jamais posée', 'filtre', ['reseau'], sauf('filtre', l => /access-group/.test(l) ? '' : l), 1, /on atteint encore/);
faux('réseau absent', 'filtre', [], () => {}, 1, /ne joint rien/);

bien('liste nommée, clé de 4096 bits', 'ssh', [], (P, v, x) => ios(P, x.s1, ['ip domain-name ecole.lan', `username ${v.usr} privilege 15 secret Autre-2026`, 'crypto key generate rsa modulus 4096', 'ip ssh version 2', 'ip access-list standard ADM', `permit ${v.b}.20`, 'exit', 'line vty 0 4', 'transport input ssh', 'login local', 'access-class ADM in', 'exit']));
faux('mot de passe lisible', 'ssh', [], sauf('ssh', l => l.replace(' secret ', ' password ')), 0, /se lit/);
faux('clé courte', 'ssh', [], sauf('ssh', l => l.replace('2048', '1024')), 1, /1024 bits/);
faux('Telnet ouvert', 'ssh', [], sauf('ssh', l => l === 'transport input ssh' ? 'transport input all' : l), 2, /Telnet/);
faux('tout le monde', 'ssh', [], sauf('ssh', l => /^access-class/.test(l) ? '' : l), 3, /tous les postes/);
faux('tout le réseau', 'ssh', [], sauf('ssh', (l, m, v) => /^access-list/.test(l) ? `access-list 10 permit ${v.b}.0 0.0.0.255` : l), 3, /laisse aussi passer/);

bien('créé puis déplacé, à l\'annuaire', 'arrivee', [], (P, v) => { const A = P.A, u = D.op.user(A, { n: `${v.neuf.n} ${v.neuf.p}`, given: v.neuf.p, sur: v.neuf.n, sam: v.neuf.sam, p: 5, pw: 'Provisoire-2026!', en: 1, must: 1 }); D.op.move(A, u, D.all(A).find(o => o.c === 'ou' && o.n === v.neuf.s).i); D.op.join(A, D.bySam(A, 'GG_' + v.neuf.s), u); });
faux('dans Users', 'arrivee', [], sauf('arrivee', l => l.replace(/-Path "[^"]*" /, '')), 1, /CN=Users/);
faux('mot de passe gardé', 'arrivee', [], sauf('arrivee', l => l.replace('-ChangePasswordAtLogon $true ', '')), 2, /provisoire/);
faux('groupe oublié', 'arrivee', [], sauf('arrivee', l => /GroupMember/.test(l) ? '' : l), 3, /GG_/);

bien('partage large, dossier strict', 'partage', [], sauf('partage', (l, m, v) => /New-SmbShare/.test(l) ? `New-SmbShare -Name ${v.dos} -Path C:\\Partages\\${v.dos} -FullAccess "Tout le monde"` : l));
faux('partage en lecture seule', 'partage', [], sauf('partage', (l, m, v) => /New-SmbShare/.test(l) ? `New-SmbShare -Name ${v.dos} -Path C:\\Partages\\${v.dos}` : l), 1, /le plus strict/);
faux('héritage gardé', 'partage', [], sauf('partage', (l, m, v) => /inheritance|remove:g/.test(l) ? '' : /New-SmbShare/.test(l) ? `New-SmbShare -Name ${v.dos} -Path C:\\Partages\\${v.dos} -FullAccess "Tout le monde"` : l), 3, /hérite/);
faux('lecture et écriture pour tous', 'partage', [], sauf('partage', l => l.replace('(CI)RX', '(CI)M').replace(/-ChangeAccess (\S+) -ReadAccess (\S+)/, '-ChangeAccess $1,$2')), 2, /aussi modifier/);
faux('droits à une personne', 'partage', [], (P, v) => { K.joue(P, v, G.TOUT.partage); ps(P, 'SRV-DC1', [`icacls C:\\Partages\\${v.dos} /grant "TSSR\\${v.gens[0].sam}:(OI)(CI)M"`]); }, 4, /directement/);
faux('droits au GG_', 'partage', [], sauf('partage', l => /GroupMember/.test(l) ? '' : /icacls.*grant|SmbShare/.test(l) ? l.replace(/DL_\w+_M/g, 'GG_X').replace(/DL_\w+_L/g, 'GG_Y') : l), 4, /Aucun groupe DL_|sans groupe DL_/);

faux('adresse MAC d\'un autre', 'adresses', ['panne'], sauf('adresses', l => l.replace(/ClientId \S+/, 'ClientId 00-15-5D-0A-0A-99')), 1, /adresse MAC/);
faux('pas redemandée', 'adresses', ['panne'], sauf('adresses', l => /ipconfig/.test(l) ? '' : l), 2, /demande suivante/);
faux('adresse fixe', 'adresses', ['panne'], (P, v, x) => { K.joue(P, v, G.TOUT.adresses); P.N.devs[x.a].dhcp = false; }, 2, /adresse fixe/);
faux('étendue coupée court', 'adresses', ['panne'], (P, v) => ps(P, 'SRV-DC1', [`Set-DhcpServerv4Scope -ScopeId ${v.b}.0 -StartRange ${v.b}.100 -EndRange ${v.b}.${v.ex - 1}`]), 0, /devaient rester/);

bien('enregistrement A, fichier dans conf.d', 'site', [], (P, v) => { const h = v.site[0]; ps(P, 'SRV-DC1', [`Add-DnsServerResourceRecordA -ZoneName tssr.lan -Name ${h} -IPv4Address ${v.b}.30`]); lx(P, [`mkdir /var/www/${h}`, `echo "<html><body><h1>${v.site[1]}</h1></body></html>" > /var/www/${h}/index.html`, `printf 'server {\\n listen 80;\\n server_name ${h} ${h}.tssr.lan;\\n root /var/www/${h};\\n}\\n' > /etc/nginx/conf.d/${h}.conf`, 'systemctl restart nginx']); }, '', sansStop);
faux('sans DNS', 'site', [], sauf('site', (l, m) => m === 'SRV-DC1' ? '' : l), 0, /n'existe pas dans le DNS/, '', sansStop);
faux('sans lien', 'site', [], sauf('site', l => /^ln/.test(l) ? '' : l), 1, /autre site/, '', sansStop);
faux('sans rechargement', 'site', [], sauf('site', l => /reload/.test(l) ? '' : l), 1, /autre site/, '', sansStop);
faux('nginx pas au démarrage', 'site', [], sauf('site', l => /enable --now/.test(l) ? 'systemctl start nginx' : l), 3, /démarrage/, '', stop);

bien('droits lettre par lettre', 'equipe', [], (P, v) => lx(P, [`addgroup ${v.lg}`, ...v.lu.flatMap(u => [`useradd -m ${u}`, `usermod -aG ${v.lg} ${u}`]), `mkdir ${v.ld}`, `chown root:${v.lg} ${v.ld}`, `chmod u=rwx,g=rwxs,o= ${v.ld}`]));
faux('sans setgid', 'equipe', [], sauf('equipe', l => l.replace('2770', '770')), 2, /setgid/);
faux('ouvert à tous', 'equipe', [], sauf('equipe', l => l.replace('2770', '2777')), 3, /pas dans l'équipe/);
faux('groupe oublié', 'equipe', [], sauf('equipe', l => l.replace(/ -G \w+/, '')), 0, /n'est pas dans le groupe/);

bien('crontab de root, script', 'cron', [], (P, v) => lx(P, [`mkdir -p ${v.cr.d}`, `printf '#!/bin/bash\\ntar -C /var -czf ${v.cr.d}/sites-$(date +%%Y%%m%%d).tgz www\\n' > /usr/local/bin/sauve-www`, 'chmod +x /usr/local/bin/sauve-www', `echo '${v.cr.m} ${v.cr.h} * * * /usr/local/bin/sauve-www' > /tmp/c`, 'crontab /tmp/c']));
bien('minuterie systemd', 'cron', [], (P, v) => lx(P, [`mkdir -p ${v.cr.d}`, `printf '#!/bin/bash\\ntar czf ${v.cr.d}/www-$(date +%%F).tar.gz /var/www\\n' > /usr/local/bin/sauve-www`, 'chmod +x /usr/local/bin/sauve-www', `printf '[Unit]\\nDescription=Sauve www\\n[Service]\\nType=oneshot\\nExecStart=/usr/local/bin/sauve-www\\n' > /etc/systemd/system/sauve.service`, `printf '[Unit]\\nDescription=Sauve www\\n[Timer]\\nOnCalendar=*-*-* ${String(v.cr.h).padStart(2, '0')}:${String(v.cr.m).padStart(2, '0')}:00\\n[Install]\\nWantedBy=timers.target\\n' > /etc/systemd/system/sauve.timer`, 'systemctl daemon-reload', 'systemctl enable --now sauve.timer']));
faux('% sans barre', 'cron', [], sauf('cron', l => l.replace('\\%', '%')), 0, /signe %/);
faux('sans date', 'cron', [], sauf('cron', l => l.replace('-$(date +\\%F)', '')), 2, /date/);
faux('mauvaise heure', 'cron', [], sauf('cron', (l, m, v) => l.replace(`${v.cr.m} ${v.cr.h} `, `${v.cr.m} ${v.cr.h + 6} `)), 0, /rien de neuf/);
faux('dossier absent', 'cron', [], sauf('cron', l => /^mkdir/.test(l) ? '' : l), 0, /n'existe pas/, '', cherche(v => v.lin === 'cron' && v.cr.d !== '/var/backups/web'));
faux('toutes les minutes', 'cron', [], sauf('cron', (l, m, v) => l.replace(`${v.cr.m} ${v.cr.h} `, `* ${v.cr.h} `)), 0, /autres heures/);
faux('toutes les heures', 'cron', [], sauf('cron', (l, m, v) => l.replace(` ${v.cr.h} `, ' * ')), 0, /autres heures/);

/* La panne : chaque cause, le compte rendu, et une réparation qui contourne */
for (const k of S.PANNES) { const v = cherche(v => v.pan === k), c = G.PAN[k].c(v); bien(k, 'panne', [], (P, v) => K.joue(P, v, G.TOUT.panne), `${c} Corrigé. J'ai vérifié : la page s'ouvre.`, v); faux(k + ' : compte rendu vide', 'panne', [], (P, v) => K.joue(P, v, G.TOUT.panne), 2, /trop court/, 'ok', v);
  ok(!G.TOUT.panne.dem(v).some(x => /\bport|vlan|dns|nginx|passerelle|service web/i.test(x)), k + ' : l\'appel ne nomme pas la cause'); }
{ const v = cherche(v => v.pan === 'passe'); faux('passerelle écrite à la main', 'panne', [], (P, v, x) => { WsNet.cli.fixe(P.A, { ip: v.b + '.60', px: 24, gw: v.b + '.254' }); Object.assign(P.N.devs[x.a], { dhcp: false, gw: C.ip2n(v.b + '.254') }); }, 1, /reviendra/, '', v); }
{ const v = cherche(v => v.pan === 'port'); bien('câble déplacé sur un autre port réglé', 'panne', [], (P, v, x) => { ios(P, x.s2, ['interface f0/20', 'switchport mode access', `switchport access vlan ${v.vb}`, 'exit']); P.N.links.find(l => l[0] === x.a)[3] = 'FastEthernet0/20'; C.exec(P.N, x.a, 'ipconfig /renew'); }, 'Le port du switch était en panne, câble déplacé. Vérifié : page ouverte.', v); }

/* Casser l'entreprise retire des points */
{ const v = cherche(v => v.pan === 'port'), dep = K.depart(v), P = S.monte(v); K.joue(P, v, G.TOUT.reseau); const a = K.note(P, v, '', dep).got; P.N.devs['SRV-DC1'].off = true; const N = K.note(P, v, '', dep); ok(N.casse.length >= 2 && N.moins <= 9 && N.got < a, 'serveur éteint : ' + J(N.casse)); }
/* Les tirages sont variés, et chaque valeur tient dans son réseau */
{ const L = Array.from({ length: 600 }, (_, i) => S.tire(i + 1, 1)), u = f => new Set(L.map(f)).size; ok(u(v => v.soc) === 8 && u(v => v.pan) === 5 && u(v => v.b) > 500 && u(v => v.px) === 3 && u(v => v.deux + v.lin) === 4, 'tirages variés'); ok(L.every(v => v.g !== v.b + '.0' && new Set([...v.gens, v.neuf].map(g => g.sam)).size === 6 && v.lu[0] !== v.lu[1] && !['alice', 'dimitri'].includes(v.lu[0]) && +v.g.split('.')[2] < 256 && v.vb !== v.vn && !v.b.startsWith('203.')), 'tirages sans collision'); }
/* ---------- Le questionnaire ---------- */
const Qs = Questions, sansDate = L => J(L).replace(/\d\d\/\d\d\/20\d\d \d\d:\d\d:\d\d|\d\d? \S{3,5}\.? +\d\d:\d\d|\d+ (month|day|week|h|min)s? .*? ago/g, '');
const vues = new Set();
for (let no = 1; no <= 40; no++) { const v = S.tire(no, no % 2), L = Qs.tire(v), T = `questionnaire ${no}`; L.forEach(q => vues.add(q.id.replace(/\d$/, '')));
  if (no < 6) ok(sansDate(L) === sansDate(Qs.tire(v)), T + ' : même numéro, mêmes questions'); ok(L.length === 12 && new Set(L.map(q => q.id)).size === 12, `${T} : ${L.length} questions`);
  ok(J(JSON.parse(J(L))) === J(L), T + ' : s\'enregistre tel quel'); const bon = Qs.note(L, L.map(q => q.r)), nul = Qs.note(L, L.map(() => '')); ok(bon.got === bon.max && bon.sur20 === 20, `${T} : bonnes réponses ${bon.got}/${bon.max} ${bon.L.filter(q => !q.got).map(q => q.id + ' ' + q.r)}`); ok(nul.got === 0 && Qs.note(L, null).got === 0, T + ' : feuille blanche');
  ok(Qs.note(L, L.map(q => q.o ? (q.r + 1) % 4 : '999')).got === 0, T + ' : tout faux'); ok(v.ad || !L.some(q => /compte|mutation/.test(q.id)), T + ' : sans annuaire'); }
ok(vues.size > 30, 'le tirage varie : ' + vues.size);
for (const no of [2, 5, 9, 14]) for (const f in Qs.F) for (const E of Qs.F[f]) for (const q of Qs.ecrit(S.tire(no, 1), f, E)) {
  ok(q.q && q.d.length > 20 && q.s && q.p, 'question complète : ' + q.id); if (q.o) { ok(q.o.length === 4 && new Set(q.o).size === 4, 'quatre réponses différentes : ' + q.id); const b = q.o[q.r].length, L = q.o.filter((_, i) => i !== q.r).map(x => x.length); ok(b <= Math.max(...L), `${q.id} : la bonne réponse est la plus longue (${b} contre ${L})`); }
  if (q.doc) ok(q.doc.x.length > 30 && !/undefined|Invalid|introuvable|NaN/.test(q.doc.x), `document de ${q.id} : ${q.doc.x.slice(0, 200)}`); }
{ const lit = (k, r, L, N) => { for (const x of L) ok(Qs.juste({ k, r }, x), `réponse écrite acceptée : ${k} ${x}`); for (const x of N) ok(!Qs.juste({ k, r }, x), `réponse écrite refusée : ${k} ${x}`); };
  lit('masque', '/26', ['/26', '26', '255.255.255.192', 'un /26'], ['/27', '255.255.255.0', '26 ou 27', '']); lit('ip', '10.1.2.64', ['10.1.2.64', ' 10.1.2.64/26', 'le réseau 10.1.2.64'], ['10.1.2.6', '10.1.2.64 ou 10.1.2.0', '64']);
  lit('nombres', '8 et 30', ['8 et 30', '8, 30', '8 sous-réseaux de 30 adresses', '8 /27 de 30'], ['30 et 8', '8 et 32', '8']); lit('nombre', '750', ['750', '0750', 'chmod 750'], ['755', '750 ou 755']); lit('port', 'Fa0/9', ['Fa0/9', 'f0/9', 'FastEthernet0/9', '9', 'port 9'], ['Fa0/6', '0/19', 'Fa0/6 et Fa0/9']);
  lit('cron', '5 3 * * 1', ['5 3 * * 1', '05 03 * * 1', '5 3 * * mon', '5 3 * * 1 root /x'], ['3 5 * * 1', '5 3 1 * *', '5 3 * * 0', '* 3 * * 1']); }

/* ---------- L'entretien ---------- */
const Jy = Entretien, dit = (x, v) => typeof x === 'function' ? x(v) : x, nu = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
{ const faits = {}; for (const [no, ad] of [[1, 1], [2, 0], [3, 1], [4, 0], [5, 1], [6, 0], [7, 1], [9, 0]].concat(S.PANNES.map(k => [cherche(v => v.pan === k).no, 1]))) {
  const v = S.tire(no, ad), dep = K.depart(v), P = S.monte(v); G.liste(v).forEach(D => K.joue(P, v, D)); const n = K.note(P, v, CR, dep), L = Jy.tire(v, n), T = `entretien ${no}/${ad}/${v.pan}`;
  ok(L.length === 5 && L.some(x => x.id === 'reseau') && L.some(x => x.id === 'panne') && L.every(x => x.etat === 2), T + ' : cinq questions'); ok(J(L) === J(Jy.tire(v, n)), T + ' : même numéro, mêmes questions');
  const o = Jy.note(P, v, n, L, L.map(x => ({ a: dit(Jy.T[x.id].m, v), b: dit(Jy.T[x.id].rel[x.i].m, v), c: Jy.T[x.id].pr.ex(v) }))); ok(o.got === o.max && !o.soi, `${T} : réponses modèles ${o.got}/${o.max} ${o.L.flatMap(x => [...x.P, ...x.r.P].filter(p => !p[1]).map(p => x.id + ' ' + p[0]).concat(x.c.ok ? [] : [`${x.id} preuve ${x.c.a} : ${x.c.x}`])).join(' | ')}`);
  const z = Jy.note(P, v, n, L, null); ok(z.got === 0, T + ' : silence = 0'); L.forEach(x => { faits[x.id + x.i] = 1; }); }
  for (const id in Jy.T) for (const i of [0, 1]) { const v = S.tire(3, 1), r = Jy.T[id].rel[i], t = nu(dit(r.m, v)); r.p.forEach(([p, m]) => ok(m.test(t), `relance ${id} ${i} : « ${dit(p, v)} » absent du modèle`)); ok(r.p.length === 2, `relance ${id} ${i} : deux points`); } }
/* Une copie blanche : le jury adapte ses questions, et la preuve se fait sur l'entreprise corrigée */
{ const v = S.tire(8, 0), dep = K.depart(v), P = S.monte(v), n = K.note(P, v, '', dep), L = Jy.tire(v, n); ok(L.every(x => /n'est pas faite/.test(x.q)), 'copie blanche : questions adaptées'); const o = Jy.note(P, v, n, L, L.map(x => ({ a: '', b: '', c: Jy.T[x.id].pr.ex(v) }))); ok(o.L.every(x => x.c.ok && (x.c.mod || x.id === 'site')), 'preuve sur l\'entreprise corrigée : ' + J(o.L.map(x => [x.id, x.c.ok, x.c.mod])));
  const x = o.L[0]; x.P[0][2] = 1; const av = o.got; Jy.compte(o); ok(o.got === av + 1 && o.soi === 1, 'un point corrigé par l\'élève compte, et se voit'); }
{ const v = cherche(w => w.pan === 'vlan'), dep = K.depart(v), P = S.monte(v); sauf('reseau', l => /allowed vlan add/.test(l) ? 'description oubli' : l)(P, v); const n = K.note(P, v, '', dep), x = Jy.tire(v, n)[0]; ok(x.etat === 1 && /un point n'est pas obtenu/.test(x.q) && /VLAN/.test(x.q), 'copie partielle : ' + x.q); }
/* D'autres commandes montrent la même chose ; d'autres ne montrent rien */
{ const M = {}, essai = (id, f, c, attendu) => { const v = cherche(w => f(w) && G.liste(w).some(D => D.id === id)), m = M[v.no] = M[v.no] || Jy.modele(v), r = Jy.preuve(m, () => m, v, id, typeof c === 'function' ? c(v) : c); ok(!!r.ok === attendu, `preuve ${id} « ${typeof c === 'function' ? c(v) : c} » ${attendu ? 'refusée' : 'acceptée'} : ${r.x.slice(0, 300)}`); }, un = () => true, pan = k => w => w.pan === k;
  for (const c of ['sh int trunk', 'show running-config', 'show running-config interface g0/1', 'show interfaces g0/1 switchport']) essai('reseau', un, c, true); for (const c of ['show vlan brief', 'show version', 'n\'importe quoi', '']) essai('reseau', un, c, false);
  essai('filtre', un, 'show running-config', true); essai('filtre', un, 'show ip route', false); essai('ssh', un, 'show run', true); essai('ssh', un, 'show ip ssh', false);
  essai('arrivee', un, v => `Get-ADPrincipalGroupMembership ${v.neuf.sam}`, true); essai('arrivee', un, v => `Get-ADUser ${v.neuf.sam} -Properties MemberOf`, true); essai('arrivee', un, v => `Get-ADUser ${v.neuf.sam}`, false); essai('partage', un, v => `Get-SmbShareAccess ${v.dos}`, true); essai('partage', un, 'Get-SmbShare', false);
  essai('site', un, 'systemctl status nginx', true); essai('site', un, 'sudo systemctl is-enabled nginx', true); essai('site', un, 'systemctl is-active nginx', false); essai('site', un, 'echo enabled nginx', false);
  essai('equipe', un, v => `stat ${v.ld}`, true); essai('equipe', un, 'ls /srv', false); essai('cron', un, 'cat /etc/cron.d/sauve-www', true); essai('cron', un, 'ls /etc/cron.d', false);
  essai('panne', pan('port'), 'show ip interface brief', true); essai('panne', pan('port'), 'show vlan brief', false); essai('panne', pan('vlan'), 'show interfaces status', true); essai('panne', pan('vlan'), 'show interfaces trunk', false); essai('panne', pan('dns'), 'nslookup srv-web.tssr.lan', true); essai('panne', pan('dns'), 'Get-DnsServerResourceRecord -ZoneName tssr.lan', true); essai('panne', pan('dns'), 'nslookup srv-dc1.tssr.lan', false); essai('panne', pan('stop'), 'systemctl is-active nginx', true); essai('panne', pan('stop'), 'systemctl is-enabled nginx', false); }
{ const n = { sur20: 10 }; ok(Jy.global(n, { sur20: 20 }, { sur20: 15 }) === 13, 'note globale'); }
console.log(`${n} contrôles, ${mal} échec(s)`);
