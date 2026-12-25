/* Exercices « Monter un réseau » qui parlent de DHCP : le serveur est toujours dans le réseau des postes.
   Pour chacun : autres solutions valables acceptées, erreurs classiques refusées. */
const X = NetExos, S = CiscoSim; let mal = 0;
const vrai = (t, v) => { if (v !== true) { mal++; console.log('ÉCHEC', t); } };
const ex = id => X.E.find(e => e.id === id);
const but = (d, N, i) => { try { return !!d.goals[i][1](N); } catch (e) { return false; } };
const num = (d, re) => { const i = d.goals.findIndex(g => re.test(g[0])); if (i < 0) { mal++; console.log('ÉCHEC objectif introuvable', re); } return i; };
/* la solution, modifiée par f, puis chaque poste redemande une adresse */
const joue = (id, f, apres) => { const e = ex(id), v = X.vals(e), d = e.f(v), N = X.start(e, v), s = JSON.parse(JSON.stringify(d.sol)); if (f) f(s); X.apply(N, s); if (apres) { apres(N); for (const p of Object.values(N.devs)) if (p.kind === 'pc' && p.role !== 'srv' && p.dhcp) S.execRaw(N, p.id, 'ipconfig /renew'); } return [d, N]; };

/* 1. Règle : jamais de DHCP réglé dans un routeur, ni en consigne, ni en indice, ni en solution */
for (const e of X.E) { const t = JSON.stringify(e.f(X.vals(e)), (k, v) => typeof v === 'function' ? String(v) : v); vrai(e.id + ' : ni ip dhcp pool ni ip helper-address', !/ip dhcp (?!snooping)|helper-address/.test(t)); }

/* 2. dhcp */
{
  const e = ex('dhcp'), d0 = e.f(X.vals(e)), srv = num(d0, /active le DHCP/), pcs = num(d0, /reçoivent leur adresse/), gw = num(d0, /joint sa passerelle/);
  let [d, N] = joue('dhcp', s => { s.srv.SRV1.dhcp.gw = '192.168.30.5'; }); vrai('dhcp : mauvaise passerelle donnée → refusé', !but(d, N, srv) && !but(d, N, pcs));
  [d, N] = joue('dhcp', s => { s.srv.SRV1.dhcp.first = '192.168.30.1'; }); vrai('dhcp : plage qui commence dans les adresses fixes → refusé', !but(d, N, srv) && !but(d, N, pcs));
  [d, N] = joue('dhcp', null, N => { N.devs.SRV1.dhcpOn = false; for (const p of ['PC1', 'PC2']) S.execRaw(N, p, 'ipconfig /release'); }); vrai('dhcp : service arrêté → 169.254 et refusé', !but(d, N, srv) && !but(d, N, pcs) && /169\.254/.test(S.exec(N, 'PC1', 'ipconfig').out));
  [d, N] = joue('dhcp', s => { s.links = s.links.map(l => l[0] === 'SRV1' ? ['SRV1', '', 'SW1', 'f0/20'] : l); }); vrai('dhcp : autre port du switch → accepté', d.goals.every((g, i) => but(d, N, i) || /Sauvegarde/.test(g[0])));
  vrai('dhcp : ipconfig /all montre le serveur', /Serveur DHCP[ .]*: ?192\.168\.30\.5/.test(S.exec(N, 'PC1', 'ipconfig /all').out));
}
/* 3. relais : la demande ne traverse pas le routeur */
{
  let [d, N] = joue('relais', null, N => { N.devs.SRV2.dhcpOn = false; S.execRaw(N, 'PC2', 'ipconfig /release'); }); const i = num(d, /PC1 reçoit son adresse de SRV1/);
  vrai('relais : sans SRV2, PC2 n\'a rien, PC1 garde son adresse', !but(d, N, i) && N.devs.PC1.dhcpSrv === 'SRV1' && /169\.254/.test(S.exec(N, 'PC2', 'ipconfig').out));
  [d, N] = joue('relais', s => { const a = s.srv.SRV1.dhcp; s.srv.SRV1.dhcp = s.srv.SRV2.dhcp; s.srv.SRV2.dhcp = a; }); vrai('relais : étendues inversées → refusé', !but(d, N, i));
}
/* 4. un serveur dans le mauvais VLAN */
for (const [id, sw, p, re] of [['pme', 'SW1', 'f0/3', /Règle SRV2/], ['voip', 'SW1', 'f0/4', /téléphones reçoivent/], ['wifi', 'SW1', 'f0/3', /LAP1 est sur/], ['ext', 'SW3', 'f0/3', /SRV4 \(192/]]) {
  const [d, N] = joue(id, null, N => { for (const l of ['configure terminal', 'interface ' + p, 'switchport access vlan 1', 'end']) { N.devs[sw].mode = l[0] === 'c' ? 'priv' : N.devs[sw].mode; S.execRaw(N, sw, l); } for (const x of Object.values(N.devs)) if (x.kind === 'pc' && x.role !== 'srv' && x.dhcp) S.execRaw(N, x.id, 'ipconfig /release'); });
  vrai(id + ' : serveur DHCP dans le VLAN 1 → refusé', !but(d, N, num(d, re)));
}
/* 5. agence : l'imprimante n'est jamais distribuée */
{ const [d, N] = joue('agence', s => { s.srv.SRV1.dhcp.first = '192.168.10.10'; }); vrai('agence : plage qui contient l\'imprimante → refusé', !but(d, N, num(d, /jamais distribuée/))); }
/* 6. un serveur de trop : l'arrêter, le débrancher, l'éteindre ou fermer son port reviennent au même */
{
  const id = 'l-dhcp', e = ex(id), d0 = e.f(X.vals(e)), N0 = X.start(e, X.vals(e)), tout = [1, 2, 3, 4];
  vrai('l-dhcp : au départ, la passerelle vient du mauvais serveur', N0.devs.PC1.dhcpSrv === 'SRV2' && S.n2ip(N0.devs.PC1.gw) === '192.168.1.99' && d0.goals.every((g, i) => !but(d0, N0, i)));
  const sans = (t, f) => { const [d, N] = joue(id, s => { delete s.srv.SRV2; }, f); vrai('l-dhcp : ' + t + ' → accepté', tout.every(i => but(d, N, i))); };
  sans('débrancher SRV2', N => { N.links = N.links.filter(l => l[0] !== 'SRV2'); });
  sans('supprimer SRV2', N => { N.links = N.links.filter(l => l[0] !== 'SRV2'); delete N.devs.SRV2; });
  sans('éteindre SRV2', N => { N.devs.SRV2.off = true; });
  sans('fermer son port sur SW1', N => { N.devs.SW1.mode = 'priv'; for (const l of ['configure terminal', 'interface f0/4', 'shutdown', 'end']) S.execRaw(N, 'SW1', l); });
  const [d, N] = joue(id, s => { delete s.srv.SRV2; }); vrai('l-dhcp : les deux serveurs allumés → refusé', !but(d, N, 1) && !but(d, N, 3));
  const [, M] = joue(id, s => { delete s.srv.SRV1; }); vrai('l-dhcp : aucun serveur → refusé', ![2, 3, 4].some(i => but(d0, M, i)));
}
/* 7. t4 : l'atelier a une adresse mais ne joint pas sa passerelle, à cause du trunk */
{ const e = ex('t4'), v = X.vals(e), d = e.f(v), N = X.start(e, v); vrai('t4 : PC3 a une adresse de SRV3 au départ', N.devs.PC3.dhcpSrv === 'SRV3' && !but(d, N, 1)); }
/* 8. un ancien réseau enregistré (sans les nouveaux serveurs) ne fait pas tomber la page */
for (const id of ['relais', 'pme', 'agence', 'voip', 'wifi', 'ext', 'l-multi']) { const e = ex(id), v = X.vals(e), d = e.f(v), N = X.start(e, v); X.apply(N, d.sol); for (const s of ['SRV2', 'SRV3', 'SRV4']) if (N.devs[s]) { delete N.devs[s]; N.links = N.links.filter(l => l[0] !== s && l[2] !== s); } let k = 0; try { S.build(N); k = d.goals.filter((g, i) => but(d, N, i)).length; } catch (x) { k = -1; } vrai(id + ' : réseau sans les serveurs DHCP', k >= 0 && k < d.goals.length || id === 'agence'); }
console.log(mal ? mal + ' ÉCHEC(S)' : 'ok');
