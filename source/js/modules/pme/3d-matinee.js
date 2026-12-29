/* =====================================================================
   Une matinée au support : trois tickets à la fois, une horloge, des priorités, des délais, des conséquences. Aucun DOM ici : la page est dans 5a-matinee-page.js.

   Un scénario : { id, t, T: [trois tickets], elec: minute où l'électricien coupe l'armoire réseau du siège (facultatif) }
     un ticket du scénario : { id (un ticket de K.T), c: [causes possibles], w, h: minute d'arrivée, imp, urg (0 à 2, la vérité), qi: la question qui dit qui est touché, msg, presse, vrai }
   Une matinée en cours : { s: scénario, h: minutes depuis 8 h, T: [tickets de 3-tickets.js], k: celui qu'on traite (-1 : aucun), hors: journal de ce qui est fait sans ticket,
     ev: [{ h, x, k }] ce qui s'est passé, base: ce qui est cassé depuis le début et pas encore réparé, sus: une coupure toute fraîche, inc: [incidents causés],
     cop: { machine: { h, d } }, ri: [zones à risque changées], sc: [celles sans copie], pris: [{ h, k, ok }], av: l'entreprise en marche, L0: SRV-WEB au début }
   Un ticket porte en plus : arr (arrivée), la (arrivé), im et ur (jugés par l'élève), pq (réponse à « qu'est-ce qui presse »), re (minute où ça remarche), fh (minute de fermeture), no (sa note de démarche)
   Le temps ne vient jamais de la montre : chaque geste coûte un nombre fixe de minutes (COUT). Une conséquence vient toujours de l'état de l'entreprise, jamais d'un tirage.
   ===================================================================== */
const Matin = (() => {
const K = Tickets, C = CiscoSim, X = LinuxSim, W = WsNet, G = PME.GENS, POSTES = K.POSTES, moins = (a, b) => a.filter(x => !b.includes(x)), un = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`, demi = x => Math.round(x * 2) / 2;
const COUT = { q: 2, t: 2, m: 5, e: 2, g: 3, presse: 2, prise: 2, appel: 3, fu: 5, fc: 8 }, CALME = 4, TOLERE = 20;
const heure = h => { const m = 480 + Math.round(h); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; }, duree = n => n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ' ' + String(n % 60).padStart(2, '0') : ''}`;

/* ---------- La règle de l'entreprise : impact × urgence ---------- */
const IMPACT = [['Une personne', 'une seule personne est gênée'], ['Un service', 'plusieurs personnes du même service'], ['Tout un site, ou plus', 'un site entier, ou toute l\'entreprise']];
const URGENCE = [['Peut attendre', 'pas d\'heure limite, ou une autre solution existe'], ['Aujourd\'hui', 'il le faut dans la journée'], ['Ce matin', 'une heure limite ce matin, et aucune autre solution']];
const PRIO = [[4, 4, 3], [4, 3, 2], [3, 2, 1]], DELAI = { 1: 60, 2: 120, 3: 240, 4: 480 };
const prio = (i, u) => i == null || u == null ? null : PRIO[i][u];

/* ---------- Les scénarios ---------- */
const S = [
  { id: 'paie', t: 'La paie part à midi', elec: 75, T: [
    { id: 'imprimante', c: ['eteinte', 'adresse', 'nom'], w: 'spetit', h: 0, imp: 2, urg: 0, qi: 2, msg: 'Bonjour,\nL\'imprimante ne sort plus rien. C\'EST URGENT !!! Merci de venir tout de suite.\nSonia Petit, comptable', presse: 'Non, pas d\'heure limite. J\'imprime de vieilles archives, ça peut attendre demain. J\'ai écrit « urgent » pour être sûre que vous le lisiez.', vrai: 'Personne n\'imprime, mais rien ne presse : le mot « urgent » du message ne prouve rien.' },
    { id: 'session', c: ['verrou', 'expire'], w: 'pgirard', h: 5, imp: 0, urg: 2, qi: 0, msg: 'Bonjour,\nJe n\'arrive pas à entrer dans mon ordinateur ce matin. Quand vous aurez un moment.\nPaul Girard, comptable\n(envoyé depuis le téléphone de Sonia)', presse: 'Les virements de la paie partent à midi, et je suis le seul à pouvoir les valider.', vrai: 'Une seule personne, mais une heure limite et personne pour la remplacer.' },
    { id: 'intranet', c: ['stop', 'port', 'vlan'], w: 'nroux', h: 20, imp: 2, urg: 2, qi: 2, msg: 'Bonjour,\nPetit souci avec l\'intranet, ce ne doit pas être grand-chose. Vous pouvez regarder ?\nNadia Roux, responsable RH', presse: 'Les poseurs sont dans la cour. Ils attendent le planning des chantiers pour partir, et il n\'est que sur l\'intranet.', vrai: 'Toute l\'entreprise est touchée, et des équipes attendent pour partir. Le message, lui, ne disait pas que c\'était grave.' }] },
  { id: 'chantier', t: 'Un camion dans la cour', T: [
    { id: 'poste', c: ['passerelle', 'dns'], w: 'jbernard', h: 0, imp: 0, urg: 0, qi: 2, msg: 'TRÈS URGENT !!!\nPlus rien ne marche sur mon ordinateur, c\'est une catastrophe.\nJulie Bernard, commerciale', presse: 'Mon devis est pour vendredi. En attendant, je travaille sur le portable de l\'agence, il marche bien.', vrai: 'Une personne, qui a une autre solution : elle peut attendre, malgré son message.' },
    { id: 'dossier', c: ['partage', 'lecture'], w: 'pgirard', h: 10, imp: 1, urg: 2, qi: 2, msg: 'Bonjour,\nJe ne peux plus travailler sur mes fichiers.\nPaul Girard, comptable', presse: 'La clôture du mois part chez l\'expert-comptable en fin de matinée. Tout est dans ce dossier.', vrai: 'Tout le service Compta est arrêté, avec une heure limite ce matin.' },
    { id: 'intranet', c: ['adresse', 'alias', 'conf'], w: 'tleroy', h: 25, imp: 2, urg: 2, qi: 2, msg: 'Bonjour,\nL\'intranet fait des siennes, si vous avez deux minutes.\nThomas Leroy, commercial', presse: 'Un camion attend dans la cour. L\'adresse du chantier est sur l\'intranet, nulle part ailleurs.', vrai: 'Toute l\'entreprise est touchée, et un camion attend.' }] },
  { id: 'entretien', t: 'Un entretien en visio', elec: 75, T: [
    { id: 'imprimante', c: ['port', 'adresse', 'eteinte'], w: 'tleroy', h: 0, imp: 2, urg: 0, qi: 2, msg: 'Bonjour,\nPlus moyen d\'imprimer. Il me faut une solution MAINTENANT.\nThomas Leroy, commercial', presse: 'Ce sont des brochures pour la semaine prochaine. Aujourd\'hui, j\'ai tout ce qu\'il me faut.', vrai: 'Personne n\'imprime, mais le besoin est pour la semaine prochaine.' },
    { id: 'poste', c: ['cable'], w: 'nroux', h: 5, imp: 0, urg: 2, qi: 2, msg: 'Bonjour,\nJe n\'ai plus rien sur mon ordinateur ce matin.\nNadia Roux, responsable RH', presse: 'Je reçois un candidat en visio à 11 h 30, et seul mon poste a une caméra.', vrai: 'Une seule personne, mais une heure limite ce matin et aucun autre poste possible.' },
    { id: 'dossier', c: ['partage', 'lecture'], w: 'pgirard', h: 20, imp: 1, urg: 2, qi: 2, msg: 'Bonjour,\nJe ne peux plus travailler sur mes fichiers. Vous me dites quand vous pouvez ?\nPaul Girard, comptable', presse: 'La déclaration de TVA part ce matin. Sonia et moi, on travaille tous les deux dessus.', vrai: 'Tout le service Compta est arrêté, avec une heure limite ce matin.' }] },
  { id: 'livraison', t: 'Le camion part à 9 h', elec: 80, T: [
    { id: 'dossier', c: ['groupe', 'refus'], w: 'pgirard', h: 0, imp: 0, urg: 1, qi: 2, msg: 'Bonjour,\nJe suis BLOQUÉ, je ne peux plus travailler sur mes fichiers !\nPaul Girard, comptable', presse: 'Ce matin, Sonia peut ouvrir les fichiers pour moi. Mais elle part à midi, et il me les faut cet après-midi.', vrai: 'Une personne, dépannée ce matin par sa collègue : il le faut dans la journée.' },
    { id: 'imprimante', c: ['adresse', 'nom', 'port'], w: 'spetit', h: 5, imp: 2, urg: 2, qi: 2, msg: 'Bonjour,\nRien ne sort de l\'imprimante, ce n\'est pas la première fois.\nSonia Petit, comptable', presse: 'Le camion part à 9 h avec ses bons de livraison. Sans papier, il ne part pas.', vrai: 'Personne n\'imprime, et un camion attend ses papiers.' },
    { id: 'poste', c: ['passerelle', 'dns'], w: 'tleroy', h: 30, imp: 0, urg: 2, qi: 2, msg: 'Bonjour,\nJe n\'ai plus rien sur mon ordinateur.\nThomas Leroy, commercial', presse: 'Un client attend son devis avant midi, et le portable de l\'agence est déjà pris.', vrai: 'Une seule personne, mais une heure limite ce matin et aucune autre solution.' }] }
];
const de = (m, k) => S[m.s].T[k], vraie = (m, k) => prio(de(m, k).imp, de(m, k).urg), jugee = t => prio(t.im, t.ur), limite = (t, p) => t.arr + DELAI[p];
const dit = (m, x, k) => { m.ev.push({ h: m.h, x, k: k || '' }); return x; };

/* ---------- Ce qui est cassé, et pour qui ----------
   Regardé sur une copie : personne n'ouvre de page en vrai, les mémoires et les journaux des machines ne bougent pas. */
function casse(p) {
  const q = PME.ouvre(PME.sauve(p)), L = [], va = (a, b) => Pont.va(a, b).ok, s = '192.168.10.';
  for (const w of POSTES) { if (!K.intranet(w)) L.push('intranet:' + w); if (!K.internet(w)) L.push('internet:' + w); if (K.imprime(w)) L.push('imprimante:' + w); }
  for (const w of Object.keys(G)) if (K.bloque(q, w)) L.push('session:' + w);
  for (const w of ['pgirard', 'spetit']) if (!['lire', 'ecrire', 'supprimer'].every(g => K.acces(q, w, 'Compta', g))) L.push('Compta:' + w); if (!K.acces(q, 'nroux', 'Commun', 'ecrire')) L.push('Commun:nroux');
  if (!va('LAP1', '8.8.8.8')) L.push('visiteurs:'); if (['10', '30', '20'].some(h => va('LAP1', s + h))) L.push('faille:visiteurs'); if (['nroux', 'jbernard', 'tleroy'].some(w => K.acces(q, w, 'Compta', 'lire'))) L.push('faille:Compta');
  Pont.lie(p); return L;
}
const PLAINTE = { intranet: 'l\'intranet ne s\'ouvre plus', internet: 'je n\'ai plus Internet', imprimante: 'l\'imprimante ne répond plus', session: 'je ne peux plus ouvrir ma session', Compta: 'je ne peux plus travailler dans le dossier Compta', Commun: 'le dossier Commun ne marche plus' };
function appel(cles) {
  if (cles.includes('faille:visiteurs')) return 'Alice Morel prévient : « Un visiteur peut maintenant atteindre le réseau du siège. »'; if (cles.includes('faille:Compta')) return 'Alice Morel prévient : « Le dossier Compta s\'ouvre pour des gens qui n\'y ont pas droit. »';
  const L = cles.filter(c => c !== 'visiteurs:').map(c => c.split(':')); if (!L.length) return 'L\'accueil appelle : « Un visiteur n\'a plus Internet. »';
  const w = L[0][1], x = [...new Set(L.filter(c => c[1] === w).map(c => PLAINTE[c[0]]))].join(', et '), a = [...new Set(L.map(c => c[1]))].filter(y => y !== w).map(K.prenom); return `${G[w].n} appelle : « ${x.replace(/^./, c => c.toUpperCase())}.${a.length ? ` ${a.join(', ')} aussi.` : ''} »`;
}

/* ---------- Commencer ---------- */
/* fait : les scénarios déjà réussis. Un scénario nouveau d'abord ; r1, r2 : hasard entre 0 et 1. */
function tire(fait, r1, r2) { const nb = S.map((x, i) => fait.filter(f => f === i).length), m = Math.min(...nb), L = S.map((x, i) => i).filter(i => nb[i] === m), s = L[Math.floor(r1 * L.length)]; return { s, c: S[s].T.map((x, i) => x.c[Math.floor((r2 * (i * 7 + 1)) % 1 * x.c.length)]), vi: Math.floor(r2 * 97) }; }
/* L'entreprise doit aller bien. Les trois pannes sont là dès 8 h ; le troisième ticket arrive quand quelqu'un s'en aperçoit. */
function commence(p, s, c, seul, vi) {
  const m = { v: 1, s, h: 0, k: -1, ev: [], inc: [], cop: {}, ri: [], sc: [], pris: [], hors: { j: [] }, av: PME.sauve(p), am: 0, deb: Date.now(), T: [] }; if (seul) m.seul = 1;
  S[s].T.forEach((x, i) => { const t = K.commence(p, x.id, K.get(x.id).C.findIndex(y => y.id === c[i]), x.w, seul, { vi: vi ? vi + i : 0 }); delete t.av; Object.assign(t, { arr: x.h, deb: m.deb + i, msg: x.msg, im: null, ur: null }); m.T.push(t); });
  m.L0 = X.sauve(p.L); m.base = casse(p); dit(m, 'Tu arrives au bureau.'); suis(p, m); regarde(p, m); return m;
}

/* ---------- L'horloge et les conséquences ---------- */
const cible = m => m.k < 0 ? m.hors : m.T[m.k], cout = (m, n) => { m.h += n; };
/* Une copie d'un fichier Linux avant de le changer (cp, sed -i.bak…) protège autant qu'une copie de la machine */
const ino = (L, c) => c.split('/').filter(Boolean).reduce((i, k) => i && L.fs[i] && L.fs[i].k ? L.fs[i].k[k] : 0, 2);
function fichiers(L) { const F = {}, va = (i, c) => { const n = L.fs[i]; if (!n) return; if (n.k) for (const k in n.k) va(n.k[k], c + '/' + k); else if (n.d != null) F[c] = n.d; }; for (const c of ['/etc', '/var/www']) va(ino(L, c), c); return F; }
const nus = (p, m) => { const a = fichiers(X.charge(m.L0)), b = fichiers(p.L), T = new Set(Object.values(p.L.fs).filter(n => n.t !== 'd').map(n => n.d)); return { ch: Object.keys(a).some(f => a[f] !== b[f]), nu: Object.keys(a).some(f => a[f] !== b[f] && !T.has(a[f])) }; };
const RISQUE = /^(SRV-WEB : (fichiers|réseau|pare-feu|logiciels)|SRV-DC1 : (DNS|DHCP|adresse|dossiers et droits))$/;
/* Le journal prévient la matinée : chaque ligne coûte du temps, chaque changement à risque demande une copie avant */
function suis(p, m) {
  Journal.ecoute = !m ? null : { note(x) { cout(m, COUT[x.k] || 0); }, change(z) {
    m.der = z; for (const x of z) { if (!RISQUE.test(x) || m.ri.includes(x)) continue; let nu = !m.cop[x.split(' : ')[0]]; if (x === 'SRV-WEB : fichiers') { const f = nus(p, m); if (!f.ch) continue; nu = nu && f.nu; } m.ri.push(x); if (nu) m.sc.push(x); } } };
  if (m) Journal.cale(p, cible(m));
}
/* L'électricien coupe l'armoire réseau : ce qui n'était pas enregistré est perdu, comme en vrai */
function coupure(p, m) {
  m.el = 1; m.perdu = []; Journal.suit(p, cible(m));
  for (const id of ['R-SIEGE', 'SW-SIEGE']) { const d = p.N.devs[id]; if (d.off) continue; if (!C.saved(d)) m.perdu.push(id); C.ctrlC(p.N, id); d.pend = null; C._.setMode(d, 'priv'); C.exec(p.N, id, 'reload'); if (d.pend) C.exec(p.N, id, m.perdu.includes(id) ? 'no' : ''); if (d.pend) C.exec(p.N, id, ''); d.pend = null; }
  Journal.cale(p, cible(m)); return dit(m, 'L\'électricien a coupé l\'armoire réseau du siège une minute. R-SIEGE et SW-SIEGE ont redémarré.', 'elec');
}
/* Après chaque geste : qui arrive, qu'est-ce qui vient de casser, qu'est-ce qui remarche ? Rend les nouvelles à annoncer.
   Une coupure de moins de CALME minutes passe inaperçue, sauf si tout : 1 (fermer un ticket, finir la matinée). */
function regarde(p, m, tout) {
  const N = [], arrive = () => m.T.forEach((t, i) => { if (!t.la && t.arr <= m.h) { t.la = 1; N.push(dit(m, `Ticket de ${G[t.w].n} : « ${K.get(t.id).t} »`, 'arrive')); } });
  arrive(); if (m.T.every(t => !t.la || t.fh != null) && m.T.some(t => !t.la)) { m.h = Math.max(m.h, Math.min(...m.T.filter(t => !t.la).map(t => t.arr))); arrive(); }
  const e = S[m.s].elec; if (e && !m.el && m.h >= e) N.push(coupure(p, m));
  const L = casse(p), deja = m.inc.filter(i => i.fin == null).flatMap(i => i.cles); m.base = m.base.filter(c => L.includes(c));
  m.inc.forEach(i => { if (i.fin == null && !i.cles.some(c => L.includes(c))) { i.fin = m.h; dit(m, `Réparé, ${duree(m.h - i.h)} après : ${i.x}`, 'ok'); } });
  const neuf = moins(moins(L, m.base), deja); if (m.sus) m.sus.cles = m.sus.cles.filter(c => L.includes(c)); if (m.sus && !m.sus.cles.length && !neuf.length) m.sus = null;
  if (neuf.length) { if (!m.sus) m.sus = { h: m.h, cles: [], z: N.length && m.perdu && m.perdu.length && !m.appelE ? null : m.der || [] }; m.sus.cles = [...new Set([...m.sus.cles, ...neuf])]; }
  if (m.sus && (tout || m.h - m.sus.h >= CALME)) { const s = m.sus, x = appel(s.cles); m.sus = null; if (!s.z) m.appelE = 1; m.inc.push({ h: s.h, cles: s.cles, x, z: s.z || [], e: s.z ? 0 : 1 }); cout(m, COUT.appel); N.push(dit(m, x, 'appel')); arrive(); }
  return N;
}

/* ---------- Les gestes de la matinée ---------- */
/* Les deux questions de tri, posées depuis la file : qui est touché, qu'est-ce qui presse */
const touche = (p, m, k) => K.demande(p, m.T[k], de(m, k).qi), presse = (m, k) => { const t = m.T[k]; if (!t.pq) { t.pq = de(m, k).presse; cout(m, COUT.presse); } return t.pq; };
function prend(p, m, k) {
  if (m.k === k) return; Journal.suit(p, cible(m)); const val = i => m.T[i].re != null ? 9 : vraie(m, i), L = m.T.map((t, i) => i).filter(i => m.T[i].la && m.T[i].fh == null); m.pris.push({ h: m.h, k, ok: val(k) <= Math.min(...L.map(val)) ? 1 : 0 });
  m.k = k; cout(m, COUT.prise); Journal.cale(p, m.T[k]); dit(m, `Tu ${m.pris.filter(x => x.k === k).length > 1 ? 'reprends' : 'prends'} le ticket de ${G[m.T[k].w].n}.`);
}
const pose = (p, m) => { Journal.suit(p, cible(m)); m.k = -1; Journal.cale(p, m.hors); };
/* La personne dit que ça marche : le délai s'arrête. S'il fallait recommencer, il repart. */
const essaye = m => { const t = m.T[m.k]; if (t.vu) { if (t.re == null) t.re = m.h; } else t.re = null; };
const autres = (m, k) => m.T.filter((t, i) => i !== k).map(t => K.cause(t).z);
function ferme(p, m) {
  const t = m.T[m.k], e = K.etapes(t); if (!K.get(t.id).va(p, t)) { t.vu = 0; t.re = null; return { ok: false, grave: [`Ça ne marche plus pour ${G[t.w].n}. Fais réessayer.`] }; } if (!e.every(Boolean)) return { ok: false, grave: ['Il manque une étape.'] };
  t.no = Demarche.note(p, t, { av: m.av, autres: autres(m, m.k) }); t.fh = m.h; if (t.re == null) t.re = m.h; dit(m, `Ticket de ${G[t.w].n} fermé.`, 'ok'); pose(p, m); return { ok: true, grave: [] };
}

/* ---------- Copies et retour en arrière ---------- */
const COPIES = {
  'R-SIEGE': ['net', 2, 3], 'SW-SIEGE': ['net', 2, 3], 'SW-ETAGE': ['net', 2, 3], 'R-AGENCE': ['net', 2, 3], 'SW-AGENCE': ['net', 2, 3], 'SRV-WEB': ['lin', 3, 5], 'SRV-DC1': ['dc', 10, 30]
};
const VRAIE = { net: 'En vrai : tu ranges sa configuration dans un fichier, sur un serveur ou une clé. Tant que tu n\'as pas enregistré, un redémarrage (reload) ramène aussi la configuration d\'avant.', lin: 'En vrai : un instantané (snapshot) de la machine virtuelle. Pour un seul fichier, « cp fichier fichier.bak » suffit, et l\'appli l\'accepte.', dc: 'En vrai : une sauvegarde de l\'état du système. Microsoft déconseille l\'instantané comme sauvegarde d\'un contrôleur de domaine. Remettre la copie est long, et tout ce qui a changé depuis dans l\'annuaire est perdu.' };
const poste = A => Object.keys(A.m).find(k => k !== 'SRV-DC1');
function copie(p, m, id) { const [g, n] = COPIES[id]; Journal.suit(p, cible(m)); cout(m, n); m.cop[id] = { h: m.h, d: g === 'net' ? JSON.stringify(C.pack(p.N).devs[id]) : g === 'lin' ? X.sauve(p.L) : PME.sauve(p).A }; dit(m, `Copie de ${id}.`); }
/* Remet la machine comme à l'heure de la copie, elle seule. C'est un changement : il va dans le journal. */
function remet(p, m, id) {
  const [g, , n] = COPIES[id], c = m.cop[id]; if (!c) return false; Journal.suit(p, cible(m));
  if (g === 'net') { const o = C.pack(p.N); o.devs[id] = JSON.parse(c.d); p.N.devs[id] = C.unpack(o).devs[id]; } else if (g === 'lin') p.L = X.charge(c.d);
  else { const A = p.A, B = JSON.parse(c.d).A, k = poste(A); W.net(B).cli = W.net(A).cli; if (k) B.m[k] = A.m[k]; WsAD.cale(B); p.A = B; }
  Pont.lie(p); dit(m, `${id} remis comme ${c.j || 'à ' + heure(c.h)}.`); Journal.suit(p, cible(m)); cout(m, n); return true;
}

/* ---------- Finir et noter ---------- */
function finit(p, m) {
  if (m.T.some(t => t.fh == null)) return { ok: false, grave: ['Il reste un ticket ouvert.'], N: [] }; const e = S[m.s].elec, N = []; if (e && !m.el) m.h = Math.max(m.h, e); N.push(...regarde(p, m, 1));
  const s = K.sante(p); return { ok: !s.grave.length, grave: s.grave, reste: s.reste, N };
}
/* Un ticket plus grave est arrivé pendant qu'on en traitait un autre : combien de temps avant de le prendre ? */
function tard(m) {
  return m.T.map((t, k) => { if (!t.arr) return ''; const av = m.pris.filter(x => x.h < t.arr).pop(), pr = m.pris.find(x => x.k === k); if (!av || !pr || av.k === k || vraie(m, av.k) <= vraie(m, k)) return ''; const a = m.T[av.k]; return (a.re != null && a.re <= t.arr) || pr.h - t.arr <= TOLERE ? '' : `Le ticket de ${G[t.w].n}, plus grave, a attendu ${duree(pr.h - t.arr)} avant que tu le prennes.`; }).filter(Boolean);
}
function note(p, m) {
  const L = [], nom = k => `« ${K.get(m.T[k].id).t} »`, I = m.T.map((t, k) => k), liste = a => a.join(', ');
  const fx = I.filter(k => m.T[k].im !== de(m, k).imp || m.T[k].ur !== de(m, k).urg), bons = I.reduce((a, k) => a + (m.T[k].im === de(m, k).imp ? 1 : 0) + (m.T[k].ur === de(m, k).urg ? 1 : 0), 0);
  L.push({ n: 'Fixer la priorité', m: 4, p: fx.length ? Math.min(3.5, demi(bons * 4 / 6)) : 4, x: fx.length ? `À revoir : ${fx.map(k => `${nom(k)}, impact « ${IMPACT[de(m, k).imp][0]} » et urgence « ${URGENCE[de(m, k).urg][0]} », donc P${vraie(m, k)}`).join(' ; ')}.` : 'Impact et urgence sont justes pour les trois tickets.' });
  const mal = m.pris.filter(x => !x.ok), T = tard(m), ret = I.filter(k => m.T[k].re > limite(m.T[k], vraie(m, k)));
  L.push({ n: 'Bon ordre', m: 2, p: Math.max(0, 2 - mal.length - T.length), x: mal.length || T.length ? [...mal.map(x => `À ${heure(x.h)}, tu as pris ${nom(x.k)} alors qu'un ticket plus prioritaire attendait.`), ...T].join(' ') : 'Tu as toujours pris le ticket le plus prioritaire de la file.' });
  L.push({ n: 'Délais tenus', m: 2, p: Math.max(0, 2 - ret.length), x: ret.length ? ret.map(k => `${nom(k)} remarche à ${heure(m.T[k].re)}, ${duree(m.T[k].re - limite(m.T[k], vraie(m, k)))} après la limite.`).join(' ') : 'Tout remarchait avant la limite.' });
  L.push({ n: 'Ne rien casser', m: 2, p: Math.max(0, 2 - m.inc.length), x: m.inc.length ? m.inc.map(i => `${heure(i.h)} : ${i.x} ${i.e ? `La configuration de ${liste(m.perdu)} n'était pas enregistrée : la coupure de courant l'a effacée.` : i.z.length ? `Juste après un changement sur : ${i.z.slice(0, 2).join(', ')}.` : ''}`).join(' ') : 'Personne d\'autre n\'a été gêné par tes changements.' });
  L.push({ n: 'Pouvoir revenir en arrière', m: 2, p: m.ri.length ? demi(2 * (m.ri.length - m.sc.length) / m.ri.length) : 2, x: m.sc.length ? `Changé sans copie avant : ${liste(m.sc)}.` : m.ri.length ? 'Tu avais une copie avant chaque changement risqué.' : 'Aucun de tes changements ne demandait une copie avant.' });
  const d = m.T.map(t => t.no ? t.no.d : 0); L.push({ n: 'Démarche', m: 4, p: demi(d.reduce((a, b) => a + b, 0) / d.length * .4), x: `Tes trois démarches : ${d.map(x => String(x).replace('.', ',') + ' sur 10').join(', ')}. Le détail est plus bas.` });
  const s = K.sante(p); L.push({ n: 'Propre', m: 2, p: Math.max(0, 2 - s.reste.length), x: s.reste.length ? s.reste.join(' ') : 'L\'entreprise correspond à sa documentation.' });
  const P = m.T.flatMap((t, k) => { const x = K.points(t); return [...x.rep, ...x.cr].map(y => Object.assign({ k }, y)); }), non = P.filter(x => !x.ok); L.push({ n: 'Réponses et comptes rendus', m: 2, p: non.length ? Math.min(1.5, demi(2 * (P.length - non.length) / P.length)) : 2, x: non.length ? `Pas trouvé : ${non.slice(0, 4).map(x => `${x.n.replace(/^./, a => a.toLowerCase())} (${nom(x.k)})`).join(', ')}${non.length > 4 ? `, et ${un(non.length - 4, 'autre')}` : ''}.` : 'Tous les points attendus y sont.' });
  return { L, n: L.reduce((a, c) => a + c.p, 0) };
}

/* ---------- Apprendre à trier ---------- */
const LEARN = 'https://learn.microsoft.com/';
const NOTION = {
  p: ['Quand plusieurs tickets arrivent, on ne les prend pas dans l\'ordre d\'arrivée, ni par le plus fâché. On pose deux questions. L\'impact : combien de personnes sont gênées ? L\'urgence : jusqu\'à quand peuvent-elles attendre, et ont-elles une autre solution ?', 'Les deux ensemble donnent la priorité, de P1 (tout de suite) à P4 (dans la journée). Chaque priorité a un délai, compté depuis l\'arrivée du ticket jusqu\'au moment où ça remarche.', 'Avant un changement risqué, fais une copie. C\'est elle qui permet de revenir en arrière si ça se passe mal.'],
  mots: [['Impact', 'combien de personnes ne peuvent plus travailler.'], ['Urgence', 'le temps qu\'on a avant que ça devienne grave. Le mot « urgent » dans un message ne suffit pas : demande ce qui presse.'], ['Priorité', 'l\'ordre dans lequel on traite. Elle vient de l\'impact et de l\'urgence.'], ['Délai', 'le temps promis pour que ça remarche. En entreprise, il est écrit dans un contrat de service (SLA).'], ['Instantané (snapshot)', 'une photo d\'une machine virtuelle, à laquelle on peut revenir.'], ['Onduleur', 'une batterie qui garde les serveurs allumés pendant une coupure de courant.']],
  sources: [['Priorité, impact et urgence d\'un incident (Microsoft)', LEARN + 'system-center/scsm/incident-mgt'], ['Sauvegarder et restaurer un contrôleur de domaine virtuel (Microsoft)', LEARN + 'windows-server/identity/ad-ds/get-started/virtual-dc/virtualized-domain-controllers-hyper-v'], ['Restaurer un contrôleur de domaine virtuel (Microsoft)', LEARN + 'windows-server/identity/ad-ds/manage/virtual-dc/restore-virtualized-domain-controller']], lu: '28/12/2026',
  but: 'Tu sauras fixer la priorité d\'un ticket, choisir par lequel commencer, et changer quelque chose sans mettre l\'entreprise en danger.', pre: 'avoir déjà traité un ticket ou deux de cette page.'
};
/* Trois niveaux d'aide pour choisir par quoi commencer. Le dernier donne la priorité du ticket le plus pressé de la file. */
function aide(m, n) {
  const L = m.T.map((t, k) => k).filter(k => m.T[k].la && m.T[k].re == null).sort((a, b) => vraie(m, a) - vraie(m, b)), k = L[0];
  return ['Qui est le plus gêné : la personne qui écrit en majuscules, ou celle qu\'on n\'entend pas ?', 'Pour chaque ticket, pose les deux questions : qui d\'autre est touché, et qu\'est-ce qui presse. Choisis l\'impact et l\'urgence, puis lis la priorité dans le tableau. Commence par le plus petit numéro. Si un ticket plus grave arrive, laisse le tien et prends-le.',
    k == null ? 'Tout remarche : finis les réponses et les comptes rendus.' : `« ${K.get(m.T[k].id).t} » passe en premier. ${de(m, k).vrai} Impact : ${IMPACT[de(m, k).imp][0].toLowerCase()}. Urgence : ${URGENCE[de(m, k).urg][0].toLowerCase()}. Donc P${vraie(m, k)}, à réparer avant ${heure(limite(m.T[k], vraie(m, k)))}.`][n - 1];
}
const BILAN = { retenir: ['La priorité vient de l\'impact et de l\'urgence, pas du ton du message.', 'Un ticket plus grave arrive ? Note où tu en es, et change de ticket.', 'Copie avant, un seul changement à la fois, test juste après. Si ça casse, reviens en arrière au lieu d\'ajouter un changement.', 'Sur un switch ou un routeur, ce qui n\'est pas enregistré disparaît à la prochaine coupure de courant.'],
  piege: 'Commencer par le plus facile, ou par la personne qui crie le plus fort. Pendant ce temps, toute l\'entreprise attend.',
  vrai: 'Tu préviendrais aussi chaque personne qui attend, avec une heure : l\'appli ne le joue pas. Les délais et le tableau des priorités sont ceux de cette entreprise inventée. Chaque entreprise a les siens, écrits dans son contrat de service. Ici, chaque geste coûte toujours le même temps, et la durée d\'une sauvegarde est simplifiée : en vrai, elle dépend de la taille du serveur.' };
return { id: 'matin', t: 'Une matinée au support', min: 60, C: S, S, COUT, COPIES, VRAIE, IMPACT, URGENCE, PRIO, DELAI, NOTION, BILAN, heure, duree, prio, de, vraie, jugee, limite, casse, appel, tire, commence, suis, cible, cout, regarde, touche, presse, prend, pose, essaye, ferme, copie, remet, finit, note, aide, coupure, nus };
})();
