/* L'entreprise simulée : un seul état pour le réseau, Windows et Linux (1-pont.js), la PME (2-entreprise.js) et ses tickets (3-tickets.js).
   Chaque panne : la solution modèle passe, une autre solution correcte passe, ne rien faire échoue, les erreurs classiques sont vues. */
let mal = 0, n = 0;
const ok = (v, t) => { n++; if (!v) { mal++; console.log('ÉCHEC ' + t); } };
const C = CiscoSim, X = LinuxSim, W = WsNet, K = Tickets;
const neuf = p => { p = p || PME.neuve(); const con = get => { const E = [], s = new WsSh.Shell(get, { vite: 1, out: t => E.push(t), clear() {}, gui() {}, maj() {}, ask() {} }); return c => { E.length = 0; s.joue(c, []); return E.join('\n'); }; };
  const ios = (d, ...L) => L.map(c => C.exec(p.N, d, c).out || '').join('\n'); return { p, srv: con(() => p.A), cli: con(() => W.poste(p.A)), lx: c => X.exec(p.L, c).out, su: c => { X.exec(p.L, 'sudo -k'); X.exec(p.L, 'sudo ' + c); return p.L.pend ? X.exec(p.L, 'tssr').out : ''; }, pc: ios, conf: (d, ...L) => ios(d, 'enable', 'configure terminal', ...L, 'end') }; };
const cable = (p, a) => p.N.links.find(l => l.includes(a)), web = h => Pont.web(h, K.URL).k, tousW = () => ['cli', 'PC-RH', 'PC-COMPTA', 'PC-AG1', 'PC-AG2'].map(web).join();

/* 1. en marche : tout le monde joint tout le monde, les visiteurs restent dehors */
{ const m = neuf(); ok(JSON.stringify(K.sante(m.p)) === '{"grave":[],"reste":[]}', 'entreprise neuve : ' + JSON.stringify(K.sante(m.p)));
  ok(/TTL=64/.test(m.srv('ping srv-web')), 'SRV-DC1 vers SRV-WEB'); ok(/srv-web\.tssr\.lan \[192\.168\.10\.30\]/.test(m.cli('ping intranet')), 'alias résolu par le poste'); ok(/TcpTestSucceeded\s*: True/.test(m.cli('Test-NetConnection srv-web -Port 80')), 'port 80 depuis le poste');
  ok(/ttl=128/.test(m.lx('ping -c 1 192.168.10.10')), 'SRV-WEB vers SRV-DC1'); ok(/ttl=126/.test(m.lx('ping -c 1 192.168.20.21')), 'SRV-WEB vers l\'agence, deux routeurs : ' + m.lx('ping -c 1 192.168.20.21')); ok(/192\.168\.10\.30/.test(m.lx('dig +short intranet.tssr.lan')), 'dig par SRV-DC1');
  ok(/Intranet Lorvanel/.test(m.pc('PC-AG1', 'curl http://intranet.tssr.lan')), 'curl depuis l\'agence'); ok(!Pont.va('LAP1', '192.168.10.30').ok && Pont.va('LAP1', '8.8.8.8').ok, 'visiteurs : Internet seulement'); ok(/192\.168\.10\.1\d\d/.test(m.pc('PC-RH', 'ipconfig')), 'adresse reçue de SRV-DC1'); }

/* 2. un câble débranché : injoignable de partout, et chaque machine le voit chez elle */
{ const m = neuf(), l = cable(m.p, 'SRV-WEB'); l[4] = 1; ok(!/TTL=/.test(m.srv('ping 192.168.10.30')) && !/TTL=/.test(m.cli('ping 192.168.10.30')), 'Windows ne joint plus SRV-WEB'); ok(/TcpTestSucceeded\s*: False/.test(m.cli('Test-NetConnection 192.168.10.30 -Port 80')), 'port 80 fermé, vu du poste');
  ok(/100% packet loss/.test(m.lx('ping -c 1 192.168.10.10')), 'Linux ne joint plus rien'); ok(/NO-CARRIER/.test(m.lx('ip link')) && /enp0s3\s+DOWN/.test(m.lx('ip -br a')), 'Linux : plus de porteuse'); ok(!/Intranet/.test(m.pc('PC-RH', 'curl http://intranet.tssr.lan')) && !/page/.test(tousW()), 'page injoignable partout : ' + tousW()); ok(K.sante(m.p).grave.length === 1, 'santé : ' + K.sante(m.p).grave);
  l.length = 4; ok(tousW() === 'page,page,page,page,page', 'rebranché : ' + tousW());
  const c = cable(m.p, 'CLI-W11'); c[4] = 1; ok(/Média déconnecté/.test(m.cli('ipconfig')) && /Disconnected/.test(m.cli('Get-NetAdapter')), 'Windows : média déconnecté'); ok(/ERR|contacter|expiré/.test(m.cli('ipconfig /renew')) && web('cli') !== 'page', 'poste isolé'); c.length = 4;
  const s = cable(m.p, 'SRV-DC1'); s[4] = 1; m.cli('ipconfig /flushdns'); ok(web('cli') === 'dns' && web('PC-RH') === 'dns' && !/192\.168\.10\.30/.test(m.lx('dig +short +time=1 +tries=1 intranet.tssr.lan')), 'SRV-DC1 coupé : plus de noms'); s.length = 4; ok(tousW() === 'page,page,page,page,page', 'tout est revenu'); }

/* 3. pare-feu et services : c'est la machine visée qui décide */
{ const m = neuf(); m.srv("Stop-Service DNS -Force"); m.cli('ipconfig /flushdns'); ok(web('cli') === 'dns' && web('PC-AG1') === 'dns', 'service DNS arrêté'); m.srv('Start-Service DNS'); ok(web('PC-AG1') === 'page', 'service DNS relancé');
  m.su('nft add table inet f'); m.su("nft 'add chain inet f e { type filter hook input priority 0; policy accept; }'"); m.su('nft add rule inet f e tcp dport 80 drop'); ok(web('PC-RH') === 'delai' && Pont.va('PC-RH', '192.168.10.30').ok, 'pare-feu Linux : port 80 jeté, ping gardé : ' + web('PC-RH')); m.su('nft flush ruleset'); ok(web('PC-RH') === 'page', 'pare-feu vidé'); m.su('systemctl stop nginx'); ok(web('PC-RH') === 'refus' && /refus|refused/i.test(m.pc('PC-RH', 'curl http://192.168.10.30')), 'nginx arrêté : refus'); m.su('systemctl start nginx');
  m.pc('PC-RH', 'ipconfig /release'); m.srv('Stop-Service DHCPServer -Force'); ok(!/192\.168\.10\.1/.test(m.pc('PC-RH', 'ipconfig /renew', 'ipconfig')), 'DHCP arrêté : pas d\'adresse'); m.srv('Start-Service DHCPServer'); ok(/192\.168\.10\.1/.test(m.pc('PC-RH', 'ipconfig /renew')), 'DHCP relancé'); }

/* 4. enregistrer, fermer, reprendre */
{ const m = neuf(); cable(m.p, 'SRV-WEB')[4] = 1; m.lx('touch ~/note.txt'); m.srv('New-ADUser "Test Un" -SamAccountName tun'); m.conf('SW-SIEGE', 'vlan 99', 'name TEST'); const o = JSON.parse(JSON.stringify(PME.sauve(m.p))), r = neuf(PME.ouvre(o));
  ok(web('PC-RH') !== 'page' && /note\.txt/.test(r.lx('ls ~')) && /tun/.test(r.srv('Get-ADUser tun')) && /TEST/.test(r.pc('SW-SIEGE', 'enable', 'show vlan brief')), 'tout est retrouvé'); cable(r.p, 'SRV-WEB').length = 4; ok(tousW() === 'page,page,page,page,page', 'et marche encore'); ok(JSON.stringify(o).length < 9e4, 'taille ' + JSON.stringify(o).length); }

/* 5. les labs ordinaires ne passent pas par le pont : une entreprise branchée ne change rien chez eux */
{ const m = neuf(); cable(m.p, 'SRV-WEB')[4] = 1; const L = X.newSys(); ok(/UP/.test(X.exec(L, 'ip -br a show enp0s3').out) && /1 (paquets )?re/.test(X.exec(L, 'ping -c 1 192.168.1.1').out), 'lab Linux'); const A = WsAD.vide(); WsMis.x.soc(A); WsFs.M(A); WsAD.cale(A); ok(W.lien(A) && W.ping(A, W.net(A).cli.ip || '192.168.10.50').r !== undefined, 'lab Windows'); Pont.lie(m.p); }

/* 6. les six pannes */
const T = K.get('intranet'), AUTRE = {
  port: m => { const l = cable(m.p, 'SRV-WEB'), i = l.indexOf('SRV-WEB'); l[i ? 1 : 3] = 'FastEthernet0/6'; m.conf('SW-SIEGE', 'interface f0/6', 'switchport mode access', 'switchport access vlan 10', 'no shutdown'); },
  vlan: m => { const l = cable(m.p, 'SRV-WEB'), i = l.indexOf('SRV-WEB'); l[i ? 1 : 3] = 'FastEthernet0/7'; m.conf('SW-SIEGE', 'interface f0/7', 'switchport mode access', 'switchport access vlan 10'); },
  conf: m => { m.su("sed -i '/index index.html/d' /etc/nginx/sites-available/intranet"); m.su('systemctl start nginx'); },
  stop: m => { m.su('systemctl start nginx'); m.su('systemctl enable nginx'); },
  adresse: m => { m.srv("Remove-DnsServerResourceRecord -ZoneName tssr.lan -Name srv-web -RRType A -Force; Add-DnsServerResourceRecordA -ZoneName tssr.lan -Name srv-web -IPv4Address 192.168.10.30"); m.cli('ipconfig /flushdns'); },
  alias: m => { m.srv("Add-DnsServerResourceRecordA -ZoneName tssr.lan -Name intranet -IPv4Address 192.168.10.30"); } };
const FAUX = { port: m => m.conf('SW-SIEGE', 'interface f0/3', 'no shutdown'), vlan: m => m.conf('SW-SIEGE', 'interface f0/2', 'shutdown', 'no shutdown'), conf: m => m.su('systemctl restart nginx'), stop: m => m.su('systemctl enable nginx'), adresse: m => m.cli('ipconfig /flushdns'), alias: m => m.srv("Add-DnsServerResourceRecordCName -ZoneName tssr.lan -Name intranet -HostNameAlias srv-dc1.tssr.lan") };
const VU = { port: 'delai|injoignable', vlan: 'delai|injoignable', conf: 'refus', stop: 'refus', adresse: 'delai|injoignable', alias: 'nom' };
T.C.forEach((c, i) => {
  for (const [nom, f] of [['modèle', m => c.sol(m.p)], ['autre solution', AUTRE[c.id]], ['rien', () => {}], ['erreur classique', FAUX[c.id]]]) {
    const m = neuf(), w = nom === 'modèle' ? 'pgirard' : K.POSTES[i % K.POSTES.length], t = K.commence(m.p, 'intranet', i, w), bon = nom === 'modèle' || nom === 'autre solution', av = K.sante(m.p);
    ok(new RegExp(`^(${VU[c.id]})$`).test(web('PC-RH')), `${c.id} : ce que voit un poste : ${web('PC-RH')}`); ok(av.grave.length === 1 && /intranet/i.test(av.grave[0]) && av.grave[0].split(',').length === 5, `${c.id} : seul l'intranet est touché : ${av.grave}`);
    if (nom === 'modèle') { const q = [0, 2, 3].map(k => K.demande(m.p, t, k)); ok(/ne s'ouvre pas/.test(q[0]) && /tout le monde/.test(q[1]) && /Internet marche/.test(q[2]), `${c.id} : réponses ${q}`); ok(!q.concat(T.t, T.msg(w), JSON.stringify(T.veille)).some(x => /point-virgule|66|\.31|disabled|shutdown/i.test(x)), `${c.id} : rien ne nomme la cause`); ok(!K.reessaie(m.p, t).ok, `${c.id} : l'utilisateur ne voit rien de mieux`); }
    f(m); if (w === 'pgirard' && c.id === 'adresse') m.cli('ipconfig /flushdns'); const r = K.reessaie(m.p, t); ok(r.ok === bon, `${c.id}, ${nom} : ${r.x}`); const e = K.ferme(m.p, t); ok(!e.ok, `${c.id}, ${nom} : pas fermé sans réponse ni compte rendu`); if (bon) ok(!e.grave.length, `${c.id}, ${nom} : ${e.grave}`);
    if (nom === 'modèle') { K.demande(m.p, t, 1); Object.assign(t.rep, { u: T.etapes[2].a(w)[2], c: c.cause, a: c.fait, v: 'La page s\'ouvre au siège et à l\'agence.', fu: 1, fc: 1 }); const P = K.points(t), z = K.ferme(m.p, t); ok([...P.rep, ...P.cr].every(x => x.ok), `${c.id} : textes modèles reconnus : ${[...P.rep, ...P.cr].filter(x => !x.ok).map(x => x.n)}`); ok(z.ok && !z.reste.length, `${c.id} : fermé, ${z.reste}`);
      const r0 = K.ferme(PME.ouvre(t.av), t); ok(!r0.ok && r0.grave.length === 1, `${c.id} : revenir au début du ticket`); } } });

/* 7. réparé mais pas propre, réparé en cassant autre chose, textes vides ou à côté */
{ const m = neuf(), t = K.commence(m.p, 'intranet', 3, 'nroux'); m.su('systemctl start nginx'); ok(K.reessaie(m.p, t).ok && /enable/.test(K.ferme(m.p, t).reste.join()), 'nginx relancé sans enable : signalé'); }
{ const m = neuf(), t = K.commence(m.p, 'intranet', 4, 'pgirard'); m.srv("Remove-DnsServerResourceRecord -ZoneName tssr.lan -Name srv-web -RRType A -Force; Add-DnsServerResourceRecordA -ZoneName tssr.lan -Name srv-web -IPv4Address 192.168.10.30"); ok(!K.reessaie(m.p, t).ok, 'poste de Paul : ancienne réponse en mémoire'); ok(/ipconfig/.test(T.C[4].aide) && web('PC-RH') === 'page', 'les autres voient déjà la réparation'); m.cli('ipconfig /flushdns'); ok(K.reessaie(m.p, t).ok, 'mémoire vidée'); }
{ const m = neuf(), t = K.commence(m.p, 'intranet', 1, 'nroux'); m.conf('SW-SIEGE', 'interface f0/2', 'switchport access vlan 10'); m.conf('R-SIEGE', 'interface g0/0.66', 'no ip access-group 101 in'); K.reessaie(m.p, t); ok(/visiteur/i.test(K.ferme(m.p, t).grave.join()), 'visiteurs ouverts : ticket refusé'); m.conf('SW-SIEGE', 'interface f0/5', 'shutdown'); ok(/imprimante/.test(K.ferme(m.p, t).grave.join()), 'imprimante coupée : signalé');
  Object.assign(t.rep, { u: 'Le VLAN du switch est corrigé.', c: 'ça marchait pas', a: 'rien', v: '' }); const P = K.points(t); ok(P.rep.filter(x => x.ok).length < 2 && P.cr.filter(x => x.ok).length < 2, 'textes à côté : ' + JSON.stringify(P)); ok(!K.assez('ok') && !K.assez('...............') && K.assez('Le port était éteint.'), 'texte trop court'); }

/* 8. le tirage : une autre famille d'abord */
{ const F = [], fam = i => i < 2 ? 0 : i < 4 ? 1 : 2; for (let k = 0; k < 6; k++) F.push(K.tire('intranet', F, (k * 7 % 10) / 10, .5).c); ok(new Set(F).size === 6 && new Set(F.slice(0, 3).map(fam)).size === 3, 'six pannes, trois familles d\'abord : ' + F); ok(K.tire('intranet', [], .999, .999).w && K.tire('intranet', [], 0, 0).c === 0, 'bornes'); }
console.log(`${n} contrôles, ${mal} échec(s)`);
