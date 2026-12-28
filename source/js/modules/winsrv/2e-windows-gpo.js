/* =====================================================================
   WINDOWS SERVER SIMULÉ : stratégies de groupe (GPO).
   WsGpo : les objets, leurs liens (portés par le domaine et les OU), l'héritage, le filtrage, le calcul du résultat, puis l'application au poste et au serveur.
   État : A.gp = { o: { id: GPO }, pw: règles de mot de passe en vigueur, srv: dernier résultat du serveur } ; sur un conteneur : gl = [{ g, on, en }] (ordre 1 en premier), gb = héritage bloqué ; sur le poste : cli.gc (groupes reçus au démarrage), cli.gp = { c, u: { personne } }.
   GPO : { i: GUID, n, d, cr, mo, st, vu, vc, r: { clé: { k, n, t, v } } registre (v null = « Désactivé », la valeur est retirée), s: règles de comptes, d: lecteurs, f: [{ q, p, no }] droits }.
   Règles : learn.microsoft.com, « Group Policy processing », « Group Policy scope », « Group Policy preferences », MS16-072 (lues le 24/12/2026).
   ===================================================================== */
const WsGpo = (() => {
const D = WsAD, N = WsNet, R = WsDr, { lc, DOM } = D, E = N.E, V = N.vrai;
const DDP = '31b2f340-016d-11d2-945f-00c04fb984f9', DDC = '6ac1786c-016f-11d2-945f-00c04fb984f9';
const PW = D.PW, NIV = { GpoRead: 1, GpoApply: 2, GpoEdit: 3, GpoEditDeleteModifySecurity: 4 };
const HKCU = 'HKCU\\Software\\', HKLM = 'HKLM\\Software\\', PSYS = 'Microsoft\\Windows\\CurrentVersion\\Policies\\System';

/* ---------- Les paramètres que le simulateur sait régler et montrer ---------- */
const MA = 'Modèles d\'administration', SEC = ['Paramètres Windows', 'Paramètres de sécurité'], LOC = [...SEC, 'Stratégies locales', 'Options de sécurité'], CPT = [...SEC, 'Stratégies de comptes'];
const WUP = [MA, 'Composants Windows', 'Windows Update'], KWU = HKLM + 'Policies\\Microsoft\\Windows\\WindowsUpdate';
/* clé où s'écrit une valeur : celle du paramètre, ou une sous-clé (6e case). La 7e case est la valeur écrite par « Désactivé » */
const cleO = (d, o) => d.k + (o[5] ? '\\' + o[5] : '');
/* o : valeurs écrites par « Activé » [nom, type, valeur de départ, question, choix] ; sans question, la valeur est fixe */
const DEFS = [
  { id: 'pc', s: 'u', ch: [MA, 'Panneau de configuration'], n: 'Interdire l\'accès au Panneau de configuration et à l\'application Paramètres du PC', k: HKCU + 'Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer', o: [['NoControlPanel', 'DWord', 1]], x: 'Le Panneau de configuration et l\'application Paramètres ne s\'ouvrent plus.' },
  { id: 'veille', s: 'u', ch: [MA, 'Panneau de configuration', 'Personnalisation'], n: 'Dépassement du délai d\'expiration de l\'écran de veille', k: HKCU + 'Policies\\Microsoft\\Windows\\Control Panel\\Desktop', o: [['ScreenSaveTimeOut', 'String', '900', 'Nombre de secondes d\'attente avant l\'écran de veille']], num: [0, 86400], x: 'L\'écran de veille démarre après ce délai sans activité. Pour verrouiller, il faut aussi le mot de passe.' },
  { id: 'veillemdp', s: 'u', ch: [MA, 'Panneau de configuration', 'Personnalisation'], n: 'Un mot de passe protège l\'écran de veille', k: HKCU + 'Policies\\Microsoft\\Windows\\Control Panel\\Desktop', o: [['ScreenSaverIsSecure', 'String', '1']], x: 'En sortant de l\'écran de veille, il faut retaper son mot de passe.' },
  { id: 'fond', s: 'u', ch: [MA, 'Bureau', 'Bureau'], n: 'Papier peint du Bureau', k: HKCU + PSYS, o: [['Wallpaper', 'String', '', 'Nom du papier peint (chemin complet du fichier)'], ['WallpaperStyle', 'String', '4', 'Style du papier peint', { 0: 'Centrer', 1: 'Mosaïque', 2: 'Étirer', 3: 'Ajuster', 4: 'Remplir', 5: 'Étendre' }]], x: 'Impose le fond d\'écran, et empêche la personne de le changer. L\'image doit être lisible par elle : dans un partage, par exemple.' },
  { id: 'cmd', s: 'u', ch: [MA, 'Système'], n: 'Désactiver l\'accès à l\'invite de commandes', k: HKCU + 'Policies\\Microsoft\\Windows\\System', o: [['DisableCMD', 'DWord', 2, 'Désactiver également le traitement des scripts de l\'invite de commandes ?', { 1: 'Oui', 2: 'Non' }]], x: 'cmd.exe refuse de s\'ouvrir. PowerShell n\'est pas concerné.' },
  { id: 'reged', s: 'u', ch: [MA, 'Système'], n: 'Empêcher l\'accès aux outils de modification du Registre', k: HKCU + PSYS, o: [['DisableRegistryTools', 'DWord', 1]], x: 'L\'éditeur du Registre (regedit) refuse de s\'ouvrir.' },
  { id: 'usb', s: 'c', ch: [MA, 'Système', 'Accès au stockage amovible'], n: 'Toutes les classes de stockage amovible : refuser tous les accès', k: HKLM + 'Policies\\Microsoft\\Windows\\RemovableStorageDevices', o: [['Deny_All', 'DWord', 1]], x: 'Clés USB et disques externes ne peuvent plus être lus ni écrits sur l\'ordinateur.' },
  { id: 'auto', s: 'c', ch: [...WUP, 'Gérer l\'expérience de l\'utilisateur final'], n: 'Configuration du service Mises à jour automatiques', k: KWU + '\\AU', o: [['NoAutoUpdate', 'DWord', 0, , , , 1], ['AUOptions', 'DWord', 4, 'Configuration de la mise à jour automatique', { 2: '2 - Notification des téléchargements et des installations', 3: '3 - Téléchargement automatique et notification des installations', 4: '4 - Téléchargement automatique et planification des installations' }], ['ScheduledInstallDay', 'DWord', 0, 'Jour de l\'installation planifiée', { 0: '0 - Tous les jours', 1: '1 - Tous les dimanches', 2: '2 - Tous les lundis', 3: '3 - Tous les mardis', 4: '4 - Tous les mercredis', 5: '5 - Tous les jeudis', 6: '6 - Tous les vendredis', 7: '7 - Tous les samedis' }], ['ScheduledInstallTime', 'DWord', 3, 'Heure de l\'installation planifiée', Object.fromEntries([...Array(24).keys()].map(h => [h, String(h).padStart(2, '0') + ':00']))]], x: 'Décide si l\'ordinateur cherche, télécharge et installe tout seul. « Désactivé » arrête les mises à jour automatiques.' },
  { id: 'wsus', s: 'c', ch: [...WUP, 'Gérer les mises à jour proposées par Windows Server Update Service'], n: 'Spécifier l\'emplacement intranet du service de mise à jour Microsoft', k: KWU, o: [['WUServer', 'String', '', 'Service de mise à jour intranet pour la détection des mises à jour'], ['WUStatusServer', 'String', '', 'Serveur intranet de statistiques'], ['UseWUServer', 'DWord', 1, , , 'AU']], x: 'L\'ordinateur ne demande plus ses mises à jour à Microsoft, mais au serveur WSUS de l\'entreprise. L\'adresse comprend le port : 8530 en http, 8531 en https.' },
  { id: 'cible', s: 'c', ch: [...WUP, 'Gérer les mises à jour proposées par Windows Server Update Service'], n: 'Autoriser le ciblage côté client', k: KWU, o: [['TargetGroupEnabled', 'DWord', 1], ['TargetGroup', 'String', '', 'Nom du groupe cible de cet ordinateur']], x: 'L\'ordinateur annonce lui-même son groupe WSUS. Le groupe doit exister dans la console, et WSUS doit accepter ce mode : Options, Ordinateurs.' },
  { id: 'titre', s: 'c', ch: LOC, sec: 1, n: 'Ouverture de session interactive : titre du message pour les utilisateurs essayant de se connecter', k: HKLM + PSYS, o: [['LegalNoticeCaption', 'String', '', 'Titre']], x: 'Titre de la fenêtre montrée avant l\'ouverture de session. Il va avec le contenu.' },
  { id: 'texte', s: 'c', ch: LOC, sec: 1, n: 'Ouverture de session interactive : contenu du message pour les utilisateurs essayant de se connecter', k: HKLM + PSYS, o: [['LegalNoticeText', 'String', '', 'Texte']], x: 'Texte montré à toute personne avant d\'ouvrir sa session.' },
  { id: 'inact', s: 'c', ch: LOC, sec: 1, n: 'Ouverture de session interactive : limite d\'inactivité de l\'ordinateur', k: HKLM + PSYS, o: [['InactivityTimeoutSecs', 'DWord', 900, 'Secondes d\'inactivité avant le verrouillage']], num: [0, 599940], x: 'L\'ordinateur se verrouille tout seul après ce délai, quelle que soit la personne.' },
  { id: 'dernier', s: 'c', ch: LOC, sec: 1, n: 'Ouverture de session interactive : ne pas afficher le nom du dernier utilisateur connecté', k: HKLM + PSYS, o: [['DontDisplayLastUserName', 'DWord', 1]], x: 'L\'écran d\'ouverture de session ne montre plus qui était là avant.' }];
/* règles de comptes : pour les comptes du domaine, seules celles liées à la racine du domaine comptent */
const COMPTES = [
  { id: 'len', ch: [...CPT, 'Stratégie de mot de passe'], n: 'Longueur minimale du mot de passe', u: 'caractères', m: [0, 128] }, { id: 'cplx', ch: [...CPT, 'Stratégie de mot de passe'], n: 'Le mot de passe doit respecter des exigences de complexité', oui: 1 }, { id: 'hist', ch: [...CPT, 'Stratégie de mot de passe'], n: 'Conserver l\'historique des mots de passe', u: 'mots de passe mémorisés', m: [0, 24] }, { id: 'max', ch: [...CPT, 'Stratégie de mot de passe'], n: 'Durée de vie maximale du mot de passe', u: 'jours', m: [0, 999] }, { id: 'min', ch: [...CPT, 'Stratégie de mot de passe'], n: 'Durée de vie minimale du mot de passe', u: 'jours', m: [0, 998] },
  { id: 'lock', ch: [...CPT, 'Stratégie de verrouillage du compte'], n: 'Seuil de verrouillage de comptes', u: 'tentatives', m: [0, 999] }, { id: 'dur', ch: [...CPT, 'Stratégie de verrouillage du compte'], n: 'Durée de verrouillage des comptes', u: 'minutes', m: [0, 99999] }, { id: 'ret', ch: [...CPT, 'Stratégie de verrouillage du compte'], n: 'Réinitialiser le compteur de verrouillages du compte après', u: 'minutes', m: [1, 99999] }];
/* attribution des droits utilisateur : une liste de comptes et de groupes */
const DROITS = [{ id: 'SeDenyInteractiveLogonRight', ch: [...SEC, 'Stratégies locales', 'Attribution des droits utilisateur'], n: 'Interdire l\'ouverture d\'une session locale', x: 'Ces comptes ne peuvent plus ouvrir de session devant l\'écran des ordinateurs visés. Ce réglage gagne sur « Permettre l\'ouverture d\'une session locale ».' }];
const ACT = { C: 'Créer', R: 'Remplacer', U: 'Mettre à jour', D: 'Supprimer' };

/* ---------- État de départ : les deux GPO que tout domaine possède ---------- */
const F0 = () => [{ q: 'ua', p: 'GpoApply' }, { q: 512, p: 'GpoEditDeleteModifySecurity' }, { q: 519, p: 'GpoEditDeleteModifySecurity' }, { q: 'edc', p: 'GpoRead' }, { q: 'sys', p: 'GpoEditDeleteModifySecurity' }];
const neuf = (i, n, x) => Object.assign({ i, n, cr: WsAD.now(), mo: WsAD.now(), st: 0, vu: 0, vc: 0, r: {}, s: {}, l: [], f: F0() }, x);
function pose(A) { A = V(A); if (!A.gp) { A.gp = { o: { [DDP]: neuf(DDP, 'Default Domain Policy', { s: Object.assign({}, PW), vc: 3 }), [DDC]: neuf(DDC, 'Default Domain Controllers Policy', { vc: 1, base: 1 }) }, n: 0 }; A.o[1].gl = [{ g: DDP, on: 1, en: 0 }, ...(A.o[1].gl || [])]; if (A.o[4]) A.o[4].gl = [{ g: DDC, on: 1, en: 0 }]; }
  if (!A.gp.pw) serveur(A); const c = N.net(A).cli; if (c.dom && !c.gp) demarre(A); return A.gp; }
const gp = A => { A = V(A); return A.gp || pose(A); };
const tous = A => Object.values(gp(A).o).sort((a, b) => a.n.localeCompare(b.n, 'fr')), get = (A, i) => gp(A).o[lc(i).replace(/[{}]/g, '')] || null, nomme = (A, n) => tous(A).find(g => lc(g.n) === lc(String(n).trim())) || null;
const liable = o => !!o && (o.c === 'ou' || o.c === 'dom'), liens = (A, o) => (o.gl || []).filter(l => get(A, l.g));
const lieux = (A, g) => D.all(V(A)).filter(liable).filter(o => (o.gl || []).some(l => l.g === g.i));
const note = (g, s) => { g.mo = WsAD.now(); if (s) g['v' + s]++; };
/* ce que contient chaque moitié d'une GPO */
const plein = (g, s) => Object.values(g.r).some(x => (x.k.slice(0, 4) === 'HKCU') === (s === 'u')) || (s === 'u' ? g.l.length > 0 : Object.keys(g.s).length > 0 || Object.keys(g.u || {}).length > 0 || !!g.base);

/* ---------- Gestes : la souris et PowerShell passent par ici ---------- */
const op = {
  cree(A, n, d) { n = String(n == null ? '' : n).trim(); if (!n) throw E('Le nom est vide', 'Donne à la GPO un nom qui dit ce qu\'elle fait et pour qui.', 87); if (n.length > 255) throw E('Le nom est trop long', '255 caractères au maximum.', 87); if (nomme(A, n)) throw E(`Un objet de stratégie de groupe nommé « ${n} » existe déjà dans le domaine ${DOM}`, 'Choisis un autre nom : deux GPO du même nom seraient impossibles à distinguer.', 183); const P = gp(A), k = D.guid({ i: 70001 + ++P.n * 97 }); return P.o[k] = neuf(k, n, d ? { d: String(d) } : {}); },
  renomme(A, g, n) { n = String(n || '').trim(); if (!n) throw E('Le nom est vide', '', 87); const x = nomme(A, n); if (x && x !== g) throw E(`Un objet de stratégie de groupe nommé « ${n} » existe déjà dans le domaine ${DOM}`, '', 183); g.n = n; note(g); },
  suppr(A, g, garde) { if (g.i === DDP || g.i === DDC) throw E('Accès refusé', `« ${g.n} » est livrée avec le domaine : elle ne se supprime pas.`, 5); if (!garde) for (const o of lieux(A, g)) o.gl = o.gl.filter(l => l.g !== g.i); delete gp(A).o[g.i]; },
  lie(A, o, g, { on = 1, en = 0, ord } = {}) { if (!liable(o)) throw E('Impossible de lier un objet de stratégie de groupe à cet emplacement', `« ${o ? o.n : ''} » est un conteneur, pas une unité d'organisation : on n'y lie aucune GPO. Range plutôt les comptes dans une OU.`, 87); if ((o.gl || []).some(l => l.g === g.i)) throw E(`L'objet de stratégie de groupe « ${g.n} » est déjà lié à cet emplacement`, 'Un même lien ne se crée qu\'une fois. Tu peux changer le lien existant.', 183); o.gl = liens(A, o); const l = { g: g.i, on: on ? 1 : 0, en: en ? 1 : 0 }; o.gl.push(l); if (ord != null) op.ordre(A, o, g, ord); return l; },
  lien(A, o, g) { return (o.gl || []).find(l => l.g === g.i) || null; },
  delie(A, o, g) { o.gl = (o.gl || []).filter(l => l.g !== g.i); },
  ordre(A, o, g, k) { const L = o.gl = liens(A, o), i = L.findIndex(l => l.g === g.i); k = Math.round(+k); if (!(k >= 1 && k <= L.length)) throw E('La valeur de l\'ordre des liens n\'est pas valide', `Il y a ${L.length} lien${L.length > 1 ? 's' : ''} ici : l'ordre va de 1 à ${L.length}.`, 87); L.splice(k - 1, 0, ...L.splice(i, 1)); },
  bloque(A, o, v) { if (!liable(o)) throw E('Impossible de bloquer l\'héritage à cet emplacement', 'Le blocage se pose sur le domaine ou sur une unité d\'organisation.', 87); if (v) o.gb = 1; else delete o.gb; },
  etat(A, g, st) { g.st = st & 3; note(g); },
  /* un seul niveau par compte ; sans « remplace », un niveau plus fort est gardé */
  droit(A, g, q, p, remplace) { const e = g.f.find(x => x.q === q); if (p === 'None') { g.f = g.f.filter(x => x.q !== q); return note(g); } if (!e) g.f.push({ q, p }); else if (remplace || NIV[p] > NIV[e.p]) e.p = p; else return; note(g); },
  refuse(A, g, q, v) { let e = g.f.find(x => x.q === q); if (v) { if (!e) g.f.push(e = { q, p: 'GpoRead' }); e.no = 1; } else if (e) delete e.no; note(g); },
  registre(A, g, k, n, t, v) { k = clef(k); g.r[lc(k + '\\' + n)] = { k, n, t, v }; note(g, k.slice(0, 4) === 'HKCU' ? 'u' : 'c'); },
  registreOte(A, g, k, n) { k = clef(k); const L = Object.keys(g.r).filter(x => n == null ? lc(g.r[x].k) === lc(k) : x === lc(k + '\\' + n)); L.forEach(x => delete g.r[x]); if (L.length) note(g, k.slice(0, 4) === 'HKCU' ? 'u' : 'c'); return L.length; },
  /* un paramètre connu : etat 1 activé, 0 désactivé, null non configuré */
  regle(A, g, id, e, vals = {}) { const d = DEFS.find(x => x.id === id); if (e == null) return d.o.forEach(o => op.registreOte(A, g, cleO(d, o), o[0])); d.o.forEach(o => { let v = e ? vals[o[0]] ?? o[2] : o[6] ?? null; if (e && o[1] === 'DWord') v = +v; if (e && d.num && o[3]) { if (!/^\d+$/.test(String(v).trim()) || +v < d.num[0] || +v > d.num[1]) throw E('La valeur n\'est pas valide', `Il faut un nombre entier entre ${d.num[0]} et ${d.num[1]}.`, 87); if (o[1] === 'String') v = String(+v); } if (e && o[3] && !o[4] && String(v).trim() === '') throw E('Une valeur est obligatoire', o[3] + '.', 87); op.registre(A, g, cleO(d, o), o[0], o[1], v); }); },
  comptes(A, g, id, v) { const d = COMPTES.find(x => x.id === id); if (v == null) delete g.s[id]; else { if (!d.oui && (!/^\d+$/.test(String(v).trim()) || +v < d.m[0] || +v > d.m[1])) throw E('La valeur n\'est pas valide', `« ${d.n} » va de ${d.m[0]} à ${d.m[1]}.`, 87); const n = Object.assign({}, g.s, { [id]: d.oui ? (+v ? 1 : 0) : +v }); if (n.min && n.max && n.min >= n.max) throw E('La valeur n\'est pas valide', 'La durée minimale doit être plus courte que la durée maximale.', 87); g.s = n; } note(g, 'c'); },
  /* un droit utilisateur : L = liste de comptes, null = non défini */
  droitU(A, g, id, L) { g.u = g.u || {}; if (L) g.u[id] = [...new Set(L)]; else delete g.u[id]; note(g, 'c'); },
  lecteur(A, g, x, i) { x.l = String(x.l || '').replace(/:.*$/, '').toUpperCase(); if (!/^[A-Z]$/.test(x.l)) throw E('La lettre de lecteur n\'est pas valide', 'Une seule lettre, par exemple P.', 87); x.u = String(x.u || '').trim().replace(/\//g, '\\').replace(/(.)\\+$/, '$1'); if (x.a !== 'D' && !/^\\\\[^\\]+\\[^\\]+/.test(x.u)) throw E('L\'emplacement n\'est pas valide', 'Il faut un chemin réseau : \\\\serveur\\partage. Un chemin C:\\… désignerait le disque du poste.', 87); if (i == null) g.l.push(Object.assign(x, { i: 1 + Math.max(0, ...g.l.map(y => y.i)) })); else g.l = g.l.map(y => y.i === i ? Object.assign(x, { i }) : y); note(g, 'u'); },
  lecteurOte(A, g, i) { g.l = g.l.filter(x => x.i !== i); note(g, 'u'); }
};
function clef(k) { const m = /^(HKCU|HKEY_CURRENT_USER|HKLM|HKEY_LOCAL_MACHINE):?\\+(.+?)\\*$/i.exec(String(k || '').trim()); if (!m) throw E('La clé de registre n\'est pas valide', 'Elle commence par HKCU\\ (réglage de la personne) ou HKLM\\ (réglage de l\'ordinateur).', 87); return (/u/i.test(m[1].slice(0, 4) === 'HKEY' ? m[1].slice(5, 9) : m[1].slice(2, 4)) ? 'HKCU' : 'HKLM') + '\\' + m[2]; }
/* l'état d'un paramètre connu dans une GPO : null non configuré, sinon { e, v: { nom: valeur } } */
function lu(g, id) { const d = DEFS.find(x => x.id === id), v = {}; let vu = 0, nul = 0; for (const o of d.o) { const x = g.r[lc(cleO(d, o) + '\\' + o[0])]; if (x) { vu = 1; if (x.v == null || o[6] != null && x.v === o[6]) nul = 1; else v[o[0]] = x.v; } } return vu ? { e: nul ? 0 : 1, v } : null; }
const connu = x => DEFS.find(d => d.o.some(o => lc(cleO(d, o)) === lc(x.k) && lc(o[0]) === lc(x.n)));
/* tout ce qu'une GPO règle, pour l'onglet Paramètres et les rapports */
function contenu(A, g) { const L = []; for (const d of DEFS) { const x = lu(g, d.id); if (x) L.push({ s: d.s, ch: d.ch, n: d.n, v: x.e ? d.o.filter(o => o[3]).map(o => o[4] ? o[4][x.v[o[0]]] || x.v[o[0]] : x.v[o[0]]).join(', ') || 'Activé' : 'Désactivé', id: d.id }); }
  for (const c of COMPTES) if (c.id in g.s) L.push({ s: 'c', ch: c.ch, n: c.n, v: c.oui ? g.s[c.id] ? 'Activé' : 'Désactivé' : `${g.s[c.id]} ${c.u}`, id: c.id });
  for (const d of DROITS) if ((g.u || {})[d.id]) L.push({ s: 'c', ch: d.ch, n: d.n, v: g.u[d.id].map(q => R.nomP(V(A), q)).join(', ') || 'Personne', id: d.id });
  for (const x of Object.values(g.r)) if (!connu(x)) L.push({ s: x.k.slice(0, 4) === 'HKCU' ? 'u' : 'c', ch: ['Paramètres du Registre supplémentaires'], n: x.k + '\\' + x.n, v: x.v == null ? 'valeur supprimée' : String(x.v) });
  for (const x of g.l) L.push({ s: 'u', ch: ['Préférences', 'Paramètres Windows', 'Mappages de lecteurs'], n: `${x.l}: ${x.u}`, v: ACT[x.a] + (x.cib ? `, seulement pour ${R.nomP(V(A), x.cib)}` : '') });
  if (g.base) L.push({ s: 'c', ch: [...SEC, 'Stratégies locales'], n: 'Droits et options du contrôleur de domaine', v: 'réglages d\'origine, non détaillés par le simulateur' });
  return L; }

/* ---------- Ordre et héritage ---------- */
/* toutes les GPO qui visent un conteneur, de la plus prioritaire à la moins prioritaire. co : arrêtée par un blocage d'héritage */
function ordre(A, o) { A = V(A); const P = []; for (let p = o; p; p = A.o[p.p]) if (liable(p)) P.push(p); const b = P.findIndex(p => p.gb), L = P.map((p, k) => liens(A, p).map((l, i) => ({ g: get(A, l.g), c: p, on: l.on, en: l.en, k: i + 1, co: !l.en && b >= 0 && k > b ? 1 : 0 })));
  /* appliquées : le conteneur le plus haut gagne ; les autres : le plus proche gagne */
  return [...L.slice().reverse().flatMap(l => l.filter(x => x.en)), ...L.flatMap(l => l.filter(x => !x.en))]; }
const heritage = (A, o) => ordre(A, o).filter(x => x.on && !x.co);

/* ---------- Filtrage ---------- */
const jeton = L => new Set([...L, 'ua', 'tlm']);
const lit = (g, J) => g.f.some(e => J.has(e.q)), app = (g, J) => !g.f.some(e => e.no && J.has(e.q)) && g.f.some(e => e.p === 'GpoApply' && J.has(e.q));
const POURQUOI = { lien: 'Désactivé (Lien)', gpo: 'Désactivé (GPO)', secu: 'Refusé (Sécurité)', vide: 'Non appliqué (vide)', illisible: 'Non appliqué (raison inconnue)' };

/* Résultat pour une moitié. s : 'u' ou 'c' ; o : l'objet (compte) ; J : son jeton ; JC : celui de l'ordinateur, qui lit les GPO (MS16-072) */
function resultat(A, s, o, J, JC) { A = V(A); const L = [], X = [], vu = new Set(), r = {}, pw = {}, dr = {}, l = [], cible = (o && A.o[o.p]) || A.o[1];
  for (const e of ordre(A, cible)) { if (e.co || vu.has(e.g.i)) continue; const g = e.g, non = !e.on ? 'lien' : !lit(g, JC || J) ? 'illisible' : g.st & (s === 'u' ? 1 : 2) ? 'gpo' : !plein(g, s) ? 'vide' : !app(g, J) ? 'secu' : ''; if (non !== 'lien') vu.add(g.i); if (non) X.push({ g: g.i, n: non === 'illisible' ? `{${g.i.toUpperCase()}}` : g.n, w: non, c: e.c.i }); else L.push({ g: g.i, n: g.n, c: e.c.i, en: e.en }); }
  /* de la moins prioritaire à la plus prioritaire : la dernière écrite gagne */
  for (const e of L.slice().reverse()) { const g = get(A, e.g); for (const [k, x] of Object.entries(g.r)) if ((x.k.slice(0, 4) === 'HKCU') === (s === 'u')) r[k] = { n: x.n, v: x.v, g: g.i }; if (s === 'u') l.push(...g.l.filter(x => !x.cib || J.has(x.cib)).map(x => Object.assign({}, x, { g: g.i }))); else { Object.assign(dr, g.u); if (e.c === 1) Object.assign(pw, g.s); } }
  return { L, X: X.filter(x => !L.some(y => y.g === x.g)), r, l, pw, dr, t: WsAD.now() }; }

/* ---------- Application ---------- */
const groupesO = (A, i) => { A = V(A); return i && A.o[i] ? [i, ...D.allGroups(A, A.o[i]).map(g => g.i)] : [515]; };
const garde = x => Object.assign({ L: x.L, X: x.X, r: x.r, t: x.t }, Object.keys(x.dr).length ? { dr: x.dr } : {});
/* le contrôleur de domaine : ses règles de comptes deviennent celles du domaine */
function serveur(A, cible) { A = V(A); const P = A.gp, J = jeton([...groupesO(A, 600), 'edc']), S = P.srv || (P.srv = {}); if (cible !== 'u') { const c = resultat(A, 'c', A.o[600], J); S.c = garde(c); P.pw = Object.assign({}, PW0, c.pw); } if (cible !== 'c') S.u = garde(resultat(A, 'u', A.o[500], jeton(groupesO(A, 500)), J)); return { w: 0 }; }
const PW0 = { len: 0, cplx: 0, hist: 0, max: 0, min: 0, lock: 0, dur: 30, ret: 30 };
const jetC = A => { const c = N.net(A).cli; return jeton(c.gc || groupesO(A, c.cpt)); };
/* l'ordinateur : au démarrage (il reçoit alors ses groupes) et à chaque gpupdate */
function demarre(A) { const c = N.net(A).cli; if (!c.dom) { delete c.gp; delete c.gc; return; } if (!N.dcTrouve(A) || !N.confiance(A)) return; c.gc = groupesO(A, c.cpt); ordinateur(A); }
function ordinateur(A) { const c = N.net(A).cli, G = c.gp || (c.gp = { u: {} }); G.c = garde(resultat(A, 'c', V(A).o[c.cpt], jetC(A))); }
/* la personne : à l'ouverture de session (avant = 1), et à chaque gpupdate. Les lecteurs ne se connectent qu'à l'ouverture. */
function personne(A, avant) { const c = N.net(A).cli, j = R.ses(A), Z = R.session(A); if (!j) return null; const G = c.gp || (c.gp = { u: {} }), av = G.u[j.i] || {}, x = resultat(A, 'u', V(A).o[j.i], jeton(j.g), jetC(A)), sig = JSON.stringify(x.l), S = G.u[j.i] = Object.assign(garde(x), { l: av.l || [], sig: av.sig || '[]', er: av.er || [] });
  if (!avant) { if (sig !== S.sig) S.att = 1; return { att: S.att || 0 }; }
  S.er = []; const T = () => R.lecteurs(Z), ote = l => { if (T()[l]) R.reseau.demonte(Z, l); };
  for (const o of av.l || []) if (o.ret && !x.l.some(y => y.g === o.g && y.i === o.i)) ote(o.l);
  for (const o of x.l) { try { if (o.a === 'D') { ote(o.l); continue; } const e = T()[o.l]; if (o.a === 'C' && e) continue; if (o.a === 'U' && e && lc(e.u) === lc(o.u)) e.p = o.p ? 1 : 0; else { ote(o.l); R.reseau.monte(Z, o.l, o.u, { p: o.p ? 1 : 0 }); } const n = T()[o.l]; n.g = o.g; if (o.lab) n.lab = o.lab; } catch (e) { S.er.push({ l: o.l, u: o.u, g: o.g, m: e.message, aide: e.aide || '' }); } }
  S.l = x.l; S.sig = sig; return { att: 0 }; }
/* ouverture de session : l'ordinateur doit joindre le domaine */
const ouvre = A => { gp(A); return personne(A, 1); };
/* gpupdate sur le poste. w : 'dc' (domaine injoignable) ; att : des réglages attendent la prochaine ouverture de session */
function actualise(A, cible) { gp(A); if (!N.surPoste(A)) return serveur(A, cible); const c = N.net(A).cli; if (!c.dom) return { w: 0, hors: 1 }; if (!N.dcTrouve(A) || !N.confiance(A)) return { w: 'dc' }; if (cible !== 'u') ordinateur(A); const p = cible !== 'c' ? personne(A, 0) : null; return { w: 0, att: p ? p.att : 0 }; }

/* ---------- Lire les effets ---------- */
/* le dernier résultat appliqué : poste (s = 'c'), personne connectée ('u'), ou serveur */
function applique(A, s) { gp(A); if (!N.surPoste(A)) return V(A).gp.srv[s] || null; const c = N.net(A).cli, j = R.ses(A); return !c.gp ? null : s === 'c' ? c.gp.c || null : (j && c.gp.u[j.i]) || null; }
/* valeur en vigueur sur le poste ; null si rien ne l'impose */
function vaut(A, n) { const P = N.poste(V(A)); for (const s of ['c', 'u']) { const x = applique(P, s); if (x) for (const k in x.r) if (lc(x.r[k].n) === lc(n) && x.r[k].v != null) return x.r[k].v; } return null; }
/* une GPO appliquée au poste interdit-elle à ce compte d'y ouvrir une session ? */
const interdit = (A, o) => { const c = N.net(A).cli, L = ((c.gp && c.gp.c || {}).dr || {}).SeDenyInteractiveLogonRight; if (!L) return false; const J = jeton(R.groupes(V(A), o.i)); return L.some(q => J.has(q)); };
/* d'où vient une valeur : le nom de la GPO */
function source(A, n) { const P = N.poste(V(A)); for (const s of ['c', 'u']) { const x = applique(P, s); if (x) for (const k in x.r) if (lc(x.r[k].n) === lc(n) && x.r[k].v != null) return (get(A, x.r[k].g) || {}).n || ''; } return ''; }

return { DDP, DDC, NIV, DEFS, COMPTES, DROITS, interdit, ACT, POURQUOI, pose, tous, get, nomme, liable, liens, lieux, plein, op, clef, cleO, lu, contenu, ordre, heritage, resultat, jeton, groupesO, demarre, ouvre, actualise, applique, vaut, source, jetC, lit, app };
})();
