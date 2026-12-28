/* =====================================================================
   Le journal d'une intervention : ce que l'élève a demandé, supposé, testé et changé, dans l'ordre. Aucun DOM ici.

   t.j : [{ k, … }]   q : question posée { n }        h : hypothèse { h, v: '' posée, 'oui' confirmée, 'non' écartée }
                      t : test { o: machine, c: commande }     m : changement { z: [zones touchées] }
                      g : geste demandé à l'utilisateur { n }   e : essai de l'utilisateur { ok }     r : retour au début du ticket
                      x : ticket passé à quelqu'un { a: à qui, r: 'ok' réparé, 'manque' renvoyé, 'non' refusé, 'aide' }
   Un changement n'est jamais deviné d'après la commande : on compare l'état de l'entreprise avant et après.
   empreinte(p) : { 'SW-SIEGE : configuration': texte, … }. Ce qui bouge tout seul (journaux, caches, baux, heures) n'y est pas.
   ===================================================================== */
const Journal = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, D = WsAD, MAX = 160;
const tri = o => Object.keys(o || {}).sort(), lc = s => String(s).toLowerCase();

/* ---------- L'empreinte de l'entreprise ---------- */
const PC = ['web', 'dnsOn', 'recs', 'dhcp', 'srv', 'pool', 'wifi', 'ssid'], ALIAS = /^\/etc\/systemd\/system\/[^/]+\.wants\//;
function windows(E, A) {
  const N = W.net(A), M = A.m || {}, S = M['SRV-DC1'] || {}, J = JSON.stringify, c = N.cli;
  E['SRV-DC1 : comptes et groupes'] = J(Object.values(A.o).map(o => [o.i, o.c, o.p, o.n, o.sam, o.en, o.lock ? 1 : 0, o.exp || 0, o.must ? 1 : 0, o.never ? 1 : 0, o.pw, o.scope, (o.m || []).slice().sort()]));
  E['SRV-DC1 : DNS'] = J([N.dns.fwd, N.dns.z.map(z => [z.n, z.maj, z.r.filter(r => !r.ts && r.t !== 'SOA').map(r => [lc(r.h), r.t, lc(r.d)].join(' ')).sort()])]);
  const d = N.dhcp; E['SRV-DC1 : DHCP'] = J([d.on, d.aut, d.opt, d.sc]); E['SRV-DC1 : adresse'] = J([N.srv.ip, N.srv.px, N.srv.gw, N.srv.dns]);
  const svc = m => tri(m.svc).filter(k => WsEx.services.SVC[k]).map(k => [k, m.svc[k].r ? 1 : 0, m.svc[k].m]).filter(([k, r, t]) => r !== WsEx.services.SVC[k][1] || t !== (k === 'wuauserv' ? 'Manual' : 'Automatic'));
  E['SRV-DC1 : services'] = J(svc(S)); E['SRV-DC1 : partages'] = J(tri(S.sh).filter(k => !S.sh[k].sp && !/^(sysvol|netlogon)$/.test(k)).map(k => S.sh[k])); E['SRV-DC1 : pare-feu'] = J(S.pf || {});
  E['SRV-DC1 : dossiers et droits'] = tri(S.f).map(k => { const x = S.f[k]; return k + '|' + J(x.a || 0) + '|' + (x.d ? '' : x.c); }).join('\n');
  E['CLI-W11 : réseau'] = J([c.dhcp ? 'dhcp' : [c.ip, c.px, c.gw], c.dnsFixe ? c.dns : 0, c.nom, c.dom, c.att]); const K = M[Object.keys(M).find(k => k !== 'SRV-DC1')] || {}; E['CLI-W11 : réglages'] = J([svc(K), K.pf || {}]);
}
function linux(E, L) {
  const F = [], P = [], va = (i, p) => { const n = L.fs[i]; if (!n) return; const s = [p, n.m, n.u, n.g, n.t === 'd' ? '' : n.d || n.l || ''].join('|'); (ALIAS.test(p) ? P : F).push(s); if (n.k) for (const k of tri(n.k)) va(n.k[k], p + '/' + k); }, ino = p => p.split('/').filter(Boolean).reduce((i, k) => i && L.fs[i] && L.fs[i].k ? L.fs[i].k[k] : 0, 2);
  for (const p of ['/etc', '/var/www']) va(ino(p), p);
  E['SRV-WEB : fichiers'] = F.join('\n'); E['SRV-WEB : services'] = tri(L.svc).map(k => k + '=' + (L.svc[k].a === 'active' ? 1 : 0)).join() + P.join();
  E['SRV-WEB : réseau'] = JSON.stringify([tri(L.net.ifs).map(k => [k, L.net.ifs[k].up, L.net.ifs[k].ad]), L.net.rt]); E['SRV-WEB : pare-feu'] = JSON.stringify(L.nft); E['SRV-WEB : logiciels'] = tri(L.paq).join();
}
function empreinte(p) {
  const E = {}, N = p.N;
  for (const d of Object.values(N.devs)) { E[`${d.id} : alimentation`] = d.off ? 'éteint' : 'allumé'; if (d.hote) continue;
    if (d.kind === 'pc') E[`${d.id} : réglages`] = JSON.stringify([d.dhcp ? 'dhcp' : [d.ip, d.mask, d.gw, d.dns], ...PC.map(k => d[k])]);
    else if (d.kind === 'router' || d.kind === 'switch') E[`${d.id} : configuration`] = C._.runCfg(N, d) + JSON.stringify(d.vlans || 0); }
  for (const l of N.links) E[`Câble ${[l[0], l[2]].sort().join(' et ')}`] = [[l[0], l[1]], [l[2], l[3]]].sort().join() + (l[4] ? ' débranché' : '');
  windows(E, p.A); linux(E, p.L); return E;
}
/* Les zones qui diffèrent entre deux empreintes */
const ecart = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);

/* ---------- Tester, ce n'est pas changer ---------- */
/* Une commande qui lit : on la garde comme test. Les autres (enable, cd, configure terminal…) ne disent rien de la démarche. */
const IOS = /^(do\s+)?(sh(ow?)?|ping|traceroute|tracert)\s/i, PST = /^(ping|ipconfig|nslookup|tracert|arp\s+-a|route\s+print|netstat|curl|telnet|tnc|test-netconnection|getmac|hostname)\b/i;
const PS = /^(get-|test-|resolve-|search-|ping\b|nslookup\b|ipconfig\b|tracert\b|whoami\b|arp\b|netstat\b|route\s+print|net\s+(view|user|use|share|group|localgroup)\b|icacls\b|dsacls\b|gpresult\b|quser\b|curl\b|dir\b|ls\b|type\b|cat\b|gc\b|sc\s+query|w32tm\b|dcdiag\b|repadmin\b)/i, PSN = /(ipconfig.*\/(renew|release|flush|register))|icacls.*\/(grant|remove|deny|inheritance|reset|setowner)|get-(help|command|member|alias|history)/i;
const LX = /^(sudo\s+)?(ping|ip\s+(-\S+\s+)*(a|addr|address|r|route|l|link|n|neigh)(\s+(show|s|get|list)\b.*|\s*$)|ss|netstat|dig|nslookup|host|getent|curl|wget|cat|less|more|tail|head|grep|ls|stat|systemctl\s+(status|is-|list-|show|cat)|journalctl|nginx\s+-[tT]|nft\s+(-\S+\s+)?list|traceroute|tracepath|ps|lsof|df)\b/;
const lecture = (p, o, c) => { const s = String(c || '').trim(), d = p.N.devs[o]; return !s ? false : /^(fenêtre|navigateur) |^test vers /.test(s) ? true : o === 'SRV-WEB' ? LX.test(s) : o === 'SRV-DC1' || o === 'CLI-W11' ? PS.test(s) && !PSN.test(s) : d && d.kind === 'pc' ? PST.test(s) && !/\/(renew|release|flush)/i.test(s) : IOS.test(s + ' ') && !/^sh(ow?)?\s*$/i.test(s); };

/* ---------- Écrire dans le journal ---------- */
let mem = null; // dernière empreinte connue, pour le ticket en cours : { t, E }
const cale = (p, t) => { mem = { t, E: empreinte(p) }; };
const J = {}; // J.ecoute : { note(ligne), change(zones) }, la matinée au support (3d-matinee.js) y compte le temps et les risques
const note = (t, x) => { t.j = t.j || []; t.j.push(x); if (J.ecoute) J.ecoute.note(x); if (t.j.length > MAX) t.j.splice(t.j.findIndex(e => e.k === 't'), 1); return x; };
/* Après une commande ou un geste à la souris : qu'est-ce qui a changé ? Deux changements de suite au même endroit ne font qu'une ligne. */
function suit(p, t) {
  if (!t) return []; if (!mem || mem.t !== t) { cale(p, t); return []; } const E = empreinte(p), z = ecart(mem.E, E); mem.E = E; if (!z.length) return z; if (J.ecoute) J.ecoute.change(z);
  const L = t.j || [], d = L[L.length - 1]; if (d && d.k === 'm') d.z = [...new Set([...d.z, ...z])]; else note(t, { k: 'm', z }); return z;
}
function fait(p, t, o, c) {
  if (!t) return; if (suit(p, t).length || !lecture(p, o, c)) return; c = String(c).trim().replace(/\s+/g, ' ').slice(0, 90); const L = t.j || [], d = L[L.length - 1]; if (d && d.k === 't' && d.o === o && d.c === c) return; note(t, { k: 't', o, c });
}
/* Ce qu'il reste de différent entre l'entreprise au début du ticket et maintenant */
function restes(p, t, o) { const av = empreinte(PME.lit(o || t.av)); Pont.lie(p); return ecart(av, empreinte(p)); }
return Object.assign(J, { empreinte, ecart, lecture, cale, note, suit, fait, restes });
})();
