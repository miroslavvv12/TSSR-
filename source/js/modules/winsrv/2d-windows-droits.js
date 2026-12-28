/* =====================================================================
   Droits NTFS, partages SMB, accès effectif et lecteurs réseau. Même état pour PowerShell (3d-), les fenêtres (5b-) et les corrections.
   Une ligne de droits (ACE) : { q: qui, t: 'A' autorise ou 'D' refuse, m: droits (masque de Windows), f: héritage }.
   qui : numéro d'objet de l'annuaire, ou un mot : tlm, ua, sys, cp, la et lu (groupes locaux du poste), adm (compte local admin).
   Un dossier garde dans x.a : l (ses lignes à lui), p (1 : héritage coupé), o (propriétaire), g (lignes héritées figées par un déplacement).
   Les lignes héritées ne sont pas enregistrées : elles se calculent depuis le parent, donc un changement en haut descend tout seul.
   Règles : documentation Microsoft « Order of ACEs in a DACL », « How DACLs control access to an object », « ACE inheritance rules », lues le 24/12/2026.
   WsDr.F a les mêmes fonctions que WsFs, mais avec les droits de la personne (A.qui) et les chemins réseau : les commandes et l'Explorateur passent par elle.
   WsFs, sans contrôle, sert aux corrections et à la mise en place des labs.
   ===================================================================== */
const WsDr = (() => {
const { PsErr, lc } = WsPS, D = WsAD, N = WsNet, B = WsFs, { DOM } = WsAD;
/* ---------- Droits : valeurs de Windows (FileSystemRights) ---------- */
const TOUT = 0x1F01FF, SYNC = 0x100000, MODIF = 0x1301BF, LX = 0x1200A9, LEC = 0x120089, ECR = 0x100116, SUP = 0x10000, LDR = 0x20000, CDR = 0x40000, PROP = 0x80000, ENF = 0x40;
const OI = 1, CI = 2, NP = 4, IO = 8;
/* les droits avancés, dans l'ordre de la fenêtre : [valeur, nom français, sigle icacls, nom .NET] */
const AV = [[0x20, 'Parcours du dossier/exécuter le fichier', 'X', 'ExecuteFile'], [1, 'Liste du dossier/lecture de données', 'RD', 'ReadData'], [0x80, 'Attributs de lecture', 'RA', 'ReadAttributes'], [8, 'Lecture des attributs étendus', 'REA', 'ReadExtendedAttributes'], [2, 'Création de fichier/écriture de données', 'WD', 'CreateFiles'], [4, 'Création de dossier/ajout de données', 'AD', 'AppendData'], [0x100, 'Attributs d\'écriture', 'WA', 'WriteAttributes'], [0x10, 'Écriture d\'attributs étendus', 'WEA', 'WriteExtendedAttributes'], [ENF, 'Suppression de sous-dossier et fichier', 'DC', 'DeleteSubdirectoriesAndFiles'], [SUP, 'Suppression', 'DE', 'Delete'], [LDR, 'Autorisations de lecture', 'RC', 'ReadPermissions'], [CDR, 'Modifier les autorisations', 'WDAC', 'ChangePermissions'], [PROP, 'Appropriation', 'WO', 'TakeOwnership']];
/* droits simples de l'onglet Sécurité */
const SIMPLES = [['F', 'Contrôle total', TOUT], ['M', 'Modification', MODIF], ['RX', 'Lecture et exécution', LX], ['R', 'Lecture', LEC], ['W', 'Écriture', ECR]];
const PART = { F: ['Contrôle total', TOUT, 'Full'], C: ['Modification', MODIF, 'Change'], R: ['Lecture', LX, 'Read'] };
const nomM = m => { const x = SIMPLES.find(s => (s[2] | SYNC) === (m | SYNC)); return x ? x[1] : 'Spéciale'; };

/* ---------- Qui ---------- */
const V = A => A.vrai || A, surCli = A => N.surPoste(A), ERR = N.E;
const MOTS = { tlm: 'Tout le monde', ua: 'AUTORITE NT\\Utilisateurs authentifiés', sys: 'AUTORITE NT\\Système', edc: 'AUTORITE NT\\ENTERPRISE DOMAIN CONTROLLERS', cp: 'CREATEUR PROPRIETAIRE', la: 'BUILTIN\\Administrateurs', lu: 'BUILTIN\\Utilisateurs' };
const SID = { tlm: 'S-1-1-0', ua: 'S-1-5-11', sys: 'S-1-5-18', edc: 'S-1-5-9', cp: 'S-1-3-0', la: 'S-1-5-32-544', lu: 'S-1-5-32-545', adm: 'S-1-5-21-2718281828-314159265-1414213562-1001' };
function nomP(A, q) { if (q === 'adm') return N.net(A).cli.nom + '\\admin'; if (MOTS[q]) return MOTS[q]; const o = V(A).o[q]; return !o ? sidP(A, q) : o.p === 2 ? 'BUILTIN\\' + o.n : 'TSSR\\' + o.sam; }
const sidP = (A, q) => SID[q] || D.sid(V(A).o[q] || { i: +q });
const court = (A, q) => { const n = nomP(A, q); return n.split('\\').pop(); };
const ANGLAIS = { everyone: 'Tout le monde', administrators: 'Administrateurs', users: 'Utilisateurs', 'domain users': 'Utilisateurs du domaine', 'domain admins': 'Admins du domaine', 'domain computers': 'Ordinateurs du domaine', 'authenticated users': 'Utilisateurs authentifiés', system: 'Système', 'creator owner': 'CREATEUR PROPRIETAIRE' };
/* le compte désigné par un texte : nom, DOMAINE\nom, nom@domaine ou SID */
function cherche(A, t) { const v = V(A), s = lc(String(t == null ? '' : t).trim()).replace(/’/g, '\''), P = surCli(A), sid = s.replace(/^\*/, ''); if (!s) return null;
  if (/^s-1-/.test(sid)) { for (const k in SID) if (lc(SID[k]) === sid && (P || !/^(la|lu|adm)$/.test(k))) return k; const o = D.all(v).find(x => x.sam && lc(D.sid(x)) === sid); return o ? o.i : null; }
  const m = /^([^\\]*)\\(.+)$/.exec(s), dom = m ? m[1] : '', n = m ? m[2] : s;
  if ((!dom || dom === 'autorite nt') && /^(syst[eè]me|utilisateurs authentifi[eé]s)$/.test(n)) return n[0] === 's' ? 'sys' : 'ua'; if (!dom && n === 'tout le monde') return 'tlm'; if (!dom && n === 'createur proprietaire') return 'cp';
  if (P && (!dom || dom === 'builtin' || dom === '.' || dom === lc(N.net(A).cli.nom))) { if (n === 'administrateurs') return 'la'; if (n === 'utilisateurs') return 'lu'; if (n === 'admin' && dom !== 'builtin') return 'adm'; if (dom) return null; }
  if (dom && !/^(tssr|tssr\.lan|builtin|srv-dc1)$/.test(dom)) return null;
  const o = /@/.test(n) ? D.all(v).find(x => x.upn && lc(x.upn) === n) || D.bySam(v, n.replace(/@tssr\.lan$/, '')) : D.all(v).find(x => x.sam && lc(x.sam).replace(/’/g, '\'') === n); if (!o || dom === 'builtin' && o.p !== 2 || P && o.p === 2) return null; return o.i; }
const aideNom = t => { const n = lc(String(t).split('\\').pop()); return ANGLAIS[n] ? `Ce Windows est en français : « ${t} » s'y appelle « ${ANGLAIS[n]} ».` : 'Aucun compte ni groupe ne porte ce nom. Écris-le comme TSSR\\nom, ou vérifie-le avec Get-ADGroup et Get-ADUser.'; };
/* Le jeton : la personne et tous ses groupes, directs ou par un autre groupe. Un groupe de distribution ne donne aucun droit. */
function groupes(A, i) { const v = V(A), o = v.o[i]; if (!o) return []; const R = new Map(), go = x => D.direct(v, x).forEach(g => { if (!R.has(g.i) && g.cat === 'Security') { R.set(g.i, 1); go(g); } }); go(o); return [i, ...R.keys()]; }
const jeton = L => new Set([...L, 'tlm', 'ua']);
/* les groupes intégrés du contrôleur de domaine n'existent pas sur le poste, qui a les siens */
const jetonCli = (A, L) => jeton([...L.filter(i => !((V(A).o[i] || {}).p === 2)), ...(L.includes(512) ? ['la'] : []), ...(L.includes(513) ? ['lu'] : [])]);
const qui = A => A.qui || (surCli(A) ? 'adm' : 500);
/* la personne connectée sur le poste garde les groupes reçus à l'ouverture de sa session */
const ses = A => { const j = N.net(A).cli.jet; return j && V(A).o[j.i] ? j : null; };
const session = A => { const j = ses(A); return j ? Object.create(V(A), { ici: { value: 'CLI' }, vrai: { value: V(A) }, qui: { value: j.i }, n: { get: () => V(A).n, set: x => { V(A).n = x; } } }) : null; };
const mien = A => { const q = qui(A); if (q === 'adm') return ['adm']; const j = ses(A); return surCli(A) && j && j.i === q ? j.g : groupes(A, q); };
const local = A => { const q = qui(A); if (q === 'sys') return jeton(['sys', surCli(A) ? 'la' : 544]); return !surCli(A) ? jeton(groupes(A, q)) : q === 'adm' ? jeton(['adm', 'la', 'lu']) : jetonCli(A, mien(A)); };
const admin = A => { const J = local(A); return J.has(544) || J.has('la'); };

/* ---------- Listes de droits ---------- */
const L = (q, m, f = OI | CI, t = 'A') => ({ q, t, m, f });
const BASE = {
  srv: { 'c:\\': [L('sys', TOUT), L(544, TOUT), L(545, LX), L(545, 4, CI), L(545, 2, CI | IO), L('cp', TOUT, OI | CI | IO)], 'e:\\': [L('sys', TOUT), L(544, TOUT), L(545, LX), L('cp', TOUT, OI | CI | IO)], 'c:\\users': [L('sys', TOUT), L(544, TOUT), L(545, LX)], 'c:\\users\\administrateur': [L('sys', TOUT), L(544, TOUT), L(500, TOUT)], 'c:\\windows': [L('sys', TOUT), L(544, MODIF), L(545, LX)], 'c:\\program files': [L('sys', TOUT), L(544, MODIF), L(545, LX)], 'c:\\windows\\sysvol\\sysvol': [L('ua', LX), L('sys', TOUT), L(544, TOUT)] },
  cli: { 'c:\\': [L('la', TOUT), L('sys', TOUT), L('lu', LX), L('ua', MODIF, OI | CI | IO), L('ua', 4, 0)], 'c:\\users': [L('sys', TOUT), L('la', TOUT), L('lu', LX)], 'c:\\users\\admin': [L('sys', TOUT), L('la', TOUT), L('adm', TOUT)], 'c:\\windows': [L('sys', TOUT), L('la', MODIF), L('lu', LX)], 'c:\\program files': [L('sys', TOUT), L('la', MODIF), L('lu', LX)] } };
const fiche = (A, x) => x.a || (b => b ? { p: 1, l: b, o: 'sys' } : {})(BASE[surCli(A) ? 'cli' : 'srv'][lc(x.n)]);
const maitre = (A, x) => { const o = fiche(A, x).o; return o == null ? surCli(A) ? 'la' : 544 : o; };
/* pour modifier : la liste de départ d'un dossier du système devient la sienne */
const ouvreA = (A, x) => x.a || (x.a = JSON.parse(JSON.stringify(fiche(A, x))));
const tri = L => [...L.filter(e => e.t === 'D'), ...L.filter(e => e.t !== 'D')];
/* ce qu'un enfant reçoit des lignes de son dossier */
function donneA(E, x, o) { const R = []; for (const e of E) { const fic = !x.d; if (fic ? !(e.f & OI) : !(e.f & (OI | CI))) continue; const suite = fic || e.f & NP ? 0 : e.f & (OI | CI), ici = fic || e.f & CI;
    if (!ici) { if (suite) R.push({ q: e.q, t: e.t, m: e.m, f: suite | IO, i: 1 }); continue; }
    if (e.q === 'cp') { R.push({ q: o, t: e.t, m: e.m, f: 0, i: 1 }); if (suite) R.push({ q: 'cp', t: e.t, m: e.m, f: suite | IO, i: 1 }); } else R.push({ q: e.q, t: e.t, m: e.m, f: suite, i: 1 }); } return R; }
function heritees(A, x) { const a = fiche(A, x); if (a.p || x.n.length <= 3) return []; if (a.g) return a.g; const h = B.trouve(A, B.parent(x.n)); return h ? donneA(liste(A, h), x, maitre(A, x)) : []; }
function liste(A, x) { return [...tri(fiche(A, x).l || []), ...heritees(A, x)]; }
/* d'où vient une ligne héritée : le premier dossier au-dessus qui la porte lui-même */
function origine(A, x, e) { if (fiche(A, x).g) return ''; for (let p = x; p.n.length > 3 && !fiche(A, p).p;) { p = B.trouve(A, B.parent(p.n)); if (!p) return ''; if ((fiche(A, p).l || []).some(y => y.t === e.t && y.m === e.m && (y.q === e.q || y.q === 'cp'))) return p.n; } return ''; }

/* ---------- Décision ---------- */
/* lit les lignes dans l'ordre jusqu'à ce que chaque droit demandé soit accordé, ou l'un d'eux refusé. e : la ligne qui décide (null : aucune ne donne ce droit) */
function decide(E, J, veut) { let r = veut, der = null; for (const e of E) { if (e.f & IO || !J.has(e.q)) continue; if (e.t === 'D') { if (e.m & r) return { ok: 0, e, reste: e.m & r }; } else if (e.m & r) { r &= ~e.m; der = e; if (!r) return { ok: 1, e: der }; } } return { ok: 0, e: null, reste: r }; }
function masque(E, J) { let oui = 0, non = 0; for (const e of E) { if (e.f & IO || !J.has(e.q)) continue; if (e.t === 'D') non |= e.m & ~oui; else oui |= e.m & ~non; } return oui; }
/* un propriétaire peut toujours lire et changer les autorisations */
const ntfs = (A, x, J) => masque(liste(A, x), J) | (J.has(maitre(A, x)) ? LDR | CDR : 0);
const parPart = (s, J) => masque(s.a.map(e => ({ q: e.q, t: e.t, m: PART[e.r][1], f: 0 })), J);
/* suppression : le droit sur l'objet, ou « suppression de sous-dossier et fichier » sur le dossier qui le contient */
function peutM(A, x, J, veut, part) { if (part != null && (part & veut) !== veut) return false; let m = ntfs(A, x, J); if (veut & SUP && !(m & SUP) && x.n.length > 3) { const h = B.trouve(A, B.parent(x.n)); if (h && ntfs(A, h, J) & ENF) m |= SUP; } return (m & veut) === veut; }

/* ---------- Partages ---------- */
const SV = 'C:\\Windows\\SYSVOL\\sysvol';
function parts(A) { const m = B.M(A); if (!m.sh) { const P = surCli(A), ad = P ? 'la' : 544; m.sh = {}; const s = (n, c, d, a, sp) => { m.sh[lc(n)] = { n, c, d, a, sp }; }; s('ADMIN$', 'C:\\Windows', 'Administration à distance', [{ q: ad, t: 'A', r: 'F' }], 1); s('C$', 'C:\\', 'Partage par défaut', [{ q: ad, t: 'A', r: 'F' }], 1); s('IPC$', '', 'IPC distant', [{ q: ad, t: 'A', r: 'F' }, { q: 'ua', t: 'A', r: 'R' }], 1); if (!P) { for (const d of ['\\' + DOM + '\\Policies', '\\' + DOM + '\\scripts']) B.dossier(A, SV + d); s('NETLOGON', SV + '\\' + DOM + '\\scripts', 'Partage de serveur d\'accès', [{ q: 'tlm', t: 'A', r: 'R' }, { q: 544, t: 'A', r: 'F' }]); s('SYSVOL', SV, 'Partage de serveur d\'accès', [{ q: 'tlm', t: 'A', r: 'R' }, { q: 544, t: 'A', r: 'F' }, { q: 'ua', t: 'A', r: 'F' }]); } } return m.sh; }
const part = (A, n) => parts(A)[lc(String(n).trim())] || null;
const estPart = (A, p) => Object.values(parts(A)).filter(s => lc(s.c) === lc(p) && !s.sp);
const admReq = A => { if (!admin(A)) throw ERR('Accès refusé', 'Gérer les partages demande un compte administrateur de cette machine.', 5); };
const partage = {
  cree(A, { n, c, d = '', a, abe = 0, cach = 'Manual', lim = 0 }) { admReq(A); n = String(n || '').trim(); if (!n) throw ERR('Paramètre incorrect', 'Donne un nom au partage.', 87); if (/["\\/\[\]:|<>+=;,*?]/.test(n) || n.length > 80) throw ERR('Paramètre incorrect', 'Un nom de partage fait 80 caractères au plus, sans " \\ / [ ] : | < > + = ; , * ?', 87); if (part(A, n)) throw ERR('Ce nom de partage existe déjà', `« ${n} » est déjà partagé : ${part(A, n).c || 'partage du système'}.`, 2118);
    const x = B.trouve(A, String(c || '').replace(/(.)\\$/, (z, k) => k === ':' ? z : k)); if (!x || !x.d) throw ERR('Le périphérique ou le répertoire n\'existe pas', 'Crée d\'abord le dossier, et donne son chemin complet, par exemple C:\\Partages\\Compta.', 2116); return parts(A)[lc(n)] = { n, c: x.n, d, a: a && a.length ? a : [{ q: 'tlm', t: 'A', r: 'R' }], abe: abe ? 1 : 0, cach, lim }; },
  retire(A, s) { admReq(A); if (s.sp && s.n === 'IPC$') throw ERR('Accès refusé', 'IPC$ sert aux communications entre machines : Windows ne permet pas de l\'arrêter.', 5); if (/^(sysvol|netlogon)$/i.test(s.n)) throw ERR('Accès refusé', 'Sans SYSVOL et NETLOGON, les postes ne reçoivent plus les stratégies de groupe : le simulateur les protège.', 5); delete parts(A)[lc(s.n)]; },
  accorde(A, s, q, r) { admReq(A); s.a = s.a.filter(e => !(e.q === q && e.t === 'A')); s.a.push({ q, t: 'A', r }); }, revoque(A, s, q) { admReq(A); const n = s.a.length; s.a = s.a.filter(e => !(e.q === q && e.t === 'A')); return n > s.a.length; },
  bloque(A, s, q) { admReq(A); if (!s.a.some(e => e.q === q && e.t === 'D')) s.a.unshift({ q, t: 'D', r: 'F' }); }, debloque(A, s, q) { admReq(A); s.a = s.a.filter(e => !(e.q === q && e.t === 'D')); } };

/* ---------- Chemins réseau et lecteurs ---------- */
const lecs = A => { const m = B.M(A), k = String(qui(A)); m.lec = m.lec || {}; return m.lec[k] = m.lec[k] || {}; };
const lecteurs = A => { const m = B.M(A), k = String(qui(A)); return m.lec && m.lec[k] || {}; };
const coupeU = p => { const m = /^\\\\([^\\]+)(?:\\([^\\]+))?(?:\\(.*))?$/.exec(p); return m ? { h: m[1], s: m[2] || '', r: m[3] || '' } : null; };
/* la machine visée par un nom : le serveur seulement. Un poste Windows 11 n'accepte pas les connexions entrantes par défaut. */
function hote(A, h) { const v = V(A); if (surCli(A) && lc(h) === DOM) h = 'srv-dc1.' + DOM; const nom = lc(h).split('.')[0], r = !surCli(A) && (nom === 'srv-dc1' || lc(h) === DOM || nom === 'localhost') ? { ip: N.net(A).srv.ip } : N.adresse(A, h); if (!r) return { w: 53, aide: `Le nom « ${h} » ne se résout pas : vérifie-le, puis regarde le DNS du poste.` }; if (!surCli(A) && (r.ip === N.net(A).srv.ip || /^127\./.test(r.ip))) return { V: v }; const t = N.touche(A, r.ip); if (!t) return { w: 53, aide: `${r.ip} ne répond pas : regarde l'adresse du poste avec ipconfig.` }; if (t.k !== 'srv') return { w: 53, aide: 'Cette machine ne partage pas de dossier : le pare-feu d\'un poste Windows bloque les connexions entrantes par défaut.' }; if (!N.passe(A, 'srv', 'TCP', 445) || !N.service(A, 'LanmanServer')) return { w: 53, aide: N.service(A, 'LanmanServer') ? 'SRV-DC1 est là, mais son pare-feu bloque le port 445, celui des dossiers partagés.' : 'SRV-DC1 est là, mais son service Serveur est arrêté : il ne partage plus rien.' }; return { V: v }; }
/* identité présentée au serveur : celle de la session, ou celle donnée à net use /user */
function identite(A) { const q = qui(A), c = (B.M(A).cr || {})[String(q)]; if (c && V(A).o[c.i]) return c.g; return q === 'adm' ? null : q === 'sys' ? groupes(A, surCli(A) ? N.net(A).cli.cpt : 600) : mien(A); }
/* où mène un chemin : { A: machine, p: chemin sur son disque, s: partage, pre: début affiché, rac: dossier partagé, J: jeton, part: droits du partage } ou { w: code d'erreur, aide } */
function lieu(A, p) { let pre = '', u = p; if (/^[a-z]:/i.test(p)) { const l = lecteurs(A)[p[0].toUpperCase()]; if (!l) return { A, p, J: local(A) }; u = l.u + p.slice(2); pre = p[0].toUpperCase() + ':'; }
  const c = coupeU(u.replace(/\\$/, '')); if (!c) return { w: 3 }; const h = hote(A, c.h); if (h.w) return h; if (!c.s) return { w: 3, rac: 1 }; const s = part(h.V, c.s); 
  const id = identite(A); if (!id) return { w: 1326, aide: `Le compte local ${nomP(A, 'adm')} n'existe pas dans le domaine : le serveur ne le connaît pas. Ouvre la session d'une personne du domaine, ou connecte-toi avec net use … /user:TSSR\\nom.` };
  if (!s || !s.c) return { w: 67, aide: `Le serveur ne connaît pas de partage « ${c.s} ». La liste : Get-SmbShare sur le serveur.` };
  const J = jeton(id), pt = parPart(s, J), base = pre || `\\\\${c.h}\\${c.s}`; if (!pt) return { w: 5, s, aide: 'Les autorisations du partage ne laissent pas entrer ce compte.' };
  return { A: h.V, p: c.r ? s.c.replace(/\\$/, '') + '\\' + c.r : s.c, J, s, part: pt, pre: base, rac: s.c }; }
/* chemin tel que la personne le voit. dec : le lecteur pointe sur un sous-dossier du partage */
const versVu = (Z, n) => { if (!Z.s) return n; const r = n.slice(Z.rac.replace(/\\$/, '').length); if (/^[a-z]:$/i.test(Z.pre)) { const k = Z.dec || 0; return Z.pre + (r.slice(k) || '\\'); } return Z.pre + r; };
function ici(A, p) { const Z = lieu(A, p); if (Z.s && !Z.w && /^[a-z]:$/i.test(Z.pre || '')) { const c = coupeU(lecteurs(A)[Z.pre[0]].u); Z.dec = c.r ? c.r.length + 1 : 0; } return Z; }
const vue = (Z, x) => !Z.s || !x ? x : new Proxy(x, { get: (t, k) => k === 'n' ? versVu(Z, t.n) : t[k], set: (t, k, v) => { t[k] = v; return true; } });
const peut = (Z, x, veut) => peutM(Z.A, x, Z.J, veut, Z.part);

/* ---------- Fichiers et dossiers, avec les droits ---------- */
const AIDE = 'Ce compte n\'a pas le droit nécessaire. Regarde les autorisations NTFS du dossier et, par le réseau, celles du partage.';
const refus = (p, x, aide) => Object.assign(new PsErr(`L'accès au chemin d'accès '${p}' est refusé.`, aide || AIDE, Object.assign({ cat: 'PermissionDenied', id: 'UnauthorizedAccess', r: 'UnauthorizedAccessException', t: p }, x)), { w32: 5 });
/* visible : on a le droit de le lire, ou de lister le dossier qui le contient */
const visible = (Z, x) => { if (peut(Z, x, 0x80)) return true; if (Z.s && lc(x.n) === lc(Z.rac)) return true; const h = x.n.length > 3 && B.trouve(Z.A, B.parent(x.n)); return !!h && peut(Z, h, 1); };
const montre = (Z, x) => !(Z.s && Z.s.abe) || peut(Z, x, 1 | 0x80);
/* le poste note ce que chaque personne a réussi à ouvrir, ou non : { 'pgirard \\compta\\2026': 1 ou 0 }. Sert aux corrections, jamais aux calculs */
function vu(A, d, Z) { if (!surCli(A) || typeof qui(A) !== 'number' || !Z.s) return; const l = /^[a-z]:/i.test(d) && lecteurs(A)[d[0].toUpperCase()], c = coupeU((l ? l.u + d.slice(2) : d).replace(/\\$/, '')), x = !Z.w && B.trouve(Z.A, Z.p); if (!Z.w && !x) return; const P = N.net(A).cli, k = `${lc(V(A).o[qui(A)].sam)} \\${lc(c.s)}${c.r ? '\\' + lc(c.r) : ''}`; (P.vus = P.vus || {})[k] = Z.w ? 0 : +!!peut(Z, x, x.d ? 1 : 0x89); }
const vuPar = (A, sam, u) => (N.net(A).cli.vus || {})[`${lc(sam)} \\${lc(u)}`];
const F = Object.assign({}, B, {
  trouve(A, p) { const Z = ici(A, p); if (Z.w) return null; const x = B.trouve(Z.A, Z.p); return x && visible(Z, x) ? vue(Z, x) : null; },
  est: (A, p) => !!F.trouve(A, p),
  /* pourquoi un chemin n'est pas trouvé : une erreur prête à afficher, ou null s'il n'existe simplement pas */
  refus(A, p, x) { const Z = ici(A, p); if (Z.w === 5) { vu(A, p, Z); return refus(p, x, Z.aide); } if (Z.w) return Z.aide ? Object.assign(new PsErr(Z.w === 1326 ? 'Le nom d\'utilisateur ou le mot de passe est incorrect.' : `Impossible de trouver le chemin d'accès « ${p} », car il n'existe pas.`, Z.aide, { cat: Z.w === 1326 ? 'NotSpecified' : 'ObjectNotFound', id: Z.w === 1326 ? 'ItemExistsIOError' : 'PathNotFound', r: Z.w === 1326 ? 'IOException' : 'ItemNotFoundException', t: p }), { w32: Z.w }) : null; const y = B.trouve(Z.A, Z.p); return y && !visible(Z, y) ? refus(p, x) : null; },
  interdit: (p, id) => refus(p, { id }),
  peut(A, p, veut) { const Z = ici(A, p); if (Z.w) return false; const x = B.trouve(Z.A, Z.p); return !!x && peut(Z, x, veut); },
  dans(A, d) { const Z = ici(A, d); vu(A, d, Z); if (Z.w) { const e = F.refus(A, d); if (e) throw e; return []; } const x = B.trouve(Z.A, Z.p); if (!x) return []; if (x.d && !peut(Z, x, 1)) throw refus(d, { id: 'DirUnauthorizedAccessError' }); return B.dans(Z.A, Z.p).filter(y => montre(Z, y)).map(y => vue(Z, y)); },
  sous(A, d) { const Z = ici(A, d); return Z.w ? [] : B.sous(Z.A, Z.p).map(y => vue(Z, y)); },
  lis(A, p, e) { const Z = ici(A, p); if (Z.w) return null; const x = B.trouve(Z.A, Z.p); if (x && !x.d) vu(A, p, Z); if (x && !x.d && !peut(Z, x, 0x89)) throw refus(p, { id: 'GetContentReaderUnauthorizedAccessError' }); return B.lis(Z.A, Z.p, e); },
  ecris(A, p, t, e, aj, x) { const Z = ici(A, p); if (Z.w) throw F.refus(A, p, x) || B.dirErr(p, x); const o = B.trouve(Z.A, Z.p), h = o || B.trouve(Z.A, B.parent(Z.p)); if (h && (o ? !o.d && !peut(Z, o, aj ? 4 : 2) : !peut(Z, h, 2))) throw refus(p, x && Object.assign({}, x, { cat: 'PermissionDenied', id: String(x.id || '').replace('DirectoryNotFound', 'UnauthorizedAccess') }));
    try { const n = B.ecris(Z.A, Z.p, t, e, aj, x); if (!o) signe(Z, n); return vue(Z, n); } catch (z) { if (Z.s && z.message) z.message = z.message.split(Z.p).join(p); throw z; } },
  dossier(A, p) { const Z = ici(A, p); if (Z.w) throw F.refus(A, p) || B.dirErr(p); const o = B.trouve(Z.A, Z.p); if (o) return vue(Z, o); const neuf = []; let q = Z.p; while (!B.trouve(Z.A, q) && B.parent(q) !== q) { neuf.push(q); q = B.parent(q); } const h = B.trouve(Z.A, q); if (h && !peut(Z, h, 4)) throw refus(p, { id: 'CreateDirectoryUnauthorizedAccessError' }); const r = B.dossier(Z.A, Z.p); for (const n of neuf) signe(Z, B.trouve(Z.A, n)); return vue(Z, r); },
  /* efface ce qui peut l'être, puis dit le premier refus */
  suppr(A, p) { const Z = ici(A, p); if (Z.w) return; const x = B.trouve(Z.A, Z.p); if (!x) return; if (Z.s && lc(x.n) === lc(Z.rac)) throw refus(p); let non = null; for (const y of [...B.sous(Z.A, x.n), x].sort((a, b) => b.n.length - a.n.length)) { if (y.d && B.sous(Z.A, y.n).length) continue; if (peut(Z, y, SUP)) delete B.F(Z.A)[lc(y.n)]; else non = non || y; } if (non) throw refus(versVu(Z, non.n)); },
  /* un fichier copié prend les droits du dossier d'arrivée ; déplacé sur le même disque, il garde les siens */
  copie(A, a, b, dep) { const S = ici(A, a), T = ici(A, b); if (S.w) throw F.refus(A, a) || B.dirErr(a); if (T.w) throw F.refus(A, b) || B.dirErr(b); const o = B.trouve(S.A, S.p), h = B.trouve(T.A, B.parent(T.p)); if (!h) throw B.dirErr(b, { cat: 'NotSpecified', id: 'System.IO.DirectoryNotFoundException' });
    const L = [o, ...(o.d ? B.sous(S.A, o.n) : [])]; if (!dep) { const n = L.find(x => !peut(S, x, x.d ? 1 : 0x89)); if (n) throw refus(versVu(S, n.n)); } else if (!peut(S, o, SUP)) throw refus(a); const z = B.trouve(T.A, T.p); if (z && !z.d ? !peut(T, z, 2) : !peut(T, h, o.d ? 4 : 2)) throw refus(b);
    const vS = B.M(S.A) === B.M(T.A), meme = dep && vS && (S.s ? T.s && S.s.n === T.s.n && S.pre === T.pre : !T.s), hP = lc(B.parent(o.n)) === lc(h.n);
    if (meme) { const g = hP || fiche(S.A, o).p ? null : heritees(S.A, o), n = B.trouve(T.A, B.copie(T.A, o.n, T.p, 1)); if (g) ouvreA(T.A, n).g = g; return versVu(T, n.n); }
    const nb = h.n.replace(/\\$/, '') + '\\' + B.base(T.p); for (const x of L) { const n = JSON.parse(JSON.stringify(x)); delete n.a; n.n = nb + x.n.slice(o.n.length); if (!dep) n.cr = WsAD.now(); B.F(T.A)[lc(n.n)] = n; signe(T, n); } if (dep) F.suppr(A, a); return versVu(T, nb); } });
/* le propriétaire d'un nouvel objet : la personne, ou le groupe Administrateurs si elle en fait partie */
function signe(Z, x) { const P = N.surPoste(Z.A), ad = P ? 'la' : 544; if (Z.J.has(ad)) return; const q = [...Z.J][0]; if (q != null) x.a = Object.assign(x.a || {}, { o: q }); }

/* ---------- Changer les droits ---------- */
const vise = (A, p) => { const Z = ici(A, p); if (Z.w) throw F.refus(A, p) || ERR('Le chemin d\'accès spécifié est introuvable', '', 3); const x = B.trouve(Z.A, Z.p); if (!x) throw ERR('Le fichier spécifié est introuvable', `« ${p} » n'existe pas.`, 2); return { Z, x, A: Z.A }; };
const exige = (A, p, veut) => { const r = vise(A, p); if (!peut(r.Z, r.x, veut) && !(veut === PROP && !r.Z.s && admin(r.A))) throw refus(p, {}, veut === LDR ? 'Ce compte n\'a pas le droit de lire les autorisations.' : 'Changer les autorisations demande « Contrôle total », ou d\'être propriétaire du dossier.'); return r; };
/* un changement en haut remet à jour les objets déplacés plus bas */
function descend(A, x) { for (const y of B.sous(A, x.n)) if (y.a && y.a.g) { let q = B.trouve(A, B.parent(y.n)); while (q && lc(q.n) !== lc(x.n) && !fiche(A, q).p) q = B.trouve(A, B.parent(q.n)); if (q && lc(q.n) === lc(x.n) && !y.a.p) delete y.a.g; } }
const pareil = (a, b) => a.q === b.q && a.t === b.t && a.f === b.f;
const nets = (x, f) => x.d ? f : 0;
const droits = {
  /* ajoute aux lignes du compte ; mode « remplace » : retire d'abord ses autres lignes explicites du même type */
  donne(A, x, q, m, { t = 'A', f = OI | CI, remplace = 0 } = {}) { const a = ouvreA(A, x); a.l = a.l || []; f = nets(x, f); if (remplace) a.l = a.l.filter(e => !(e.q === q && e.t === t)); const e = { q, t, m: t === 'A' ? m | SYNC : m & ~SYNC, f }, o = a.l.find(y => pareil(y, e)); if (o) o.m |= e.m; else a.l.push(e); descend(A, x); },
  /* retire des droits précis (m) ou toutes les lignes explicites du compte ; rend le nombre de lignes touchées */
  retire(A, x, q, { t, m } = {}) { const a = ouvreA(A, x); let n = 0; a.l = (a.l || []).filter(e => { if (e.q !== q || t && e.t !== t) return true; if (m == null) { n++; return false; } if (!(e.m & m & ~SYNC)) return true; n++; e.m &= ~(m & ~SYNC); return (e.m & ~SYNC) !== 0; }); descend(A, x); return n; },
  /* une ligne précise, choisie dans la fenêtre Avancé */
  ote(A, x, e) { const a = ouvreA(A, x), i = (a.l || []).findIndex(y => pareil(y, e) && y.m === e.m); if (i >= 0) a.l.splice(i, 1); descend(A, x); },
  /* coupe l'héritage : garde les lignes reçues comme siennes, ou les retire */
  protege(A, x, garde) { if (fiche(A, x).p) return; const h = heritees(A, x).map(e => ({ q: e.q, t: e.t, m: e.m, f: e.f })), a = ouvreA(A, x); if (garde) a.l = [...(a.l || []), ...h]; a.p = 1; delete a.g; descend(A, x); },
  herite(A, x) { if (x.n.length <= 3) return; const a = ouvreA(A, x); delete a.p; delete a.g; descend(A, x); },
  /* « Remplacer toutes les autorisations des objets enfants » et icacls /reset */
  remet(A, x) { if (x.a) { const o = x.a.o; if (o == null) delete x.a; else x.a = { o }; } descend(A, x); },
  proprio(A, x, q) { ouvreA(A, x).o = q; }, descend };

/* ---------- Accès effectif : ce qu'une personne obtient vraiment, groupes à jour ---------- */
function effectif(A, q, p, s) { const v = V(A), x = B.trouve(A, p); if (!x) return null; const J = N.surPoste(A) ? q === 'adm' ? jeton(['adm', 'la', 'lu']) : jetonCli(A, groupes(A, q)) : jeton(typeof q === 'number' ? groupes(v, q) : [q]), pt = typeof s === 'string' ? part(A, s) : s, n = ntfs(A, x, J), r = pt ? parPart(pt, J) : TOUT, h = x.n.length > 3 && B.trouve(A, B.parent(x.n)), nn = n | (h && ntfs(A, h, J) & ENF ? SUP : 0); return { ntfs: nn, part: r, m: nn & r, J, x, s: pt }; }
/* ce que veut dire un accès, en trois questions simples */
const GESTES = { lire: 0x20089, ecrire: 0x116, creer: 6, supprimer: SUP, droits: CDR };
/* pour une correction : « pgirard peut-il lire \\srv-dc1\Compta ? » s : partage par lequel il passe (absent : sur le disque) */
const acces = (A, sam, p, geste, s) => { const o = D.bySam(V(A), sam, 'user'), e = o && effectif(V(A), o.i, p, s); return !!e && (!s || !!e.s) && (e.m & GESTES[geste]) === GESTES[geste]; };
/* la ligne qui décide, en clair */
function pourquoi(A, q, p, geste, s) { const e = effectif(A, q, p, s); if (!e) return null; const veut = GESTES[geste] || geste; if (e.s && (e.part & veut) !== veut) { const d = decide(e.s.a.map(y => ({ q: y.q, t: y.t, m: PART[y.r][1], f: 0, r: y.r })), e.J, veut); return { ok: 0, par: 'part', e: d.e }; } const d = decide(liste(A, e.x), e.J, veut); return { ok: (e.m & veut) === veut ? 1 : 0, par: 'ntfs', e: d.e }; }

/* ---------- Lecteurs réseau et connexions ---------- */
const reseau = {
  /* identité donnée à la main : net use … /user:TSSR\nom motdepasse */
  avec(A, qui0, mdp) { const v = V(A), r = D.logon(v, qui0, mdp); if (!r.ok) throw ERR(r.k === 'faux' ? 'Le nom d\'utilisateur ou le mot de passe est incorrect' : String(r.m).replace(/\.$/, ''), r.aide, r.k === 'faux' ? 1326 : 1909); return { i: r.o.i, g: groupes(v, r.o.i) }; },
  joint(A, u, cr) { const c = coupeU(String(u || '').replace(/\//g, '\\').replace(/(.)\\+$/, '$1')); if (!c || !c.s) throw ERR('Nom de réseau introuvable', 'Un chemin réseau s\'écrit \\\\serveur\\partage.', 67); const m = B.M(A), k = String(qui(A)), av = (m.cr || {})[k]; if (cr) { if (av && av.i !== cr.i || !av && Object.keys(lecteurs(A)).length && qui(A) !== cr.i) throw ERR('Plusieurs connexions à un serveur ou à une ressource partagée par le même utilisateur, en utilisant plus d\'un nom utilisateur, ne sont pas autorisées. Supprimez toutes les connexions précédentes au serveur ou à la ressource partagée et recommencez', 'Supprime les connexions en cours : net use * /delete', 1219); m.cr = Object.assign({}, m.cr, { [k]: cr }); }
    const Z = lieu(A, `\\\\${c.h}\\${c.s}`); if (Z.w && cr && !av) delete m.cr[k]; if (Z.w) throw ERR({ 5: 'Accès refusé', 53: 'Le chemin réseau n\'a pas été trouvé', 67: 'Nom de réseau introuvable', 1326: 'Le nom d\'utilisateur ou le mot de passe est incorrect' }[Z.w] || 'Le chemin d\'accès spécifié est introuvable', Z.aide, Z.w); if (c.r) { const x = B.trouve(Z.A, Z.p.replace(/\\$/, '') + '\\' + c.r); if (!x || !x.d) throw ERR('Nom de réseau introuvable', `Le partage existe, mais pas le dossier « ${c.r} » à l'intérieur.`, 67); } return c; },
  monte(A, l, u, { p = 1, cr, ps } = {}) { l = String(l || '').replace(/:$/, '').toUpperCase(); if (!/^[A-Z]$/.test(l)) throw ERR('Paramètre incorrect', 'Un lecteur est une seule lettre, par exemple Z:', 87); if (l === 'C' || l === 'E' && !N.surPoste(A) || lecteurs(A)[l]) throw ERR('Nom de périphérique local déjà utilisé', `${l}: sert déjà${lecteurs(A)[l] ? ' pour ' + lecteurs(A)[l].u : ''}.`, 85); const c = reseau.joint(A, u, cr); const r = `\\\\${c.h}\\${c.s}${c.r ? '\\' + c.r : ''}`; lecs(A)[l] = { u: r, p: p ? 1 : 0 }; if (ps) lecs(A)[l].ps = 1; return { l, u: r }; },
  demonte(A, l) { l = String(l).replace(/:$/, '').toUpperCase(); const T = lecteurs(A); if (!T[l]) throw ERR('La connexion réseau est introuvable', `Aucun lecteur ${l}: pour ce compte.`, 2250); const r = T[l]; delete T[l]; if (!Object.keys(T).length) reseau.oublie(A); return r; },
  oublie(A) { const m = B.M(A); if (m.cr) delete m.cr[String(qui(A))]; },
  /* un lecteur est-il joignable en ce moment ? */
  etat(A, l) { const Z = lieu(A, l + ':\\'); return Z.w ? 'Unavailable' : 'OK'; },
  libres: A => [...'ZYXWVUTSRQPONMLKJIHGFED'].filter(l => !lecteurs(A)[l]) };
/* ouverture de session d'une personne du domaine : son profil et ses groupes du moment */
function entre(A, o) { const P = N.poste(A), c = N.net(A).cli; c.jet = { i: o.i, g: groupes(A, o.i), t: WsAD.now() }; const h = profil(A, o.i); if (!B.est(P, h)) { for (const d of ['', '\\Desktop', '\\Documents', '\\Downloads']) B.dossier(P, h + d); B.trouve(P, h).a = { p: 1, o: o.i, l: [L('sys', TOUT), L('la', TOUT), L(o.i, TOUT)] }; } }
/* fin de session : les lecteurs non persistants et les identités données à la main disparaissent */
function sort(A) { const c = N.net(A).cli, j = c.jet; delete c.jet; const m = B.M(N.poste(A)); if (j) { const T = (m.lec || {})[j.i]; for (const l in T || {}) if (!T[l].p || T[l].ps) delete T[l]; if (m.cr) delete m.cr[j.i]; } }
const profil = (A, i) => 'C:\\Users\\' + V(A).o[i].sam;
return { TOUT, MODIF, LX, LEC, ECR, SUP, LDR, CDR, PROP, SYNC, OI, CI, NP, IO, AV, SIMPLES, PART, nomM, nomP, sidP, court, cherche, aideNom, groupes, jeton, qui, ses, session, admin, fiche, maitre, liste, heritees, origine, decide, masque, parts, part, estPart, partage, lieu: ici, F, refus, vise, exige, droits, effectif, acces, pourquoi, GESTES, reseau, lecteurs, entre, sort, profil, hote, vuPar, jetonDe: local };
})();
