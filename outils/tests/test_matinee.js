/* Une matinée au support (3d-matinee.js) : trois tickets à la fois, l'horloge, les priorités, les conséquences, les copies et la note.
   Les 48 mélanges de pannes se réparent tous ; un mauvais ordre, une erreur ou un oubli se paient ; rien n'est tiré au hasard dans les conséquences. */
let mal = 0, n = 0;
const ok = (v, t) => { n++; if (!v) { mal++; console.log('ÉCHEC ' + t); } };
const C = CiscoSim, X = LinuxSim, K = Tickets, M = Matin;
const ios = (p, d, ...L) => ['enable', 'configure terminal', ...L, 'end'].forEach(c => C.exec(p.N, d, c)), wr = (p, d) => { C.exec(p.N, d, 'enable'); C.exec(p.N, d, 'write memory'); };
const su = (p, c) => { X.exec(p.L, 'sudo -k'); X.exec(p.L, 'sudo ' + c); return p.L.pend ? X.exec(p.L, 'tssr').out : ''; };
const srv = (p, c) => { const s = new WsSh.Shell(() => p.A, { vite: 1, out() {}, clear() {}, gui() {}, maj() {}, ask() {} }); s.joue(c, []); };
const debut = (s, c, seul) => { const p = PME.neuve(), i = M.S.findIndex(x => x.id === s); return { p, m: M.commence(p, i, c || M.S[i].T.map(t => t.c[0]), seul === undefined ? 1 : seul) }; };
const trie = (p, m, k) => { const d = M.de(m, k), t = m.T[k]; M.touche(p, m, k); M.presse(m, k); t.im = d.imp; t.ur = d.urg; };
const textes = t => { const c = K.cause(t); t.rep = { u: 'Bonjour, tout marche de nouveau. Si cela recommence, prévenez-moi.', c: c.cause, a: c.fait, v: K.get(t.id).verifie + ' J\'ai réessayé, ça marche.', fu: 1, fc: 1 }; };
/* Traite un ticket comme il faut. o : { copie: 0 pour ne pas en faire, garde: 0 pour ne pas enregistrer un switch } */
function traite(p, m, k, o = {}) {
  const t = m.T[k], T = K.get(t.id), c = K.cause(t); if (t.im == null) trie(p, m, k); M.prend(p, m, k); T.cles.forEach(i => K.demande(p, t, i)); K.suppose(t, c.h, ''); const te = { o: 'PC-ADMIN', c: 'ping 192.168.10.30' }; Journal.note(t, { k: 't', ...te });
  if (o.copie !== 0) for (const [id, z] of [['SRV-DC1', /DNS|dossiers/], ['SRV-WEB', /fichiers/]]) if (['DNS', 'dossiers et droits', 'fichiers'].some(x => z.test(x) && c.z.test(`${id} : ${x}`)) && !m.cop[id]) M.copie(p, m, id);
  Journal.suit(p, t); c.sol(p, t.w); if (o.garde !== 0 && c.z.test('SW-SIEGE : configuration')) wr(p, 'SW-SIEGE'); if (o.garde === 0) p.N.devs['SW-SIEGE'].startup = o.vieux; Journal.suit(p, t); M.regarde(p, m);
  const e = K.reessaie(p, t); M.essaye(m); K.suppose(t, c.h, 'oui'); textes(t); M.cout(m, M.COUT.fu + M.COUT.fc); const f = M.ferme(p, m); M.regarde(p, m, 1); return e.ok && f.ok;
}
const juste = m => m.T.map((t, k) => k).filter(k => m.T[k].la && m.T[k].fh == null).sort((a, b) => M.vraie(m, a) - M.vraie(m, b))[0], crit = (r, x) => r.L.find(c => c.n === x);

/* 1. les 48 mélanges : tout se répare, aucune panne n'en cache une autre, la note est bonne, l'impact annoncé est le vrai */
M.S.forEach((s, i) => { ok(s.T.length === 3 && new Set(s.T.map(t => t.id)).size === 3, 'trois tickets différents : ' + s.id); ok(!(s.T.some(t => t.id === 'session') && s.T.some(t => t.id === 'dossier')), 'Paul une seule fois : ' + s.id);
  for (const a of s.T[0].c) for (const b of s.T[1].c) for (const c of s.T[2].c) { const nom = `${s.id}/${a}+${b}+${c}`, { p, m } = debut(s.id, [a, b, c]);
    s.T.forEach((x, k) => { const t = m.T[k], T = K.get(x.id), seul = T.qui && T.qui({}).length === 1 && x.id === 'session'; if (x.id === 'dossier') { const nb = m.base.filter(y => y.startsWith('Compta:')).length; ok(nb === (x.imp ? 2 : 1), `${nom} : impact du dossier, ${nb}`); } else if (!seul) { const q = { intranet: 'intranet:', imprimante: 'imprimante:', poste: 'internet:' }[x.id], nb = m.base.filter(y => y.startsWith(q)).length; ok(nb === (x.imp === 2 ? 5 : 1), `${nom} : impact de ${x.id}, ${nb}`); } ok(!T.va(p, t), `${nom} : ${x.id} est bien en panne`); });
    let g = 0; while (m.T.some(t => t.fh == null) && g++ < 4) { const k = juste(m); ok(traite(p, m, k), `${nom} : ticket ${k}`); }
    const f = M.finit(p, m); ok(f.ok, `${nom} : finir, ${f.grave}`); if (f.ok) { const r = M.note(p, m); ok(r.n >= 16 && !m.inc.length && !m.sc.length, `${nom} : note ${r.n}, ${m.inc.map(x => x.x)}, ${m.sc}`); } } });

/* 2. rien fait : la matinée ne finit pas. La file attend avant de dire qu'un ticket arrive */
{ const { p, m } = debut('paie'); ok(!M.finit(p, m).ok && m.T.map(t => t.la ? 1 : 0).join('') === '100', 'début'); M.cout(m, 5); M.regarde(p, m); ok(m.T[1].la && !m.T[2].la, 'deuxième arrivée à 8 h 05'); M.cout(m, 15); ok(/Nadia/.test(M.regarde(p, m).join()) && m.T[2].la, 'troisième à 8 h 20');
  trie(p, m, 0); M.prend(p, m, 0); ok(!M.ferme(p, m).ok, 'un ticket pas réparé ne se ferme pas'); textes(m.T[0]); ok(/Fais réessayer/.test(M.ferme(p, m).grave), 'même avec des textes'); }

/* deux pannes qui se croisent : la réponse de Julie reste juste, et son poste réparé suffit même si l'intranet est coupé pour tout le monde */
{ const { p, m } = debut('chantier'); const r = M.touche(p, m, 0); ok(/il n'y a que moi/.test(r) && /pas l'intranet/.test(r), 'collègues de Julie : ' + r); ok(traite(p, m, 0) && /tout le monde/.test(m.T[0].ess.pop().x), 'son poste seulement'); }

/* 3. les priorités */
ok([[0, 2, 3], [2, 2, 1], [1, 2, 2], [2, 0, 3], [0, 0, 4], [0, 1, 4]].every(([i, u, x]) => M.prio(i, u) === x) && M.prio(null, 1) === null, 'tableau des priorités'); ok(M.heure(0) === '8 h 00' && M.heure(75) === '9 h 15' && M.duree(75) === '1 h 15' && M.duree(60) === '1 h', 'heures');
{ const { p, m } = debut('paie'); trie(p, m, 0); m.T[0].ur = 2; ok(M.jugee(m.T[0]) === 1 && M.limite(m.T[0], 1) === 60, 'priorité jugée'); }

/* 4. un mauvais ordre : signalé, et le délai du plus grave dépassé */
{ const { p, m } = debut('paie', ['nom', 'verrou', 'vlan']); traite(p, m, 0); traite(p, m, 1); traite(p, m, 2); ok(M.finit(p, m).ok, 'fini'); const r = M.note(p, m); ok(crit(r, 'Bon ordre').p < 2 && /Nadia Roux|matin/.test(crit(r, 'Bon ordre').x), 'ordre : ' + crit(r, 'Bon ordre').x); ok(crit(r, 'Délais tenus').p === 1 && /après la limite/.test(crit(r, 'Délais tenus').x), 'délai : ' + crit(r, 'Délais tenus').x + m.T.map(t => t.re)); }
/* interrompu à temps : pas de reproche */
{ const { p, m } = debut('paie'); trie(p, m, 0); M.prend(p, m, 0); M.cout(m, 14); M.regarde(p, m); traite(p, m, 2); traite(p, m, 0); traite(p, m, 1); ok(M.finit(p, m).ok && crit(M.note(p, m), 'Bon ordre').p === 2 && m.pris.length === 4, 'changer de ticket : ' + crit(M.note(p, m), 'Bon ordre').x); }

/* 5. casser autre chose : quelqu'un appelle, le ticket attend, et c'est noté */
{ const { p, m } = debut('paie'); trie(p, m, 0); M.prend(p, m, 0); ios(p, 'SW-SIEGE', 'interface g0/2', 'shutdown'); Journal.suit(p, m.T[0]); ok(!M.regarde(p, m).some(x => /appelle/.test(x)) && m.sus, 'une coupure toute fraîche : personne n\'appelle encore'); M.cout(m, 5); const N = M.regarde(p, m); ok(/appelle : « .*Internet/.test(N.join()) && m.inc.length === 1 && m.inc[0].z.includes('SW-SIEGE : configuration'), 'appel : ' + N); ok(!M.regarde(p, m).some(x => /appelle/.test(x)), 'un seul appel');
  ios(p, 'SW-SIEGE', 'interface g0/2', 'no shutdown'); M.regarde(p, m); ok(m.inc[0].fin != null, 'réparé'); while (m.T.some(t => t.fh == null)) if (!traite(p, m, juste(m))) break; ok(M.finit(p, m).ok && crit(M.note(p, m), 'Ne rien casser').p === 1, 'noté : ' + crit(M.note(p, m), 'Ne rien casser').x); }
{ const { p, m } = debut('paie'); trie(p, m, 0); M.prend(p, m, 0); ios(p, 'SW-SIEGE', 'interface g0/2', 'shutdown'); Journal.suit(p, m.T[0]); M.regarde(p, m); ios(p, 'SW-SIEGE', 'interface g0/2', 'no shutdown'); Journal.suit(p, m.T[0]); M.cout(m, 30); M.regarde(p, m); ok(!m.inc.length, 'coupure de quelques secondes : inaperçue'); }
{ const { p, m } = debut('chantier'); srv(p, 'icacls C:\\Partages\\Compta /grant "TSSR\\Utilisateurs du domaine:(OI)(CI)M"; Grant-SmbShareAccess Compta -AccountName "TSSR\\Utilisateurs du domaine" -AccessRight Change -Force; New-SmbShare -Name Compta -Path C:\\Partages\\Compta -ChangeAccess "TSSR\\Utilisateurs du domaine"'); M.regarde(p, m); M.cout(m, 5); ok(/Alice Morel.*Compta/.test(M.regarde(p, m).join()), 'dossier ouvert à tous : Alice prévient'); }
/* sans ticket pris, le temps passe et une erreur compte aussi */
{ const { p, m } = debut('entretien'); const h = m.h; Journal.fait(p, m.hors, 'SW-SIEGE', 'show vlan brief'); ok(m.h === h + M.COUT.t, 'un test sans ticket coûte du temps'); p.N.devs['R-AGENCE'].off = true; Journal.fait(p, m.hors, 'R-AGENCE', 'courant'); M.regarde(p, m); M.cout(m, 5); ok(/Julie|Thomas/.test(M.regarde(p, m).join()), 'agence coupée : l\'agence appelle'); }

/* 6. l'électricien : ce qui n'est pas enregistré est perdu */
{ const { p, m } = debut('paie', ['eteinte', 'verrou', 'vlan']), vieux = p.N.devs['SW-SIEGE'].startup; M.cout(m, 20); M.regarde(p, m); ok(traite(p, m, 2, { garde: 0, vieux }), 'réparé sans enregistrer'); traite(p, m, 0); traite(p, m, 1); M.cout(m, 60); M.regarde(p, m, 1); const f = M.finit(p, m); ok(!f.ok && /intranet/i.test(f.grave.join()) && m.perdu.join() === 'SW-SIEGE', 'la panne est revenue : ' + f.grave); ok(m.inc.length === 1 && m.inc[0].e, 'appel dû à la coupure : ' + JSON.stringify(m.inc));
  ios(p, 'SW-SIEGE', 'interface f0/2', 'switchport access vlan 10'); wr(p, 'SW-SIEGE'); ok(M.finit(p, m).ok, 'réparé pour de bon'); ok(/pas enregistrée/.test(crit(M.note(p, m), 'Ne rien casser').x), 'expliqué : ' + crit(M.note(p, m), 'Ne rien casser').x); }
{ const { p, m } = debut('livraison'); M.coupure(p, m); ok(!m.perdu.length && !M.casse(p).some(x => !m.base.includes(x)), 'rien à perdre : ' + M.casse(p).filter(x => !m.base.includes(x))); }

/* 7. copies : la machine revient seule, le reste ne bouge pas */
{ const { p, m } = debut('paie', ['nom', 'verrou', 'vlan']); M.prend(p, m, 0); M.copie(p, m, 'SW-ETAGE'); ios(p, 'SW-ETAGE', 'interface g0/1', 'shutdown'); ios(p, 'SW-SIEGE', 'interface f0/2', 'switchport access vlan 10'); M.remet(p, m, 'SW-ETAGE'); ok(!M.casse(p).some(x => /internet/.test(x)), 'SW-ETAGE remis'); ok(K.intranet('PC-RH'.length ? 'nroux' : ''), 'SW-SIEGE garde sa réparation'); ok(m.T[0].j.some(e => e.k === 'm' && e.z.includes('SW-ETAGE : configuration')), 'le retour est dans le journal');
  M.copie(p, m, 'SRV-DC1'); srv(p, 'Unlock-ADAccount pgirard; Remove-DnsServerZone tssr.lan -Force'); p.L && su(p, 'systemctl stop nginx'); M.remet(p, m, 'SRV-DC1'); ok(M.casse(p).includes('session:pgirard'), 'SRV-DC1 : le verrouillage d\'alors revient aussi'); ok(WsNet.zone(p.A, 'tssr.lan'), 'la zone DNS est revenue'); ok(p.L.svc.nginx ? p.L.svc.nginx.a !== 'active' : !K.intranet('nroux'), 'SRV-WEB n\'a pas bougé'); ok(!M.remet(p, m, 'SRV-WEB'), 'pas de copie, pas de retour'); }
{ const { p, m } = debut('chantier', ['dns', 'partage', 'conf']); M.copie(p, m, 'SRV-WEB'); su(p, 'rm -r /etc/nginx'); M.remet(p, m, 'SRV-WEB'); ok(p.L.fs && /index index.html/.test(X.exec(p.L, 'cat /etc/nginx/sites-available/intranet').out), 'SRV-WEB remis, avec sa panne'); }

/* 8. une copie avant un changement risqué : celle de l'appli, ou un simple cp */
{ const F = '/etc/nginx/sites-available/intranet', rep = `sed -i 's/index index.html$/index index.html;/' ${F}`, joue = L => { const { p, m } = debut('chantier', ['dns', 'partage', 'conf']); L.forEach(c => { su(p, c); Journal.suit(p, m.hors); }); return m; };
  ok(joue([rep]).sc.join() === 'SRV-WEB : fichiers', 'sans copie'); ok(!joue([`cp ${F} /root/intranet.bak`, rep]).sc.length, 'cp dans /root'); ok(!joue([`cp ${F} ${F}.bak`, rep]).sc.length, 'cp à côté'); ok(!joue([rep.replace('-i', '-i.bak')]).sc.length, 'sed -i.bak'); const m = joue(['touch /etc/essai']); ok(!m.ri.length, 'ajouter un fichier ne risque rien'); ok(joue([`cp /etc/hosts /root/h`, rep]).sc.length === 1, 'la copie d\'un autre fichier ne compte pas'); }
{ const { p, m } = debut('livraison', ['groupe', 'nom', 'dns']); traite(p, m, 1, { copie: 0 }); ok(m.sc.join() === 'SRV-DC1 : DNS', 'DNS changé sans copie : ' + m.sc); }

/* 9. reprendre après avoir fermé l'appli ; regarder ne change rien ; abandonner rend l'entreprise d'avant */
{ const { p, m } = debut('paie'); trie(p, m, 0); M.prend(p, m, 0); const a = JSON.stringify(PME.sauve(p)), b = M.casse(p).join(); ok(JSON.stringify(PME.sauve(p)) === a && M.casse(p).join() === b, 'regarder ne laisse pas de trace'); const p2 = PME.ouvre(JSON.parse(a)), m2 = JSON.parse(JSON.stringify(m)); M.suis(p2, m2); ok(M.casse(p2).join() === b && !Journal.suit(p2, M.cible(m2)).length, 'reprise'); while (m2.T.some(t => t.fh == null)) if (!traite(p2, m2, juste(m2))) break; ok(M.finit(p2, m2).ok, 'finie après reprise'); const s = K.sante(PME.ouvre(m2.av)); ok(!s.grave.length && !s.reste.length, 'abandonner'); }

/* 10. textes : la cause n'est jamais nommée, l'aide mène au bon ticket, le tirage varie */
M.S.forEach((s, i) => s.T.forEach((x, k) => { const t = x.msg + x.presse, m = debut(s.id).m; ok(!/dns|dhcp|vlan|passerelle|câble|port |partage|verrou|éteint|nginx|service (dhcp|dns)/i.test(t), `${s.id} ${x.id} : le message nomme la cause`); m.h = 40; m.T.forEach(y => { y.la = 1; }); ok(m.T.some((y, j) => M.vraie(m, j) === Math.min(...s.T.map((z, q) => M.vraie(m, q))) && M.aide(m, 3).includes(K.get(y.id).t)), 'aide ' + s.id); ok(x.c.every(c => K.get(x.id).C.some(y => y.id === c)) && (!K.get(x.id).qui || x.c.every(c => K.get(x.id).qui(K.get(x.id).C.find(y => y.id === c)).includes(x.w))), `${s.id} ${x.id} : cause ou appelant inconnu`); }));
ok(M.tire([0, 1, 3], .9, .5).s === 2 && new Set([.05, .3, .55, .8].map(r => M.tire([], r, .1).s)).size === 4, 'tirage : un scénario nouveau d\'abord'); ok(new Set([.1, .3, .5, .7, .9].map(r => M.tire([1, 2, 3], 0, r).c.join())).size > 2, 'pannes variées');
/* un ticket seul ne connaît pas l'horloge */
Matin.suis(null, null); { const p = PME.neuve(), t = K.commence(p, 'intranet', 0, 'nroux'); K.demande(p, t, 0); ok(t.j.length === 1 && t.av, 'ticket seul inchangé'); }
console.log(`${n} contrôles, ${mal} échec(s)`);
