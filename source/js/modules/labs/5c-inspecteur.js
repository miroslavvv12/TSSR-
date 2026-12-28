/* =====================================================================
   Inspecteur de paquets, sans page : le trajet d'un paquet, appareil par appareil.
   Les décisions ne sont pas recalculées ici : CiscoSim les note pendant qu'il transporte le paquet (option notes de ping). L'inspecteur ne peut donc pas dire autre chose que le ping.
   InspecteurIOS.suit(N, de, adresse, { proto, dport, avant }) → { ok, r, de, vers, dst, etapes, pourquoi }
   Une étape = un appareil : lit (ce qu'il lit), decide (ses décisions, chacune avec la table consultée), change (ce qu'il modifie), entree et sortie (la trame), fin ('ok', 'ko' ou null).
   Tout le texte rendu est brut : la page l'échappe.
   ===================================================================== */
const InspecteurIOS = (() => {
const S = CiscoSim, X = S._, n2 = S.n2ip, sh = n => S.shortIf(n), DIFF = 'ffff.ffff.ffff';
const portNom = (d, p) => p === 'nic' ? 'carte réseau' : p === 'pc' ? 'prise du PC' : /^wl/.test(p) ? 'Wi-Fi' : sh(p);
const ttl0 = d => d.kind !== 'pc' ? 255 : /^(imp|tel|voip)$/.test(d.role || '') ? 64 : 128;
const base = ifn => ifn.split('.')[0], vlanDe = k => { const m = /:v(\d+)$/.exec(k); return m ? +m[1] : null; };
const ifDe = (d, k) => { const n = k.slice(d.id.length + 1); return d.kind === 'pc' ? 'nic' : n.replace(/^v(?=\d)/, 'Vlan'); };
const macDe = (d, k) => d.kind === 'pc' ? d.mac : X.macOf(d.id + ':' + ifDe(d, k));
const serie = p => /^Serial/.test(p || ''), sansFil = p => /^wl/.test(p || '');
/* Étiquette 802.1Q portée sur un câble : null si la trame n'en a pas */
function etiq(N, dev, port, cle) { const s = X.side(N, dev, port); if (!s.up || s.untag === cle) return null; for (const v in s.tag) if (s.tag[v] === cle) return +v; return null; }

/* ---------- Ce que chacun sait avant l'envoi ---------- */
/* { appareil: { adresse IP: adresse MAC } } : à prendre avant de lancer le vrai ping, qui remplit ces tables */
function arp(N) { const o = {}; for (const d of Object.values(N.devs)) { const t = o[d.id] = {}, L = d.kind === 'pc' ? d.arp : d.arpc; for (const [ip, m] of Object.entries(L || {})) t[d.kind === 'pc' ? ip : n2(+ip)] = m; } return o; }

/* ---------- Tables ---------- */
const tab = (titre, cmd, tetes, lignes, ix, note) => ({ titre, cmd, tetes, lignes, ix, note });
function tRoute(d, n) {
  const L = (n.rt || []).filter(r => r.code !== 'L').sort((a, b) => a.net - b.net || a.len - b.len), e = n.e;
  return tab(`Table de routage de ${d.id}`, 'show ip route', ['Code', 'Réseau', 'Passe par', 'Sortie'], L.map(r => [r.code, `${n2(r.net)}/${r.len}`, r.nh != null ? n2(r.nh) : 'branché directement', sh(r.ifn)]), e ? L.indexOf(e) : -1);
}
function tAcl(d, nom, i) {
  const a = d.acls[nom], L = X.sAcl(null, { acls: { [nom]: a } }).split('\n').slice(1).map(l => { const m = /^\s*(\d+) (.*)$/.exec(l); return [m[1], m[2]]; });
  L.push(['', a.ext ? 'deny ip any any (ligne cachée, toujours à la fin)' : 'deny any (ligne cachée, toujours à la fin)']);
  return tab(`ACL ${nom} de ${d.id}`, 'show access-lists', ['Ligne', 'Règle'], L, i < 0 ? L.length - 1 : a.rules.slice(0, i).filter(r => r.remark == null).length);
}
const NZ = { any: 'tout', WAN: 'réseau WAN', LAN: 'réseau LAN', DMZ: 'réseau DMZ' }, nz = x => NZ[x || 'any'] || x;
function tFw(d, zone, i) {
  const R = d.fw.rules.map((r, k) => [r, k]).filter(([r]) => r.on === zone), L = R.map(([r]) => [r.act === 'pass' ? 'autorise' : 'bloque', r.proto === 'any' ? 'tout' : r.proto.toUpperCase(), nz(r.src), nz(r.dst), r.port || 'tous']);
  L.push(['bloque', 'tout', 'tout', 'tout', 'tous']); return tab(`Règles de ${d.id}, entrée ${zone}`, '', ['Action', 'Protocole', 'Source', 'Destination', 'Port'], L, i < 0 ? L.length - 1 : R.findIndex(x => x[1] === i), 'La dernière ligne est cachée : ce qui n\'est pas autorisé est bloqué.');
}
function tMac(N, d, v, mac, port, src, ps) {
  const L = X.sMac(N, d).split('\n').slice(5).map(l => l.trim().split(/\s+/)).filter(c => +c[0] === v && c[1] !== mac && c[1] !== src).map(c => [c[0], c[1], c[3]]);
  L.push([String(v), src, ps]); if (port) L.push([String(v), mac, port]); L.sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : a[1] < b[1] ? -1 : 1);
  return tab(`Table des adresses MAC de ${d.id}, VLAN ${v}`, 'show mac address-table', ['VLAN', 'Adresse MAC', 'Port'], L, port ? L.findIndex(l => l[1] === mac) : -1);
}
const tArp = (d, T, ip) => { const L = Object.entries(T).sort((a, b) => S.ip2n(a[0]) - S.ip2n(b[0])); return tab(`Table ARP de ${d.id}`, d.kind === 'pc' ? 'arp -a' : 'show ip arp', ['Adresse IP', 'Adresse MAC'], L, L.findIndex(l => l[0] === ip)); };
const tPc = (d, ix) => tab(`Réglages IP de ${d.id}`, 'ipconfig', ['Réglage', 'Valeur'], [['Adresse IP', d.ip != null ? n2(d.ip) : 'aucune'], ['Masque', d.mask != null ? `${n2(d.mask)} (/${S.plen(d.mask)})` : 'aucun'], ['Passerelle', d.gw != null ? n2(d.gw) : 'aucune']], ix);
const NP = { 22: 'SSH', 23: 'Telnet', 80: 'HTTP', 443: 'HTTPS', 445: 'SMB', 9100: 'impression' };
function tSvc(d, port) { const L = [22, 23, 80, 443, 445, 9100].filter(p => S.svc(d, p)); return tab(`Ports ouverts sur ${d.id}`, d.kind === 'pc' ? 'netstat -an' : '', ['Port TCP', 'Service'], L.map(p => [String(p), NP[p]]), L.indexOf(port)); }

/* ---------- Un switch a jeté le message ARP ou la trame ---------- */
function protege(N, z) {
  const q = Object.values(N.devs).find(d => d.mac === z.mac) || Object.values(N.devs).find(d => d.ifs && Object.keys(d.ifs).some(n => S.macOf(d.id + ':' + n) === z.mac)), qui = q ? q.id : 'un appareil inconnu', ou = `${z.sw} (port ${sh(z.port)})`;
  if (z.type === 'ps') return `${ou} jette les trames de ${qui} : la sécurité des ports n'autorise pas son adresse MAC. Regarde « show port-security interface » sur ${z.sw}.`;
  return `${ou} jette ${z.rep ? 'la réponse' : 'la question'} ARP de ${qui} : ${z.motif === 'acl' ? `la liste ARP n'autorise pas ${n2(z.ip)} avec cette adresse MAC. Regarde « show arp access-list »` : `${n2(z.ip)} n'est pas liée à cette adresse MAC dans la table des baux. Regarde « show ip dhcp snooping binding »`} sur ${z.sw}.`;
}

/* ---------- Pourquoi le test échoue ---------- */
const wifi = (d, w) => ({ aucun: `${d.id} n'est relié à aucun réseau : choisis un Wi-Fi ou branche un câble.`, ssid: `${d.id} cherche le Wi-Fi « ${d.wifi && d.wifi.ssid} », mais aucune borne allumée ne le diffuse.`, loin: `${d.id} est trop loin de la borne qui diffuse « ${d.wifi && d.wifi.ssid} » : rapproche-le.`, cle: `La clé Wi-Fi enregistrée sur ${d.id} n'est pas la bonne.` }[w.why]);
const boucle = v => `Les trames de diffusion du VLAN ${v} passent et repassent par les mêmes switchs, sans fin : elles remplissent les liens, et le message se perd. Lis les messages de ces switchs, puis l'état de leurs ports pour ce VLAN.`;
const natret = (id, i) => `L'interface ${sh(i)} de ${id} n'est pas marquée « ip nat inside » : la réponse sortirait avec l'adresse privée du serveur, et personne ne la reconnaîtrait.`;
function pourquoi(N, r, a, dst) {
  const back = r.aller && r.why !== 'svc', w = back ? r.bwhy : r.why, at = back ? r.bat : r.at, st = back ? r.bstop : r.stop, d = N.devs[at], pre = back ? 'L\'aller fonctionne, mais la réponse ne revient pas. ' : '', tgt = back ? 'l\'expéditeur' : n2(dst);
  if (w === 'vpn') return pre + S.VPN.dit(N, r.vko);
  if (w === 'boucle') return pre + boucle(st.vlan);
  if (w === 'loop') return pre + 'Le paquet tourne en rond entre les routeurs : deux routes se renvoient la balle.';
  if (!d) return pre + 'Le paquet s\'est perdu en route.';
  if (w === 'svc') return `${at} reçoit bien la demande, mais aucun service n'écoute sur ce port. Vérifie les services de ${at}.`;
  if (w === 'filtre' || w === 'rejet') return pre + `Le paquet arrive à ${at}, mais son pare-feu ne le laisse pas entrer.`;
  if (w === 'fw') return pre + `Le pare-feu ${at} bloque ce paquet : aucune règle ne l'autorise à l'entrée de sa zone. Ouvre ses règles et lis-les dans l'ordre.`;
  if (w === 'l2') return pre + `Le paquet arrive sur ${at}, qui ne route pas : ${d.kind === 'switch' ? 'sur un switch de couche 3, il faut « ip routing »' : 'cette adresse ne peut pas servir de passerelle'}.`;
  if (d.off) return pre + `${at} est éteint.`;
  if (w === 'arp' && st && st.sec) return pre + protege(N, st.sec);
  if (w === 'arp') { const x = S.assoc(N, d); if (x && x.why) return pre + wifi(d, x); }
  if (w === 'noroute' || w === 'drop') {
    if (d.kind === 'pc') return pre + (d.ip == null ? `${at} n'a pas d'adresse IP.` : `${at} doit joindre un autre réseau, mais n'a pas de passerelle.`);
    if (d.kind === 'switch' && !d.iprt) return pre + `${at} n'a pas de passerelle (ip default-gateway) pour répondre à un autre réseau.`; return pre + `${at} n'a pas de route vers le réseau de ${tgt} : il jette le paquet. Regarde « show ip route » sur ${at}.`; }
  if (w === 'acl') return pre + `Une liste de contrôle d'accès (ACL) de ${at} bloque ce paquet.`;
  if (w === 'natret') return pre + natret(at, st.ifn);
  if (w === 'nat') return pre + `Le NAT de ${at} ne peut pas traduire cette adresse : vérifie l'ACL et la règle « ip nat inside source ».`;
  if (w === 'arp' && st) {
    const T = Object.values(N.devs).find(x => x.id !== at && (x.kind === 'pc' ? x.ip === st.target : Object.values(x.ifs).some(i => i.ip === st.target))), t = n2(st.target);
    const gw = d.kind === 'pc' && st.target === d.gw ? `sa passerelle ${t}` : t;
    if (!T) return pre + `${at} cherche ${gw}, mais aucun appareil n'a cette adresse.`;
    if (d.off || T.off) return pre + `${T.off ? T.id : at} est éteint.`; for (const x of [d, T]) { const z = S.assoc(N, x); if (z && z.why) return pre + wifi(x, z); }
    const Lk = S.LK(N); if (!Lk.some(l => l[0] === at || l[2] === at)) return pre + `${at} n'est branché à rien.`; if (!Lk.some(l => l[0] === T.id || l[2] === T.id)) return pre + `${T.id} (${t}) n'est branché à rien.`;
    if (T.kind !== 'pc') { const e = Object.entries(T.ifs).find(([, i]) => i.ip === st.target), s = S.ifStatus(N, T.id, e[0]); if (s[1] !== 'up') return pre + `${T.id} a bien l'adresse ${t}, mais son interface ${sh(e[0])} est ${T.ifs[e[0]].shut ? 'éteinte (no shutdown)' : '« down » : vérifie le câble et l\'autre extrémité'}.`; }
    return pre + `${at} cherche ${gw}, qui est sur ${T.id}, mais ils ne sont pas dans le même réseau de niveau 2. Vérifie les câbles, les VLAN des ports et les trunks.`;
  }
  return pre + 'Le paquet s\'est perdu en route.';
}

/* ---------- Les étapes ---------- */
/* Adresses d'un paquet, avec les ports si c'est une connexion TCP */
const adr = (ip, port) => ip == null ? '?' : n2(ip) + (port ? ':' + port : '');
function suit(N, de, dst, o = {}) {
  const r = o.r || S.ping(N, de, dst, { proto: o.proto, dport: o.dport, notes: true }), sait = o.avant || arp(N), tcp = o.proto === 'tcp', E = [];
  const quoi = ret => tcp ? ret ? 'accord de connexion (SYN-ACK)' : `demande de connexion (SYN) au port ${o.dport}` : ret ? 'réponse au ping (echo reply)' : 'demande de ping (echo request)';
  const trame = (p, ttl, ms, md, qs, qd, tag, port, ret) => ({ serie: serie(port), sansFil: sansFil(port), ms, md, qs, qd, tag, src: adr(p.src, tcp && p.sport), dst: adr(p.dst, tcp && p.dport), ttl, quoi: quoi(ret) });

  function trajet(L, ret) {
    if (!L || !L.length) return; const V = []; for (const n of L) { if (n.t === 'arrive') V.push({ dev: n.dev, inIf: n.inIf, p: n.p, L: [] }); else V[V.length - 1].L.push(n); }
    let ttl = ttl0(N.devs[V[0].dev]), prec = null; const passe = new Set();
    for (const [k, v] of V.entries()) {
      const d = N.devs[v.dev], rt = X.isRt(d), internet = d.role === 'net', un = t => v.L.find(n => n.t === t), env = un('envoi'), route = un('route'), moi = un('moi'), ko = un('arpko'), tu = un('tunnel'), relais = un('relais') || un('vpnrelais'), sort = prec && prec.tun;
      const e = { sens: ret ? 'retour' : 'aller', dev: d.id, genre: moi ? 'destination' : !k ? 'depart' : d.fw ? 'parefeu' : internet ? 'internet' : 'routeur', titre: '', lit: [], decide: [], change: [], entree: null, sortie: null, fin: null, leg: prec && prec.leg };
      const dit = (t, table, x) => e.decide.push({ t, table: table || null, ...x }), mod = (q, a, b) => e.change.push([q, a, b]);
      if (sort) {   // il sort d'un tunnel : l'enveloppe est ouverte
        e.lit.push(['Paquet reçu', `${n2(sort.dst)}, venu de ${n2(sort.src)} (${NT[sort.k.proto]})`]); const c = sort.k.proto !== 'gre';
        dit(sort.k.genre === 'wg' ? `La clé publique de ${sort.k.a} est connue, et l'adresse ${n2(v.p.src)} fait partie de ses adresses autorisées : ${d.id} déchiffre et retrouve le paquet d'origine.` : c ? `C'est la fin du tunnel. ${d.id} déchiffre, vérifie que rien n'a été modifié, et retrouve le paquet d'origine.` : `C'est la fin du tunnel. ${d.id} retire l'enveloppe GRE et retrouve le paquet d'origine.`);
        e.lit.push(['IP destination', `${adr(v.p.dst, tcp && v.p.dport)} (à l'intérieur)`]); if (rt && !moi) e.lit.push(['TTL', String(ttl)]);
      } else if (prec) {
        e.entree = prec.trame; const f = prec.trame, vl = d.kind === 'switch' ? vlanDe(prec.cle) : null;
        e.lit.push(f.serie ? ['Liaison série', 'pas d\'adresse MAC : il n\'y a que deux appareils sur ce câble'] : ['MAC destination', `${f.md}${f.md === macDe(d, prec.cle) ? ` : c'est la sienne` : ' : adresse virtuelle dont il a la charge'}`]);
        if (vl != null) e.lit.push(['VLAN', `${vl}, il arrive sur ${ifDe(d, prec.cle)}`]); else if (f.tag != null) e.lit.push(['Étiquette 802.1Q', `VLAN ${f.tag} : c'est pour la sous-interface ${sh(ifDe(d, prec.cle))}`]);
        e.lit.push(['IP destination', f.dst]); if (rt && !moi) e.lit.push(['TTL', String(f.ttl)]);
      }
      /* boucle : même appareil, même entrée, même destination */
      const sig = v.dev + '|' + v.inIf + '|' + v.p.dst;
      if (passe.has(sig) && !moi) { e.titre = `${d.id} revoit le même paquet`; e.fin = 'ko'; dit(`Ce paquet est déjà passé par ${d.id}. Il repart sur le même chemin, encore et encore.`, route && route.rt ? tRoute(d, route) : null);
        dit(`À chaque routeur, le TTL baisse de 1. Il est à ${ttl}. Quand il arrive à 0, le routeur jette le paquet et prévient l'expéditeur (ICMP « temps dépassé »).`); E.push(e); return; }
      passe.add(sig);

      if (!prec) {
        e.titre = ret ? `${d.id} répond` : `${d.id} prépare le paquet`;
        if (!ret) e.lit.push(['À envoyer', quoi(false)], ['IP destination', adr(v.p.dst, tcp && v.p.dport)]); else e.lit.push(['Il répond à', adr(v.p.dst, tcp && v.p.dport)], ['À envoyer', quoi(true)]);
      } else e.titre = moi ? `${d.id} reçoit le paquet` : d.fw ? `${d.id} filtre et transmet` : internet ? 'Internet transmet' : un('vpnrelais') ? `${d.id} transmet le paquet` : `${d.id} route le paquet`;

      for (const n of v.L) {
        if (n.t === 'acl') { const ou = n.sens === 'in' ? `à l'entrée de ${sh(n.ifn)}` : `à la sortie de ${sh(n.ifn)}`;
          if (n.r.sans) dit(`L'ACL ${n.nom} est posée ${ou}, mais elle n'existe pas : tout passe.`);
          else dit(`ACL ${n.nom} ${ou}. Les lignes sont lues de haut en bas, la première qui correspond décide : ${n.r.ok ? 'le paquet passe' : 'le paquet est jeté'}.`, tAcl(d, n.nom, n.r.i), { ko: !n.r.ok });
          if (!n.r.ok) { e.fin = 'ko'; e.titre = `${d.id} bloque le paquet`; } }
        else if (n.t === 'fw') { if (n.r.etat) dit(`Ce paquet répond à une connexion déjà autorisée : ${d.id} s'en souvient et le laisse passer sans relire ses règles (filtrage à états).`);
          else { const z = S.ZONE[v.inIf]; dit(`Règles à l'entrée ${z}, lues de haut en bas : ${n.r.ok ? 'le paquet est autorisé' : 'le paquet est bloqué'}.`, tFw(d, z, n.r.i), { ko: !n.r.ok }); if (!n.r.ok) { e.fin = 'ko'; e.titre = `${d.id} bloque le paquet`; } } }
        else if (n.t === 'boucle') { e.fin = 'ko'; e.titre = `Le message de ${d.id} se perd entre les switchs`; dit(boucle(n.v), null, { ko: 1 }); }
        else if (n.t === 'natret') { e.fin = 'ko'; e.titre = `${d.id} ne remet pas l'adresse publique`; dit(natret(d.id, n.ifn), null, { ko: 1 }); }
        else if (n.t === 'nat') {
          if (n.ko) { e.fin = 'ko'; e.titre = `${d.id} ne peut pas traduire l'adresse`; dit('NAT : une règle correspond, mais aucune adresse publique n\'est disponible.', null, { ko: 1 }); }
          else if (n.rien) dit(`Le paquet va d'une interface « inside » vers une interface « outside », mais aucune règle de NAT ne le concerne : il sort avec son adresse ${n2(n.p.src)}.`);
          else { const s = n.sens === 'in', a = s ? adr(n.av.src, tcp && n.av.sport) : adr(n.av.dst, tcp && n.av.dport), b = s ? adr(n.p.src, tcp && n.p.sport) : adr(n.p.dst, tcp && n.p.dport), [loc, glo] = s ? [a, b] : [b, a];
            dit(s ? `NAT : le paquet sort vers l'extérieur, ${d.id} remplace l'adresse privée par l'adresse publique.` : `NAT : ${d.id} retrouve à qui appartient cette adresse publique et remet l'adresse privée.`, tab(`Traduction NAT de ${d.id}`, d.fw ? '' : 'show ip nat translations', ['Inside global (publique)', 'Inside local (privée)'], [[glo, loc]], 0));
            mod(s ? 'IP source' : 'IP destination', a, b); } }
        else if (n.t === 'relais') { e.titre = `${d.id} intercepte le paquet`; dit(`L'adresse IP de destination n'est pas la sienne. Le paquet lui arrive parce qu'il a répondu à la place d'un autre à la question ARP. Il peut le lire, puis il l'envoie au vrai destinataire : personne ne remarque rien.`, null, { ko: 1 }); }
        else if (n.t === 'vpnrelais') dit(`${d.id} a le droit de transmettre des paquets qui ne sont pas pour lui (« Transmettre vers le réseau local »).`);
        else if (n.t === 'tunnel') entreTunnel(d, n, dit, mod);
        else if (n.t === 'vpnko') { e.fin = 'ko'; e.titre = n.k.m === 'clair' ? `${d.id} jette un paquet non chiffré` : n.k.m === 'fwd' ? `${d.id} ne transmet pas le paquet` : `${d.id} ne peut pas utiliser le tunnel`; dit(S.VPN.dit(N, n.k), null, { ko: 1 }); }
        else if (n.t === 'l2') { e.fin = 'ko'; e.titre = `${d.id} reçoit un paquet qui n'est pas pour lui`; dit(`L'adresse IP de destination n'est pas la sienne, et ${d.id} ne sait pas router : il jette le paquet.`, null, { ko: 1 }); }
        else if (n.t === 'moi') {
          dit(`L'adresse IP de destination est la sienne : le paquet est arrivé${n.p.dst !== v.p.dst ? ', une fois l\'adresse traduite' : ''}.`);
          if (!ret && tcp) { const ouvert = r.why !== 'svc'; dit(ouvert ? `Un service écoute sur le port ${v.p.dport === n.p.dport ? o.dport : n.p.dport} : il accepte la connexion.` : `Aucun service n'écoute sur le port ${o.dport} : la connexion est refusée.`, tSvc(d, n.p.dport), { ko: !ouvert }); if (!ouvert) { e.fin = 'ko'; e.titre = `${d.id} refuse la connexion`; } }
          if (ret) { e.fin = 'ok'; e.titre = `${d.id} reçoit la réponse`; } }
        else if (n.t === 'route') choixRoute(d, n, dit, e, k, ttl);
      }
      if ((rt || relais) && k && !moi && (env || ko || tu)) { mod('TTL', String(ttl), String(ttl - 1)); ttl--; }
      const h = (env || ko || {}).h;
      if (h) liaison(d, h, env, e, dit, v, ko && ko.sec);
      if (tu) {   // le paquet voyage dans un autre : les appareils du milieu ne voient que l'enveloppe
        e.sortie = { port: sh(tu.k.tun || tu.k.de0 || (tu.k.genre === 'wg' ? 'wg0' : '')), trame: null }; E.push(e); const T = tu.k.trace || []; let leg = null;
        for (const [j, x] of T.entries()) { const P = S.l2path(N, x.fk, x.tk); for (const [q, l] of P.entries()) { leg = [l[1], l[2]]; if (j === T.length - 1 && q === P.length - 1) break; const m = N.devs[l[2]], c = q < P.length - 1, y = c ? x : T[j + 1]; E.push({ sens: ret ? 'retour' : 'aller', dev: m.id, genre: 'porteur', titre: `${m.role === 'net' ? 'Internet' : m.id} transmet l'enveloppe`, lit: [['IP source', n2(x.src)], ['IP destination', n2(x.dst)], ['Contenu', tu.k.proto === 'gre' ? 'lisible : GRE ne chiffre rien' : `illisible (${NT[tu.k.proto]})`]], decide: [{ t: c ? `${m.id} commute la trame, sans regarder les adresses IP.` : y.src !== x.src || y.dst !== x.dst ? `Le NAT de ${m.id} change l'enveloppe : ${y.src !== x.src ? `source ${n2(x.src)} → ${n2(y.src)}` : `destination ${n2(x.dst)} → ${n2(y.dst)}`}. Le contenu, lui, ne change pas.` : `${m.id} route l'enveloppe comme n'importe quel paquet. Il ignore qui parle à qui à l'intérieur.`, table: null }], change: [], entree: null, sortie: null, fin: null, leg }); } }
        const z = T[T.length - 1] || {}; prec = { leg, tun: { k: tu.k, src: z.src, dst: z.dst } }; continue;
      }
      if (!env) { E.push(e); return; }

      /* le chemin de couche 2 jusqu'au prochain appareil qui lit l'adresse IP */
      const P = S.l2path(N, h.key, env.vk), ms = macDe(d, h.key), md = env.mac, der = v.L[v.L.length - 1].p;
      if (!P.length) { E.push(e); return; }
      const px = P[0][5], t0 = trame(der, ttl, serie(px) ? null : ms, serie(px) ? null : md, d.id, env.vers, etiq(N, P[0][1], px, P[0][3]), px, ret);
      if (d.kind === 'switch') dit(`Pour trouver le port, ${d.id} cherche l'adresse MAC ${md} dans le VLAN ${vlanDe(h.key)}.`, tMac(N, d, vlanDe(h.key), md, X.portVu(N, d, px), ms, 'CPU'));
      if (sort) { if (!t0.serie) mod('MAC source → destination', '', `${ms} → ${md}`); } else if (prec && !t0.serie) { if (prec.trame.serie) mod('Adresses MAC', 'aucune (liaison série)', `${ms} → ${md}`); else { mod('MAC source', prec.trame.ms, ms); mod('MAC destination', prec.trame.md, md); } } else if (prec && prec.trame && !prec.trame.serie) mod('Adresses MAC', `${prec.trame.ms} → ${prec.trame.md}`, 'aucune (liaison série)');
      if (!prec) { mod('IP source → destination', '', `${t0.src} → ${t0.dst}`); mod('TTL', '', String(ttl)); if (!t0.serie) mod('MAC source → destination', '', `${ms} → ${md}`); }
      const tg = prec && prec.trame ? prec.trame.tag : null; if (tg !== t0.tag) mod('Étiquette 802.1Q', tg == null ? prec ? 'aucune' : '' : `VLAN ${tg}`, t0.tag == null ? 'aucune' : `VLAN ${t0.tag}`);
      e.sortie = { port: portNom(d, px), trame: t0 }; if (prec && prec.trame) e.entree = { ...prec.trame, port: portNom(d, prec.port) }; E.push(e);
      let f = t0;
      for (const [j, l] of P.entries()) {
        const leg = [l[1], l[2]], n = P[j + 1]; if (!n) { prec = { leg, trame: f, cle: l[4], port: l[6] }; break; }
        f = passage(N.devs[l[2]], l, n, f, leg, ret);
      }
    }
  }

  /* Le paquet entre dans un tunnel : pourquoi, et dans quelle enveloppe */
  const NT = { esp: 'ESP, chiffré', gre: 'GRE', udp: 'WireGuard, UDP, chiffré' };
  function entreTunnel(d, n, dit, mod) {
    const k = n.k, T = k.trace[0] || {}, env = `${n2(T.src)} → ${n2(T.dst)}`;
    if (k.genre === 'wg') { const w = d.wg.peers, i = w.indexOf(S.VPN.pairDe(d, n.p.dst)); dit(`${n2(n.p.dst)} fait partie des adresses autorisées de ce voisin : le paquet passe par le tunnel WireGuard, pas par la passerelle.`, tab(`Voisins WireGuard de ${d.id}`, 'wg', ['Voisin', 'Adresses autorisées'], w.map(p => [p.nom || p.pub.slice(0, 8) + '…', S.VPN.dePlages(p.ips)]), i)); }
    else if (k.genre === 'cmap') dit(`La crypto map ${k.nom} est posée sur ${sh(k.de0)}. Son ACL ${k.acl} décrit le trafic à protéger, et ce paquet en fait partie.`, tAcl(d, k.acl, d.acls[k.acl].rules.indexOf(k.sel)));
    else dit(`La route sort par ${sh(k.tun)} : le paquet entre dans le tunnel.`);
    dit(k.proto === 'gre' ? `${d.id} met le paquet entier dans une enveloppe GRE, adressée à l'autre bout du tunnel. Attention : GRE ne chiffre rien.` : `${d.id} chiffre le paquet entier, puis le met dans un nouveau paquet adressé à l'autre bout du tunnel.`); mod('Paquet envoyé', `${n2(n.p.src)} → ${n2(n.p.dst)}`, `${env} (${NT[k.proto]})`);
  }

  /* Où envoyer : même réseau, passerelle ou table de routage */
  function choixRoute(d, n, dit, e, k, ttl) {
    const dst = n.p.dst, h = n.h, rate = t => { e.fin = 'ko'; e.titre = k ? `${d.id} jette le paquet` : `${d.id} ne peut pas envoyer`; return t; };
    if (d.kind === 'pc') {
      if (d.ip == null) return dit(rate(`${d.id} n'a pas d'adresse IP.`), tPc(d, 0), { ko: 1 }); const m = S.plen(d.mask), a = `${n2(S.netOf(d.ip, d.mask))}/${m}`, b = `${n2(S.netOf(dst, d.mask))}/${m}`;
      if (a === b) return dit(`Avec son masque /${m}, ${d.id} est dans le réseau ${a}, et ${n2(dst)} aussi : il l'envoie directement.`, tPc(d, 1));
      const t = `Avec son masque /${m}, ${d.id} est dans le réseau ${a}. ${n2(dst)} est dans ${b} : c'est un autre réseau.`;
      return h ? dit(`${t} Il passe par sa passerelle, ${n2(h.target)}.`, tPc(d, 2)) : dit(rate(`${t} Il faudrait une passerelle, et ${d.id} n'en a pas.`), tPc(d, 2), { ko: 1 });
    }
    if (!X.isRt(d)) { const L = [['Interface', h ? sh(ifDe(d, h.key)) : 'aucune adresse IP'], ['Passerelle', d.gw != null ? n2(d.gw) : 'aucune']], T = tab(`Réglages IP de ${d.id}`, 'show running-config', ['Réglage', 'Valeur'], L, h && h.target === dst ? 0 : 1);
      return h ? dit(h.target === dst ? `${n2(dst)} est dans le réseau de ${d.id} : il l'envoie directement.` : `${n2(dst)} est dans un autre réseau : ${d.id} passe par sa passerelle, ${n2(h.target)} (ip default-gateway).`, T) : dit(rate(`${n2(dst)} est dans un autre réseau, et ${d.id} n'a pas de passerelle (ip default-gateway).`), T, { ko: 1 }); }
    if (d.role === 'net') return h ? dit('Internet est simulé par un seul appareil. Il connaît les adresses publiques, jamais les adresses privées.') : dit(rate(`Internet ne connaît pas de chemin vers ${n2(dst)}${prive(dst) ? ', une adresse privée' : ''} : le paquet est jeté.`), null, { ko: 1 });
    const T = tRoute(d, n), x = n.e;
    if (!h) return dit(rate(`Aucune ligne de la table ne correspond à ${n2(dst)} : ${d.id} jette le paquet${k ? ' et prévient l\'expéditeur (ICMP « destination inaccessible »)' : ''}.`), T, { ko: 1 });
    const C = (n.rt || []).filter(r => r.code !== 'L' && S.netOf(dst, S.pmask(r.len)) === r.net).length, net = `${n2(x.net)}/${x.len}`;
    dit(`${x.len ? `${n2(dst)} est dans ${net}` : `Aucune ligne plus précise pour ${n2(dst)} : c'est la route par défaut`}${C > 1 && x.len ? '. Plusieurs lignes correspondent, la plus précise (le plus grand /) gagne' : ''}. ${x.nh != null ? `Prochain routeur : ${n2(x.nh)}, par ${sh(x.ifn)}` : `Ce réseau est branché sur ${sh(x.ifn)} : envoi direct`}.`, T);
  }

  /* L'adresse MAC du prochain appareil : table ARP, ou demande ARP */
  function liaison(d, h, env, e, dit, v, sec) {
    const ip = n2(h.target), T = sait[d.id] = sait[d.id] || {}; if (env) { const P = S.l2path(N, h.key, env.vk); if (P.length && serie(P[0][5])) return dit('Liaison série : pas d\'adresse MAC à chercher, il n\'y a que deux appareils sur ce câble.'); }
    if (env) {
      const C2 = S.build(N), deux = env.ment || env.virt ? [] : [...new Set(X.memes(C2, h.target, C2.find(h.key), d.id).filter(o => !o.virt).map(o => o.dev))]; const su = T[ip] === env.mac; T[ip] = env.mac; const A = N.devs[env.vers]; if (h.src != null) { const t = sait[A.id] = sait[A.id] || {}; if (!t[n2(h.src)]) t[n2(h.src)] = macDe(d, h.key); }
      return dit(env.ment ? `${d.id} cherche l'adresse MAC de ${ip}. ${env.ment} répond, mais ${env.vers} répond aussi, avec sa propre adresse MAC : ${d.id} croit ${env.vers}. C'est une usurpation ARP.` : deux.length > 1 ? `${d.id} demande l'adresse MAC de ${ip} à tout son réseau local (requête ARP, envoyée à ${DIFF}). Deux réponses arrivent : une de ${deux[0]}, une de ${deux[1]}. ${d.id} garde celle de ${env.vers}, la première arrivée.` : su ? `${d.id} connaît déjà l'adresse MAC de ${ip}.` : `${d.id} ne connaît pas l'adresse MAC de ${ip}. Il la demande à tout son réseau local (requête ARP, envoyée à ${DIFF}) : ${env.vers} répond.${env.virt ? ' C\'est une adresse MAC virtuelle : elle ne change pas si un autre routeur prend le relais.' : ''}`, tArp(d, T, ip));
    }
    if (sec) { delete T[ip]; e.fin = 'ko'; e.titre = `${sec.sw} jette le message ARP`; dit(`${d.id} demande l'adresse MAC de ${ip} à son réseau local (requête ARP, envoyée à ${DIFF}).`, tArp(d, T, ip)); return dit(protege(N, sec), null, { ko: 1 }); }
    const vus = [...new Set(S.l2flood(N, h.key).map(k => k.split(':')[0]))].filter(i => i !== d.id), ser = d.kind !== 'pc' && serie(ifDe(d, h.key)); e.fin = 'ko'; e.titre = `${d.id} n'obtient pas de réponse`; e.vus = vus;
    dit(ser ? `${d.id} envoie sur sa liaison série, mais ${ip} n'est pas à l'autre bout.` : `${d.id} demande l'adresse MAC de ${ip} à tout son réseau local (requête ARP, envoyée à ${DIFF}). Personne ne répond : le paquet ne part pas.`, tArp(d, T, ip), { ko: 1 });
    if (!ser) dit(vus.length ? `Sa demande arrive jusqu'à : ${vus.join(', ')}.` : 'Sa demande n\'arrive à aucun appareil.');
  }

  /* Un appareil de couche 2 entre deux : switch, borne Wi-Fi, téléphone IP */
  function passage(d, l, n, f, leg, ret) {
    const ps = l[6], pd = n[5], v = vlanDe(l[4]), tag = etiq(N, d.id, pd, n[3]), g = { ...f, tag, sansFil: sansFil(pd), serie: false };
    const e = { sens: ret ? 'retour' : 'aller', dev: d.id, genre: d.kind === 'switch' ? 'switch' : d.kind === 'ap' ? 'borne' : 'tel', titre: '', lit: [], decide: [], change: [], fin: null, leg, entree: { ...f, port: portNom(d, ps) }, sortie: { port: portNom(d, pd), trame: g } };
    if (d.kind === 'switch') {
      const i = d.ifs[ps], o = d.ifs[pd];
      e.titre = `${d.id} commute la trame`; e.lit.push(['Port d\'arrivée', `${sh(ps)}, ${i.mode === 'trunk' ? 'trunk' : 'access'}`], ['VLAN', f.tag != null ? `${v}, lu dans l'étiquette 802.1Q` : i.mode === 'trunk' ? `${v}, le VLAN natif du trunk (trame sans étiquette)` : `${v}, celui du port`], ['MAC source', `${f.ms} (${f.qs})`], ['MAC destination', `${f.md} (${f.qd})`]);
      const a = X.portVu(N, d, ps), b = X.portVu(N, d, pd);
      e.decide.push({ t: `${d.id} retient que ${f.ms} est derrière ${a}. Puis il cherche ${f.md} dans le VLAN ${v} : elle est derrière ${b}.${b !== sh(pd) ? ` ${b} est un agrégat (EtherChannel) : la trame prend un de ses câbles, ici ${sh(pd)}.` : ''}`, table: tMac(N, d, v, f.md, b, f.ms, a) });
      e.decide.push({ t: o.mode !== 'trunk' ? tag != null ? `${sh(pd)} porte aussi le VLAN voix ${tag} : la trame sort avec son étiquette.` : `${sh(pd)} est un port access du VLAN ${v} : la trame sort sans étiquette.` : tag != null ? `${sh(pd)} est un trunk qui transporte le VLAN ${v} : la trame sort avec son étiquette.` : `${sh(pd)} est un trunk et le VLAN ${v} est son VLAN natif : la trame sort sans étiquette.`, table: null });
    } else if (d.kind === 'ap') {
      const w = d.ssids[+((sansFil(ps) ? ps : pd).slice(2))] || {}; e.titre = `${d.id} fait le pont`; e.lit.push(['Arrive par', sansFil(ps) ? `le Wi-Fi « ${w.nom} »` : 'le câble'], ['MAC destination', `${f.md} (${f.qd})`]);
      e.decide.push({ t: `Le Wi-Fi « ${w.nom} » ${v != null ? `est lié au VLAN ${v}` : 'n\'a pas de VLAN'} : ${d.id} fait passer la trame ${sansFil(pd) ? sansFil(ps) ? 'entre ses postes' : 'du câble vers le Wi-Fi' : 'du Wi-Fi vers le câble'}.`, table: null });
    } else { e.titre = `${d.id} laisse passer`; e.lit.push(['Arrive par', portNom(d, ps)]); e.decide.push({ t: `Le téléphone contient un petit switch : la trame du PC le traverse sans changer.`, table: null }); }
    if (f.tag !== tag) e.change.push(['Étiquette 802.1Q', f.tag == null ? 'aucune' : `VLAN ${f.tag}`, tag == null ? 'aucune' : `VLAN ${tag}`]);
    E.push(e); return g;
  }

  trajet(r.notes, false); if (r.aller && r.at !== de) trajet(r.bnotes, true);
  const der = E[E.length - 1]; if (der && !der.fin) der.fin = r.ok ? 'ok' : 'ko';
  return { ok: r.ok, r, de, vers: r.aller || r.why === 'svc' ? r.at : null, dst: typeof dst === 'number' ? dst : S.ip2n(dst), proto: o.proto || 'icmp', dport: o.dport || 0, etapes: E, pourquoi: r.ok ? '' : pourquoi(N, r, de, typeof dst === 'number' ? dst : S.ip2n(dst)) };
}
const prive = a => [['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16]].some(([n, l]) => S.netOf(a, S.pmask(l)) === S.ip2n(n));

return { suit, arp, pourquoi, wifi };
})();
if (typeof module !== 'undefined') module.exports = InspecteurIOS;
