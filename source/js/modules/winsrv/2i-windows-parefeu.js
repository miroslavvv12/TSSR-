/* =====================================================================
   Le pare-feu de Windows, sur SRV-DC1 et sur le poste : profils, règles entrantes, ports qui écoutent.
   La souris (5g-) et PowerShell (3i-) passent par les mêmes fonctions.
     A.m[machine].pf  { p: réglages des profils, o: règles d'origine changées ({} de différences, ou 0 si supprimée), r: règles ajoutées, k: compteur }
     A.m[machine].app { nom court : port } applications posées par un labo ; A.m[machine].rdp = 1 : Bureau à distance autorisé
   Noms des règles : lus dans les fichiers français de Windows 11 le 28/12/2026. Ceux de Kerberos, DNS, RPC et WSUS sont traduits.
   Ordre des règles : learn.microsoft.com, « Windows Firewall rules », lue le 28/12/2026. Une règle qui bloque l'emporte ; sinon une règle qui autorise ; sinon l'action par défaut.
   Le trafic sortant est toujours permis : ses règles ne sont pas simulées. Une machine qui s'appelle elle-même ne passe pas par le pare-feu.
   ===================================================================== */
const WsPf = (() => {
const { lc } = WsPS, N = WsNet, B = WsFs, R = WsDr, X = WsEx, E = N.E, V = N.vrai;
const M = A => B.M(N.surPoste(A) ? N.poste(A) : V(A)), PROFILS = ['Domain', 'Private', 'Public'], NOMP = { Domain: 'Domaine', Private: 'Privé', Public: 'Public', Any: 'Tout' };

/* ---------- Règles d'origine ---------- */
const FPS = 'Partage de fichiers et d’imprimantes', RDP = 'Bureau à distance', WRM = 'Gestion à distance de Windows', ADD = 'Active Directory Domain Services', DC = 'Contrôleur de domaine Active Directory';
const regle = (id, n, g, pr, lp, o) => Object.assign({ id, n, g, pr, lp: [].concat(lp).map(String), ra: ['Any'], pf: ['Any'], a: 'Allow', on: 1, desc: '', o: 1 }, o);
const COMMUNES = srv => [
  regle('FPS-SMB-In-TCP', FPS + ' (SMB-Entrée)', FPS, 'TCP', 445, { on: srv, desc: 'Règle de trafic entrant pour le partage de fichiers et d’imprimantes. [TCP 445]' }),
  regle('FPS-ICMP4-ERQ-In', FPS + ' (Demande d’écho - Trafic entrant ICMPv4)', FPS, 'ICMPv4', [], { on: srv, desc: 'Les messages Demande d’écho sont envoyés en tant que demandes Ping à d’autres nœuds.' }),
  regle('RemoteDesktop-UserMode-In-TCP', RDP + ' - Mode utilisateur (TCP entrant)', RDP, 'TCP', 3389, { on: 0, desc: 'Règle de trafic entrant pour que le service Bureau à distance autorise le trafic RDP. [TCP 3389]' }),
  regle('RemoteDesktop-UserMode-In-UDP', RDP + ' - Mode utilisateur (UDP entrant)', RDP, 'UDP', 3389, { on: 0, desc: 'Règle de trafic entrant pour que le service Bureau à distance autorise le trafic RDP. [UDP 3389]' }),
  regle('WINRM-HTTP-In-TCP', WRM + ' (HTTP-Entrée)', WRM, 'TCP', 5985, { on: srv, pf: ['Domain', 'Private'], desc: 'Règle de trafic entrant pour la gestion à distance de Windows. [TCP 5985]' })];
const DUDC = () => [
  regle('ADDS-LDAP-TCP-In', DC + ' - LDAP (TCP-entrant)', ADD, 'TCP', 389), regle('ADDS-LDAPSEC-TCP-In', DC + ' - LDAP sécurisé (TCP-entrant)', ADD, 'TCP', 636), regle('ADDS-LDAPGC-TCP-In', DC + ' - LDAP pour le catalogue global (TCP-entrant)', ADD, 'TCP', 3268), regle('ADDS-ICMP4-In', DC + ' - Demande d\'écho (ICMPv4-entrant)', ADD, 'ICMPv4', []), regle('ADDS-RPCEPMAP-TCP-In', DC + ' (RPC-EPMAP)', ADD, 'TCP', 135),
  regle('ADDS-Kerberos-TCP-In', 'Centre de distribution de clés Kerberos (TCP-entrant)', 'Centre de distribution de clés Kerberos', 'TCP', 88), regle('DNSSrv-DNS-TCP-In', 'DNS (TCP, entrant)', 'Service DNS', 'TCP', 53), regle('DNSSrv-DNS-UDP-In', 'DNS (UDP, entrant)', 'Service DNS', 'UDP', 53)];
const origine = A => N.surPoste(A) ? COMMUNES(0) : [...COMMUNES(1), ...DUDC(), ...((V(A).maj || {}).on ? [regle('IIS-WebServerRole-HTTP-In-TCP', 'Services World Wide Web (trafic HTTP entrant)', 'Services World Wide Web (HTTP)', 'TCP', 80), regle('WSUS-In-TCP', 'Windows Server Update Services (trafic entrant)', 'Windows Server Update Services', 'TCP', [8530, 8531])] : [])];
const lu = A => M(A).pf || {}, etat = A => { const m = M(A); return m.pf || (m.pf = {}); };
const regles = A => { const f = lu(A), o = f.o || {}; return [...origine(A).filter(r => o[r.id] !== 0).map(r => o[r.id] ? Object.assign(r, o[r.id]) : r), ...(f.r || [])]; };
const trouve = (A, id) => regles(A).find(r => lc(r.id) === lc(id)) || null;

/* ---------- Profils ---------- */
const profil = (A, p) => Object.assign({ on: 1, in: 'NotConfigured', out: 'NotConfigured', tout: 0 }, (lu(A).p || {})[p]);
/* le profil en service : Domaine si la machine joint un contrôleur de domaine, sinon Public */
const actif = A => { if (!N.surPoste(A)) return 'Domain'; const c = N.net(A).cli, t = c.dom && c.ip && N.touche(N.poste(A), N.net(A).srv.ip); return t && t.k === 'srv' ? 'Domain' : 'Public'; };
const admin = A => { if (!R.admin(A)) throw E('Accès refusé', 'Régler le pare-feu demande un administrateur de cette machine, dans une console ouverte en tant qu\'administrateur.', 5); };

/* ---------- Adresses et ports ---------- */
const n = N.n, MOTS = { any: 'Any', localsubnet: 'LocalSubnet', localsubnet4: 'LocalSubnet4' };
/* rend l'adresse comme Windows la garde, ou lève une erreur */
function adresse(x) { x = String(x).trim(); const k = MOTS[lc(x)]; if (k) return k; const non = () => E('L’adresse n’est pas valide', `« ${x} » : écris une adresse (192.168.10.20), un réseau (192.168.10.0/24), une plage (192.168.10.20-192.168.10.30), LocalSubnet ou Any. Un nom d'ordinateur n'est pas accepté.`, 87);
  const p = x.split('-'); if (p.length === 2) { if (n(p[0]) == null || n(p[1]) == null || n(p[0]) > n(p[1])) throw non(); return `${N.s(n(p[0]))}-${N.s(n(p[1]))}`; } const [ip, m] = x.split('/'); if (n(ip) == null) throw non(); if (m == null) return N.s(n(ip)); const px = /^\d+$/.test(m) ? +m : N.pxDe(m); if (px == null || px < 1 || px > 32) throw non(); return px === 32 ? N.s(n(ip)) : `${N.reseau(ip, px)}/${N.masque(px)}`; }
const dedans = (ip, a, A) => { if (a === 'Any') return true; if (/^LocalSubnet/.test(a)) { const m = N.moi(A); return N.meme(ip, m.ip, m.px); } if (a.includes('-')) { const [x, y] = a.split('-'); return n(ip) >= n(x) && n(ip) <= n(y); } const [r, m] = a.split('/'); return m ? N.meme(ip, r, N.pxDe(m)) : n(ip) === n(r); };
const port = x => { x = String(x).trim(); if (/^any$/i.test(x)) return 'Any'; const m = /^(\d+)(?:-(\d+))?$/.exec(x); if (!m || +m[1] < 1 || +(m[2] || m[1]) > 65535 || m[2] && +m[1] > +m[2]) throw E('Le port n’est pas valide', `« ${x} » : un nombre de 1 à 65535, une plage (8080-8090), ou Any.`, 87); return x; };
const bonPort = (p, L) => !L.length || L.some(x => { if (x === 'Any') return true; const [a, b] = x.split('-'); return p >= +a && p <= +(b || a); });

/* ---------- La décision ---------- */
/* A : la machine visée. o : { pr, port, src }. Rend { ok, w: 'off' (éteint), 'regle', 'defaut' ou 'tout', r: la règle } */
function decide(A, o, P = actif(A)) { const p = profil(A, P); if (!p.on) return { ok: true, w: 'off' }; if (p.tout) return { ok: false, w: 'tout' };
  const L = regles(A).filter(r => r.on && (r.pf.includes('Any') || r.pf.includes(P)) && (r.pr === 'Any' || r.pr === o.pr) && (o.pr === 'ICMPv4' || r.pr === 'Any' || bonPort(o.port, r.lp)) && r.ra.some(a => dedans(o.src, a, A)));
  const b = L.find(r => r.a === 'Block') || L.find(r => r.a === 'Allow'); return b ? { ok: b.a === 'Allow', w: 'regle', r: b } : { ok: p.in === 'Allow', w: 'defaut' }; }

/* ---------- Ce qui écoute ---------- */
const APP = X.APP, marche = (A, k) => { const s = X.services; return s.existe(A, k) && !!s.lu(A, k).r; };
/* [port, service, processus, PID] */
function ecoute(A) { const cli = N.surPoste(A), m = M(A), L = [[135, '', 'svchost', 912], [445, 'LanmanServer', 'System', 4]]; if (!cli) L.push([53, 'DNS', 'dns', 2184], [88, '', 'lsass', 704], [389, '', 'lsass', 704], [636, '', 'lsass', 704], [3268, '', 'lsass', 704], [5985, 'WinRM', 'System', 4], ...WsMaj.ports(A).map(p => [p, '', 'System', 4])); if (m.rdp) L.push([3389, 'TermService', 'svchost', 1180]);
  for (const [k, p] of Object.entries(m.app || {})) L.push([p, k, k, APP[k][3]]); return L.filter(x => !x[1] || marche(A, x[1])).sort((a, b) => a[0] - b[0]); }
const ouvert = (A, p) => ecoute(A).some(x => x[0] === p);
/* une connexion de la machine A vers une adresse. Rend { ok, w: 'chemin', 'service' ou 'filtre', d: la décision } */
const TCP = { box: [53, 80, 443], pub: [80, 443] };
function tcp(A, ip, p) { if (V(A).pont && N.moi(A).ip !== ip && !/^127\./.test(ip)) return N.pont.tcp(A, ip, p); const x = N.touche(A, ip); if (!x) return { ok: false, w: 'chemin' }; if (x.k === 'soi') return { ok: ouvert(A, p), w: 'service' }; if (x.k === 'srv' || x.k === 'cli') { const Z = x.k === 'srv' ? V(A) : N.poste(A); return vers(Z, N.moi(A).ip, p); } const L = x.k === 'hot' ? x.h.tcp || [] : TCP[x.k] || []; return { ok: L.includes(p), w: 'service' }; }
/* la même chose, vue de la machine visée : une adresse quelconque frappe à son port */
function vers(Z, src, p) { const d = decide(Z, { pr: 'TCP', port: p, src }); return !d.ok ? { ok: false, w: 'filtre', d } : { ok: ouvert(Z, p), w: 'service', d }; }
/* ce que le reste du simulateur demande : la machine A atteint-elle ce port du serveur, ou du poste ? */
N.passe = (A, cible, pr, p) => { const Z = cible === 'srv' ? V(A) : N.poste(A); return (cible === 'srv') !== N.surPoste(A) || decide(Z, { pr, port: p, src: N.moi(A).ip || '0.0.0.0' }).ok; };

/* ---------- Changer ---------- */
const ACT = { allow: 'Allow', block: 'Block', notconfigured: 'NotConfigured' };
/* pose les champs donnés, après contrôle. x : { n, desc, a, on, pf, pr, lp, ra } */
function propre(x, r) { const y = {}; if (x.n != null) { y.n = String(x.n).trim(); if (!y.n) throw E('Le nom de la règle est vide', 'Donne un nom qui dit à quoi elle sert.', 87); } if (x.desc != null) y.desc = String(x.desc); if (x.a != null) { y.a = ACT[lc(x.a)]; if (!/^(Allow|Block)$/.test(y.a || '')) throw E('Paramètre incorrect', 'L\'action est Allow (autoriser) ou Block (bloquer).', 87); } if (x.on != null) y.on = x.on ? 1 : 0; if (x.pf != null) { const L = [].concat(x.pf).flatMap(p => String(p).split(/\s*,\s*/)).map(p => ['Any', ...PROFILS].find(q => lc(q) === lc(p))); if (!L.length || L.some(p => !p)) throw E('Paramètre incorrect', 'Les profils : Domain, Private, Public ou Any.', 87); y.pf = L.includes('Any') || PROFILS.every(p => L.includes(p)) ? ['Any'] : PROFILS.filter(p => L.includes(p)); }
  if (x.pr != null) { const p = lc(x.pr); y.pr = { tcp: 'TCP', 6: 'TCP', udp: 'UDP', 17: 'UDP', icmpv4: 'ICMPv4', 1: 'ICMPv4', any: 'Any' }[p]; if (!y.pr) throw E('Le protocole n’est pas valide', 'Ici : TCP, UDP, ICMPv4 ou Any.', 87); } if (x.lp != null) { y.lp = [].concat(x.lp).flatMap(p => String(p).split(/\s*,\s*/)).filter(Boolean).map(port); if (!y.lp.length || y.lp.includes('Any')) y.lp = ['Any']; }
  const pr = y.pr || r && r.pr || 'Any', lp = y.lp || r && r.lp || ['Any']; if (!/^(TCP|UDP)$/.test(pr) && lp.some(p => p !== 'Any')) throw E('Paramètre incorrect', 'Un port n\'existe qu\'en TCP ou en UDP : précise le protocole, par exemple -Protocol TCP.', 87); if (x.ra != null) { y.ra = [...new Set([].concat(x.ra).flatMap(a => String(a).split(/\s*,\s*/)).filter(Boolean).map(adresse))]; if (!y.ra.length || y.ra.includes('Any')) y.ra = ['Any']; } return y; }
function cree(A, x) { admin(A); const y = propre(Object.assign({ a: 'Allow', on: 1, pf: 'Any', pr: 'Any', lp: 'Any', ra: 'Any', desc: '' }, Object.fromEntries(Object.entries(x).filter(e => e[1] != null)))), f = etat(A), id = x.id ? String(x.id) : '{' + WsAD.guid({ i: 70001 + (f.k || 0) * 97 + (N.surPoste(A) ? 40000 : 0) }) + '}'; if (trouve(A, id)) throw E('Impossible de créer un fichier déjà existant', `Une règle porte déjà le nom interne « ${id} ».`, 183); f.k = (f.k || 0) + 1; const r = Object.assign({ id, g: '' }, y); (f.r = f.r || []).push(r); return r; }
function change(A, r, x) { admin(A); const y = propre(x, r), f = etat(A); if (r.o) { f.o = f.o || {}; f.o[r.id] = Object.assign({}, f.o[r.id], y); } else Object.assign(f.r.find(z => z.id === r.id), y); return trouve(A, r.id); }
function supprime(A, r) { admin(A); const f = etat(A); if (r.o) { f.o = f.o || {}; f.o[r.id] = 0; } else f.r = f.r.filter(z => z.id !== r.id); }
/* x : { on, in, out, tout } */
function regleP(A, p, x) { admin(A); const f = etat(A); f.p = f.p || {}; const y = {}; if (x.on != null) y.on = x.on ? 1 : 0; for (const k of ['in', 'out']) if (x[k] != null) y[k] = ACT[lc(x[k])] || 'NotConfigured'; if (x.tout != null) y.tout = x.tout ? 1 : 0; f.p[p] = Object.assign({}, f.p[p], y); }

return { PROFILS, NOMP, APP, regles, trouve, profil, actif, decide, ecoute, ouvert, tcp, vers, adresse, port, dedans, bonPort, cree, change, supprime, regleP, admin, M };
})();
