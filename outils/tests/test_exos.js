/* Labs d'1 h n° 11 à 14 de l'Atelier ECF (outils/atelier/exos.js) : node outils/tests/test_exos.js
   Pour chaque exercice : construit le réseau dans le simulateur Cisco, rejoue les commandes de la solution
   (blocs « d »), refuse toute erreur IOS (%), puis colle les vraies sorties du simulateur
   (show running-config, show vlan brief, ipconfig, ping…) dans « Vérifier ma réponse » : chaque étape
   doit être « tout juste » ; vide, elle ne doit pas l'être. Les variantes de dépannage sont vérifiées
   sur la configuration corrigée. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const S = require(path.join(__dirname, '..', 'cisco_sim.js'));
const store = {};
const el = () => ({ appendChild() {}, style: {}, set textContent(v) {} });
const ctx = { window: {}, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }, document: { createElement: el, head: el(), getElementById: () => null }, console };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['data.js', 'exos.js', 'verif.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'atelier', f), 'utf8'), ctx, { filename: f });
const DATA = ctx.ECF_DATA, V = ctx.ECF_VERIF;
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };

// Topologies du simulateur (mêmes noms que les équipements des exercices)
const R = S.R, SW = S.SW, PC = (id) => S.newPC(id);
const T = {
  l11: () => S.mkNet([R('R-SIEGE'), R('R-DEPOT'), PC('PC-SIEGE'), PC('PC-DEPOT')], [['R-SIEGE', 's0/0/0', 'R-DEPOT', 's0/0/0'], ['PC-SIEGE', '', 'R-SIEGE', 'g0/0'], ['PC-DEPOT', '', 'R-DEPOT', 'g0/0']]),
  l12: () => S.mkNet([R('R-DIRECTION'), R('R-SILO'), R('R-MAGASIN'), PC('PC-DIR'), PC('PC-SILO'), PC('PC-MAG')], [['R-DIRECTION', 's0/0/0', 'R-SILO', 's0/0/0'], ['R-DIRECTION', 's0/0/1', 'R-MAGASIN', 's0/0/0'], ['PC-DIR', '', 'R-DIRECTION', 'g0/0'], ['PC-SILO', '', 'R-SILO', 'g0/0'], ['PC-MAG', '', 'R-MAGASIN', 'g0/0']]),
  l13: () => S.mkNet([R('R-SIEGE'), R('R-CAVE'), SW('SW1'), SW('SW2'), PC('SRV-DNS'), PC('PC-SIEGE1'), PC('PC-SIEGE2'), PC('PC-CAVE1'), PC('PC-CAVE2')], [['R-SIEGE', 's0/0/0', 'R-CAVE', 's0/0/0'], ['SW1', 'g0/1', 'R-SIEGE', 'g0/0'], ['SW2', 'g0/1', 'R-CAVE', 'g0/0'], ['SRV-DNS', '', 'SW1', 'f0/1'], ['PC-SIEGE1', '', 'SW1', 'f0/2'], ['PC-SIEGE2', '', 'SW1', 'f0/3'], ['PC-CAVE1', '', 'SW2', 'f0/1'], ['PC-CAVE2', '', 'SW2', 'f0/2']]),
  l14: () => S.mkNet([R('R-KERLANN'), R('R-FAI'), SW('SW-KERLANN'), PC('PC-BUR1'), PC('PC-BUR2'), PC('PC-PROD1'), PC('PC-PROD2'), PC('SRV-INTERNET')], [['SW-KERLANN', 'g0/1', 'R-KERLANN', 'g0/0'], ['R-KERLANN', 'g0/1', 'R-FAI', 'g0/1'], ['SRV-INTERNET', '', 'R-FAI', 'g0/0'], ['PC-BUR1', '', 'SW-KERLANN', 'f0/1'], ['PC-BUR2', '', 'SW-KERLANN', 'f0/2'], ['PC-PROD1', '', 'SW-KERLANN', 'f0/11'], ['PC-PROD2', '', 'SW-KERLANN', 'f0/12']]),
};
// Adresses fixes des postes (les autres sont en DHCP), posées au début de l'étape indiquée
const FIX = {
  l11: { test: [['PC-SIEGE', '10.50.0.1', '10.50.0.126', '255.255.255.128'], ['PC-DEPOT', '10.50.0.129', '10.50.0.190', '255.255.255.192']] },
  l12: { intf: [['PC-DIR', '192.168.1.1', '192.168.1.254'], ['PC-SILO', '192.168.2.1', '192.168.2.254'], ['PC-MAG', '192.168.3.1', '192.168.3.254']] },
  l13: { intf: [['SRV-DNS', '192.168.10.5', '192.168.10.254']], dyn: ['PC-SIEGE1', 'PC-SIEGE2', 'PC-CAVE1', 'PC-CAVE2'] },
  l14: { ros: [['SRV-INTERNET', '198.51.100.20', '198.51.100.254']], srv: { dhcp: [['PC-BUR1', '192.168.10.10', '192.168.10.254'], ['PC-BUR2', '192.168.10.11', '192.168.10.254'], ['PC-PROD1', '192.168.20.10', '192.168.20.254'], ['PC-PROD2', '192.168.20.11', '192.168.20.254']] }, dns: '198.51.100.20' },
};
const PRIV = /^(copy|show|ping|write|wr)\b/;
function play(N, dev, cmds, tag) {
  const d = N.devs[dev]; if (!d) return say(tag, 'appareil inconnu dans le simulateur :', dev);
  const ex = c => { const r = S.exec(N, dev, c) || {}; const o = String(r.out || ''); if (/^%\s*(Invalid|Incomplete|Ambiguous|Unknown)|% Invalid|% Incomplete|% Ambiguous|% Bad mask|% Inconsistent/m.test(o)) say(tag, dev, `« ${c} » →`, o.split('\n').find(l => /%/.test(l))); return o; };
  if (d.mode === 'user') ex('enable');
  let conf = d.mode !== 'priv';
  for (const c of cmds) {
    if (c === 'enable' || c === 'configure terminal') continue;
    if (c === 'end') { if (conf) ex('end'); conf = false; continue; }
    if (PRIV.test(c)) { if (conf) ex('end'); conf = false; ex(c); if (/^copy/.test(c)) ex(''); continue; }
    if (!conf) { ex('configure terminal'); conf = true; }
    ex(c);
  }
  if (conf) ex('end');
}
const out = (N, dev, c) => { const d = N.devs[dev]; if (d.kind !== 'pc' && d.mode === 'user') S.exec(N, dev, 'enable'); return `${d.kind === 'pc' ? 'C:\\>' : (d.hostname || dev) + '#'}${c}\n${(S.exec(N, dev, c) || {}).out || ''}\n`; };
const devOf = s => s.replace(/\s*[:(].*$/, '').trim();
function boxText(N, b, step, ex) {
  if (b.t === 'pc' || b.t === 'nat') {
    const pcs = Object.values(N.devs).filter(d => d.kind === 'pc').map(d => d.id); let txt = '';
    const chk = b.c || [];
    const pcsChk = chk.find(c => c.k === 'pcs');
    if (pcsChk) for (const p of pcs) { const d = N.devs[p]; if (d.ip == null || S.n2ip(d.ip).startsWith('169.254.') || (!pcsChk.L && !d.dhcp)) continue; txt += out(N, p, 'ipconfig /all'); }
    for (const c of chk.filter(c => c.k === 'ping')) {
      const want = c.x !== false; let done = false;
      for (const p of pcs) { const d = N.devs[p]; if (d.ip == null || (c.s && S.n2ip(d.ip) !== c.s)) continue;
        const o = out(N, p, 'ping ' + c.d); const ok = /Réponse de/.test(o); if (ok === want) { txt += out(N, p, 'ipconfig') + o; done = true; break; } }
      if (!done) say(ex.id, step.id, b.id, `ping ${c.d} : aucun PC n'obtient le résultat attendu (${want ? 'réponse' : 'échec'})`);
    }
    if (b.t === 'nat') txt += out(N, 'R-HORIZON', 'show ip nat translations');
    return txt;
  }
  const dev = devOf(b.dev || b.lab); if (!N.devs[dev]) { say(ex.id, step.id, 'boîte sans appareil :', b.dev); return ''; }
  let txt = out(N, dev, 'show running-config');
  if (b.t === 'vb') txt = out(N, dev, 'show vlan brief') + txt;
  if (b.t === 'rt') txt = out(N, dev, 'show ip ospf neighbor') + out(N, dev, 'show ip eigrp neighbors') + out(N, dev, 'show ip route') + txt;
  if ((b.c || []).some(c => c.k === 'sb')) txt = out(N, dev, 'show standby brief') + txt;
  if ((b.c || []).some(c => c.k === 'up')) txt = out(N, dev, 'show ip interface brief') + txt;
  return txt;
}
function verify(ex, step, vi, N, label, quiet) {
  const k = ex.id + ':' + step.id, v = (step.pannes && step.pannes[vi] && step.pannes[vi].v) || step.v; if (!v) return;
  // vide : jamais « tout juste »
  if (!quiet) { ctx.ECF_VERIF._set(k, { b: {}, f: {}, q: {}, done: 1 }); if (V._run(ex.id, step, vi).ok) say(label, 'tout juste alors que rien n\'est collé'); }
  const A = { b: {}, f: {}, q: {}, done: 1 };
  (v.quiz || []).forEach((q, i) => { A.q[i] = q.a; });
  (v.b || []).forEach(b => { A.b[b.id] = boxText(N, b, step, ex); });
  ctx.ECF_VERIF._set(k, A); const r = V._run(ex.id, step, vi);
  if (quiet) return r.ok;
  if (!r.ok) { say(label, 'pas « tout juste » avec la bonne configuration :'); r.groups.forEach(g => g.items.filter(x => x.s === 0 || (x.s === 2 && x.req)).forEach(x => console.log('    ', g.h, '·', x.t, '·', x.w))); }
}
let nEx = 0, nSt = 0, nInj = 0;
for (const ex of DATA.filter(x => x.lab && x.num >= 11)) {
  nEx++; const mk = T[ex.id]; if (!mk) { say(ex.id, 'pas de topologie de test'); continue; }
  const N = mk(), F = FIX[ex.id] || {};
  if (ex.steps.reduce((a, s) => a + s.min, 0) !== 60) say(ex.id, 'durée totale', ex.steps.reduce((a, s) => a + s.min, 0), 'min au lieu de 60');
  for (const step of ex.steps) {
    nSt++;
    if (!step.ind || step.ind.length !== 3) say(ex.id, step.id, 'il faut 3 indices');
    if (!step.panne && !step.sol) say(ex.id, step.id, 'pas de solution');
    if (step.panne && !(step.pannes || []).every(p => p.fix && p.inj)) say(ex.id, step.id, 'panne sans correction');
    for (const [id, ip, gw, m] of F[step.id] || []) if (!N.devs[id]) say(ex.id, 'PC inconnu', id); else S.exec(N, id, `netsh interface ip set address "Ethernet" static ${ip} ${m || '255.255.255.0'} ${gw}`);
    for (const blk of step.sol || []) if (blk.d) play(N, blk.d, blk.c.flatMap(x => x[0].split(' · ').map(s => s.trim())), `${ex.id}/${step.id}`);
    // DHCP fait par un serveur (Packet Tracer) : on donne aux PC le bail qu'il aurait donné
    for (const [id, ip, gw] of (F.srv || {})[step.id] || []) Object.assign(N.devs[id], { dhcp: true, ip: S.ip2n(ip), mask: S.ip2n('255.255.255.0'), gw: S.ip2n(gw), dns: S.ip2n(F.dns) });
    if (F.dyn && (step.id === 'client' || step.id === 'dhcp' || step.id === 'pool1' || step.id === 'relais')) for (const p of F.dyn) S.exec(N, p, 'ipconfig /renew');
    if (step.panne) step.pannes.forEach((p, vi) => { const lab = `${ex.id}/${step.id} (variante ${vi + 1})`;
      verify(ex, step, vi, N, lab);
      // panne injectée : la vérification doit la voir ; puis la correction doit la réparer
      const m = /^Sur ([\w-]+)\s*:/.exec(p.inj), dev = m && m[1];
      if (!dev || !N.devs[dev] || N.devs[dev].kind === 'pc') return;
      play(N, dev, [...p.inj.matchAll(/<code>(.*?)<\/code>/g)].map(x => x[1]), lab + ' panne');
      nInj++; if (verify(ex, step, vi, N, lab, true)) say(lab, 'la panne injectée n\'est pas détectée');
      play(N, dev, p.fix.flatMap(x => x[0].split(' · ').map(t => t.trim())), lab + ' correction');
      verify(ex, step, vi, N, lab + ' après correction'); });
    else verify(ex, step, 0, N, `${ex.id}/${step.id}`);
  }
}
console.log(`${nEx} exercices, ${nSt} étapes, ${nInj} pannes injectées testés`);
if (fails) { console.log(fails + ' échec(s)'); process.exit(1); } else console.log('OK');
