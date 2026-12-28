/* =====================================================================
   Les tickets de l'entreprise simulée. Aucun DOM ici : la page est dans 5-page.js, les tests dans outils/tests/test_entreprise.js.

   Un ticket : { id, t (ce que dit l'utilisateur), min, but, pre, ctx, notion, etapes: [4], questions, C: [les causes], bilan… }
   Une cause : { id, k (savoir-faire prouvés), pose(p) la panne, sol(p) la solution modèle, cause, repare(w) (textes), pts (points attendus) }
   Un ticket en cours : { id, c: cause, w: qui appelle, q: {n° de question: réponse reçue}, am: aide 0 à 2, seul: 1 sans aide,
     ess: [essais demandés à l'utilisateur], vu: 1 si le dernier a marché, rep: { u, c, a, v }, av: l'entreprise juste après la panne }
   Tout se vérifie par l'état de l'entreprise : une autre réparation correcte est acceptée. La cause n'est nommée qu'après la réparation.
   ===================================================================== */
const Tickets = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, E = NetExos, G = PME.GENS, U = 'http://intranet.tssr.lan';
const posteDe = w => G[w].poste, prenom = w => G[w].n.split(' ')[0];
const POSTES = Object.keys(G).filter(w => G[w].poste);

/* ---------- Ce que voit un poste ---------- */
/* Le texte d'un navigateur quand la page ne s'ouvre pas. Le code entre parenthèses est celui des navigateurs courants. */
function vu(r) {
  const n = r.nom; return { nom: [`Adresse introuvable : ${n}`, 'ERR_NAME_NOT_RESOLVED'], dns: [`Adresse introuvable : ${n}`, 'ERR_NAME_NOT_RESOLVED'], delai: [`${n} a mis trop de temps à répondre`, 'ERR_CONNECTION_TIMED_OUT'], injoignable: [`${n} a mis trop de temps à répondre`, 'ERR_CONNECTION_TIMED_OUT'], refus: [`${n} n'autorise pas la connexion`, 'ERR_CONNECTION_REFUSED'],
    https: ['Le simulateur n\'ouvre pas les adresses en https', ''], adresse: ['Cette adresse n\'est pas valide', 'ERR_INVALID_URL'] }[r.k];
}
const bonne = r => r.k === 'page' && r.c === 200 && /Intranet Lorvanel/.test(r.b);
const ouvrePage = (p, w) => Pont.web(PME.HOTES[posteDe(w)] || posteDe(w), U);
const dit = r => r.k === 'page' ? r.c === 200 ? 'une autre page s\'affiche, ce n\'est pas l\'intranet' : `une page d'erreur s'affiche, avec le nombre ${r.c}` : `la page ne s'ouvre pas : « ${vu(r)[0]} (${vu(r)[1]}) »`;

/* ---------- L'entreprise va-t-elle bien ? ----------
   grave : quelqu'un ne peut pas travailler, ou une protection est tombée. reste : ça marche, mais ce n'est pas propre. */
function sante(p) {
  const N = p.N, grave = [], reste = [], S = '192.168.10.', va = (a, ip) => Pont.va(PME.HOTES[a] || a, ip).ok;
  const non = POSTES.filter(w => !bonne(ouvrePage(p, w))); if (non.length) grave.push(`L'intranet ne s'ouvre pas chez ${non.map(w => G[w].n).join(', ')}.`);
  const eteint = Object.values(N.devs).filter(d => d.off).map(d => d.id); if (eteint.length) grave.push(`Éteint : ${eteint.join(', ')}.`);
  const net = POSTES.filter(w => !va(posteDe(w), '8.8.8.8')); if (net.length) grave.push(`Plus d'Internet chez ${net.map(w => G[w].n).join(', ')}.`);
  if (!W.service(p.A, 'DNS') || !W.service(p.A, 'DHCPServer') || !va('PC-RH', S + '10')) grave.push('SRV-DC1 ne rend plus tous ses services aux postes : annuaire, DNS ou DHCP.');
  if (!va('PC-RH', S + '40')) grave.push('L\'imprimante du siège ne répond plus.'); if (!va('PC-ADMIN', S + '254')) grave.push('Ton poste, PC-ADMIN, n\'est plus sur le réseau du siège.');
  if (!va('LAP1', '8.8.8.8')) grave.push('Les visiteurs n\'ont plus Internet.'); if (['10', '30', '20'].some(h => va('LAP1', S + h))) grave.push('Un visiteur peut maintenant atteindre le réseau du siège : c\'est interdit par les règles de l\'entreprise.');
  if (X.auDemarrage(p.L, 'nginx.service') !== 'enabled') reste.push('nginx tourne, mais il ne repartira pas tout seul si SRV-WEB redémarre (systemctl enable nginx).');
  const L = W.zone(p.A, 'tssr.lan').r, a = L.filter(r => r.h.toLowerCase() === 'srv-web' && r.t === 'A').map(r => r.d); if (a.length !== 1 || a[0] !== S + '30') reste.push(`Dans le DNS, srv-web ${a.length ? 'mène à ' + a.join(' et ') : 'n\'a plus d\'adresse'}. La documentation dit ${S}30.`);
  if (W.net(p.A).cli.dnsFixe && W.net(p.A).cli.dnsFixe.length) reste.push('CLI-W11 a un DNS réglé à la main. Il devrait le recevoir du DHCP.');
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
const SITE = '/etc/nginx/sites-available/intranet';

/* ---------- Ticket 1 : l'intranet ---------- */
const VERIF = ['Comment tu as vérifié', t => /intranet|page|site/.test(t) && /ouvr|affich|march|fonctionn|repond|charg|test|verifi/.test(t)];
const T = [{
  id: 'intranet', t: 'Ça ne marche plus depuis ce matin', min: 30, sav: 'diag',
  msg: w => `Bonjour,\nÇa ne marche plus depuis ce matin. Vous pouvez regarder ? J'en ai besoin pour travailler.\nMerci,\n${G[w].n}, ${G[w].r}`,
  but: 'Tu sauras partir d\'une plainte vague, trouver où ça casse entre un poste et un serveur, réparer, puis rendre compte.',
  pre: 'les commandes de base de Cisco, de Linux et de PowerShell. Rien n\'est à savoir par cœur : l\'aide donne les commandes.',
  notion: {
    p: ['Ouvrir une page web, c\'est trois étapes à la suite. Si l\'une casse, la page ne s\'ouvre pas, et l\'utilisateur dit toujours la même chose : « ça ne marche plus ».',
      'La méthode : tester les étapes dans l\'ordre et s\'arrêter à la première qui échoue. Tu ne changes rien tant que tu ne sais pas laquelle c\'est.'],
    schema: '1. LE NOM\n   intranet.tssr.lan\n   -> 192.168.10.30\n   (DNS de SRV-DC1)\n\n2. LE CHEMIN\n   poste -> switch\n   -> SRV-WEB\n   (câbles, VLAN)\n\n3. LE SERVICE\n   port 80 -> la page\n   (nginx sur SRV-WEB)',
    mots: [['Ticket', 'une demande d\'utilisateur, suivie du premier message jusqu\'à sa fermeture.'], ['DNS', 'le service qui donne l\'adresse IP d\'un nom.'], ['Alias (CNAME)', 'un nom qui renvoie vers un autre nom.'], ['Port 80', 'la porte où un serveur web attend les demandes.'], ['nginx', 'un logiciel serveur web. Il se prononce « engine x ».'], ['Cache DNS', 'les réponses que le poste garde en mémoire. Une ancienne réponse peut y rester après ta réparation.']]
  },
  sources: [['Dépanner un client DNS (Microsoft)', 'https://learn.microsoft.com/windows-server/networking/dns/troubleshoot/troubleshoot-dns-client'], ['Test-NetConnection (Microsoft)', 'https://learn.microsoft.com/powershell/module/nettcpip/test-netconnection'], ['Guide du débutant nginx', 'https://nginx.org/en/docs/beginners_guide.html'], ['systemctl', 'https://www.freedesktop.org/software/systemd/man/latest/systemctl.html']], lu: '28/12/2026',

  /* f(p, w) : la réponse, tirée de l'état de l'entreprise au moment où tu poses la question */
  questions: [
    ['Que faites-vous, et quel message voyez-vous ?', (p, w) => { const r = ouvrePage(p, w); return bonne(r) ? 'J\'ouvre l\'intranet, http://intranet.tssr.lan. Ah, là, il s\'ouvre !' : `J'ouvre l'intranet, http://intranet.tssr.lan, et ${dit(r)}.`; }],
    ['Depuis quand exactement ?', () => 'Hier soir vers 17 h, l\'intranet s\'ouvrait. Ce matin en arrivant, à 8 h, plus rien.'],
    ['Vos collègues ont-ils le même problème ?', (p, w) => { const L = POSTES.filter(x => x !== w), k = L.filter(x => !bonne(ouvrePage(p, x))); return !k.length ? 'J\'ai demandé : chez les autres, l\'intranet s\'ouvre.' : k.length === L.length ? 'Oui, tout le monde. Au siège comme à l\'agence, personne n\'ouvre l\'intranet.' : `Seulement ${k.map(prenom).join(' et ')}. Pour les autres, ça marche.`; }],
    ['Et le reste, Internet par exemple ?', (p, w) => Pont.va(PME.HOTES[posteDe(w)] || posteDe(w), '8.8.8.8').ok && ['page', 'delai'].includes(Pont.web(PME.HOTES[posteDe(w)] || posteDe(w), 'http://www.exemple.fr').k) ? 'Internet marche, mes fichiers aussi. C\'est seulement l\'intranet.' : 'Non, Internet ne marche pas non plus.'],
    ['Avez-vous changé quelque chose sur votre poste ?', () => 'Non, rien. Je l\'ai allumé comme tous les matins.'],
    ['Pouvez-vous redémarrer votre poste ?', (p, w) => `Je l'ai déjà fait deux fois. ${bonne(ouvrePage(p, w)) ? 'Mais là, ça remarche.' : 'C\'est pareil.'}`]
  ],
  /* Ce qu'Alice Morel a noté la veille : trois pistes, toujours les mêmes, quelle que soit la panne */
  veille: [['17 h 40', 'Baie du siège : câbles rangés et étiquetés, ports inutiles du switch vérifiés.'], ['18 h 05', 'SRV-WEB : site de l\'intranet retouché, mises à jour de sécurité passées, redémarrage prévu dans la nuit.'], ['18 h 20', 'SRV-DC1 : ménage dans les vieux enregistrements DNS.']],

  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais ce qui ne marche pas, et pour qui.',
      a: w => [`Avant de toucher à quoi que ce soit, que dois-tu savoir ?`, 'Quatre choses : ce que la personne essaie de faire et le message exact, depuis quand, qui d\'autre est touché, ce qui marche encore.', 'Pose les quatre premières questions. Si tout le monde est touché, la panne n\'est pas sur un poste : cherche du côté du serveur ou du réseau.'] },
    { t: 'Trouve où ça casse, répare, puis fais réessayer', ok: 'L\'intranet s\'ouvre de nouveau.',
      a: (w, c) => ['Entre le navigateur et la page, il y a trois étapes : le nom, le chemin, le service. Laquelle échoue en premier ?', 'Teste dans l\'ordre, depuis un poste du siège. 1 : le nom donne-t-il l\'adresse écrite dans la documentation ? 2 : la machine répond-elle à cette adresse ? 3 : son port 80 répond-il ? Arrête-toi au premier échec.',
        `Depuis CLI-W11, en PowerShell :\nnslookup intranet.tssr.lan : demande l'adresse au DNS.\nping 192.168.10.30 : la machine répond-elle ?\nTest-NetConnection 192.168.10.30 -Port 80 : le service répond-il ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.',
      a: w => [`${prenom(w)} n'est pas du métier. Que faut-il lui dire ?`, 'Trois choses : c\'est réparé, ce qui s\'est passé en une phrase sans mot technique, quoi faire si ça recommence.', (x => `Exemple : ${x}`)(`Bonjour, l'intranet fonctionne de nouveau. Un réglage de notre côté l'empêchait de s'ouvrir, votre poste n'y est pour rien. Si cela recommence, prévenez-moi tout de suite. Bonne journée.`)] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.',
      a: (w, c) => ['Un collègue lira ces lignes dans six mois, devant la même panne. Que doit-il y trouver ?', 'La cause exacte (quelle machine, quel réglage), ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : la page s'ouvre au siège et à l'agence.`] }
  ],
  reponse: [['Tu dis que c\'est réparé', t => /march|fonctionn|repar|retabli|resolu|de nouveau|s'ouvre|accessible/.test(t)], ['Sans mot technique', t => !/\b(vlan|nginx|cname|dns|interface|shutdown|switch|ssh|systemctl|port|enregistrement|serveur web)\b/.test(t)], ['Tu dis quoi faire si ça recommence', t => /\bsi (ca|cela|le|la|l'|vous|tu|jamais|un)\b|recommenc|revien|reprodui|rappel|contact|preven|previen|hesite|signal/.test(t)]],

  C: [
    { id: 'port', k: ['diag', 'ios'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'shutdown']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'no shutdown']),
      aide: 'le nom est bon mais la machine ne répond pas : la panne est sur le chemin. Sur SW-SIEGE, « show interfaces status » montre le port de SRV-WEB éteint à la main (disabled). Pour le rallumer : enable, configure terminal, interface f0/2, no shutdown.',
      cause: 'Le port Fa0/2 de SW-SIEGE, celui de SRV-WEB, avait été éteint (shutdown).', fait: 'Port rallumé avec « no shutdown ».',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|srv-?web|f(a|astethernet)? ?0\/2/.test(t)], ['Ce qui n\'allait pas', t => /shut|eteint|ferm|desactiv|coup|disable|inactif/.test(t)]], act: t => /no shut|rallum|activ|remis|rouvert|ouvert|allum|rebranch|autre port|chang/.test(t) },
    { id: 'vlan', k: ['diag', 'vlan'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'switchport access vlan 66']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'switchport access vlan 10']),
      aide: 'le nom est bon mais la machine ne répond pas : la panne est sur le chemin. Le câble est bien branché et le port est allumé. Sur SW-SIEGE, « show vlan brief » montre le port de SRV-WEB dans le VLAN des visiteurs. Pour le remettre : enable, configure terminal, interface f0/2, switchport access vlan 10.',
      cause: 'Le port Fa0/2 de SW-SIEGE, celui de SRV-WEB, était dans le VLAN 66 (visiteurs) au lieu du VLAN 10.', fait: 'Port remis dans le VLAN 10.',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|srv-?web|f(a|astethernet)? ?0\/2/.test(t)], ['Ce qui n\'allait pas', t => /vlan/.test(t)]], act: t => /vlan|remis|chang|corrig|autre port|deplac/.test(t) },
    { id: 'conf', k: ['diag', 'lxweb'], pose: p => root(p, [`sed -i 's/index index.html;/index index.html/' ${SITE}`, 'systemctl restart nginx'], 1), sol: p => root(p, [`sed -i 's/index index.html$/index index.html;/' ${SITE}`, 'systemctl restart nginx']),
      aide: 'le nom est bon, la machine répond au ping, mais son port 80 refuse : la panne est dans le service. Sur SRV-WEB, « systemctl status nginx » montre qu\'il n\'a pas démarré, et « sudo nginx -t » donne le fichier et la ligne en faute. Il manque un point-virgule à la fin de la ligne « index » : sudo nano /etc/nginx/sites-available/intranet, puis sudo nginx -t, puis sudo systemctl restart nginx.',
      cause: 'Sur SRV-WEB, nginx ne démarrait plus : un point-virgule manquait dans /etc/nginx/sites-available/intranet.', fait: 'Point-virgule remis, configuration testée avec « nginx -t », nginx redémarré.',
      pts: [['La machine et le service en cause', t => /nginx|srv-?web|serveur web/.test(t)], ['Ce qui n\'allait pas', t => /point|virgule|;|syntaxe|configuration|\bconf\b|fichier/.test(t)]], act: t => /corrig|ajout|remis|repar|redemarr|relanc|restart|start|demarr/.test(t) },
    { id: 'stop', k: ['diag', 'lxservices'], pose: p => root(p, ['systemctl disable nginx', 'systemctl stop nginx'], 1), sol: p => root(p, ['systemctl enable --now nginx']),
      aide: 'le nom est bon, la machine répond au ping, mais son port 80 refuse : la panne est dans le service. Sur SRV-WEB, « systemctl status nginx » le montre arrêté (inactive) et non prévu au démarrage (disabled). Pour le lancer et le garder après un redémarrage : sudo systemctl enable --now nginx.',
      cause: 'Sur SRV-WEB, nginx était arrêté et n\'était plus prévu au démarrage : il n\'est pas reparti après le redémarrage de la nuit.', fait: 'nginx lancé et remis au démarrage (systemctl enable --now nginx).',
      pts: [['La machine et le service en cause', t => /nginx|srv-?web|serveur web/.test(t)], ['Ce qui n\'allait pas', t => /arret|stop|eteint|inacti|demarr|desactiv|disable/.test(t)]], act: t => /start|demarr|lanc|enable|activ|allum/.test(t) },
    { id: 'adresse', k: ['diag', 'dns'], pose: p => dns(p, () => { rec(p, 'srv-web').d = '192.168.10.31'; Pont.web('cli', U); }), sol: p => dns(p, () => { rec(p, 'srv-web').d = '192.168.10.30'; }),
      aide: 'la première étape échoue déjà : le nom mène à 192.168.10.31, alors que la documentation dit .30. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : corrige l\'adresse de srv-web. Puis, sur CLI-W11, vide les anciennes réponses gardées en mémoire : ipconfig /flushdns.',
      cause: 'Dans le DNS de SRV-DC1, srv-web menait à 192.168.10.31 au lieu de 192.168.10.30.', fait: 'Enregistrement A corrigé, cache DNS du poste vidé.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement/.test(t)], ['Ce qui n\'allait pas', t => /\.31|mauvais|fauss|ancien|incorrect|erron|pas la bonne|adresse/.test(t)]], act: t => /corrig|modif|remis|chang|\.30|supprim|recre|cree/.test(t) },
    { id: 'alias', k: ['diag', 'dns'], pose: p => dns(p, () => { zone(p).r = zone(p).r.filter(r => r.h.toLowerCase() !== 'intranet'); }), sol: p => dns(p, () => { W.dns.ajoute(p.A, zone(p), { h: 'intranet', t: 'CNAME', d: 'srv-web.tssr.lan' }); }),
      aide: 'la première étape échoue déjà : le DNS ne connaît pas le nom intranet. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : l\'alias a disparu. Recrée-le : alias (CNAME) « intranet », cible srv-web.tssr.lan. Si un poste dit encore « introuvable », ipconfig /flushdns.',
      cause: 'Dans le DNS de SRV-DC1, l\'alias intranet avait été supprimé : le nom ne menait plus nulle part.', fait: 'Alias (CNAME) intranet recréé vers srv-web.tssr.lan.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement|alias|cname/.test(t)], ['Ce qui n\'allait pas', t => /supprim|manqu|absent|efface|disparu|plus|introuvable|inconnu/.test(t)]], act: t => /cree|ajout|remis|recre|refait|retabli/.test(t) }
  ],
  bilan: {
    retenir: ['Le même message d\'utilisateur peut cacher trois pannes très différentes. Les tests dans l\'ordre les séparent en deux minutes.', '« Trop de temps à répondre » : la machine est injoignable. « N\'autorise pas la connexion » : elle est là, mais le service non. « Adresse introuvable » : c\'est le nom.', 'Réparé ne veut pas dire fini : l\'utilisateur vérifie, tu réponds, tu écris.'],
    piege: 'Commencer par le poste de la personne qui appelle. Si toute l\'entreprise est touchée, le redémarrer fait perdre du temps.',
    vrai: 'Tu ne serais pas seul : tu regarderais l\'outil de supervision et tu demanderais à la personne qui est intervenue la veille. Un navigateur qui passe par un serveur mandataire (proxy) afficherait un autre message.'
  }
}];
const get = id => T.find(x => x.id === id), cause = t => get(t.id).C[t.c];

/* ---------- Le déroulement ---------- */
/* hasard : entre 0 et 1, donné par la page (les tests choisissent). fait : les causes déjà réussies. Une cause d'une autre famille d'abord. */
function tire(id, fait, r1, r2) {
  const L = get(id).C, fam = c => c.k[1] === 'dns' ? 2 : c.k[1].startsWith('lx') ? 1 : 0, nb = c => fait.filter(i => i === L.indexOf(c)).length, nf = c => fait.filter(i => fam(L[i]) === fam(c)).length;
  const m = Math.min(...L.map(c => nf(c) * 10 + nb(c))), P = L.filter(c => nf(c) * 10 + nb(c) === m); return { c: L.indexOf(P[Math.floor(r1 * P.length)]), w: POSTES[Math.floor(r2 * POSTES.length)] };
}
/* Provoque la panne et ouvre le ticket. L'entreprise doit aller bien. */
function commence(p, id, c, w, seul) {
  get(id).C[c].pose(p); C.surveille(p.N); for (const d of Object.values(p.N.devs)) d.logq = []; return Object.assign({ id, c, w, q: {}, am: 0, ess: [], rep: { u: '', c: '', a: '', v: '' }, deb: Date.now(), av: PME.sauve(p) }, seul ? { seul: 1 } : {});
}
function demande(p, t, i) { return t.q[i] = get(t.id).questions[i][1](p, t.w); }
/* La personne réessaie. Son poste garde sa mémoire DNS, comme un vrai. */
function reessaie(p, t) {
  const r = ouvrePage(p, t.w), ok = bonne(r), der = t.ess[t.ess.length - 1], x = ok ? 'Ça y est, l\'intranet s\'ouvre. Merci !' : `J'ai réessayé, et ${dit(r)}.${der && der.x.includes(dit(r)) ? ' C\'est exactement comme tout à l\'heure.' : der ? ' Ce n\'est plus la même chose que tout à l\'heure.' : ''}`; t.ess.push({ ok: ok ? 1 : 0, x }); t.vu = ok ? 1 : 0; return { ok, x };
}
const nu = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'");
const assez = s => nu(s).replace(/[^a-z0-9]/g, '').length >= 12;
/* Les points attendus, trouvés ou non, dans la réponse et dans le compte rendu. Une aide pour se relire, pas une note. */
function points(t) {
  const K = get(t.id), c = cause(t), tout = nu([t.rep.c, t.rep.a, t.rep.v].join(' \n ')), L = (P, x) => P.map(([n, f]) => ({ n, ok: !!f(x) }));
  return { rep: L(K.reponse, nu(t.rep.u)), cr: [...L(c.pts, tout), { n: 'Ce que tu as changé', ok: !!c.act(nu(t.rep.a)) }, { n: VERIF[0], ok: !!VERIF[1](nu(t.rep.v)) }] };
}
/* Où en est le ticket : quatre étapes, vraies ou non. La troisième et la quatrième attendent la réparation. */
const etapes = t => [Object.keys(t.q).length >= 2, !!t.vu, !!t.rep.fu, !!t.rep.fc];
/* Peut-on fermer ? Rend { ok, grave, reste } */
function ferme(p, t) { const s = sante(p), e = etapes(t); return { ok: e.every(Boolean) && !s.grave.length, etapes: e, grave: s.grave, reste: s.reste }; }
/* Ce que la fermeture ajoute à l'historique */
const trace = t => `Ticket de ${G[t.w].n}, « ${get(t.id).t} ». Cause : ${t.rep.c.trim()} Fait : ${t.rep.a.trim()} Vérifié : ${t.rep.v.trim()}`;
return { T, get, cause, tire, commence, demande, reessaie, points, etapes, ferme, trace, sante, assez, vu, bonne, posteDe, prenom, POSTES, URL: U };
})();
