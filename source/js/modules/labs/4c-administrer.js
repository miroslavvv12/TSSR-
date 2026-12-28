/* =====================================================================
   Simulateur Cisco : administrer un réseau, sans document ni page.
   Heure (NTP, fuseau, heure d'été), journal (Syslog), supervision (SNMP v2c et v3), sauvegarde de la configuration (TFTP).
   Règles et affichages comparés à la documentation Cisco le 25/12/2026 (sources : docs/decisions.md et page « Ce qui est simulé »).
   Réglages : d.plus.ntp { srv, master, src }, tz { n, m }, st { n, a, b, o }, log { off, h, trap, con, buf, fac, src, seq }, snmp { c, loc, con, g, u, h, tr }.
   Mémoire de l'appareil, perdue au redémarrage : d.adm = { sync, nb, buf, et, t0, snmp }. d.clkOff : écart avec la vraie heure (UTC).
   Côté serveur (un PC de rôle srv) : ntpOn, sysOn + jour (messages reçus), snmpOn + alertes, tftpOn + fich (fichiers).
   Le moteur (4-cisco-moteur.js) appelle ADM : zone() pour l'heure affichée, passe() après chaque commande, cfg() pour show running-config.
   ===================================================================== */
(() => {
'use strict';
const S = CiscoSim, X = S._, { add, HELP, ADM, SEC } = X, { ip2n, n2ip, shortIf, parseIf, build, ping, ifStatus } = S;
const MAL = '% Invalid input detected at \'^\' marker.', INC = '% Incomplete command.', DEUX = 'priv';
const plus = d => (d.plus = d.plus || {}), vu = (d, k) => { d.seen[k] = true; }, lit = (d, k) => (d.plus && d.plus[k]) || {};
const vide = v => v == null || v === false || (Array.isArray(v) && !v.length);
const regle = (d, k, o) => { const n = Object.assign({}, lit(d, k), o); for (const c of Object.keys(n)) if (vide(n[c])) delete n[c]; const x = plus(d); if (Object.keys(n).length) x[k] = n; else delete x[k]; if (!Object.keys(x).length) delete d.plus; return ''; };
const mem = d => (d.adm = d.adm || { t0: Date.now(), nb: {}, buf: [] }), z2 = x => String(x).padStart(2, '0'), z3 = x => String(x).padStart(3, '0');
const nomIf = x => { const p = parseIf(x); return p && (p.sub != null ? p.base + '.' + p.sub : p.base); };
const JOURS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MOIS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* ---------- L'heure ---------- */
const utc = d => Date.now() + (d.clkOff || 0);
/* « last Sun Mar 2:00 » → instant UTC de l'année y, pour un décalage de base (minutes) */
function bascule(r, y, min) {
  const [s, j, m, h] = r, [hh, mm] = h.split(':').map(Number), J = JOURS.indexOf(j), M = MOIS.indexOf(m); let q;
  if (s === 'last') { const f = new Date(Date.UTC(y, M + 1, 0)); q = f.getUTCDate() - (f.getUTCDay() - J + 7) % 7; } else { const p = new Date(Date.UTC(y, M, 1)).getUTCDay(); q = 1 + (J - p + 7) % 7 + (s - 1) * 7; }
  return Date.UTC(y, M, q, hh, mm) - min * 6e4;
}
const ete = (d, t) => { const e = d.plus && d.plus.st; if (!e) return false; const b = lit(d, 'tz').m || 0, y = new Date(t + b * 6e4).getUTCFullYear(), x = bascule(e.a, y, b), f = bascule(e.b, y, b + e.o); return x < f ? t >= x && t < f : t >= x || t < f; };
/* Décalage affiché, en minutes, et nom du fuseau */
const zone = (d, t) => { const E = ete(d, t), b = lit(d, 'tz').m || 0; return { m: b + (E ? d.plus.st.o : 0), n: E ? d.plus.st.n : lit(d, 'tz').n || 'UTC' }; };
ADM.zone = d => zone(d, utc(d)).m; ADM.zone2 = zone;
/* Comme en vrai : « * » = heure pas fiable, « . » = heure fiable mais le serveur ne répond plus, rien = à l'heure ou réglée à la main */
const signe = d => { const s = d.adm && d.adm.sync; return s ? s.ok ? '' : '.' : d.clkOff != null && !d.clkBoot ? '' : '*'; };
const lis = (d, t, loc = true) => { const z = loc ? zone(d, t) : { m: 0, n: 'UTC' }, x = new Date(t + z.m * 6e4); return { h: `${z2(x.getUTCHours())}:${z2(x.getUTCMinutes())}:${z2(x.getUTCSeconds())}`, ms: z3(x.getUTCMilliseconds()), j: JOURS[x.getUTCDay()], mo: MOIS[x.getUTCMonth()], q: x.getUTCDate(), y: x.getUTCFullYear(), z: z.n }; };
const heure = (d, t) => { const x = lis(d, t); return `${x.h}.${x.ms} ${x.z} ${x.j} ${x.mo} ${x.q} ${x.y}`; };
ADM.horloge = d => signe(d) + heure(d, utc(d));
ADM.regleHeure = (d, ms) => { const b = lit(d, 'tz').m || 0; let t = ms - b * 6e4; if (ete(d, t)) t -= d.plus.st.o * 6e4; d.clkOff = t - Date.now(); delete d.clkBoot; if (d.adm) delete d.adm.sync; };
add('user priv', 'show clock detail', (N, d) => { vu(d, 'show clock'); vu(d, 'show clock detail'); const s = d.adm && d.adm.sync; return ADM.horloge(d) + '\n' + (s ? 'Time source is NTP' : signe(d) ? 'No time source' : 'Time source is user configuration'); });
add('conf', 'clock timezone WORD LINE', (N, d, [n, l]) => { const m = /^([+-]?\d{1,2})(?:\s+(\d{1,2}))?\s*$/.exec(l); if (!m || Math.abs(+m[1]) > 23 || +(m[2] || 0) > 59) return MAL; const s = m[1][0] === '-' ? -1 : 1, v = (+m[1]) * 60 + s * (+(m[2] || 0)); const x = plus(d); x.tz = { n, m: v }; return ''; });
add('conf', 'no clock timezone', (N, d) => regle(d, 'tz', { n: null, m: null }));
const US = [['2', 'Sun', 'Mar', '2:00'], ['1', 'Sun', 'Nov', '2:00']];
add('conf', 'clock summer-time WORD recurring', (N, d, [n]) => { plus(d).st = { n, a: US[0], b: US[1], o: 60, us: 1 }; return ''; });
add('conf', 'clock summer-time WORD recurring LINE', (N, d, [n, l]) => { const t = l.trim().split(/\s+/), nom = (L, x) => L.find(y => x && x.length >= 3 && x.toLowerCase().startsWith(y.toLowerCase())), un = k => { const s = /^l(a(s(t)?)?)?$/i.test(t[k]) ? 'last' : /^[1-5]$/.test(t[k]) ? t[k] : /^first$/i.test(t[k]) ? '1' : null, j = nom(JOURS, t[k + 1]), m = nom(MOIS, t[k + 2]), h = /^([01]?\d|2[0-3]):[0-5]\d$/.test(t[k + 3] || '') ? t[k + 3].replace(/^0(\d)/, '$1') : null; return s && j && m && h ? [s, j, m, h] : null; };
  if (t.length < 8) return INC; const a = un(0), b = un(4), o = t[8] == null ? 60 : +t[8]; if (!a || !b || !(o >= 1 && o <= 1440) || t.length > 9) return MAL; plus(d).st = { n, a, b, o }; return ''; });
add('conf', 'no clock summer-time', (N, d) => regle(d, 'st', { n: null, a: null, b: null, o: null, us: null }));

/* ---------- NTP ---------- */
/* L'appareil qui répond sur ce port UDP, vu depuis d, ou null */
const joint = (N, d, ip, port, src) => { if (ip == null) return null; const o = { proto: 'udp', dport: port }; const i = src && d.ifs && d.ifs[src]; if (i && i.ip != null) o.src = i.ip; const r = ping(N, d.id, ip, o); return r.ok && r.at ? N.devs[r.at] : null; };
const aller = (N, d, ip, port, src) => { const o = { proto: 'udp', dport: port }, i = src && d.ifs[src]; if (i && i.ip != null) o.src = i.ip; const r = ping(N, d.id, ip, o); return r.aller && r.at ? N.devs[r.at] : null; };
const STR = 2;   // un serveur du plan prend son heure sur une source de strate 1
function ntp(N, d, vus = []) {
  const c = lit(d, 'ntp'), A = (c.srv || []).map(s => { const a = { ip: s.ip, pref: !!s.p, st: 16, ref: '.INIT.', ok: false, vu: false }; if (vus.includes(d.id)) return a; const t = joint(N, d, s.ip, 123, c.src); if (!t || t.id === d.id || t.off) return a;
    if (t.kind === 'pc') { if (t.role === 'srv' && t.ntpOn) Object.assign(a, { st: STR, ref: '.GPS.', ok: true, vu: true, off: t.clkOff || 0 }); if (a.ok) a.ref = '192.0.2.1'; return a; }
    if (!t.plus || !t.plus.ntp) return a; const e = ntp(N, t, vus.concat(d.id)); a.vu = true; if (e.st < 15) Object.assign(a, { st: e.st, ref: e.ref, ok: true, off: e.off }); return a; });
  const B = A.filter(a => a.ok).sort((a, b) => b.pref - a.pref || a.st - b.st)[0], m = c.master;
  if (B && !(m != null && m <= B.st)) return { st: B.st + 1, ref: n2ip(B.ip), off: B.off, A, B };
  return m != null ? { st: m, ref: '127.127.1.1', off: d.clkOff || 0, A, loc: true } : { st: 16, ref: null, A };
}
ADM.ntp = ntp;
function synchro(N) { for (const d of Object.values(N.devs)) { if (d.kind === 'pc') continue; if (!d.plus || !d.plus.ntp) { if (d.adm) delete d.adm.sync; continue; } const e = ntp(N, d), a = mem(d); if (e.st < 16) { a.sync = { ok: true, t: a.sync && a.sync.ok ? a.sync.t : Date.now(), st: e.st, ref: e.ref }; if (d.clkOff !== e.off) d.clkOff = e.off; delete d.clkBoot; } else if (a.sync) a.sync.ok = false; } }
const rangeN = (d, f) => { const L = (lit(d, 'ntp').srv || []).slice(); f(L); return regle(d, 'ntp', { srv: L }); };
const ntpS = p => (N, d, [a, n]) => { const ip = ip2n(a); if (Object.values(d.ifs).some(i => i.ip === ip)) return '% Cannot sync to self.'; return rangeN(d, L => { const k = L.findIndex(x => x.ip === ip), v = { ip }; if (p) v.p = 1; if (k < 0) L.push(v); else L[k] = v; }); };
add('conf', 'ntp server A.B.C.D', ntpS(0)); add('conf', 'ntp server A.B.C.D prefer', ntpS(1)); add('conf', 'no ntp server A.B.C.D', (N, d, [a]) => rangeN(d, L => { const k = L.findIndex(x => x.ip === ip2n(a)); if (k >= 0) L.splice(k, 1); }));
add('conf', 'ntp master', (N, d) => regle(d, 'ntp', { master: 8 })); add('conf', 'ntp master N', (N, d, [n]) => +n < 1 || +n > 15 ? MAL : regle(d, 'ntp', { master: +n })); add('conf', 'no ntp master', (N, d) => regle(d, 'ntp', { master: null }));
add('conf', 'ntp source IF', (N, d, [x]) => { const n = nomIf(x); return n && d.ifs[n] ? regle(d, 'ntp', { src: n }) : MAL; }); add('conf', 'no ntp source', (N, d) => regle(d, 'ntp', { src: null }));
add('conf', 'ntp update-calendar', (N, d) => regle(d, 'ntp', { cal: 1 }), 'router'); add('conf', 'no ntp update-calendar', (N, d) => regle(d, 'ntp', { cal: null }), 'router'); add('conf', 'no ntp', (N, d) => regle(d, 'ntp', { srv: null, master: null, src: null, cal: null }));
const hex = t => (Math.floor(t / 1000 + 2208988800) >>> 0).toString(16).toUpperCase().padStart(8, '0') + '.' + Math.floor(t % 1000 / 1000 * 4294967296).toString(16).toUpperCase().padStart(8, '0');
add('user priv', 'show ntp status', (N, d) => { vu(d, 'show ntp status'); if (!d.plus || !d.plus.ntp) return '%NTP is not enabled.'; const e = ntp(N, d), t = d.adm && d.adm.sync ? d.adm.sync.t + (d.clkOff || 0) : null, k = e.st - 1;
  return [e.st < 16 ? `Clock is synchronized, stratum ${e.st}, reference is ${e.ref}` : 'Clock is unsynchronized, stratum 16, no reference clock', 'nominal freq is 250.0000 Hz, actual freq is 250.0000 Hz, precision is 2**18', `reference time is ${t != null ? `${hex(t)} (${heure(d, t)})` : '00000000.00000000 (00:00:00.000 UTC Mon Jan 1 1900)'}`, `clock offset is ${e.st < 16 && !e.loc ? '0.4170' : '0.0000'} msec, root delay is ${e.st < 16 && !e.loc ? (k * 0.95).toFixed(2) : '0.00'} msec`, `root dispersion is ${(e.st < 16 ? k * 3.9 : 0).toFixed(2)} msec, peer dispersion is ${e.st < 16 && !e.loc ? '1.80' : '0.00'} msec`].join('\n'); });
add('user priv', 'show ntp associations', (N, d) => { vu(d, 'show ntp associations'); if (!d.plus || !d.plus.ntp) return '%NTP is not enabled.'; const e = ntp(N, d), c = lit(d, 'ntp'), li = (p, a, r, s, w, q, y, o, x) => p + a.padEnd(16) + r.padEnd(16) + String(s).padStart(3) + String(w).padStart(6) + '    64' + String(q).padStart(6) + y.padStart(8) + o.padStart(8) + x.padStart(8);
  const L = e.A.map(a => li((a === e.B && !e.loc ? '*' : a.ok ? '+' : ' ') + '~', n2ip(a.ip), a.ok ? a.ref || '' : '.INIT.', a.ok ? a.st : 16, a.vu ? 12 : '-', a.vu ? 377 : 0, a.vu ? '0.9' : '0.0', a.ok ? '0.41' : '0.00', a.vu ? '1.8' : '16000.')); if (c.master != null) L.push(li((e.loc ? '*' : ' ') + '~', '127.127.1.1', '.LOCL.', c.master - 1, 5, 377, '0.0', '0.00', '0.2'));
  return ['  address         ref clock        st  when  poll reach   delay  offset    disp', ...L, ' * master (synced), # master (unsynced), + selected, - candidate, ~ configured'].join('\n'); });

/* ---------- Le journal (Syslog) ---------- */
const NIV = ['emergencies', 'alerts', 'critical', 'errors', 'warnings', 'notifications', 'informational', 'debugging'];
const niveau = s => { if (/^[0-7]$/.test(s)) return +s; const L = NIV.filter(x => x.startsWith(String(s).toLowerCase())); return L.length === 1 && s.length >= 2 ? NIV.indexOf(L[0]) : null; };
ADM.NIV = NIV; const MSG = /^%([A-Z0-9_]+)-([0-7])-([A-Z0-9_]+): /;
const tampon = d => { const b = lit(d, 'log').buf; return b === 0 ? null : b ? { s: b.s || 4096, l: b.l == null ? 7 : b.l } : d.kind === 'switch' ? { s: 4096, l: 7 } : null; };
const dateLog = d => { const l = (lit(d, 'L').length ? d.plus.L : []).find(x => /^service timestamps log/.test(x)); return l ? l.slice(22).trim() || 'uptime' : null; };
function horodate(d) {
  const f = dateLog(d); if (!f) return ''; if (/^uptime/.test(f)) { const s = Math.floor((Date.now() - mem(d).t0) / 1000); return `${z2(Math.floor(s / 3600) % 24)}:${z2(Math.floor(s / 60) % 60)}:${z2(s % 60)}: `; }
  const x = lis(d, utc(d), /localtime/.test(f)); return `${signe(d)}${x.mo} ${String(x.q).padStart(2)} ${/year/.test(f) ? x.y + ' ' : ''}${x.h}${/msec/.test(f) ? '.' + x.ms : ''}${/show-timezone/.test(f) ? ' ' + x.z : ''}: `;
}
/* Un message part : écran, mémoire, serveurs, alertes SNMP. Rend le texte à afficher sur la console, ou null. */
function parle(N, d, txt) {
  const m = MSG.exec(txt); if (!m) return txt; const n = +m[2], c = lit(d, 'log'), a = mem(d), t = (c.seq ? String(a.no = (a.no || 0) + 1).padStart(6, '0') + ': ' : '') + horodate(d) + txt; a.nb = a.nb || {}; const plus1 = k => { a.nb[k] = (a.nb[k] || 0) + 1; };
  if (!c.off) {
    const b = tampon(d); if (b && n <= b.l) { plus1('buf'); a.buf = (a.buf || []).concat(t); while (a.buf.length > 1 && a.buf.join('\n').length > Math.min(b.s, 16384)) a.buf.shift(); }
    if (c.trap !== -1 && n <= (c.trap == null ? 6 : c.trap)) for (const ip of c.h || []) { plus1('t' + ip); const s = aller(N, d, ip, 514, c.src); if (s && s.kind === 'pc' && s.sysOn && !s.off) { const i = c.src && d.ifs[c.src], h = i && i.ip != null ? { src: i.ip } : X.hop(build(N), d.id, ip); s.jour = (s.jour || []).concat({ t: Date.now(), de: h && h.src != null ? n2ip(h.src) : '?', id: d.id, n, m: t }).slice(-60); } }
  }
  alerte(N, d, m[1] + '-' + m[3], txt);
  if (c.con === -1) return null; if (n > (c.con == null ? 7 : c.con)) return null; plus1('con'); return t;
}
/* Un message déjà traité reste un texte pour l'écran, mais n'est pas traité deux fois */
const DIT = { toString() { return this.t; } }, dit = t => Object.assign(Object.create(DIT), { t });
/* Les câbles : un port relié qui change d'état tout seul (câble débranché, voisin éteint) écrit un message */
function liens(N, deja) {
  const P = {}; for (const [a, ia, b, ib] of N.links) { (P[a] = P[a] || new Set()).add(ia); (P[b] = P[b] || new Set()).add(ib); }
  for (const d of Object.values(N.devs)) { if (d.kind === 'pc' || d.kind === 'ap' || d.fw || d.role === 'net') continue; const a = d.adm; if (a && a.et) for (const n of Object.keys(a.et)) (P[d.id] = P[d.id] || new Set()).add(n); const L = P[d.id]; if (!L) continue; const E = {}, M = [];
    for (const n of L) { const i = d.ifs[n]; if (!i) continue; const s = ifStatus(N, d.id, n), up = s[1] === 'up'; if (up) E[n] = 1; const av = a && a.et ? !!a.et[n] : null; if (av == null || av === up || i.shut || (d.sec && SEC.err(d, n))) continue; if (deja.some(x => x.d === d.id && x.t.includes(`Interface ${n},`))) continue; const e = up ? 'up' : 'down', p = `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to ${e}`, k = `%LINK-3-UPDOWN: Interface ${n}, changed state to ${e}`; M.push(...(up ? [k, p] : [p, k])); }
    mem(d).et = E; if (M.length) d.logq = (d.logq || []).concat(M); }
}
/* Après chaque commande (e : l'appareil où elle a été tapée, r : ce qu'elle a affiché) et après chaque geste sur le plan */
ADM.passe = (N, e, r, cmd, avant) => {
  synchro(N); const deja = [], sortie = r && e && e.kind !== 'pc' && !/^\s*(do\s+)?(sh|sho|show|more)\b/i.test(cmd || '');
  if (sortie && /^(conf|if|subif|swport|svi|ifr|router|ospf|eigrp|vlan|line|acl|dhcp|arpacl|ospf6|isakmp|trans|cmap|ipsprof|v2\w+)$/.test(avant) && e.mode === 'priv' && !e.pend) { const q = Object.values(N.devs).find(x => x.remote === e.id); (e.logq = e.logq || []).push(`%SYS-5-CONFIG_I: Configured from console by ${q ? `${q.ruser ? q.ruser + ' ' : ''}on vty0 (${q.kind === 'pc' ? n2ip(q.ip) : n2ip((X.hop(build(N), q.id, Object.values(e.ifs).map(i => i.ip).find(x => x != null)) || {}).src || 0)})` : 'console'}`); }
  if (sortie && r.out && /^%[A-Z]/m.test(r.out)) for (const l of String(r.out).split('\n')) if (MSG.test(l)) deja.push({ d: e.id, t: l });
  for (const d of Object.values(N.devs)) for (const x of d.logq || []) if (typeof x === 'string') deja.push({ d: d.id, t: x });   // les messages déjà traités (DIT) ne comptent plus
  liens(N, deja); if (deja.some(x => x.d) && sortie && r.out && /^%[A-Z]/m.test(r.out)) r.out = String(r.out).split('\n').map(l => MSG.test(l) ? parle(N, e, l) : l).filter(l => l != null).join('\n');
  for (const d of Object.values(N.devs)) if (d.logq && d.logq.length) d.logq = d.logq.flatMap(x => { if (typeof x !== 'string') return [x]; const t = parle(N, d, x); return t == null ? [] : [dit(t)]; });
};
const sv = S.surveille; S.surveille = N => { sv(N); ADM.passe(N); };

const lg = (d, o) => regle(d, 'log', o), hote = (d, a, non) => { const ip = ip2n(a), L = (lit(d, 'log').h || []).filter(x => x !== ip); if (!non) L.push(ip); return lg(d, { h: L }); };
for (const p of ['logging host A.B.C.D', 'logging A.B.C.D']) { add('conf', p, (N, d, [a]) => (lit(d, 'log').h || []).includes(ip2n(a)) ? '' : hote(d, a)); add('conf', 'no ' + p, (N, d, [a]) => hote(d, a, 1)); }
add('conf', 'logging trap', (N, d) => lg(d, { trap: null })); add('conf', 'logging trap WORD', (N, d, [s]) => { const n = niveau(s); return n == null ? MAL : lg(d, { trap: n === 6 ? null : n }); }); add('conf', 'no logging trap', (N, d) => lg(d, { trap: -1 }));
add('conf', 'logging console', (N, d) => lg(d, { con: null })); add('conf', 'logging console WORD', (N, d, [s]) => { const n = niveau(s); return n == null ? MAL : lg(d, { con: n === 7 ? null : n }); }); add('conf', 'no logging console', (N, d) => lg(d, { con: -1 }));
const buf = (d, s, l) => s != null && (s < 4096 || s > 2147483647) ? MAL : lg(d, { buf: d.kind === 'switch' && (s == null || s === 4096) && (l == null || l === 7) ? null : Object.assign({ s: s == null ? 4096 : s }, l == null || l === 7 ? {} : { l }) });
add('conf', 'logging buffered', (N, d) => buf(d)); add('conf', 'logging buffered WORD', (N, d, [s]) => { if (/^\d{2,}$/.test(s)) return buf(d, +s); const n = niveau(s); return n == null ? MAL : buf(d, null, n); }); add('conf', 'logging buffered N WORD', (N, d, [s, w]) => { const n = niveau(w); return n == null ? MAL : buf(d, +s, n); });
add('conf', 'no logging buffered', (N, d) => { if (d.adm) d.adm.buf = []; return lg(d, { buf: d.kind === 'switch' ? 0 : null }); });
add('conf', 'logging on', (N, d) => lg(d, { off: null })); add('conf', 'no logging on', (N, d) => lg(d, { off: 1 }));
add('conf', 'logging source-interface IF', (N, d, [x]) => { const n = nomIf(x); return n && d.ifs[n] ? lg(d, { src: n }) : MAL; }); add('conf', 'no logging source-interface', (N, d) => lg(d, { src: null }));
add('conf', 'logging facility WORD', (N, d, [f]) => /^(auth|cron|daemon|kern|local[0-7]|lpr|mail|news|sys(9|1[0-4])|syslog|user|uucp)$/i.test(f) ? lg(d, { fac: /^local7$/i.test(f) ? null : f.toLowerCase() }) : MAL); add('conf', 'no logging facility', (N, d) => lg(d, { fac: null }));
add('conf', 'service sequence-numbers', (N, d) => lg(d, { seq: 1 })); add('conf', 'no service sequence-numbers', (N, d) => lg(d, { seq: null }));
add('priv', 'clear logging', (N, d) => { d.pend = { prompt: 'Clear logging buffer [confirm]', fn: a => { if (/^\s*(y|yes)?\s*$/i.test(a) && d.adm) d.adm.buf = []; return { out: '' }; } }; return { out: '' }; });
/* service timestamps : mots abrégés acceptés, écrits en entier dans la configuration */
const TS = (N, d, l, non) => { const M = ['debug', 'log', 'uptime', 'datetime', 'msec', 'localtime', 'show-timezone', 'year'], t = String(l || '').trim().toLowerCase().split(/\s+/).filter(Boolean).map(x => M.find(y => y.startsWith(x))); if (t.includes(undefined) || (t[0] && t.slice(1).some(x => x === 'debug' || x === 'log'))) return MAL; const Q = t[0] === 'debug' || t[0] === 'log' ? [t[0]] : ['debug', 'log'], r = Q.length === 1 ? t.slice(1) : t; if (r.length && r[0] !== 'uptime' && r[0] !== 'datetime') return MAL; const x = plus(d); for (const q of Q) { x.L = (x.L || []).filter(y => !y.replace(/^no /, '').startsWith('service timestamps ' + q)); if (!non) x.L.push(`service timestamps ${q} ${r.join(' ') || 'uptime'}`); } if (!x.L.length) delete x.L; if (!Object.keys(x).length) delete d.plus; return ''; };
add('conf', 'service timestamps', (N, d) => TS(N, d, '')); add('conf', 'service timestamps LINE', (N, d, [l]) => TS(N, d, l)); add('conf', 'no service timestamps', (N, d) => TS(N, d, '', 1)); add('conf', 'no service timestamps LINE', (N, d, [l]) => TS(N, d, l, 1));
add('priv', 'show logging', (N, d) => { vu(d, 'show logging'); const c = lit(d, 'log'), a = mem(d), nb = a.nb || {}, b = tampon(d), li = (t, l, k) => l < 0 ? `    ${t} disabled` : `    ${t} level ${NIV[l]}, ${nb[k] || 0} messages logged, xml disabled,\n                     filtering disabled`, H = c.h || [], T = c.trap == null ? 6 : c.trap;
  return [`Syslog logging: ${c.off ? 'disabled' : 'enabled'} (0 messages dropped, 0 messages rate-limited,`, '                0 flushes, 0 overruns, xml disabled, filtering disabled)', '', li('Console logging:', c.con == null ? 7 : c.con, 'con'), li('Monitor logging:', 7, 'mon'), li('Buffer logging: ', b ? b.l : -1, 'buf'), '    Logging Exception size (4096 bytes)', '    Count and timestamp logging messages: disabled', '', 'No active filter modules.', '',
    T < 0 ? '    Trap logging: disabled' : `    Trap logging: level ${NIV[T]}, ${H.reduce((s, h) => s + (nb['t' + h] || 0), 0)} message lines logged`, ...(T < 0 ? [] : H.flatMap(h => [`        Logging to ${n2ip(h)}  (udp port 514,  audit disabled,`, '              authentication disabled, encryption disabled, link up),', `              ${nb['t' + h] || 0} message lines logged,`, '              0 message lines rate-limited,', '              0 message lines dropped-by-MD,', `              xml disabled, sequence number ${c.seq ? 'enabled' : 'disabled'}`, '              filtering disabled'])),
    ...(b ? ['', `Log Buffer (${b.s} bytes):`, '', ...(a.buf || [])] : [])].join('\n'); });

/* ---------- SNMP ---------- */
const sn = d => lit(d, 'snmp'), snOn = d => !!(d.plus && d.plus.snmp), sm = (d, o) => regle(d, 'snmp', o);
const comm = (d, n, m, acl) => { const L = (sn(d).c || []).filter(x => x.n !== n); L.push(Object.assign({ n, m }, acl ? { acl } : {})); return sm(d, { c: L }); };
add('conf', 'snmp-server community WORD', (N, d, [n]) => comm(d, n, 'RO')); for (const m of ['ro', 'rw']) { add('conf', `snmp-server community WORD ${m}`, (N, d, [n]) => comm(d, n, m.toUpperCase())); add('conf', `snmp-server community WORD ${m} WORD`, (N, d, [n, a]) => comm(d, n, m.toUpperCase(), a)); }
add('conf', 'no snmp-server community WORD', (N, d, [n]) => sm(d, { c: (sn(d).c || []).filter(x => x.n !== n) })); for (const m of ['ro', 'rw']) add('conf', `no snmp-server community WORD ${m}`, (N, d, [n]) => sm(d, { c: (sn(d).c || []).filter(x => x.n !== n) }));
for (const [w, k] of [['location', 'loc'], ['contact', 'con']]) { add('conf', `snmp-server ${w} LINE`, (N, d, [l]) => sm(d, { [k]: l.trim() })); add('conf', `no snmp-server ${w}`, (N, d) => sm(d, { [k]: null })); }
const LV = ['noauth', 'auth', 'priv'];
const grp = (d, n, l, acl) => sm(d, { g: (sn(d).g || []).filter(x => !(x.n === n && x.l === l)).concat(Object.assign({ n, l }, acl ? { acl } : {})) });
for (const l of LV) { add('conf', `snmp-server group WORD v3 ${l}`, (N, d, [n]) => grp(d, n, l)); add('conf', `snmp-server group WORD v3 ${l} access WORD`, (N, d, [n, a]) => grp(d, n, l, a)); add('conf', `no snmp-server group WORD v3 ${l}`, (N, d, [n]) => sm(d, { g: (sn(d).g || []).filter(x => !(x.n === n && x.l === l)) })); }
const usr = (d, n, g, o) => { for (const p of [o.ap, o.pp]) if (p && p.length > 64) return MAL; return sm(d, { u: (sn(d).u || []).filter(x => x.n !== n).concat(Object.assign({ n, g }, o)) }); };
add('conf', 'snmp-server user WORD WORD v3', (N, d, [n, g]) => usr(d, n, g, {}));
for (const a of ['md5', 'sha']) { const p = `snmp-server user WORD WORD v3 auth ${a} WORD`; add('conf', p, (N, d, [n, g, w]) => usr(d, n, g, { a, ap: w })); add('conf', p + ' access WORD', (N, d, [n, g, w, x]) => usr(d, n, g, { a, ap: w, acl: x }));
  for (const c of ['des', '3des', 'aes 128', 'aes 192', 'aes 256']) { const k = c.replace(' ', ''); add('conf', `${p} priv ${c} WORD`, (N, d, [n, g, w, q]) => usr(d, n, g, { a, ap: w, p: k, pp: q })); add('conf', `${p} priv ${c} WORD access WORD`, (N, d, [n, g, w, q, x]) => usr(d, n, g, { a, ap: w, p: k, pp: q, acl: x })); } }
add('conf', 'no snmp-server user WORD WORD v3', (N, d, [n]) => sm(d, { u: (sn(d).u || []).filter(x => x.n !== n) }));
/* snmp-server host ADRESSE [traps|informs] [version 1|2c|3 auth|noauth|priv] COMMUNAUTÉ [types] */
const hoteS = (l, a) => { const t = l.trim().split(/\s+/), h = { ip: ip2n(a), v: '1' }; if (/^(traps|informs)$/i.test(t[0])) { if (/^i/i.test(t[0])) h.i = 1; t.shift(); } if (/^ver(sion)?$/i.test(t[0])) { t.shift(); h.v = String(t.shift()).toLowerCase(); if (!/^(1|2c|3)$/.test(h.v)) return null; if (h.v === '3' && LV.includes(String(t[0]).toLowerCase())) h.l = t.shift().toLowerCase(); } if (!t.length) return undefined; h.c = t.shift(); if (h.v === '3' && !h.l) h.l = 'noauth'; if (t.length) h.t = t.join(' ').toLowerCase(); return h; };
add('conf', 'snmp-server host A.B.C.D LINE', (N, d, [a, l]) => { const h = hoteS(l, a); return h === undefined ? INC : h ? sm(d, { h: (sn(d).h || []).filter(x => !(x.ip === h.ip && !x.i === !h.i)).concat(h) }) : MAL; });
for (const p of ['no snmp-server host A.B.C.D', 'no snmp-server host A.B.C.D LINE']) add('conf', p, (N, d, [a]) => sm(d, { h: (sn(d).h || []).filter(x => x.ip !== ip2n(a)) }));
const TYPES = ['snmp', 'config', 'copy-config', 'syslog', 'port-security', 'errdisable', 'envmon', 'cpu', 'entity', 'ospf', 'eigrp', 'hsrp', 'stpx', 'bridge', 'vtp', 'vlancreate', 'vlandelete', 'flash', 'tty', 'mac-notification', 'storm-control'], SOUS = ['authentication', 'linkdown', 'linkup', 'coldstart', 'warmstart'];
const typ = l => { const t = l.trim().toLowerCase().split(/\s+/), k = TYPES.find(x => x === t[0]) || TYPES.filter(x => x.startsWith(t[0])).slice(0, 1)[0]; if (!k) return null; if (k !== 'snmp') return t.length === 1 || /^(errdisable|port-security|cpu|envmon|stpx|bridge)$/.test(k) ? [k, null] : null; const s = t.slice(1).map(x => SOUS.find(y => y.startsWith(x))); return s.includes(undefined) ? null : [k, s.length ? s : SOUS]; };
add('conf', 'snmp-server enable traps', (N, d) => sm(d, { tr: ['*'] })); add('conf', 'snmp-server enable traps LINE', (N, d, [l]) => { const k = typ(l); if (!k) return MAL; const T = new Set((sn(d).tr || []).filter(x => x !== '*')); if (k[0] === 'snmp') k[1].forEach(s => T.add('snmp ' + s)); else T.add(k[0]); return (sn(d).tr || []).includes('*') ? '' : sm(d, { tr: [...T] }); });
add('conf', 'no snmp-server enable traps', (N, d) => sm(d, { tr: null })); add('conf', 'no snmp-server enable traps LINE', (N, d, [l]) => { const k = typ(l); if (!k) return MAL; const T = (sn(d).tr || []).flatMap(x => x === '*' ? [...SOUS.map(s => 'snmp ' + s), ...TYPES.slice(1)] : [x]); return sm(d, { tr: T.filter(x => k[0] === 'snmp' ? !k[1].some(s => x === 'snmp ' + s) : x !== k[0]) }); });
add('conf', 'no snmp-server', (N, d) => sm(d, { c: null, loc: null, con: null, g: null, u: null, h: null, tr: null }));
const envoie = (d, k) => { const T = sn(d).tr || []; return T.includes('*') || T.includes(k); };
/* Une alerte (trap) part vers chaque serveur prévu. Port UDP 162 : si le serveur n'est pas joignable, elle est perdue. */
function alerte(N, d, code, txt) {
  const H = sn(d).h || []; if (!H.length) return; const lien = /^LINK-(UPDOWN|CHANGED)$/.test(code), k = lien ? / to up$/.test(txt) ? 'snmp linkup' : 'snmp linkdown' : code === 'SYS-CONFIG_I' ? 'config' : code === 'PORT_SECURITY-PSECURE_VIOLATION' ? 'port-security' : code === 'PM-ERR_DISABLE' ? 'errdisable' : code === 'SNMP-AUTHFAIL' ? 'snmp authentication' : null;
  if (!k || !envoie(d, k)) return; const i = (/Interface (\S+?),/.exec(txt) || /on (\S+?),/.exec(txt) || [])[1], nom = { 'snmp linkup': 'linkUp', 'snmp linkdown': 'linkDown', config: 'ciscoConfigManEvent', 'port-security': 'cpsSecureMacAddrViolation', errdisable: 'cErrDisableInterfaceEvent', 'snmp authentication': 'authenticationFailure' }[k];
  const a = mem(d); a.snmp = a.snmp || {};
  for (const h of H) { if (h.t && !h.t.split(' ').includes(k.split(' ')[0])) continue; if (h.v === '3' && !(sn(d).u || []).some(u => u.n === h.c)) continue; a.snmp.tr = (a.snmp.tr || 0) + 1; const s = aller(N, d, h.ip, 162); if (s && s.kind === 'pc' && s.snmpOn && !s.off) { const p = X.hop(build(N), d.id, h.ip); s.alertes = (s.alertes || []).concat({ t: Date.now(), de: p ? n2ip(p.src) : '?', id: d.id, k: nom, i: i || '', v: h.v === '3' ? 'v3 ' + h.l : 'v' + h.v }).slice(-60); } }
}
/* Le serveur interroge un appareil. q = { ip, v : '2c' ou '3', c : communauté, u, l : niveau, ap, pp : mots de passe }.
   Rend { ok, nom, lieu, contact, ifs, chiffre } ou { ok : false, dit : ce que voit l'outil, why : la vraie cause }. */
S.supervise = (N, id, q) => {
  const s = N.devs[id], ip = ip2n(q.ip), MUET = 'Pas de réponse (délai dépassé)', non = (why, dit = MUET) => ({ ok: false, why, dit }); if (!s || ip == null || s.ip == null) return non('adresse', 'Adresse incorrecte'); if (!s.snmpOn) return non('service', 'Le service de supervision est arrêté');
  const d = joint(N, s, ip, 161); if (!d) return non('chemin'); if (d.kind === 'pc' || !snOn(d) || d.off) return non('agent'); const a = mem(d); a.snmp = a.snmp || {}; a.snmp.in = (a.snmp.in || 0) + 1; const permis = n => !n || X.aclPermit(d, n, { src: s.ip, dst: ip, proto: 'udp', dport: 161 });
  if (q.v !== '3') { const c = (sn(d).c || []).find(x => x.n === q.c), refus = w => { a.snmp.bad = (a.snmp.bad || 0) + 1; if (envoie(d, 'snmp authentication')) { const n = parle(N, d, `%SNMP-3-AUTHFAIL: Authentication failure for SNMP req from host ${n2ip(s.ip)}`); if (n != null) d.logq = (d.logq || []).concat(dit(n)); } return non(w); }; if (!c) return refus('communauté'); if (!permis(c.acl)) return refus('acl'); }
  else { const u = (sn(d).u || []).find(x => x.n === q.u), L = LV.indexOf(q.l || 'priv'); if (!u) return non('utilisateur', 'Utilisateur inconnu'); const G = (sn(d).g || []).filter(x => x.n === u.g); if (!G.length) return non('groupe', 'Accès refusé (erreur d\'autorisation)'); if (L >= 1 && (!u.a || u.ap !== q.ap)) return non('auth', 'Échec de l\'authentification (mot de passe ou algorithme)'); if (L >= 2 && (!u.p || u.pp !== q.pp)) return non('priv', u.p ? 'Erreur de déchiffrement' : 'Niveau de sécurité non accepté'); const g = G.find(x => LV.indexOf(x.l) <= L); if (!g) return non('niveau', 'Accès refusé (erreur d\'autorisation)'); if (!permis(g.acl) || !permis(u.acl)) return non('acl'); }
  a.snmp.out = (a.snmp.out || 0) + 1; const V = Object.keys(d.ifs).filter(n => S.linkPeer(N, d.id, n, true) || d.ifs[n].ip != null).sort(X.ifSort);
  return { ok: true, id: d.id, nom: d.hostname, lieu: sn(d).loc || '', contact: sn(d).con || '', chiffre: q.v === '3' && (q.l || 'priv') === 'priv', ecrit: q.v !== '3' && (sn(d).c || []).some(x => x.n === q.c && x.m === 'RW'), ifs: V.map(n => [shortIf(n), ifStatus(N, d.id, n)[1] === 'up']) };
};
const AG = '%SNMP agent not enabled', V = (p, f) => add('priv', p, (N, d) => { vu(d, p); return snOn(d) ? f(N, d) : AG; });
V('show snmp', (N, d) => { const a = (d.adm && d.adm.snmp) || {}, c = sn(d), b = a.bad || 0, o = a.out || 0, t = a.tr || 0, L = x => '    ' + x; return [`Chassis: ${d.kind === 'router' ? 'FTX1524' : 'FOC1010'}${X.macOf(d.id).slice(5, 9).toUpperCase()}`, ...(c.con ? ['Contact: ' + c.con] : []), ...(c.loc ? ['Location: ' + c.loc] : []), `${a.in || 0} SNMP packets input`, L('0 Bad SNMP version errors'), L(`${b} Unknown community name`), L('0 Illegal operation for community name supplied'), L('0 Encoding errors'), L(`${o} Number of requested variables`), L('0 Number of altered variables'), L(`${o} Get-request PDUs`), L('0 Get-next PDUs'), L('0 Set-request PDUs'), L('0 Input queue packet drops (Maximum queue size 1000)'), `${o + t} SNMP packets output`, L('0 Too big errors (Maximum packet size 1500)'), L('0 No such name errors'), L('0 Bad values errors'), L('0 General errors'), L(`${o} Response PDUs`), L(`${t} Trap PDUs`), `SNMP logging: ${(c.h || []).length ? 'enabled' : 'disabled'}`, ...(c.h || []).map(h => L(`Logging to ${n2ip(h.ip)}.162, 0/10, ${t} sent, 0 dropped.`))].join('\n'); });
V('show snmp community', (N, d) => (sn(d).c || []).flatMap(c => ['', `Community name: ${c.n}`, `Community Index: ${c.n}`, `Community SecurityName: ${c.n}`, `storage-type: nonvolatile\t active${c.acl ? '\taccess-list: ' + c.acl : ''}`]).join('\n').replace(/\t/g, '  '));
V('show snmp location', (N, d) => sn(d).loc || ''); V('show snmp contact', (N, d) => sn(d).con || '');
V('show snmp group', (N, d) => { const B = (n, m, r, w, acl) => [`groupname: ${n}`.padEnd(44) + `security model:${m}`, `readview : ${r}`.padEnd(44) + `writeview: ${w}`, 'notifyview: <no notifyview specified>', `row status: active${acl ? '    access-list: ' + acl : ''}`, ''], NW = '<no writeview specified>'; return [...(sn(d).c || []).flatMap(c => ['v1', 'v2c'].flatMap(m => B(c.n, m, 'v1default', c.m === 'RW' ? 'v1default' : NW, c.acl))), ...(sn(d).g || []).flatMap(g => B(g.n, 'v3 ' + g.l, 'v1default', NW, g.acl))].join('\n'); });
V('show snmp user', (N, d) => (sn(d).u || []).flatMap(u => ['', `User name: ${u.n}`, `Engine ID: 800000090300${X.macOf(d.id).replace(/\./g, '').toUpperCase()}`, `storage-type: nonvolatile        active${u.acl ? ' access-list: ' + u.acl : ''}`, `Authentication Protocol: ${u.a ? u.a.toUpperCase() : 'None'}`, `Privacy Protocol: ${u.p ? u.p.toUpperCase() : 'None'}`, `Group-name: ${u.g}`]).join('\n'));
V('show snmp host', (N, d) => (sn(d).h || []).flatMap(h => [`Notification host: ${n2ip(h.ip)}\tudp-port: 162\ttype: ${h.i ? 'inform' : 'trap'}`, `user: ${h.c}\tsecurity model: v${h.v}${h.l ? ' ' + h.l : ''}`, '']).join('\n').replace(/\t/g, '   '));

/* ---------- TFTP : sauvegarder et remettre une configuration ---------- */
const texteDe = (N, d, st) => { const L = X.runCfg(N, st ? Object.assign({}, d, st) : d).split('\n'); return L.slice(L.findIndex(l => l.startsWith('version')) - 1).join('\n') + '\n'; };
const PAN = (a, f, w) => `.....\n%Error opening tftp://${a}/${f} (${w})`, vite = n => `${n} bytes copied in ${(n / 900 + 0.4).toFixed(3)} secs (${Math.round(n / (n / 900 + 0.4))} bytes/sec)`;
const srvT = (N, d, a) => { const s = joint(N, d, ip2n(a), 69); return s && s.kind === 'pc' && s.role === 'srv' && s.tftpOn && !s.off ? s : null; };
ADM.texte = texteDe;
function envoi(N, d, a, f, txt) { vu(d, 'copy tftp out'); if (ip2n(a) == null) return { out: `%Error opening tftp://${a}/${f} (Undefined error)` }; const s = srvT(N, d, a); if (!s) return { out: PAN(a, f, 'Timed out') }; s.fich = Object.assign({}, s.fich, { [f]: { t: Date.now(), de: d.id, x: txt } }); return { out: '!!\n' + vite(txt.length) }; }
function recoit(N, d, a, f, ou) {
  vu(d, 'copy tftp in'); const tete = `Accessing tftp://${a}/${f}...`; if (ip2n(a) == null) return { out: tete + `\n%Error opening tftp://${a}/${f} (Undefined error)` }; const s = srvT(N, d, a); if (!s) return { out: tete + '\n' + PAN(a, f, 'Timed out') }; const F = (s.fich || {})[f]; if (!F) return { out: tete + `\n%Error opening tftp://${a}/${f} (No such file or directory)` };
  const h = X.hop(build(N), d.id, ip2n(a)), via = h ? h.ifn || (/:v(\d+)$/.exec(h.key) ? 'Vlan' + /:v(\d+)$/.exec(h.key)[1] : h.key.slice(d.id.length + 1)) : '?', ok = [tete, `Loading ${f} from ${a} (via ${via}): !`, `[OK - ${F.x.length} bytes]`, '', vite(F.x.length)].join('\n');
  if (ou === 'startup') { const t = S.newDev(d.kind, d.id, d.model), M = { devs: Object.assign({}, N.devs, { [d.id]: t }), links: N.links }; S.charge(M, d.id, F.x); d.startup = S.snap(t); return { out: ok }; }
  S.charge(N, d.id, F.x, { fusion: true }); X.setMode(d, 'priv'); (d.logq = d.logq || []).push(`%SYS-5-CONFIG_I: Configured from tftp://${a}/${f} by console`); return { out: ok };
}
const URL_ = /^tftp:\/{0,2}(\d+\.\d+\.\d+\.\d+)(?:\/(\S*))?$/i, defaut = d => d.hostname.toLowerCase() + '-confg';
const pose = (d, L, fin) => { const R = [], une = k => { d.pend = { prompt: L[k][0], fn: a => { const v = a.trim() || L[k][1]; if (!v) return { out: '%Aborted' }; R.push(v); if (k + 1 < L.length) { une(k + 1); return { out: '' }; } return fin(...R); } }; }; une(0); return { out: '' }; };
const pasT = l => MAL + X.HORS.dit('copy ' + l.replace(/^(running|startup)-config /, '').replace(/:.*/, ''));   // copie vers la flash, FTP, SCP : pas simulée
const HO = ['Address or name of remote host []? ', ''];
/* La configuration de démarrage, relue dans un appareil neuf */
const deStart = d => { const t = S.newDev(d.kind, d.id, d.model); const s = JSON.parse(d.startup); const N = { devs: { [d.id]: t }, links: [] }; X.loadSnap(t, d.startup); return { N, t, s }; };
for (const [src, f] of [['running-config', (N, d) => texteDe(N, d)], ['startup-config', (N, d) => { if (!d.startup) return null; const { t } = deStart(d); return texteDe(N, t); }]]) {
  const abs = '%% Non-volatile configuration memory invalid or not present';
  add('priv', `copy ${src} tftp:`, (N, d) => { const x = f(N, d); return x == null ? abs : pose(d, [HO, [`Destination filename [${defaut(d)}]? `, defaut(d)]], (a, n) => envoi(N, d, a, n, x)); });
  add('priv', `copy ${src} WORD`, (N, d, [u]) => { const m = URL_.exec(u); if (!m) return pasT(src + ' ' + u); const x = f(N, d); return x == null ? abs : pose(d, [[`Address or name of remote host [${m[1]}]? `, m[1]], [`Destination filename [${m[2] || defaut(d)}]? `, m[2] || defaut(d)]], (a, n) => envoi(N, d, a, n, x)); });
}
for (const [k, ou] of [['running-config', 'running'], ['startup-config', 'startup']]) {
  add('priv', `copy tftp: ${k}`, (N, d) => pose(d, [HO, ['Source filename []? ', ''], [`Destination filename [${k}]? `, k]], (a, n) => recoit(N, d, a, n, ou)));
  add('priv', `copy WORD ${k}`, (N, d, [u]) => { const m = URL_.exec(u); return m && m[2] ? pose(d, [[`Destination filename [${k}]? `, k]], () => recoit(N, d, m[1], m[2], ou)) : pasT(u + ' ' + k); });
}
add('priv', 'copy startup-config running-config', (N, d) => { if (!d.startup) return '%% Non-volatile configuration memory invalid or not present'; return pose(d, [['Destination filename [running-config]? ', 'running-config']], () => { const x = texteDe(N, deStart(d).t); S.charge(N, d.id, x, { fusion: true }); X.setMode(d, 'priv'); return { out: vite(x.length) }; }); });

/* ---------- show running-config ---------- */
ADM.cfg = (d, ou) => { const L = [], c = lit(d, 'log'), n = lit(d, 'ntp'), s = sn(d), x = d.plus || {};
  if (ou === 'service') { if (c.seq) L.push('service sequence-numbers'); }
  if (ou === 'haut') { if (c.off) L.push('no logging on'); if (c.buf === 0) L.push('no logging buffered'); else if (c.buf) L.push(`logging buffered ${c.buf.s}${c.buf.l != null ? ' ' + NIV[c.buf.l] : ''}`); if (c.con != null) L.push(c.con < 0 ? 'no logging console' : 'logging console ' + NIV[c.con]);
    if (x.tz) { const m = x.tz.m, g = m < 0 ? -1 : 1; L.push(`clock timezone ${x.tz.n} ${m < 0 ? '-' : ''}${Math.floor(g * m / 60)} ${g * m % 60}`); } if (x.st) L.push(`clock summer-time ${x.st.n} recurring${x.st.us ? '' : ' ' + [...x.st.a, ...x.st.b].join(' ') + (x.st.o !== 60 ? ' ' + x.st.o : '')}`); }
  if (ou === 'bas') { if (c.trap != null) L.push(c.trap < 0 ? 'no logging trap' : 'logging trap ' + NIV[c.trap]); if (c.fac) L.push('logging facility ' + c.fac); if (c.src) L.push('logging source-interface ' + c.src); for (const h of c.h || []) L.push('logging host ' + n2ip(h));
    for (const g of s.g || []) L.push(`snmp-server group ${g.n} v3 ${g.l}${g.acl ? ' access ' + g.acl : ''}`); for (const k of s.c || []) L.push(`snmp-server community ${k.n} ${k.m}${k.acl ? ' ' + k.acl : ''}`); if (s.loc) L.push('snmp-server location ' + s.loc); if (s.con) L.push('snmp-server contact ' + s.con);
    const T = s.tr || []; if (T.includes('*')) L.push('snmp-server enable traps snmp ' + SOUS.join(' '), ...TYPES.slice(1).map(t => 'snmp-server enable traps ' + t)); else { const q = SOUS.filter(y => T.includes('snmp ' + y)); if (q.length) L.push('snmp-server enable traps snmp ' + q.join(' ')); for (const t of T) if (!t.startsWith('snmp ')) L.push('snmp-server enable traps ' + t); }
    for (const h of s.h || []) L.push(`snmp-server host ${n2ip(h.ip)}${h.i ? ' informs' : ''}${h.v === '1' ? '' : ' version ' + h.v + (h.l ? ' ' + h.l : '')} ${h.c}${h.t ? ' ' + h.t : ''}`); if (L.length) L.push('!'); }
  if (ou === 'fin') { if (n.src) L.push('ntp source ' + n.src); if (n.master != null) L.push('ntp master' + (n.master !== 8 ? ' ' + n.master : '')); if (n.cal) L.push('ntp update-calendar'); for (const a of n.srv || []) L.push('ntp server ' + n2ip(a.ip) + (a.p ? ' prefer' : '')); }
  return L; };

Object.assign(HELP, { 'ntp': 'Configure NTP', 'server': 'Configure NTP server', 'master': 'Act as NTP master clock', 'prefer': 'Prefer this peer when possible', 'associations': 'NTP associations', 'status': 'Status', 'update-calendar': 'Periodically update calendar with NTP time', 'timezone': 'Configure time zone', 'summer-time': 'Configure summer (daylight savings) time', 'recurring': 'Configure recurring summer time', 'trap': 'Set syslog server logging level', 'buffered': 'Set buffered logging parameters', 'facility': 'Facility parameter for syslog messages', 'source-interface': 'Specify interface for source address in logging transactions', 'on': 'Enable logging to all enabled destinations', 'timestamps': 'Timestamp debug/log messages', 'sequence-numbers': 'Stamp logger messages with a sequence number', 'snmp-server': 'Modify SNMP engine parameters', 'snmp': 'SNMP information', 'community': 'Enable SNMP; set community string and access privs', 'location': 'Text for mib object sysLocation', 'contact': 'Text for mib object sysContact', 'group': 'Define a User Security Model group', 'user': 'Define a user who can access the SNMP engine', 'ro': 'Read-only access with this community string', 'rw': 'Read-write access with this community string', 'v3': 'user using the v3 security model', 'auth': 'authentication parameters for the user', 'priv': 'encryption parameters for the user', 'noauth': 'group using the noAuthNoPriv Security Level', 'sha': 'Use HMAC SHA algorithm for authentication', 'md5': 'Use HMAC MD5 algorithm for authentication', 'aes': 'Use AES algorithm for encryption', 'des': 'Use 56 bit DES algorithm for encryption', '3des': 'Use 168 bit 3DES algorithm for encryption', 'traps': 'Enable SNMP Traps', 'tftp:': 'Copy to or from a TFTP server', 'access': 'specify an access-list associated with this group' });
})();
