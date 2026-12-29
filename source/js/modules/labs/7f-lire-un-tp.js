/* =====================================================================
   « Mes TP » : lire un TP collé (tableau d'adressage, câblage, VLAN, consignes, configurations), puis en faire un réseau.
   LitTP.lit(texte) → { devs, links, ad, vlans, acc, dhcp, noms, cfg, tests, consignes, titre, vu : ce qui est compris, doute : ce qui ne l'est pas }
   LitTP.monte(description) → { N : le réseau, deduit : ce que l'appli a ajouté, soucis : ce qui n'a pas pu être posé }
   Rien n'est inventé : ce qui n'est pas dans le texte reste à faire dans le simulateur, et chaque déduction est dite. Sans page.
   ===================================================================== */
const LitTP = (() => {
const S = CiscoSim, X = NetExos, ip = S.ip2n, n2 = S.n2ip;
const PRE = { router: 'R', switch: 'SW', mls: 'MLS', fw: 'FW', ap: 'AP', net: 'NET', pc: 'PC', lap: 'LAP', tel: 'TEL', srv: 'SRV', imp: 'IMP', voip: 'VOIP' };
const sans = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/* Le genre d'un appareil d'après son nom ; null si le nom ne dit rien */
const GENRE = [['net', /^(internet|fai|isp|cloud)\b/], ['fw', /^(fw|pare-?feu|pfsense|firewall|asa)/], ['mls', /^(mls|(sw|switch)[-_ ]?(l3|coeur|core)|coeur|core)/], ['ap', /^(ap[-_ ]?\d|ap$|borne)/], ['voip', /^(voip|tel(ephone)?[-_ ]?ip|ipphone)/], ['tel', /^(tel\d|smartphone|mobile)/], ['lap', /^(lap|portable)/], ['imp', /^(imp|printer)/], ['srv', /^(srv|serveur|server|dc\d?$|web\d?$|dns\d?$)/], ['switch', /^(sw|switch|commutateur|s\d+$)/], ['router', /^(r\d*$|r[-_]|rt|routeur|router|gw)/], ['pc', /^(pc|poste|client|ordinateur|hote|laptop|win)/]];
const genre = nom => { const s = sans(nom).trim(), g = GENRE.find(x => x[1].test(s)); return g ? g[0] : null; };
const NOMS = '(?:(?:MLS|SRV|SW|RTR|RT|R|S|PC|FW|AP|LAP|IMP|TEL)[-_]?\\d+(?![\\d/.])|(?:[Rr]outeur|[Rr]outer|[Ss]witch|[Cc]ommutateur|[Ss]erveur|[Ss]erver|[Pp]oste|[Cc]lient|[Bb]orne|[Pp]ortable|[Ii]mprimante)(?:[-_ ]?\\d+|[-_ ][A-Z][\\w-]*)|(?:PC|SW|SRV|R)[-_][A-Za-z][\\w-]*|Internet|FAI|Pare-?feu)';
const PORT = '(?:(?:gigabitethernet|gigabit|gig|gi|g|fastethernet|fast|fa|f|serial|se|s)\\s?\\d+(?:\\/\\d+){1,2}(?:\\.\\d+)?|(?:vlan|loopback|lo)\\s?\\d+)';
const IP = '\\d{1,3}(?:\\.\\d{1,3}){3}', rIP = new RegExp(`(${IP})(?:\\s*\\/\\s*(\\d{1,2})(?!\\d))?`, 'g');
const estMasque = a => { const n = ip(a); return n != null && n >= 0x80000000 && S.plen(n) > 0; };
const IOS = /^(enable( (secret|password)\b.*)?|conf(igure)?( t(erminal)?)?|hostname \S+|int(erface)? \S+.*|ip (address|route|nat|routing|default-gateway|domain[- ]name|domain-lookup|ssh|access-list|access-group|ospf|helper-address|dhcp|http|name-server)\b.*|no \S+.*|router (rip|ospf|eigrp)\b.*|network [\d.]+.*|vlan \d+$|name \S+$|switchport\b.*|encapsulation \S+ \d+.*|access-list \d+ .*|(permit|deny) .*|line (con|vty|console|aux)\b.*|login( local)?$|password \S+.*|transport input .*|exit$|end$|spanning-tree .*|channel-group .*|service .*|banner .*|username .*|crypto .*|standby .*|default-information .*|passive-interface .*|redistribute .*|version \d.*|clock rate \d+|description .*|shutdown$|do .*|copy run.*|write( memory)?$|wr$|auto-summary|variance .*|exec-timeout .*|logging .*|ntp .*|duplex .*|speed .*|!.*)$/i;
const COL = [['dev', /^(equipement|appareil|hote|machine|materiel|peripherique|poste|nom de l|nom$|device|element)/], ['ifc', /^(interface|port|carte)/], ['mask', /masque|mask/], ['gw', /passerelle|gateway/], ['dns', /\bdns\b/], ['vlan', /vlan/], ['vers', /connecte|relie|branche|destination|voisin|cote/], ['net', /reseau|sous-reseau|network/], ['ip', /adresse|\bip\b/], ['nomv', /nom|service|description/]];
const vide = s => !s || /^(-+|—|–|n\/?a|aucune?|x|\/)$/i.test(s.trim());
/* n : nombre de colonnes de l'en-tête. Une première case vide veut dire « même appareil que la ligne d'avant ». */
const cellules = (l, n) => { const r = [/\t/, /\s*\|\s*/, /\s*;\s*/, /\s{2,}/].find(x => x.test(x.source === '\\s{2,}' ? l.trim() : l)); if (!r) return [l.trim()]; const C = (r.source === '\\s{2,}' ? l.trim() : l).split(r).map(x => x.trim()); if (/\|/.test(r.source)) { if (!C[0] && (!n || C.length > n)) C.shift(); if (!C[C.length - 1] && (!n || C.length > n)) C.pop(); } return C; };

function lit(texte) {
  const D = { titre: '', devs: [], links: [], ad: [], vlans: [], acc: [], dhcp: [], noms: [], cfg: {}, tests: [], consignes: [], vu: [], doute: [] };
  const vu = (q, l) => D.vu.push([q, l.trim().slice(0, 140)]), cle = s => sans(s).replace(/[-_ ]+/g, '');
  const trouve = nom => D.devs.find(d => cle(d.nom) === cle(nom) || cle(d.id) === cle(nom));
  /* Un appareil garde son nom s'il suit la règle du simulateur (R1, SW2, PC3) ; sinon il reçoit un numéro, et son nom reste affiché. */
  function dev(nom, g) {
    nom = String(nom).trim().replace(/[:.,]$/, ''); let d = trouve(nom); if (d) { if (g && !d.sur) { d.k = g; } return d; }
    const k0 = genre(nom), k = k0 || g || 'pc', num = /(\d+)$/.exec(nom), pris = i => D.devs.some(x => x.id === i); let id = num && k0 && /^[a-z]+[-_ ]?\d+$/i.test(sans(nom)) ? PRE[k] + +num[1] : '';
    if (!id || pris(id)) { let n = 1; while (pris(PRE[k] + n) || reserve.has(PRE[k] + n)) n++; id = PRE[k] + n; }
    d = { id, k, nom, sur: !!k0 }; D.devs.push(d); return d;
  }
  const L = String(texte || '').replace(/\r/g, '').replace(/[\u00a0\u202f]/g, ' ').replace(/[’]/g, '\'').split('\n'), reserve = new Set();
  for (const m of String(texte || '').matchAll(new RegExp('\\b' + NOMS, 'g'))) { const n = /^([a-z]+)[-_ ]?(\d+)$/i.exec(m[0]), k = n && genre(m[0]); if (k) reserve.add(PRE[k] + +n[2]); }
  const devsDe = s => [...s.matchAll(new RegExp('(?<![\\w-])' + NOMS, 'g'))].filter(m => !new RegExp('^' + PORT + '$', 'i').test(m[0])).concat(D.devs.filter(d => !new RegExp('^' + NOMS + '$', 'i').test(d.nom) && d.nom.length > 2).flatMap(d => { const i = s.toLowerCase().indexOf(d.nom.toLowerCase()); return i < 0 ? [] : [Object.assign([d.nom], { index: i })]; })).sort((a, b) => a.index - b.index || b[0].length - a[0].length).filter((m, i, A) => !A.slice(0, i).some(p => m.index < p.index + p[0].length));
  const adr = (d, o) => { const v = D.ad.find(a => a.id === d.id && (a.ifc || '') === (o.ifc || '')); v ? Object.assign(v, Object.fromEntries(Object.entries(o).filter(([, x]) => x != null))) : D.ad.push(Object.assign({ id: d.id }, o)); };
  const lien = (a, pa, b, pb) => { if (a.id === b.id) return; const v = D.links.find(l => l.a === a.id && l.b === b.id && (!pa || !l.pa || l.pa === pa) && (!pb || !l.pb || l.pb === pb) || l.a === b.id && l.b === a.id && (!pa || !l.pb || l.pb === pa) && (!pb || !l.pa || l.pa === pb)); if (v) { if (v.a === a.id) { v.pa = v.pa || pa; v.pb = v.pb || pb; } else { v.pb = v.pb || pa; v.pa = v.pa || pb; } } else D.links.push({ a: a.id, pa: pa || '', b: b.id, pb: pb || '' }); };
  const vlan = (id, o) => { const v = D.vlans.find(x => x.id === +id) || (D.vlans.push({ id: +id }), D.vlans[D.vlans.length - 1]); for (const k in o) if (o[k]) v[k] = o[k]; };
  const port = s => { const m = new RegExp(PORT, 'i').exec(s || ''); if (!m) return ''; const p = S.parseIf(m[0].replace(/\s/g, '').replace(/^gigabit(?=\d)|^gig(?=\d)/i, 'gi').replace(/^fast(?=\d)/i, 'fa')); return p ? p.base + (p.sub != null ? '.' + p.sub : '') : ''; };
  const plage = s => { const out = []; for (const m of s.matchAll(/(gi|g|fa|f)\s?(\d+(?:\/\d+)*\/)(\d+)(?:\s*(?:-|à|a|au)\s*(?:(?:gi|g|fa|f)\s?\d+(?:\/\d+)*\/)?(\d+)(?!\/))?/gi)) for (let i = +m[3], b = m[4] ? +m[4] : i; i <= b && out.length < 48; i++) out.push(port(m[1] + m[2] + i)); return out; };
  let H = null, der = null, cf = null, alt = null; const orphelines = [];
  L.forEach((brut, no) => {
    let l = brut.trim(); if (!l) { H = null; if (cf && !/^\s/.test(L[no + 1] || '')) cf.blanc = 1; return; }
    /* ---------- configuration Cisco ---------- */
    const pr = /^([A-Za-z][\w.-]*)(?:\(config[\w-]*\))?[#>]\s*(.*)$/.exec(l), nu = pr ? pr[2] : l;
    if (pr && !/^[A-Z]$/.test(pr[1])) { const gen = /^(router|switch)$/i.test(pr[1]); if (!gen || !cf) cf = { d: gen ? dev(alt || pr[1], /^s/i.test(pr[1]) ? 'switch' : 'router') : dev(pr[1], /switchport|vlan/i.test(nu) ? 'switch' : 'router') }; if (!nu) return; }
    const ios = IOS.test(nu) || (cf && !cf.blanc && /^\s+\S/.test(brut) && /^[a-z]/.test(l) && !/[.:;]$/.test(l)) || (cf && /^(building|current) configuration/i.test(l));
    if (ios) {
      const h = /^hostname (\S+)/i.exec(nu); if (h && !pr && !(cf && cf.titre)) cf = { d: dev(h[1], L.slice(no, no + 60).some(x => /switchport/i.test(x)) ? 'switch' : 'router') };
      if (!cf) { orphelines.push(l); return; } cf.blanc = 0; const t = D.cfg[cf.d.id] = D.cfg[cf.d.id] || []; if (!t.length) vu(`Configuration de ${cf.d.nom}`, l); t.push(brut.replace(/^\s*[A-Za-z][\w.-]*(\(config[\w-]*\))?[#>]\s*/, '').replace(/\s+$/, '')); return;
    }
    const seul = new RegExp('^(?:configuration (?:de |du |d\')?)?(' + NOMS + ')\\s*:?$', 'i').exec(l); if (seul) { cf = { d: dev(seul[1]), titre: 1 }; alt = seul[1]; return; } cf = null;
    /* ---------- tableaux ---------- */
    const C = cellules(brut, H && H.length); if (/^[\s|:+-]+$/.test(l)) return;
    if (C.length > 1) {
      const T = C.map(c => { const x = COL.find(k => k[1].test(sans(c))); return x ? x[0] : null; });
      if (T.filter(Boolean).length > 1 && !new RegExp(IP).test(l) && !devsDe(l).length) { H = T; der = null; if (H[0] === 'vlan' && !/equipement|appareil/.test(sans(l))) { H.vl = 1; if (H.indexOf('dev') > 0) H[H.indexOf('dev')] = 'nomv'; } return; }
      const val = k => { const i = H ? H.indexOf(k) : -1; return i < 0 || vide(C[i]) ? '' : C[i]; };
      if (H && H.vl) { const n = /\d+/.exec(C[0]); if (n) { const r = new RegExp(IP + '(?:\\/\\d+)?').exec(val('net') || val('ip')), nom = val('nomv') || C.slice(1).find(c => /^[A-Za-zÀ-ÿ][\w À-ÿ-]*$/.test(c)) || ''; vlan(n[0], { nom: nom.replace(/\s+/g, '_'), net: r && r[0], gw: (new RegExp(IP).exec(val('gw')) || [])[0] }); const P = plage(val('ifc')); if (P.length) D.acc.push({ sw: (devsDe(l)[0] || [''])[0], P, v: +n[0] }); vu(`VLAN ${n[0]}`, l); return; } }
      let nom = H && H.indexOf('dev') >= 0 ? C[H.indexOf('dev')] : C[0], d = null; if (H && vide(nom) && der) d = der;
      else if (nom && nom.length < 40 && !new RegExp('^' + IP).test(nom) && (H ? H.indexOf('dev') >= 0 : devsDe(nom).length)) { const ifv = val('ifc'); d = dev(nom, /vlan/i.test(ifv) ? 'switch' : port(ifv) ? 'router' : null); }
      if (d) {
        der = d; const reste = C.filter(c => c !== nom).join('  '), A = [...reste.matchAll(rIP)], hors = A.filter(m => !estMasque(m[1]));
        const o = { ifc: H && val('ifc') ? port(val('ifc')) : port(C.slice(1).find(c => port(c) && !devsDe(c).length) || '') };
        const un = k => { const m = new RegExp(IP).exec(val(k)); return m ? m[0] : null; }, ipc = val('ip') || val('net');
        if (H) { const m = new RegExp(`(${IP})(?:\\s*\\/\\s*(\\d+))?`).exec(ipc); if (m) { o.ip = m[1]; o.mask = m[2] ? n2(S.pmask(+m[2])) : null; } o.mask = o.mask || un('mask') || (/\/\s*(\d+)/.exec(val('mask')) ? n2(S.pmask(+/\/\s*(\d+)/.exec(val('mask'))[1])) : null); o.gw = un('gw'); o.dns = un('dns'); const v = /\d+/.exec(val('vlan')); if (v) { o.vlan = +v[0]; vlan(v[0], {}); } if (val('vers')) { const e = devsDe(val('vers'))[0]; if (e) lien(d, /\./.test(o.ifc) ? o.ifc.split('.')[0] : o.ifc, dev(e[0]), port(val('vers').replace(e[0], ''))); } }
        else { const m = hors[0]; if (m) { o.ip = m[1]; o.mask = m[2] ? n2(S.pmask(+m[2])) : (A.find(x => estMasque(x[1])) || [])[1] || null; o.gw = (hors[1] || [])[1]; o.dns = (hors[2] || [])[1]; } }
        if (/\bdhcp\b/i.test(H ? ipc : reste) && !o.ip) o.dhcp = 1;
        if (o.ip || o.dhcp) { adr(d, o); vu(`Adresse de ${d.nom}`, l); return; } if (H && (o.vlan || val('vers'))) { if (o.vlan) adr(d, o); vu(`Branchement de ${d.nom}`, l); return; }
      }
    }
    H = null; l = l.replace(/^(\d+[.)°-]|[-•*▪►])\s*/, ''); const num = l !== brut.trim(), V = devsDe(l), A = [...l.matchAll(rIP)].filter(m => !estMasque(m[1])), v = /\bvlans?\s*(?:n°|:)?\s*(\d+)/i.exec(l);
    /* ---------- VLAN ---------- */
    if (v && (/^vlan/i.test(l) || plage(l).length) && !V.some(m => /^(PC|SRV|LAP)/i.test(m[0]))) { const q = l.replace(new RegExp(IP + '(\\/\\d+)?', 'g'), ' ').slice(v.index + v[0].length).replace(/\([^)]*\)/g, ' '), nom = /[A-Za-zÀ-ÿ][\wÀ-ÿ-]+/.exec(q.replace(new RegExp(PORT + '|' + NOMS + '|\\b(ports?|interfaces?|sur|du|de|la|le|les|nom|nomme|reseau|réseau|passerelle|avec|et|au)\\b', 'gi'), ' ')); vlan(v[1], { nom: nom && nom[0], net: A[0] && A[0][0].replace(/\s/g, ''), gw: A[1] && A[1][1] }); const P = plage(l); if (P.length) D.acc.push({ sw: V[0] ? V[0][0] : '', P, v: +v[1] }); vu(`VLAN ${v[1]}`, brut); return; }
    if (v && V.length && !/ne |n'|ping|joi/.test(l) && V.every(m => !/^(R|SW)/i.test(m[0])) && !A.length) { V.forEach(m => adr(dev(m[0]), { vlan: +v[1] })); vlan(v[1], {}); vu(`${V.map(m => m[0]).join(', ')} dans le VLAN ${v[1]}`, brut); return; }
    /* ---------- plage DHCP, nom DNS ---------- */
    if (/dhcp|etendue|plage|pool/.test(sans(l)) && A.length >= 2 && !/nat\b/i.test(l)) { const s = V.find(m => genre(m[0]) === 'srv'), g = /passerelle\s*:?\s*([\d.]+)/i.exec(l), dn = /dns\s*:?\s*([\d.]+)/i.exec(l), B = A.map(m => m[1]).filter(a => a !== (g && g[1]) && a !== (dn && dn[1])); if (B.length >= 2) { D.dhcp.push({ srv: s ? dev(s[0]).id : '', a: B[B.length - 2], b: B[B.length - 1], gw: g && g[1], dns: dn && dn[1] }); vu('Plage DHCP', brut); return; } }
    const nm = /\b((?:[a-z0-9-]+\.)+[a-z]{2,})\b/i.exec(l.replace(/\bTP\b/g, '')); if (nm && A.length === 1 && !V.some(m => genre(m[0]) !== 'srv') && !/@/.test(l)) { D.noms.push([nm[1].toLowerCase(), A[0][1]]); vu(`Nom ${nm[1]}`, brut); return; }
    /* ---------- adresse d'un appareil, dans une phrase ---------- */
    if (V.length === 1 && A.length && !/ping|joi|\broutes?\b|acc[eè]de|statique|0\.0\.0\.0/i.test(l)) { const d = dev(V[0][0]), m = [...l.matchAll(rIP)].find(x => estMasque(x[1])), g = /(?:passerelle|gateway|gw)\D{0,12}([\d.]+)/i.exec(l), dn = /dns\D{0,8}([\d.]+)/i.exec(l), B = A.filter(a => a[1] !== (g && g[1]) && a[1] !== (dn && dn[1])); if (B.length === 1) { adr(d, { ifc: port(l.replace(V[0][0], '')), ip: B[0][1], mask: B[0][2] ? n2(S.pmask(+B[0][2])) : m ? m[1] : null, gw: g && g[1], dns: dn && dn[1] }); vu(`Adresse de ${d.nom}`, brut); return; } }
    if (V.length && !A.length && /\bdhcp\b/i.test(l) && V.every(m => ['pc', 'lap', 'imp', 'voip', 'tel'].includes(genre(m[0]))) && !/ping|joi/.test(l)) { V.forEach(m => adr(dev(m[0]), { dhcp: 1 })); vu(`${V.map(m => m[0]).join(', ')} en DHCP`, brut); return; }
    /* ---------- câbles ---------- */
    if (V.length > 1) {
      const part = l.split(/\s*(?:<?-{2,}>?|<->|<=>|↔|→|⇔|->|=>|[—–]|\s-\s|\bvers\b|\b(?:est |sont )?(?:reli|connect|branch)(?:é|ée|és|ées|e|er|ez)?s?\b\s*(?:à|a|au|aux|sur|avec)?)\s*/i), G = part.map(p => { const M = devsDe(p); return { M: M.map((m, i) => [m[0], port(p.slice(m.index + m[0].length, i + 1 < M.length ? M[i + 1].index : undefined))]), r: M.reduce((t, m) => t.replace(m[0], ' '), p).replace(new RegExp(PORT, 'gi'), ' ').replace(/\b(et|le|la|les|ports?|du|de|au|aux|interfaces?|c[aâ]bles?|droit|crois[eé]|s[eé]rie|un|en|sur|l|d|relier|brancher|connecter|puis)\b|[():,.']/gi, ' ').trim() }; }).filter(g => g.M.length || g.r);
      if (G.length > 1 && G.every(g => g.M.length && g.r.length < 4) && G.every((g, i) => !i || g.M.length === 1 || G[i - 1].M.length === 1)) { for (let i = 1; i < G.length; i++) for (const [a, pa] of G[i - 1].M) for (const [b, pb] of G[i].M) lien(dev(a), pa, dev(b), pb); vu('Câble', brut); return; }
      const rel = /^(relier|brancher|connecter|cabler|raccorder)\b/.test(sans(l)) && G.length === 1 ? /\s(?:à|au|sur|avec)\s/.exec(l) : null; if (rel) { const M1 = devsDe(l.slice(0, rel.index)), M2 = devsDe(l.slice(rel.index)); if (M1.length && M2.length === 1) { M1.forEach((m, i) => lien(dev(m[0]), port(l.slice(m.index + m[0].length, (M1[i + 1] || rel).index)), dev(M2[0][0]), M1.length === 1 ? port(l.slice(rel.index)) : '')); vu('Câble', brut); return; } }
    }
    /* ---------- résultats attendus ---------- */
    if (V.length > 1 && /ping|joi[ng]|communi|acc[eéè]d|atteind|ouvr/i.test(l)) { const ok = !/\bne\b|\bn'|\bpas\b|interdi|bloqu|refus/i.test(l), a = dev(V[0][0]), w = /web|http|site|intranet/i.test(l); const pos = /(?:ping|joi[ng]|acc[eéè]d|atteind|ouvr)/i.exec(l), av = pos ? V.filter(m => m.index < pos.index) : [], src = av.length ? av : [V[0]], dst = V.filter(m => !src.includes(m)); if (dst.length) src.forEach(s => dst.forEach(t => D.tests.push({ a: dev(s[0]).id, b: dev(t[0]).id, ok, w: w && genre(t[0]) === 'srv' ? 1 : 0 }))); else for (const t of V.slice(1)) D.tests.push({ a: a.id, b: dev(t[0]).id, ok }); vu('Résultat attendu', brut); D.consignes.push(l); return; }
    V.forEach(m => { if (!/^S\d+$/i.test(m[0]) || /switch|commut|trunk|vlan/i.test(texte)) dev(m[0]); });
    /* La toute première phrase est le titre, même si elle commence par un verbe */
    if (!num && !D.titre && !D.vu.length && !D.consignes.length && l.length < 90 && !/[.;:]$/.test(l) && !A.length && !V.length) { D.titre = l.replace(/^#+\s*/, ''); return; }
    if (num || /^[A-ZÉÈÀ]?[a-zéèêàâîôûç]+(er|ir|ez|re)\b/.test(l)) { D.consignes.push(l); return; }
    if (!D.titre && no < 4 && l.length < 90 && !/[.;:]$/.test(l) && !A.length && !V.length) { D.titre = l.replace(/^#+\s*/, ''); return; }
    if (A.length || new RegExp('\\b' + PORT, 'i').test(l)) D.doute.push(l); else if (!/^\W*(c[aâ]blage|topologie|(plan|table(au)?) d.adressage|adressage|consignes?|objectifs?|travail (à|a) faire|configurations?|vlans?)\s*:?$/i.test(l)) D.consignes.push(l);
  });
  if (orphelines.length) D.doute.push(...orphelines.slice(0, 30));
  D.devs.forEach(d => { if (D.cfg[d.id] && !d.sur && D.cfg[d.id].some(x => /switchport/i.test(x))) d.k = 'switch'; });
  return D;
}

/* ---------- Le réseau ---------- */
const OK_ERR = /^%(LINK|LINEPROTO|SYS|OSPF|DUAL|DHCP|CRYPTO|IKEV2|SPANTREE|SW_MATM|CDP|IP)[^\n]*$|^% NOTE:[^\n]*$/gm;
function monte(D) {
  const N = { devs: {}, links: [], pos: {} }, deduit = [], soucis = [], K = Object.fromEntries(D.devs.map(d => [d.id, d.k])), nomDe = id => (D.devs.find(d => d.id === id) || { nom: id }).nom;
  if (D.devs.length > 40) soucis.push(`${D.devs.length} appareils : le plan en accepte 40. Les suivants ne sont pas posés.`);
  const L0 = D.devs.slice(0, 40), la = new Set(L0.map(d => d.id)); for (const d of L0) { N.devs[d.id] = X.mk(d.id, d.k); if (d.nom !== d.id && d.nom.replace(/[-_ ]/g, '').toUpperCase() !== d.id) N.devs[d.id].nom = d.nom; }
  place(N, L0, D.links.filter(l => la.has(l.a) && la.has(l.b)));
  /* Ports : celui du TP s'il existe ici, sinon un autre du même genre, et on le dit */
  const pris = {}, tr = {}, reseau = id => !['pc', 'srv', 'lap', 'tel', 'imp', 'voip'].includes(K[id]);
  const demande = {}; const dem = (id, p) => { if (p && reseau(id)) (demande[id] = demande[id] || new Set()).add(p.split('.')[0]); };
  D.links.forEach(l => { dem(l.a, l.pa); dem(l.b, l.pb); }); D.ad.forEach(a => dem(a.id, a.ifc)); for (const id in D.cfg) D.cfg[id].forEach(l => { const m = /^int\w* (?!range)(.+)$/i.exec(l.trim()), p = m && S.parseIf(m[1]); if (p) dem(id, p.base); });
  for (const id of la) if (reseau(id) && demande[id]) { const I = N.devs[id].ifs, T = tr[id] = {}, phys = p => !/^(Vlan|Loopback|Tunnel)/.test(p), P = [...demande[id]].filter(phys).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)), libre = Object.keys(I).filter(n => phys(n) && !P.includes(n)); for (const p of P) if (!I[p]) { const ser = /^Serial/.test(p), fin = p.replace(/^\D+/, ''), i0 = libre.findIndex(n => !ser && n.replace(/^\D+/, '') === fin), i = i0 >= 0 ? i0 : libre.findIndex(n => /^Serial/.test(n) === ser), j = i < 0 ? 0 : i; if (libre[j]) { T[p] = libre.splice(j, 1)[0]; deduit.push(`${nomDe(id)} : le port ${S.shortIf(p)} n'existe pas sur le modèle du simulateur. ${S.shortIf(T[p])} le remplace.`); } else soucis.push(`${nomDe(id)} : pas de place pour le port ${S.shortIf(p)}.`); } }
  const pt = (id, p) => { if (!p) return ''; const [b, s] = p.split('.'), T = tr[id] || {}; return (T[b] || b) + (s ? '.' + s : ''); };
  const auto = (id, o) => { const I = Object.keys(N.devs[id].ifs || {}).filter(n => !/^(Vlan|Loopback|Tunnel)/.test(n) && !(pris[id] || []).includes(n)), k = K[id]; if (k === 'switch' || k === 'mls') return (reseau(o) ? I.filter(n => /^Gig/.test(n)).concat(I) : I.filter(n => /^Fast/.test(n)).concat(I))[0]; return I[0]; };
  const veut = (id, p) => { p = pt(id, p); return p && N.devs[id].ifs && N.devs[id].ifs[p] ? p : ''; }, VL = D.links.filter(l => la.has(l.a) && la.has(l.b)).map(l => ({ l, x: reseau(l.a) ? veut(l.a, l.pa) : 'nic', y: reseau(l.b) ? veut(l.b, l.pb) : 'nic' }));
  VL.forEach(({ l, x, y }) => { if (x) (pris[l.a] = pris[l.a] || []).push(x); if (y) (pris[l.b] = pris[l.b] || []).push(y); });
  let nauto = 0; for (const o of VL) { const { l } = o; for (const [c, e, k] of [['x', l.a, l.b], ['y', l.b, l.a]]) if (!o[c]) { o[c] = auto(e, k); nauto++; if (o[c]) (pris[e] = pris[e] || []).push(o[c]); } if (!o.x || !o.y || N.links.some(z => [z[0] + z[1], z[2] + z[3]].some(q => q === l.a + o.x || q === l.b + o.y))) { soucis.push(`Câble ${nomDe(l.a)} – ${nomDe(l.b)} : le port est déjà pris.`); continue; } N.links.push([l.a, o.x, l.b, o.y]); }
  if (nauto) deduit.push('Les ports que le TP ne donne pas ont été choisis dans l\'ordre.');
  if (!N.links.length && L0.length > 1) soucis.push('Aucun câble n\'a été lu : tire-les sur le plan.');
  /* Adresses */
  const cli = {}, dit = (id, ...l) => (cli[id] = cli[id] || []).push(...l), voisin = (id, f) => { const l = N.links.find(z => z[0] === id && (!f || z[1] === f) || z[2] === id && (!f || z[3] === f)); return l ? l[0] === id ? [l[2], l[3]] : [l[0], l[1]] : null; };
  const M24 = '255.255.255.0'; let msup = 0; const masque = (a, id) => { if (a.mask && estMasque(a.mask)) return a.mask; const v = D.vlans.find(x => x.id === a.vlan && /\/\d+/.test(x.net || '')), o = D.ad.find(b => b.mask && ip(b.ip) != null && S.netOf(ip(b.ip), ip(b.mask)) === S.netOf(ip(a.ip), ip(b.mask))); if (v) return n2(S.pmask(+v.net.split('/')[1])); if (o) return o.mask; msup = 1; return M24; };
  for (const a of D.ad) { const d = N.devs[a.id]; if (!d || !a.ip || ip(a.ip) == null) continue; const m = masque(a);
    if (!reseau(a.id)) { d.dhcp = false; d.ip = ip(a.ip); d.mask = ip(m); if (a.gw) d.gw = ip(a.gw); if (a.dns) d.dns = ip(a.dns); continue; }
    if (['fw', 'net', 'ap'].includes(K[a.id])) { soucis.push(`${nomDe(a.id)} : règle son adresse ${a.ip} dans sa fenêtre.`); continue; }
    const f = pt(a.id, a.ifc) || (K[a.id] === 'router' ? '' : 'Vlan1'); if (!f) { soucis.push(`${nomDe(a.id)} : le TP ne dit pas quelle interface porte ${a.ip}.`); continue; }
    const s = /\.(\d+)$/.exec(f), vl = +(/^Vlan(\d+)/.exec(f) || [0, 0])[1]; if (s) dit(a.id, `interface ${f.split('.')[0]}`, 'no shutdown', 'exit'); if (vl > 1) dit(a.id, `vlan ${vl}`, 'exit');
    dit(a.id, `interface ${f}`, ...(s ? [`encapsulation dot1q ${a.vlan || s[1]}`] : []), ...(K[a.id] === 'mls' && !vl && !s ? ['no switchport'] : []), `ip address ${a.ip} ${m}`, 'no shutdown', 'exit'); if (a.gw && K[a.id] === 'switch') dit(a.id, `ip default-gateway ${a.gw}`);
  }
  if (msup) deduit.push('Quand le masque manque dans le TP, 255.255.255.0 a été mis.');
  for (const a of D.ad) if (a.dhcp && N.devs[a.id] && !reseau(a.id)) N.devs[a.id].dhcp = true;
  /* VLAN : créés sur les switchs, posés sur les ports, étendus aux liens entre switchs */
  const sws = [...la].filter(i => K[i] === 'switch' || K[i] === 'mls'), VV = D.vlans.filter(v => v.id > 1 && v.id < 1002);
  for (const s of sws) for (const v of VV) dit(s, `vlan ${v.id}`, ...(v.nom ? [`name ${v.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`] : []), 'exit');
  const acces = (s, p, v) => dit(s, `interface ${p}`, 'switchport mode access', `switchport access vlan ${v}`, 'exit');
  for (const a of D.acc) { const d = a.sw && D.devs.find(x => x.nom.toLowerCase() === a.sw.toLowerCase() || x.id === a.sw.toUpperCase()), s = d ? d.id : sws.length === 1 ? sws[0] : null; if (!s || !la.has(s)) { soucis.push(`VLAN ${a.v} : le TP ne dit pas sur quel switch sont les ports ${a.P.slice(0, 3).map(S.shortIf).join(', ')}…`); continue; } a.P.forEach(p => { const q = pt(s, p); if (N.devs[s].ifs[q]) acces(s, q, a.v); }); }
  const dedV = []; for (const d of L0) if (!reseau(d.id)) { const a = D.ad.find(x => x.id === d.id) || {}; let v = a.vlan; if (!v && a.ip) { const c = VV.find(x => x.net && /\//.test(x.net) && S.netOf(ip(a.ip), S.pmask(+x.net.split('/')[1])) === ip(x.net.split('/')[0])); if (c) { v = c.id; dedV.push(d.nom); } } const w = v && voisin(d.id); if (w && sws.includes(w[0])) acces(w[0], w[1], v); }
  if (dedV.length) deduit.push(`${dedV.join(', ')} : VLAN trouvé d'après l'adresse.`);
  if (VV.length) { const T = []; for (const [a, x, b, y] of N.links) { const sa = sws.includes(a), sb = sws.includes(b), sub = (r, p) => (cli[r] || []).some(l => l.startsWith(`interface ${p}.`)) || (D.cfg[r] || []).some(l => /^\s*int\w* \S+\.\d+/i.test(l)); const tk = (s, p) => dit(s, `interface ${p}`, ...(K[s] === 'mls' ? ['switchport trunk encapsulation dot1q'] : []), 'switchport mode trunk', 'exit'); if (sa && sb) { tk(a, x); tk(b, y); T.push(`${nomDe(a)}–${nomDe(b)}`); } else if (sa && K[b] === 'router' && sub(b, y)) { tk(a, x); T.push(`${nomDe(a)}–${nomDe(b)}`); } else if (sb && K[a] === 'router' && sub(a, x)) { tk(b, y); T.push(`${nomDe(a)}–${nomDe(b)}`); } } if (T.length) deduit.push(`En trunk, parce que plusieurs VLAN y passent : ${T.join(', ')}.`); }
  /* Serveurs */
  for (const p of D.dhcp) { const s = p.srv || (D.devs.find(d => d.k === 'srv') || {}).id; if (!s || !N.devs[s]) { soucis.push('Plage DHCP : pose un serveur, puis règle-la dans sa fenêtre « Services ».'); continue; } const d = N.devs[s], a = D.ad.find(x => x.mask && ip(x.ip) != null && S.netOf(ip(x.ip), ip(x.mask)) === S.netOf(ip(p.a), ip(x.mask))), m = a ? a.mask : M24, g = p.gw || d.gw != null && n2(d.gw) || (D.ad.find(x => reseau(x.id) && x.ip && S.netOf(ip(x.ip), ip(m)) === S.netOf(ip(p.a), ip(m))) || {}).ip; if (!g) { soucis.push('Plage DHCP : il manque la passerelle à distribuer.'); continue; } X.setSrv(d, { dhcp: { net: n2(S.netOf(ip(p.a), ip(m))), mask: m, gw: g, dns: p.dns || (d.dns != null ? n2(d.dns) : ''), first: p.a, last: p.b } }); }
  if (D.noms.length) { const s = D.devs.filter(d => d.k === 'srv'), r = s.find(d => /dns/i.test(d.nom)) || s.find(d => D.noms.some(x => N.devs[d.id] && N.devs[d.id].ip === ip(x[1]))) || s[0]; if (r && N.devs[r.id]) { X.setSrv(N.devs[r.id], { dnsOn: true, recs: D.noms }); deduit.push(`Les noms du TP sont dans le DNS de ${r.nom}.`); for (const [, a] of D.noms) { const w = Object.values(N.devs).find(d => d.role === 'srv' && d.ip === ip(a)); if (w) w.web = true; } } else soucis.push('Un nom est donné, mais aucun serveur : pose un serveur DNS.'); }
  /* D'abord ce qui vient du tableau, puis les configurations collées, qui ont le dernier mot */
  const E = X.apply(N, { cli }); E.forEach(e => soucis.push(String(e).split('\n')[0]));
  for (const id in D.cfg) { const d = N.devs[id]; if (!d || d.kind === 'pc' || ['fw', 'net', 'ap'].includes(K[id])) { if (d) soucis.push(`${nomDe(id)} : une configuration Cisco est collée, mais cet appareil ne la lit pas.`); continue; } const T = tr[id] || {}, t = D.cfg[id].filter(l => !/^\s*(enable|conf(igure)?( t(erminal)?)?|do .*|copy run.*|write.*|wr|end)\s*$/i.test(l)).map(l => { const m = /^(\s*int\w* )(?!range)(\S.*)$/i.exec(l), p = m && S.parseIf(m[2]); return p ? m[1] + (T[p.base] || p.base) + (p.sub != null ? '.' + p.sub : '') : l; }).join('\n'); const r = S.charge(N, id, t, { fusion: 1 }); r.non.slice(0, 12).forEach(x => soucis.push(`${nomDe(id)} : « ${x.l} » n'a pas été prise. ${x.pourquoi}`)); d.startup = S.snap(d); d.seen = {}; }
  /* Une liaison série ne monte pas sans horloge : les TP oublient souvent de le dire */
  const hor = N.links.filter(l => /^Serial/.test(l[1]) && /^Serial/.test(l[3]) && N.devs[l[0]].ifs && N.devs[l[2]].ifs && !N.devs[l[0]].ifs[l[1]].clock && N.devs[l[0]].ifs[l[1]].ip != null); hor.forEach(l => { N.devs[l[0]].ifs[l[1]].clock = 64000; }); if (hor.length) deduit.push(`Horloge ajoutée (clock rate 64000) sur ${hor.map(l => `${nomDe(l[0])} ${S.shortIf(l[1])}`).join(', ')} : sans elle, la liaison série ne monte pas.`);
  S.surveille(N); for (const d of Object.values(N.devs)) { d.logq = []; if (d.kind === 'pc' && d.role !== 'srv' && d.dhcp) S.execRaw(N, d.id, 'ipconfig /renew'); d.seen = {}; if (d.kind !== 'pc') d.startup = S.snap(d); }
  return { N, deduit, soucis };
}
/* Plan : Internet et routeurs en haut, switchs au milieu, postes en bas, chacun près de son voisin */
function place(N, L, liens) {
  const R = { net: 0, fw: 0, router: 0, mls: 1, switch: 1, ap: 1 }, rg = L.reduce((a, d) => (a[d.k in R ? R[d.k] : 2].push(d.id), a), [[], [], []]), x = {}, W = 1000;
  const etale = (T, y, max, dy) => { for (let i = 0; i * max < T.length; i++) { const s = T.slice(i * max, (i + 1) * max); s.forEach((id, k) => { x[id] = W * (k + 1) / (s.length + 1); N.pos[id] = { x: Math.round(x[id]), y: y + i * dy }; }); } };
  const vois = id => liens.filter(l => l.a === id || l.b === id).map(l => l.a === id ? l.b : l.a), moy = id => { const v = vois(id).filter(i => x[i] != null).map(i => x[i]); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : W; };
  etale(rg[0], 80, 8, 90); const y1 = 80 + (rg[0].length ? 150 : 40) + (rg[0].length > 8 ? 90 : 0), tri = T => T.map((id, i) => [moy(id), i, id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(z => z[2]);
  etale(tri(rg[1]), y1, 7, 110); etale(tri(rg[2]), y1 + (rg[1].length > 7 ? 260 : 160), 9, 120);
}
return { lit, monte, genre, _: { cellules, estMasque } };
})();
