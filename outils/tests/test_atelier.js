/* Atelier Packet Tracer : séances 1 et 2, labs 1 à 10 et 15 à 18 (les labs 11 à 14 : test_exos.js).
   Pour chaque étape : la solution est tapée dans le simulateur (aucune erreur IOS), puis le show running-config obtenu
   est collé dans « Vérifier ma réponse ». Juste avec la solution, jamais juste à vide, faux avec un mauvais nom d'appareil.
   Écrits à la main, et non obtenus du simulateur (réseau non câblé ici) : show ip interface brief, show ip route, show standby, ping. */
const S = require('cisco_sim.js'), V = ECF_VERIF;
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
const M = p => S.n2ip(p ? (0xffffffff << (32 - p)) >>> 0 : 0), IF = c => c.replace(/^g/, 'GigabitEthernet').replace(/^fa/, 'FastEthernet').replace(/^s/, 'Serial').replace(/^vlan/, 'Vlan');
const ex = (N, h, c, tag) => { const o = String((S.exec(N, h, c) || {}).out || ''); if (/^\s*% ?(Invalid|Incomplete|Ambiguous|Unknown|Bad|Inconsistent|Configuring)/m.test(o)) say(tag, h, '«', c, '» →', o.split('\n').find(l => /%/.test(l))); return o; };
const texte = c => c.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function joue(N, h, cmds, tag) {
  const d = N.devs[h]; if (d.mode === 'user') ex(N, h, 'enable', tag);
  for (const c of cmds) {
    if (/^(configure terminal|enable)$/.test(c)) continue;
    const priv = /^(copy|show|ping|write|traceroute|clear)\b/.test(c);
    if (c === 'end' || priv) { if (d.mode !== 'priv') ex(N, h, 'end', tag); if (priv) { ex(N, h, c, tag); if (d.pend) S.exec(N, h, ''); } continue; }
    if (d.mode === 'priv') ex(N, h, 'configure terminal', tag);
    ex(N, h, c, tag);
  }
  if (d.mode !== 'priv') ex(N, h, 'end', tag);
}
const ETAT = { up: 'up                    up', shut: 'administratively down down' };
function colle(N, k, nom) {
  const h = k.h; let t = ex(N, h, 'show running-config', h);
  if (nom) t = t.replace(/^hostname .*/m, 'hostname ' + nom);
  t = `${nom || N.devs[h].hostname}#show running-config\n${t}\n`;
  if (k.save) t += 'copy running-config startup-config\n[OK]\n';
  if (h.startsWith('SW')) t = ex(N, h, 'show vlan brief', h) + '\n' + t;
  for (const [c, e] of k.state || []) t += `${IF(c).padEnd(23)}unassigned      YES manual ${ETAT[e]}\n`;
  for (const [c, n, p] of k.rtNeed || []) t += c === 'C' ? `C        ${n}/${p} is directly connected, GigabitEthernet0/0\n` : `${c}        ${n}/${p} [110/65] via 10.0.0.2, 00:00:10, Serial0/0/0\n`;
  if (k.sb) t += `Gi0/0       ${k.sb.g}    110 P ${k.sb.st === 'active' ? 'Active  local           192.168.1.253' : 'Standby 192.168.1.252   local'}           192.168.1.254\n`;
  return t;
}
const pcs = k => (k.pcs || []).map(p => `${p.ip} / ${M(p.p)} / ${p.gw}`).concat((k.dhcp || []).map(d => { const a = S.n2ip((d.ex ? S.ip2n(d.ex[1]) : S.ip2n(d.net)) + 10); return `IPv4 Address. . . : ${a}\nSubnet Mask . . . : ${M(d.p)}\nDefault Gateway . : ${d.gw}\nDNS Servers . . . : ${d.dns || '0.0.0.0'}`; })).join('\n') + '\nPinging 10.0.0.1 with 32 bytes of data:\n\nReply from 10.0.0.1: bytes=32 time=1ms TTL=128\n';
const rate = r => r.groups.flatMap(g => g.items.filter(i => i.s === 0 || (i.s === 2 && i.req)).map(i => g.h + ' · ' + i.t + ' · ' + i.w)).join(' | ');
let nL = 0, nE = 0;
for (const L of ECF_DATA.filter(l => l.lab && l.steps.some(s => s.chk))) {
  nL++; const noms = [...new Set(L.steps.flatMap(s => ((s.chk || {}).dev || []).map(d => d.h)))];
  const N = S.mkNet(noms.map(h => h.startsWith('SW') ? S.SW(h) : S.newDev('router', h, JSON.stringify(L.steps).includes('routeur 2911 (' + h) ? '2911' : undefined)), []);
  // scripts de départ à coller (labs de dépannage)
  for (const s of L.steps) {
    nE++; const tag = L.id + '/' + s.id, k = s.chk; if (!k) { say(tag, 'aucune vérification'); continue; }
    for (const m of (s.consigne + (s.script || '')).matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)) { const T = texte(m[1]).split('\n').map(x => x.trim()).filter(Boolean), hn = T.find(x => /^hostname /.test(x)), h = hn && hn.slice(9); if (N.devs[h]) joue(N, h, T.filter(x => x !== '!'), tag + ' départ'); }
    for (const b of s.sol || []) { const C = noms.filter(h => b.h.includes(h)); for (const h of C.length ? C : /chacun|chaque routeur/.test(b.h) ? noms.filter(h => h.startsWith('R')) : []) joue(N, h, b.c.flatMap(c => texte(c[0]).split(' · ').map(x => x.trim())).filter(x => /^(no |[a-z])/.test(x) && !/[:/]\s|→/.test(x)), tag); }
    const cle = L.id + ':' + s.id, tout = nom => ({ b: Object.fromEntries((k.dev || []).map(d => ['d_' + d.h, colle(N, d, nom)]).concat([['pcs', pcs(k)]])), f: {}, q: Object.fromEntries((k.quiz || []).map((q, i) => [i, q.a])), done: 1 });
    V._set(cle, { b: {}, f: {}, q: {}, done: 1 }); if (V._run(L.id, s, 0).ok) say(tag, 'juste à vide');
    V._set(cle, tout()); let r = V._run(L.id, s, 0); if (!r.ok) say(tag, 'solution refusée :', rate(r));
    if ((k.dev || []).length) { V._set(cle, tout('AUTRE')); if (V._run(L.id, s, 0).ok) say(tag, 'accepté avec un mauvais nom d’appareil'); }
    V._set(cle, { b: {}, f: {}, q: {} });
  }
}
// Séances 1 et 2 : les étapes qui se vérifient avec une configuration, ou avec ce que les PC reçoivent
const CASES = { s1: { sw: 'SW-VASSEUR', r: 'R-VASSEUR', rv: 'R-VASSEUR', rs: 'R-SECOURS' }, s2: { rS: 'R-SIEGE', rE: 'R-ENTREPOT', rA: 'R-AGENCE', r: 'R-SIEGE' } };
const PC_ = (L, dns) => L.map(([ip, m, gw]) => `IPv4 Address. . . : ${ip}\nSubnet Mask . . . : ${m}\nDefault Gateway . : ${gw}\nDNS Servers . . . : ${dns}`).join('\n') + '\nPinging 192.168.40.10 with 32 bytes of data:\n\nReply from 192.168.40.10: bytes=32 time=1ms TTL=126\n';
const BAUX = PC_([['192.168.40.21', '255.255.255.128', '192.168.40.126'], ['192.168.40.149', '255.255.255.192', '192.168.40.190'], ['192.168.40.213', '255.255.255.224', '192.168.40.222']], '192.168.40.10');
let nS = 0;
for (const [sid, D] of Object.entries(CASES)) {
  const L = ECF_DATA.find(l => l.id === sid), noms = [...new Set(Object.values(D))], N = S.mkNet(noms.map(h => (h.startsWith('SW') ? S.SW : S.R)(h)), []);
  for (const s of L.steps.filter(s => !s.panne)) {
    const tag = sid + '/' + s.id, div = V.html(sid, s, 0), boxes = [...div.matchAll(/data-box="(\w+)"/g)].map(m => m[1]);
    const blocs = [].concat(s.sol || [], (s.guide || {}).demarche || []);
    for (const b of blocs) { const C = noms.filter(h => b.h.includes(h)); for (const h of C.length ? C : /chacun|chaque routeur|3 routeurs/i.test(b.h) ? noms.filter(h => h.startsWith('R')) : []) joue(N, h, b.c.flatMap(c => texte(c[0]).split(' · ').map(x => x.trim())).filter(x => /^(no |[a-z])/.test(x) && !/[:/]\s|→/.test(x)), tag); }
    if (!boxes.length || boxes.some(b => !D[b] && !/^(pcs?|tr)$/.test(b)) || s.id === 'verif' || (sid === 's1' && s.id === 'pc')) continue;
    nS++; const A = { b: {}, f: {}, q: {}, done: 1 };
    for (const b of boxes) if (D[b]) A.b[b] = colle(N, { h: D[b], save: 1 }); else if (sid === 's2' && b === 'pcs' && /dhcp|client/.test(s.id)) A.b[b] = BAUX;
    V._set(sid + ':' + s.id, { b: {}, f: {}, q: {}, done: 1 }); if (V._run(sid, s, 0).ok) say(tag, 'juste à vide');
    V._set(sid + ':' + s.id, A); const r = V._run(sid, s, 0); if (!r.ok) say(tag, 'solution refusée :', rate(r));
    V._set(sid + ':' + s.id, { b: {}, f: {}, q: {} });
  }
}
console.log(`${nL} labs, ${nE} étapes ; séances : ${nS} étapes`);
console.log(fails ? fails + ' échec(s)' : 'OK');
