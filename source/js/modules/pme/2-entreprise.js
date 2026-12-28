/* =====================================================================
   La Menuiserie Lorvanel : une PME inventée (24 personnes, un siège, une agence).
   PME.neuve() construit tout : le réseau, SRV-DC1 et CLI-W11, SRV-WEB. PME.sauve() et PME.ouvre() l'enregistrent et la reprennent.
   Versions : 1 (2.33.0), 2 (2.34.0, dossiers partagés). PME.lit() met à jour une entreprise plus ancienne sans rien perdre.
   La documentation (DOC) dit ce qui DOIT être. Elle ne change pas quand quelque chose tombe en panne.
   ===================================================================== */
const PME = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, D = WsAD, E = NetExos, JOUR = 864e5;
const MDP = 'Bienvenue2026!', M24 = '255.255.255.0', S = '192.168.10.', V = '192.168.66.', G = '192.168.20.';

/* ---------- Qui travaille où ---------- */
const GENS = {
  pgirard: { n: 'Paul Girard', r: 'comptable', poste: 'CLI-W11', lieu: 'siège, rez-de-chaussée' }, nroux: { n: 'Nadia Roux', r: 'responsable RH', poste: 'PC-RH', lieu: 'siège, étage' }, spetit: { n: 'Sonia Petit', r: 'comptable', poste: 'PC-COMPTA', lieu: 'siège, étage' },
  jbernard: { n: 'Julie Bernard', r: 'commerciale', poste: 'PC-AG1', lieu: 'agence' }, tleroy: { n: 'Thomas Leroy', r: 'commercial', poste: 'PC-AG2', lieu: 'agence' }, amorel: { n: 'Alice Morel', r: 'administratrice systèmes', poste: '', lieu: 'siège, trois jours par semaine' }
};

/* ---------- SRV-WEB : Debian 12 et l'intranet, servi par nginx ---------- */
const PAGE = `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Intranet Lorvanel</title></head>
<body>
<h1>Intranet Lorvanel</h1>
<ul>
<li>Planning des chantiers</li>
<li>Annuaire interne</li>
<li>Demandes de congés</li>
</ul>
</body>
</html>
`, SITE = `# Intranet de la menuiserie
server {
    listen 80;
    server_name intranet.tssr.lan srv-web.tssr.lan;

    root /var/www/intranet;
    index index.html;
}
`;
X.MACHINES['srv-web'] = st => {
  const h = 'srv-web', nd = p => X.noeud(st, p), hier = X.JOUR, root = c => { st.user = 'root'; st.sh = X.shell(st, 'root'); X.exec(st, c); };
  root('apt install -y nginx > /dev/null 2>&1'); X.dossier(st, '/var/www/intranet', 0o755, 0, 0); X.installe(st, '/var/www/intranet/index.html', PAGE); X.installe(st, '/etc/nginx/sites-available/intranet', SITE); root('ln -s /etc/nginx/sites-available/intranet /etc/nginx/sites-enabled/intranet'); root('rm /etc/nginx/sites-enabled/default'); root('systemctl restart nginx');
  nd('/etc/hosts').d = nd('/etc/hosts').d.replace(/tssr-pc/g, h); nd('/etc/network/interfaces').d = nd('/etc/network/interfaces').d.replace('192.168.1.10/', S + '30/').replace('192.168.1.1\n', S + '254\n'); nd('/etc/resolv.conf').d = `search tssr.lan\nnameserver ${S}10\n`; nd('/etc/hostname').d = h + '\n'; st.hn = h;
  Object.assign(st.net.ifs.enp0s3, { ad: [[S + '30', 24]], mac: '08:00:27:5c:1e:30' }); st.net.rt.forEach(r => { if (!r.m) r.via = S + '254'; }); for (const k of ['ed25519', 'rsa']) for (const e of ['', '.pub']) { const n = nd(`/etc/ssh/ssh_host_${k}_key${e}`); n.d = n.d.replace('tssr-pc', h); }
  X.otCompte(st, 'alice'); for (const f of ['/var/log/auth.log', '/var/log/syslog']) nd(f).d = ''; for (const f of ['/var/log/nginx/access.log', '/var/log/nginx/error.log']) if (nd(f)) nd(f).d = ''; nd('/etc/motd').d = 'SRV-WEB : intranet de la Menuiserie Lorvanel\n';
  /* installé il y a longtemps, démarré avec la machine */
  for (const n of Object.values(st.fs)) if (n.mt > hier) n.mt = hier; const bt = X.boot(st) + 6000; for (const s of Object.values(st.svc)) if (s.t > hier) s.t = bt; st.jr = st.jr.filter(e => !/CRON|sauvegarde|sudo|apt/.test(e.i) && !(e.i === 'sshd' && e.p !== 312) && !(e.t > hier && !/nginx/.test(e.u || ''))); const vu = new Set(); st.jr = st.jr.reverse().filter(e => { if (!/nginx/.test(e.u || '')) return true; const k = e.m; if (vu.has(k) || /Stop|Deactivated/.test(k)) return false; vu.add(k); e.t = bt; return true; }).reverse().sort((a, b) => a.t - b.t);
  Object.assign(st, { user: 'dimitri', cwd: '/home/dimitri', dec: 0, seen: {}, hist: [], sudoT: {} }); st.sh = X.shell(st, 'dimitri');
};
function linux() { const L = X.newSys('srv-web'); Object.assign(L, { ici: 'srv-web', pont: 1, lan: { r: S + '0/24', gw: S + '254', adm: S + '20' } }); return L; }

/* ---------- SRV-DC1 (annuaire, DNS, DHCP) et le poste CLI-W11 ---------- */
function windows() {
  const A = D.vide(); WsMis.x.soc(A); WsFs.M(A); D.cale(A); A.pont = 1; const N = W.net(A), z = W.zone(A, 'tssr.lan'); N.dns.fwd = ['8.8.8.8'];
  for (const [h, t, d] of [['srv-web', 'A', S + '30'], ['intranet', 'CNAME', 'srv-web.tssr.lan'], ['imp1', 'A', S + '40']]) W.dns.ajoute(A, z, { h, t, d });
  Object.assign(N.dhcp, { on: 1, outils: 1, aut: 1, grp: 1, b: [], sc: [{ id: S + '0', n: 'Postes du siège', px: 24, a: S + '100', z: S + '199', on: 1, dur: 8 * JOUR, ex: [], opt: { 3: [S + '254'], 6: [S + '10'], 15: ['tssr.lan'] }, res: [] }] }); partages(A); return A;
}

/* Les dossiers partagés de SRV-DC1 : la personne dans GG_, GG_ dans DL_, DL_ reçoit le droit. Commun : tous les comptes du domaine. */
const DOS = 'C:\\Partages\\', FICH = { 'Compta\\Factures 2026.csv': 'numero;client;montant\n2026-118;Mairie de Valbrune;4820\n2026-119;Ecole de Saint-Orme;2310\n', 'Compta\\Salaires.csv': 'Document du service Compta.\n', 'Commun\\Planning des chantiers.txt': 'Semaine 1 : atelier. Semaine 2 : pose a Valbrune.\n' };
function partages(A) {
  const B = WsFs, R = WsDr, ou = D.all(A).find(o => o.c === 'ou' && o.n === 'Groupes'), dl = D.op.group(A, { n: 'DL_Compta_M', p: ou.i, scope: 'DomainLocal', desc: 'Modifier le dossier Compta' }); D.op.join(A, dl, D.bySam(A, 'GG_Compta'));
  for (const k in FICH) B.pose(A, { [DOS + k]: FICH[k] });
  for (const [n, q] of [['Compta', dl.i], ['Commun', 'ua']]) { const x = B.trouve(A, DOS + n); R.droits.protege(A, x, 1); for (const e of [545, 'cp']) R.droits.retire(A, x, e); R.droits.donne(A, x, q, R.MODIF); R.partage.cree(A, { n, c: DOS + n, a: [{ q, t: 'A', r: 'C' }, { q: 544, t: 'A', r: 'F' }] }); }
}

/* ---------- Le réseau ---------- */
const acc = (p, v, d) => [`interface ${p}`, `description ${d}`, 'switchport mode access', `switchport access vlan ${v}`, 'exit'], trunk = (p, d) => [`interface ${p}`, `description ${d}`, 'switchport mode trunk', 'switchport trunk allowed vlan 10,66', 'exit'];
const VL = ['vlan 10', 'name SIEGE', 'vlan 66', 'name VISITEURS', 'exit'], P = (x, y) => ({ x, y });
const RESEAU = {
  devs: { NET1: P(560, 40), 'R-SIEGE': P(560, 170), 'SW-SIEGE': P(470, 290), 'SW-ETAGE': P(850, 290), 'SRV-DC1': P(160, 220), 'SRV-WEB': P(160, 370), 'CLI-W11': P(300, 470), 'PC-ADMIN': P(440, 560), IMP1: P(580, 470), 'PC-RH': P(740, 560), 'PC-COMPTA': P(880, 470), AP1: P(1060, 370), 'SRV-VISIT': P(1080, 210), LAP1: P(1060, 540), 'R-AGENCE': P(1330, 170), 'SW-AGENCE': P(1330, 310), 'PC-AG1': P(1260, 470), 'PC-AG2': P(1400, 560) },
  links: [['R-SIEGE', 'g0/1', 'NET1', 'g0/0'], ['R-SIEGE', 'g0/0', 'SW-SIEGE', 'g0/1'], ['SW-SIEGE', 'g0/2', 'SW-ETAGE', 'g0/1'], ['SRV-DC1', '', 'SW-SIEGE', 'f0/1'], ['SRV-WEB', '', 'SW-SIEGE', 'f0/2'], ['CLI-W11', '', 'SW-SIEGE', 'f0/3'], ['PC-ADMIN', '', 'SW-SIEGE', 'f0/4'], ['IMP1', '', 'SW-SIEGE', 'f0/5'], ['PC-RH', '', 'SW-ETAGE', 'f0/1'], ['PC-COMPTA', '', 'SW-ETAGE', 'f0/2'], ['AP1', 'g0', 'SW-ETAGE', 'f0/10'], ['SRV-VISIT', '', 'SW-ETAGE', 'f0/11'], ['R-SIEGE', 's0/0/0', 'R-AGENCE', 's0/0/0'], ['R-AGENCE', 'g0/0', 'SW-AGENCE', 'g0/1'], ['PC-AG1', '', 'SW-AGENCE', 'f0/1'], ['PC-AG2', '', 'SW-AGENCE', 'f0/2']],
  nom: { 'SRV-DC1': 'Annuaire, DNS, DHCP', 'SRV-WEB': 'Intranet', 'CLI-W11': 'Paul Girard', 'PC-ADMIN': 'Ton poste', IMP1: 'Imprimante', 'PC-RH': 'Nadia Roux', 'PC-COMPTA': 'Sonia Petit', AP1: 'Wi-Fi visiteurs', 'SRV-VISIT': 'DHCP visiteurs', LAP1: 'Un visiteur', 'PC-AG1': 'Julie Bernard', 'PC-AG2': 'Thomas Leroy', NET1: 'Internet' },
  zones: [[60, 110, 1110, 530, 'Siège, Valbrune'], [1190, 110, 300, 530, 'Agence, Saint-Orme']],
  cli: {
    'R-SIEGE': ['hostname R-SIEGE', 'interface g0/0', 'description Vers SW-SIEGE', 'no shutdown', 'exit', 'interface g0/0.10', 'encapsulation dot1Q 10', `ip address ${S}254 ${M24}`, 'ip nat inside', 'exit', 'interface g0/0.66', 'encapsulation dot1Q 66', `ip address ${V}254 ${M24}`, 'ip access-group 101 in', 'ip nat inside', 'exit', 'interface g0/1', 'description Vers Internet', 'ip address 203.0.113.2 255.255.255.252', 'ip nat outside', 'no shutdown', 'exit', 'interface s0/0/0', 'description Vers agence', 'ip address 10.0.0.1 255.255.255.252', 'clock rate 128000', 'ip nat inside', 'no shutdown', 'exit',
      'ip route 0.0.0.0 0.0.0.0 203.0.113.1', `ip route ${G}0 ${M24} 10.0.0.2`, `access-list 1 permit ${S}0 0.0.0.255`, `access-list 1 permit ${G}0 0.0.0.255`, `access-list 1 permit ${V}0 0.0.0.255`, 'ip nat inside source list 1 interface g0/1 overload', 'access-list 101 deny ip any 192.168.0.0 0.0.255.255', 'access-list 101 deny ip any 10.0.0.0 0.255.255.255', 'access-list 101 permit ip any any'],
    'SW-SIEGE': ['hostname SW-SIEGE', ...VL, ...trunk('g0/1', 'Vers R-SIEGE'), ...trunk('g0/2', 'Vers SW-ETAGE'), ...acc('f0/1', 10, 'SRV-DC1'), ...acc('f0/2', 10, 'SRV-WEB'), ...acc('f0/3', 10, 'CLI-W11'), ...acc('f0/4', 10, 'PC-ADMIN'), ...acc('f0/5', 10, 'IMP1'), 'interface vlan 10', `ip address ${S}2 ${M24}`, 'no shutdown', 'exit', `ip default-gateway ${S}254`],
    'SW-ETAGE': ['hostname SW-ETAGE', ...VL, ...trunk('g0/1', 'Vers SW-SIEGE'), ...acc('f0/1', 10, 'PC-RH'), ...acc('f0/2', 10, 'PC-COMPTA'), ...acc('f0/10', 66, 'Borne visiteurs'), ...acc('f0/11', 66, 'SRV-VISIT'), 'interface vlan 10', `ip address ${S}3 ${M24}`, 'no shutdown', 'exit', `ip default-gateway ${S}254`],
    'R-AGENCE': ['hostname R-AGENCE', 'interface g0/0', 'description Vers SW-AGENCE', `ip address ${G}254 ${M24}`, 'no shutdown', 'exit', 'interface s0/0/0', 'description Vers siege', 'ip address 10.0.0.2 255.255.255.252', 'no shutdown', 'exit', 'ip route 0.0.0.0 0.0.0.0 10.0.0.1'],
    'SW-AGENCE': ['hostname SW-AGENCE', 'interface vlan 1', `ip address ${G}2 ${M24}`, 'no shutdown', 'exit', `ip default-gateway ${G}254`]
  },
  srv: { 'SRV-VISIT': { dhcp: { net: V + '0', mask: M24, gw: V + '254', dns: '8.8.8.8', first: V + '100', last: V + '199' } } },
  ap: { AP1: [['Lorvanel-Visiteurs', 'Bienvenue-66', null]] }, wifi: { LAP1: ['Lorvanel-Visiteurs', 'Bienvenue-66'] },
  pc: { 'SRV-VISIT': { ip: V + '10', mask: M24, gw: V + '254', dns: '8.8.8.8' }, 'PC-ADMIN': { ip: S + '20', mask: M24, gw: S + '254', dns: S + '10' }, IMP1: { ip: S + '40', mask: M24, gw: S + '254', dns: S + '10' }, 'PC-AG1': { ip: G + '21', mask: M24, gw: G + '254', dns: S + '10' }, 'PC-AG2': { ip: G + '22', mask: M24, gw: G + '254', dns: S + '10' } },
  puis: [{ pc: { 'PC-RH': 'dhcp', 'PC-COMPTA': 'dhcp', LAP1: 'dhcp' } }]
};
const HOTES = { 'SRV-DC1': 'srv', 'CLI-W11': 'cli', 'SRV-WEB': 'lin' };
/* Rend l'entreprise en marche, comme la décrit la documentation, déjà branchée au pont */
function neuve() {
  const p = { v: 2, mdp: MDP, N: { devs: {}, links: [], pos: {}, pont: 1 }, A: windows(), L: linux(), lab: {} }, N = p.N; Pont.lie(p);
  for (const id in RESEAU.devs) { N.devs[id] = /^R-/.test(id) ? C.newDev('router', id, '2911') : E.mk(id, E.kindOf(id)); N.pos[id] = Object.assign({}, RESEAU.devs[id]); if (HOTES[id]) N.devs[id].hote = HOTES[id]; }
  const err = E.apply(N, RESEAU); if (err.length) throw new Error(err.join('\n')); for (const d of Object.values(N.devs)) { delete d.adm; delete d.jour; delete d.alertes; d.logq = []; } N.lock = ['NET1']; C.surveille(N);
  delete W.net(p.A).cli.dnsFixe; W.cli.auto(p.A); D.cale(p.A); return p;
}

/* ---------- Enregistrer, reprendre ---------- */
/* mdp : le mot de passe de Paul, que la documentation donne pour les essais. Il change quand Paul en choisit un autre. */
const sauve = p => ({ v: 2, mdp: p.mdp, N: C.pack(p.N), A: JSON.stringify({ A: p.A }), L: X.sauve(p.L) });
function lit(o) { const A = JSON.parse(o.A).A; D.cale(A); if ((o.v || 1) < 2 && !D.bySam(A, 'DL_Compta_M')) partages(A); return { v: 2, mdp: o.mdp || MDP, N: C.unpack(o.N), A, L: X.charge(o.L) }; }
function ouvre(o) { const p = lit(o); Pont.lie(p); return p; }

/* ---------- La documentation ---------- */
const DOC = {
  appel: [['Qui', 'Pour quoi', 'Ce qu\'il faut lui donner'], ['Fournisseur d\'accès', 'La ligne Internet, à partir de 203.0.113.1. Pas nos routeurs.', 'Contrat LRV-2291, heure du début, tes tests et leur résultat'], ['Alice Morel, administratrice', 'Un blocage après tes tests', 'Ce qui ne marche pas, tes tests, ta question']],
  adr: [['Réseau', 'Adresses', 'Passerelle', 'Qui donne les adresses'], ['Siège, VLAN 10', S + '0/24', S + '254', `SRV-DC1, de ${S}100 à ${S}199`], ['Visiteurs, VLAN 66', V + '0/24', V + '254', `SRV-VISIT, de ${V}100 à ${V}199`], ['Agence', G + '0/24', G + '254', 'Adresses fixes'], ['Liaison siège-agence', '10.0.0.0/30', '', 'Adresses fixes'], ['Vers Internet', '203.0.113.0/30', '203.0.113.1', 'Fournisseur d\'accès']],
  mach: [['Machine', 'Adresse', 'Rôle', 'Branchée sur'], ['SRV-DC1', S + '10', 'Annuaire tssr.lan, DNS, DHCP du siège (Windows Server)', 'SW-SIEGE, Fa0/1'], ['SRV-WEB', S + '30', 'Intranet : nginx, site dans /var/www/intranet (Debian 12)', 'SW-SIEGE, Fa0/2'], ['CLI-W11', 'DHCP', 'Poste de Paul Girard', 'SW-SIEGE, Fa0/3'], ['PC-ADMIN', S + '20', 'Ton poste', 'SW-SIEGE, Fa0/4'], ['IMP1', S + '40', 'Imprimante du siège', 'SW-SIEGE, Fa0/5'], ['PC-RH', 'DHCP', 'Poste de Nadia Roux', 'SW-ETAGE, Fa0/1'], ['PC-COMPTA', 'DHCP', 'Poste de Sonia Petit', 'SW-ETAGE, Fa0/2'], ['AP1', '', 'Borne Wi-Fi des visiteurs', 'SW-ETAGE, Fa0/10'], ['SRV-VISIT', V + '10', 'DHCP des visiteurs', 'SW-ETAGE, Fa0/11'], ['PC-AG1', G + '21', 'Poste de Julie Bernard', 'SW-AGENCE, Fa0/1'], ['PC-AG2', G + '22', 'Poste de Thomas Leroy', 'SW-AGENCE, Fa0/2']],
  noms: [['Nom', 'Type', 'Mène à'], ['srv-web.tssr.lan', 'A', S + '30'], ['intranet.tssr.lan', 'CNAME (alias)', 'srv-web.tssr.lan'], ['imp1.tssr.lan', 'A', S + '40']],
  dos: [['Partage', 'Dossier sur SRV-DC1', 'Qui', 'Droit'], ['\\\\srv-dc1\\Compta', DOS + 'Compta', 'Service Compta : GG_Compta, membre de DL_Compta_M', 'Modification, sur le partage et sur le dossier'], ['\\\\srv-dc1\\Commun', DOS + 'Commun', 'Tous les comptes du domaine', 'Modification, sur le partage et sur le dossier']],
  regles: ['SRV-DC1 demande à 8.8.8.8 les noms d\'Internet qu\'il ne connaît pas (redirecteur DNS).', 'Un droit se donne à un groupe, jamais à une personne.', 'Avant de réinitialiser un mot de passe, on rappelle la personne pour vérifier que c\'est bien elle.', 'Les visiteurs vont sur Internet, jamais sur le réseau du siège.', 'Les switchs du siège portent les VLAN 10 et 66 sur leurs liens entre eux et vers R-SIEGE.', 'Tout changement se note dans l\'historique : quoi, pourquoi, comment revenir en arrière.'],
  acces: p => ['SRV-DC1 : la session Administrateur est déjà ouverte.', `CLI-W11 : compte pgirard, mot de passe ${p.mdp} (donné pour la simulation : en vrai, tu ne le connaîtrais pas). PowerShell y est ouvert sans session.`, 'SRV-WEB : compte dimitri, mot de passe tssr (sudo le demande).', 'Routeurs et switchs : console, sans mot de passe dans cette simulation.']
};
return { neuve, sauve, lit, ouvre, DOC, DOS, GENS, HOTES, RESEAU, NOM: 'Menuiserie Lorvanel' };
})();
