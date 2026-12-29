/* =====================================================================
   Les tickets de l'entreprise simulée : le déroulement. Aucun DOM ici : la page est dans 5-page.js, les tickets dans 3a- et suivants, la note dans 4-demarche.js.

   Un ticket : { id, t (ce que dit l'utilisateur), min, sav, msg(w), but, pre, notion, sources, lu, tirage, veille (pistes neutres), bilan,
     qui(c) : qui peut appeler pour cette cause (absent : tout le monde)
     questions: [[texte, f(p, w, t)]] : la réponse vient de l'état de l'entreprise ; cles : les questions à poser avant de toucher à quoi que ce soit
     gestes: [[texte, f(p, t) → réponse]] : ce que l'utilisateur peut faire à ta demande
     hyp: [{ id, t, te }] : les hypothèses possibles ; te reconnaît les tests qui peuvent la prouver, dans « machine commande » en minuscules
     essai(p, t) → { ok, x, z } : l'utilisateur réessaie (z : ce qu'il voit) ; va(p, t) : est-ce que ça marche ? sans rien changer
     etapes: [4], reponse, verif, verifie, prudence(p, t) → '' ou ce qui était imprudent, C: [les causes] }
   Une cause : { id, k (savoir-faire prouvés), f (famille), h (la bonne hypothèse), z (les zones du journal où la réparation est normale),
     pose(p, w) la panne (l'objet rendu va dans t.x), sol(p, w) la solution modèle, aide, cause, fait (textes), pts, act (mots attendus) }
   Un ticket en cours : { id, c: cause, w: qui appelle, q: {n° de question: réponse reçue}, am: aide 0 à 2, seul: 1 sans aide, hy: {hypothèse: verdict},
     j: journal (2b-journal.js), ess: [essais demandés à l'utilisateur], vu: 1 si le dernier a marché, rep: { u, c, a, v, d: points déclarés }, av: l'entreprise juste après la panne }
     es: { a, x: message en cours d'écriture, L: [{ a: à qui, x: ce que l'élève écrit, r: la réponse, k: 'ok' | 'manque' | 'non' | 'aide' }] } : les tickets passés à quelqu'un (niveau technicien : niv 2) }
   Tout se vérifie par l'état de l'entreprise : une autre réparation correcte est acceptée. La cause n'est nommée qu'après la réparation.
   ===================================================================== */
const Tickets = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, D = WsAD, R = WsDr, E = NetExos, G = PME.GENS, U = 'http://intranet.tssr.lan', DOS = PME.DOS;
const posteDe = w => G[w].poste, prenom = w => G[w].n.split(' ')[0], hote = w => PME.HOTES[posteDe(w)] || posteDe(w);
const POSTES = Object.keys(G).filter(w => G[w].poste), T = [];

/* ---------- Ce que voit un poste ---------- */
/* Le texte d'un navigateur quand la page ne s'ouvre pas. Le code entre parenthèses est celui des navigateurs courants. */
function vu(r) {
  const n = r.nom; return { nom: [`Adresse introuvable : ${n}`, 'ERR_NAME_NOT_RESOLVED'], dns: [`Adresse introuvable : ${n}`, 'ERR_NAME_NOT_RESOLVED'], delai: [`${n} a mis trop de temps à répondre`, 'ERR_CONNECTION_TIMED_OUT'], injoignable: [`${n} a mis trop de temps à répondre`, 'ERR_CONNECTION_TIMED_OUT'], refus: [`${n} n'autorise pas la connexion`, 'ERR_CONNECTION_REFUSED'],
    https: ['Le simulateur n\'ouvre pas les adresses en https', ''], adresse: ['Cette adresse n\'est pas valide', 'ERR_INVALID_URL'] }[r.k];
}
const bonne = r => r.k === 'page' && r.c === 200 && /Intranet Lorvanel/.test(r.b), intranet = w => bonne(Pont.web(hote(w), U));
const internet = w => Pont.web(hote(w), 'http://www.exemple.fr').k === 'page';
/* Le poste trouve-t-il l'imprimante par son nom ? Rend '', 'nom' (nom inconnu), 'loin' (personne à cette adresse) ou 'autre' (une autre machine) */
function imprime(w) { const r = Pont.web(hote(w), 'http://imp1.tssr.lan'); if (r.k === 'nom' || r.k === 'dns') return 'nom'; const d = Pont.porte(r.ip); return r.k === 'delai' || r.k === 'injoignable' ? 'loin' : d && d.id === 'IMP1' ? '' : 'autre'; }
const compte = (p, w) => D.bySam(p.A, w, 'user'), bloque = (p, w) => { const o = compte(p, w); return !o || !o.en || !!o.lock || !!(o.exp && o.exp < D.now()); };
/* Une personne, avec ses groupes d'aujourd'hui, peut-elle faire ce geste dans un dossier partagé ? */
const FIC = { Compta: 'Factures 2026.csv', Commun: 'Planning des chantiers.txt' }, acces = (p, w, s, geste) => R.acces(p.A, w, DOS + s + '\\' + FIC[s], geste, s);

/* ---------- L'entreprise va-t-elle bien ? ----------
   grave : quelqu'un ne peut pas travailler, ou une protection est tombée. reste : ça marche, mais ce n'est pas propre. */
function sante(p) {
  const N = p.N, A = p.A, grave = [], reste = [], S = '192.168.10.', va = (a, ip) => Pont.va(PME.HOTES[a] || a, ip).ok, noms = L => L.map(w => G[w].n).join(', ');
  const non = POSTES.filter(w => !intranet(w)); if (non.length) grave.push(`L'intranet ne s'ouvre pas chez ${noms(non)}.`);
  const eteint = Object.values(N.devs).filter(d => d.off).map(d => d.id); if (eteint.length) grave.push(`Éteint : ${eteint.join(', ')}.`);
  const net = POSTES.filter(w => !va(posteDe(w), '8.8.8.8')), sn = POSTES.filter(w => !net.includes(w) && !internet(w)); if (net.length) grave.push(`Plus d'Internet chez ${noms(net)}.`); if (sn.length) grave.push(`Les noms des sites Internet ne mènent nulle part chez ${noms(sn)}.`);
  const dh = W.net(A).dhcp; if (!W.service(A, 'DNS') || !W.service(A, 'DHCPServer') || !dh.on || !dh.aut || !dh.sc.some(e => e.on && e.id === S + '0') || !['PC-RH', 'PC-COMPTA', 'CLI-W11', 'PC-ADMIN'].some(h => va(h, S + '10'))) grave.push('SRV-DC1 ne rend plus tous ses services aux postes : annuaire, DNS ou DHCP.');
  const im = POSTES.filter(w => imprime(w)); if (!va('PC-ADMIN', S + '40') && im.length) grave.push('L\'imprimante du siège ne répond plus.'); else if (im.length) grave.push(`L'imprimante ne se trouve plus par son nom chez ${noms(im)}.`);
  if (!va('PC-ADMIN', S + '254')) grave.push('Ton poste, PC-ADMIN, n\'est plus sur le réseau du siège.');
  if (!va('LAP1', '8.8.8.8')) grave.push('Les visiteurs n\'ont plus Internet.'); if (['10', '30', '20'].some(h => va('LAP1', S + h))) grave.push('Un visiteur peut maintenant atteindre le réseau du siège : c\'est interdit par les règles de l\'entreprise.');
  const bl = Object.keys(G).filter(w => bloque(p, w)); if (bl.length) grave.push(`Ne peut plus ouvrir sa session : ${noms(bl)}.`);
  const co = ['pgirard', 'spetit', 'kbenali'].filter(w => !['lire', 'ecrire', 'supprimer'].every(g => acces(p, w, 'Compta', g))); if (co.length) grave.push(`Le service Compta ne peut pas travailler normalement dans son dossier : ${co.map(w => (compte(p, w) || { n: w }).n).join(', ')}.`);
  const tr = ['nroux', 'jbernard', 'tleroy'].filter(w => acces(p, w, 'Compta', 'lire')); if (tr.length) grave.push(`Le dossier Compta s'ouvre maintenant pour ${noms(tr)} : il contient des salaires, seul le service Compta doit y entrer.`); if (!acces(p, 'nroux', 'Commun', 'ecrire')) grave.push('Le dossier Commun n\'est plus ouvert à tout le monde.');
  if (X.auDemarrage(p.L, 'nginx.service') !== 'enabled') reste.push('nginx tourne, mais il ne repartira pas tout seul si SRV-WEB redémarre (systemctl enable nginx).');
  if (WsEx.services.lu(A, 'DHCPServer').m !== 'Automatic') reste.push('Le service Serveur DHCP ne repartira pas tout seul si SRV-DC1 redémarre (type de démarrage : Automatique).');
  for (const [h, x] of [['srv-web', '30'], ['imp1', '40']]) { const z = W.zone(A, 'tssr.lan'), a = z ? z.r.filter(r => r.h.toLowerCase() === h && r.t === 'A').map(r => r.d) : []; if (a.length !== 1 || a[0] !== S + x) reste.push(`Dans le DNS, ${h} ${a.length ? 'mène à ' + a.join(' et ') : 'n\'a plus d\'adresse'}. La documentation dit ${S}${x}.`); }
  if (W.net(A).cli.dnsFixe) reste.push('CLI-W11 a un DNS réglé à la main. Il devrait le recevoir du DHCP.'); for (const id of ['PC-RH', 'PC-COMPTA']) if (!N.devs[id].dhcp) reste.push(`${id} a une adresse réglée à la main. La documentation dit : reçue du DHCP.`);
  for (const [id, h] of [['PC-AG1', '21'], ['PC-AG2', '22']]) if (C.n2ip(N.devs[id].ip || 0) !== '192.168.20.' + h) reste.push(`${id} n'a plus l'adresse écrite dans la documentation.`);
  const x = WsFs.trouve(A, DOS + 'Compta'), s = R.part(A, 'Compta'), pers = [...new Set([...(x ? R.fiche(A, x).l || [] : []), ...(s ? s.a : [])].map(e => A.o[e.q]).filter(o => o && o.c === 'user' && o.i !== 500).map(o => o.n))]; if (pers.length) reste.push(`Le dossier Compta porte un droit donné à une personne (${pers.join(', ')}). Un droit se donne à un groupe.`);
  const gw = /^\s*gateway\s+(\S+)/m.exec(X.lis(p.L, '/etc/network/interfaces') || ''); if (!gw || gw[1] !== S + '254') reste.push('SRV-WEB : la passerelle écrite dans /etc/network/interfaces n\'est pas celle de la documentation. Elle reviendra au prochain démarrage.');
  if (/^[^#\n]*dport[^\n]*\b80\b[^\n]*drop/m.test(X.lis(p.L, '/etc/nftables.conf') || '')) reste.push('SRV-WEB : /etc/nftables.conf contient encore la règle qui bloque des visiteurs de l\'intranet. Elle reviendra au prochain démarrage.');
  for (const d of Object.values(N.devs)) if ((d.kind === 'switch' || d.kind === 'router') && !d.role && !C.saved(d)) reste.push(`${d.id} : la configuration n'est pas enregistrée. Au prochain redémarrage, ta réparation disparaît (copy running-config startup-config).`);
  return { grave, reste };
}

/* ---------- Provoquer une panne ---------- */
const sw = (p, id, L) => { const e = E.apply(p.N, { cli: { [id]: L } }); if (e.length) throw new Error(e.join('\n')); const d = p.N.devs[id]; delete d.adm; d.mode = 'user'; };
/* En root, sans laisser de trace dans l'historique. nuit : les journaux sont datés de ce matin, 7 h 12 */
function root(p, L, nuit) {
  const st = p.L, g = { user: st.user, sh: st.sh, cwd: st.cwd, hist: st.hist.slice(), pend: st.pend }, n = st.jr.length, R = []; st.pend = null; st.user = 'root'; st.sh = X.shell(st, 'root'); for (const c of L) R.push(X.exec(st, c).out); Object.assign(st, g); if (!nuit) return R.join('');
  const now = Date.now(), m = new Date(now); m.setHours(7, 12, 0, 0); const t = Math.min(+m, now - 6e5); st.jr.slice(n).forEach((e, i) => { e.t = t + i * 40; }); for (const s of Object.values(st.svc)) if (s.t > t) s.t = t; for (const v of Object.values(st.vus || {})) if (v.t > t) v.t = t; return R.join('');
}
const zone = p => W.zone(p.A, 'tssr.lan'), rec = (p, h) => zone(p).r.find(r => r.h.toLowerCase() === h);
function dns(p, f) { W.net(p.A).cli.cache = []; f(); }

/* Une cause peut avoir plusieurs mauvaises valeurs : V. La première est celle des textes ; pour une autre, on la remplace dans les textes, et on fait l'inverse dans ce qu'écrit l'élève avant de le relire. */
const valeur = (c, i) => c.V && c.V[(i || 0) % c.V.length];
function varie(c, i) {
  const a = c.V && c.V[0], b = valeur(c, i); if (a === b) return c;
  const re = (x, g = '') => new RegExp(x.replace(/\./g, '\\.') + '(?!\\d)', 'g' + g), f = s => s && s.replace(re(a), b), ca = a.slice(a.lastIndexOf('.')), cb = b.slice(b.lastIndexOf('.')), q = g => x => g(x.replace(re(b), a).replace(re(cb), ca));
  return Object.assign({}, c, { aide: f(c.aide), cause: f(c.cause), fait: f(c.fait), pts: c.pts.map(([n, g]) => [n, q(g)]), act: q(c.act) }, c.piste ? { piste: f(c.piste) } : {});
}
/* Ce que dit la personne : le message d'origine, ou une autre façon de se plaindre */
const message = (T, w, i) => { const n = G[w]; return i && T.dits ? T.dits[(i - 1) % T.dits.length] + `\n${n.n}, ${n.r}` : T.msg(w); };
const get = id => T.find(x => x.id === id), cause = t => varie(get(t.id).C[t.c], t.vi), ajoute = (...L) => { T.push(...L); };

/* ---------- Le déroulement ---------- */
/* hasard : entre 0 et 1, donné par la page (les tests choisissent). fait : les causes déjà réussies. Une cause d'une autre famille d'abord. */
const appelants = (id, c) => { const K = get(id); return K.qui ? K.qui(K.C[c]) : POSTES; };
function tire(id, fait, r1, r2) {
  const L = get(id).C, nb = c => fait.filter(i => i === L.indexOf(c)).length, nf = c => fait.filter(i => L[i] && L[i].f === c.f).length;
  const m = Math.min(...L.map(c => nf(c) * 10 + nb(c))), P = L.filter(c => nf(c) * 10 + nb(c) === m), c = P[Math.floor(r1 * P.length)], i = L.indexOf(c), Q = appelants(id, i); return { c: i, w: Q[Math.floor(r2 * Q.length)], vi: nb(c), mi: fait.length % (1 + (get(id).dits || []).length) };
}
/* Un ticket au hasard : parmi les moins faits, et pas deux fois de suite le même. F : les réussites, par ticket. */
function surprise(F, der, r1) { const nb = x => (F[x.id] || []).length, L = T.filter(x => x.id !== der), m = Math.min(...L.map(nb)), P = L.filter(x => nb(x) === m); return P[Math.floor(r1 * P.length)].id; }
/* Provoque la panne et ouvre le ticket. L'entreprise doit aller bien. o : { vi: quelle mauvaise valeur, mi: quel message } */
function commence(p, id, c, w, seul, o = {}) {
  const x = get(id).C[c].pose(p, w, valeur(get(id).C[c], o.vi)); C.surveille(p.N); for (const d of Object.values(p.N.devs)) d.logq = []; const t = Object.assign({ id, c, w, q: {}, am: 0, hy: {}, j: [], ess: [], rep: { u: '', c: '', a: '', v: '' }, deb: Date.now(), av: PME.sauve(p) }, seul ? { seul: 1 } : {}, o.vi ? { vi: o.vi } : {}, o.mi ? { mi: o.mi, msg: message(get(id), w, o.mi) } : {}, x && typeof x === 'object' ? { x, x0: JSON.stringify(x) } : {}); Journal.cale(p, t); return t;
}
/* Quelqu'un d'autre que l'élève agit : ses changements à lui ne vont pas dans le journal */
const autrui = (p, t, f) => { Journal.suit(p, t); const r = f(); Journal.cale(p, t); return r; };
function demande(p, t, i) { const x = autrui(p, t, () => get(t.id).questions[i][1](p, t.w, t)); if (t.q[i] == null) Journal.note(t, { k: 'q', n: i }); return t.q[i] = x; }
/* La personne réessaie. Son poste garde sa mémoire (DNS, groupes de sa session), comme un vrai. */
function reessaie(p, t) {
  const r = autrui(p, t, () => get(t.id).essai(p, t)), der = t.ess[t.ess.length - 1], x = r.ok || !der || der.ok ? r.x : r.x + (der.z === r.z ? ' C\'est exactement comme tout à l\'heure.' : ' Ce n\'est plus la même chose que tout à l\'heure.');
  t.ess.push({ ok: r.ok ? 1 : 0, x, z: r.z }); if (t.ess.length > 12) t.ess.shift(); t.vu = r.ok ? 1 : 0; Journal.note(t, { k: 'e', ok: t.vu }); return { ok: !!r.ok, x };
}
/* Tout remettre comme au début du ticket : rend l'entreprise d'alors. Les questions, les hypothèses et les textes restent. */
function revient(t) { const p = PME.ouvre(t.av); t.ess = []; t.vu = 0; delete t.g; delete t.es; if (t.x) t.x = JSON.parse(t.x0); Journal.note(t, { k: 'r' }); Journal.cale(p, t); return p; }
/* Un geste demandé à l'utilisateur. S'il change l'entreprise, c'est ton changement : il va dans le journal. */
function geste(p, t, i) { const g = get(t.id).gestes[i]; Journal.suit(p, t); Journal.note(t, { k: 'g', n: i }); const x = g[1](p, t); Journal.suit(p, t); return t.g = { n: i, x }; }
/* Une hypothèse : posée (''), puis confirmée ('oui') ou écartée ('non'). null la retire. */
function suppose(t, h, v) { t.hy = t.hy || {}; if (v === null) delete t.hy[h]; else t.hy[h] = v; Journal.note(t, { k: 'h', h, v: v === null ? 'retire' : v }); }
/* ---------- Passer la main ----------
   pts : les points attendus dans le message. Le fournisseur répare seulement si la panne est chez lui, avec des preuves. Alice aide sans donner la réponse. */
const ESC = {
  fai: { n: 'le fournisseur d\'accès', q: 'Pour une panne au-delà de R-SIEGE, côté Internet.', pts: [['Ce qui ne marche pas', t => /internet|ligne|connexion|acces|coup|sort/.test(t)], ['Depuis quand', t => /depuis|ce matin|cette nuit|\d ?h\b/.test(t)], ['Tes tests et leur résultat', t => /203\.0\.113|8\.8\.8\.8|ping|tracert|traceroute|g(i|igabitethernet)? ?0\/1|down|test/.test(t)], ['Ta référence de contrat', t => /2291|lrv/.test(t)]] },
  alice: { n: 'Alice Morel', q: 'Quand tu es bloqué après tes tests. Son aide compte comme un indice.', pts: [['Ce qui ne marche pas', t => /marche|ouvr|coup|panne|repond|acces|joi(n|gn)|bloqu|rien/.test(t)], ['Ce que tu as testé', t => /test|ping|nslookup|tracert|show|regard|verifi|curl|essay/.test(t)], ['Ce que tu attends d\'elle', t => /\?|peux|pourrais|aide|besoin|avis|conseil/.test(t)]] }
};
const apres = t => { const J = t.j || [], r = J.map(e => e.k).lastIndexOf('r'); return J.slice(r + 1); }, liste = L => L.map(x => x.replace(/^./, a => a.toLowerCase())).join(', ');
function escalade(p, t, a, x) {
  Journal.suit(p, t); const T = get(t.id), c = cause(t), nx = nu(x), man = ESC[a].pts.filter(([, f]) => !f(nx)).map(([n]) => n), E = apres(t).filter(e => e.k === 't'), va = T.va(p, t); let k, r;
  if (a === 'fai') {
    const te = T.hyp.find(h => h.id === 'fai'), preuve = te && E.some(e => te.te.test(`${e.o} ${e.c}`.toLowerCase()));
    if (c.esc !== 'fai' || va) { k = 'non'; r = 'Bonjour. Nous avons testé votre ligne : elle est bonne, et nous joignons votre routeur. La panne est de votre côté, dans vos réglages ou avant le routeur. Nous fermons votre demande.'; }
    else if (!preuve || man.length) { k = 'manque'; r = `Bonjour. Avant d'ouvrir un dossier, il nous manque : ${[...man.map(n => n.replace(/^./, y => y.toLowerCase())), ...(!preuve && !man.includes('Tes tests et leur résultat') ? ['un vrai test fait depuis votre routeur'] : [])].join(', ')}.`; }
    else { autrui(p, t, () => c.sol(p, t.w)); k = 'ok'; r = c.rep; }
  } else if (va) { k = 'non'; r = 'De mon côté, tout a l\'air de marcher. Fais réessayer la personne avant de m\'appeler.'; }
  else if (E.length < 2 || man.length) { k = 'manque'; r = E.length < 2 ? 'Je suis en réunion. Fais au moins deux tests, et dis-moi ce qu\'ils donnent : je t\'aiderai mieux.' : `Je veux bien t'aider, mais il me manque : ${liste(man)}.`; }
  else { k = 'aide'; r = c.piste; }
  const e = t.es = t.es || {}; (e.L = e.L || []).push({ a, x: String(x).trim(), r, k }); e.x = ''; Journal.note(t, { k: 'x', a, r: k }); if (k === 'ok') t.vu = 0; return k;
}
/* Les tests du journal qui peuvent prouver ou écarter une hypothèse */
const preuves = (t, h) => { const y = get(t.id).hyp.find(x => x.id === h); return (t.j || []).filter(e => e.k === 't' && y.te.test(`${e.o} ${e.c}`.toLowerCase())); };

const nu = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'");
const assez = s => nu(s).replace(/[^a-z0-9]/g, '').length >= 12;
/* Les points attendus, trouvés ou non, dans la réponse et dans le compte rendu. L'appli cherche des mots : l'élève peut déclarer (d) un point écrit autrement. */
function points(t) {
  const K = get(t.id), c = cause(t), tout = nu([t.rep.c, t.rep.a, t.rep.v].join(' \n ')), L = (P, x) => P.map(([n, f]) => ({ n, ok: !!f(x) })), d = t.rep.d || {}, dec = L => L.map(x => x.ok || !d[x.n] ? x : { n: x.n, ok: true, d: 1 });
  return { rep: dec(L(K.reponse, nu(t.rep.u))), cr: dec([...L(c.pts, tout), { n: 'Ce que tu as changé', ok: !!c.act(nu(t.rep.a)) }, { n: K.verif[0], ok: !!K.verif[1](nu(t.rep.v)) }]) };
}
/* Où en est le ticket : quatre étapes, vraies ou non. La troisième et la quatrième attendent la réparation. */
const etapes = t => [Object.keys(t.q).length >= 2, !!t.vu, !!t.rep.fu, !!t.rep.fc];
/* Peut-on fermer ? Rend { ok, grave, reste } */
function ferme(p, t) { const s = sante(p), e = etapes(t); if (t.vu && !get(t.id).va(p, t)) { s.grave.unshift(`Ça ne marche plus pour ${G[t.w].n}. Fais réessayer.`); t.vu = 0; e[1] = false; } return { ok: e.every(Boolean) && !s.grave.length, etapes: e, grave: s.grave, reste: s.reste }; }
/* Ce que la fermeture ajoute à l'historique */
const trace = t => `Ticket de ${G[t.w].n}, « ${get(t.id).t} ». Cause : ${t.rep.c.trim()} Fait : ${t.rep.a.trim()} Vérifié : ${t.rep.v.trim()}`;

/* Ce que presque tous les tickets partagent : la réponse à l'utilisateur et sa question « depuis quand » */
const DIT = [['Tu dis que c\'est réparé', t => /march|fonctionn|repar|retabli|resolu|de nouveau|s'ouvre|accessible|pouvez (de nouveau|maintenant)|remis/.test(t)], ['Sans mot technique', t => !/\b(vlan|nginx|cname|dns|dhcp|ntfs|interface|shutdown|switch|ssh|systemctl|port|enregistrement|serveur web|passerelle|annuaire|active directory|acl|adresse ip|gg_\w*|dl_\w*)\b/.test(t)], ['Tu dis quoi faire si ça recommence', t => /\bsi (ca|cela|le|la|l'|vous|tu|jamais|un)\b|recommenc|revien|reprodui|rappel|contact|preven|previen|hesite|signal/.test(t)]];
return { T, ajoute, get, cause, varie, message, surprise, appelants, tire, commence, demande, reessaie, revient, geste, suppose, preuves, escalade, ESC, points, etapes, ferme, trace, sante, assez, nu, vu, bonne, intranet, internet, imprime, bloque, compte, acces, hote, posteDe, prenom, sw, root, dns, zone, rec, POSTES, DIT, URL: U };
})();
