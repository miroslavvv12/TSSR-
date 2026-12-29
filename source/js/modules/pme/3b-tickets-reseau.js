/* =====================================================================
   Deux tickets de support côté réseau : un poste coupé de tout, une imprimante qui ne répond plus.
   Format d'un ticket : en tête de 3-tickets.js.
   ===================================================================== */
(() => {
const { sw, dns, rec, prenom, posteDe, hote, intranet, internet, imprime, DIT, POSTES } = Tickets, C = CiscoSim, W = WsNet, G = PME.GENS, S = '192.168.10.', LEARN = 'https://learn.microsoft.com/';
const cable = (p, id) => p.N.links.find(l => l[0] === id || l[2] === id), relie = (p, id) => { const q = C.linkPeer(p.N, id, 'nic'); return !p.N.devs[id].off && !!q && C._.side(p.N, q[0], q[1]).up; }, coupe = (p, id) => { cable(p, id)[4] = 1; }, rebranche = (p, id) => { cable(p, id).length = 4; };
const cli = (p, id, c) => C.exec(p.N, id, c), service = (p, r, m) => WsEx.services.regle(p.A, 'DHCPServer', { r, m });
const etendue = p => W.net(p.A).dhcp.sc.find(e => e.id === S + '0');

/* ---------- « Je n'ai plus rien sur mon ordinateur » ---------- */
const voit = w => { const a = intranet(w), b = internet(w); return a && b ? '' : !a && !b ? 'rien ne s\'ouvre, ni l\'intranet ni Internet' : a ? 'l\'intranet s\'ouvre, mais pas Internet' : 'Internet s\'ouvre, mais pas l\'intranet'; };
Tickets.voit = voit;
/* Les collègues : ceux qui ont exactement le même problème, puis ceux qui en ont un autre (pendant une matinée, deux pannes peuvent se croiser) */
const autres = w => { const v = voit(w), L = POSTES.filter(x => x !== w && voit(x)), k = L.filter(x => voit(x) === v), d = L.filter(x => voit(x) !== v), n = POSTES.length - 1; return k.length === n ? 'Oui, plus personne n\'a rien.' : k.length ? `Il y a aussi ${k.map(prenom).join(' et ')}. Pour les autres, ça marche.` : !d.length ? 'Non, chez les autres tout marche. Il n\'y a que moi.' : `Non, il n'y a que moi à avoir ça. Chez ${d.length === n ? 'les autres' : d.map(prenom).join(' et ')}, ${voit(d[0])}.`; };
/* Ce qui manque encore à cette personne-là. Une panne que tout le monde partage n'est plus celle de son poste. */
const partage = w => { const v = voit(w); return !!v && POSTES.every(x => voit(x) === v); }, manque = w => partage(w) ? '' : voit(w);
Tickets.ajoute({
  id: 'poste', t: 'Je n\'ai plus rien sur mon ordinateur', min: 20, sav: 'diag',
  msg: w => `Bonjour,\nJe n'ai plus rien sur mon ordinateur depuis ce matin. C'est urgent, j'ai un devis à envoyer.\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nMon ordinateur s\'allume, mais ce matin il ne sert plus à rien. Vous pouvez regarder ?', 'Bonjour,\nTout est bloqué chez moi depuis mon arrivée, et j\'ai du travail qui attend.'],
  but: 'Tu sauras dire pourquoi un seul poste est coupé, en lisant ses réglages avant de toucher au reste du réseau.', pre: 'lire le résultat d\'ipconfig : adresse, masque, passerelle, DNS.',
  notion: {
    p: ['Pour travailler, un poste a besoin de quatre choses : un lien (câble, prise), une adresse, une passerelle pour sortir de son réseau, un DNS pour trouver les noms. S\'il en manque une, la personne dit « je n\'ai plus rien ».',
      'Quand une seule personne est touchée, commence par son poste : ipconfig /all montre les quatre d\'un coup. Compare avec la documentation.'],
    schema: '1. LE LIEN\n   voyant allumé ?\n\n2. L\'ADRESSE\n   bon réseau ?\n   169.254.x.x : le poste\n   n\'a rien reçu\n\n3. LA PASSERELLE\n   celle de la\n   documentation ?\n\n4. LE DNS\n   nslookup répond ?',
    mots: [['Passerelle', 'le routeur par lequel le poste sort de son réseau.'], ['DHCP', 'le service qui donne au poste son adresse, sa passerelle et son DNS.'], ['169.254.x.x (APIPA)', 'l\'adresse qu\'un poste se donne tout seul quand aucun serveur DHCP ne lui répond. Il ne peut parler à presque personne avec.'], ['Bail', 'la durée pendant laquelle le poste garde l\'adresse reçue. Un poste déjà allumé peut donc marcher encore quand le DHCP est en panne.'], ['Étendue', 'la plage d\'adresses qu\'un serveur DHCP distribue.']] },
  sources: [['Dépanner DHCP (Microsoft)', LEARN + 'troubleshoot/windows-server/networking/troubleshoot-dhcp-guidance'], ['Adresse automatique sans DHCP (Microsoft)', LEARN + 'windows-server/troubleshoot/how-to-use-automatic-tcpip-addressing-without-a-dh'], ['Dépanner un client DNS (Microsoft)', LEARN + 'windows-server/networking/dns/troubleshoot/troubleshoot-dns-client']], lu: '28/12/2026',
  tirage: 'Cinq pannes possibles. Avant d\'ouvrir une machine, cherche qui est touché : une personne, un étage, tout le monde ?',
  qui: c => c.id === 'passerelle' || c.id === 'dns' ? ['jbernard', 'tleroy'] : ['nroux', 'spetit'],
  cles: [0, 2],
  questions: [
    ['Que voyez-vous exactement ?', (p, w) => voit(w) ? `J'ouvre le navigateur, et ${voit(w)}. L'ordinateur, lui, s'allume normalement.` : 'Ah, là, tout s\'ouvre !'],
    ['Depuis quand ?', () => 'Depuis que je l\'ai allumé, ce matin à 8 h. Hier soir, tout marchait.'],
    ['Vos collègues ont-ils le même problème ?', (p, w) => autres(w)],
    ['Le câble réseau est-il branché, et son voyant allumé ?', (p, w) => relie(p, posteDe(w)) ? 'Oui, le câble est là et le petit voyant clignote.' : 'Le petit voyant est éteint. Je ne sais pas si c\'est normal.'],
    ['Quelqu\'un a-t-il touché à votre poste ?', () => 'Un prestataire a fait le tour des bureaux hier soir. Je ne sais pas ce qu\'il a fait.'],
    ['Avez-vous essayé de le redémarrer ?', (p, w) => `Oui, deux fois. ${voit(w) ? 'C\'est pareil.' : 'Mais là, ça remarche.'}`]
  ],
  gestes: [
    ['Redémarrer son poste', (p, t) => { const d = p.N.devs[posteDe(t.w)]; if (d.dhcp && relie(p, d.id)) cli(p, d.id, 'ipconfig /renew'); return 'C\'est fait, il a redémarré. Je vous laisse me dire si je réessaie.'; }],
    ['Remettre le câble dans la prise', (p, t) => { const id = posteDe(t.w); if (!cable(p, id)[4]) return 'Je l\'ai enlevé et remis. Il était déjà bien enfoncé.'; rebranche(p, id); if (p.N.devs[id].dhcp) cli(p, id, 'ipconfig /renew'); return 'Il pendait derrière le bureau ! Je l\'ai remis, le voyant s\'est allumé.'; }]
  ],
  hyp: [
    { id: 'lien', t: 'Son poste n\'est plus relié au réseau', te: /ipconfig|fenêtre de|sh(ow?)? (int|mac)|ping|test vers/ }, { id: 'recu', t: 'Son poste n\'a pas reçu d\'adresse', te: /ipconfig|dhcp|fenêtre de|get-service/ },
    { id: 'sortie', t: 'Son poste ne sait pas sortir de son réseau', te: /ipconfig|route|ping|tracert|fenêtre de|test vers/ }, { id: 'noms', t: 'Son poste ne trouve plus les noms', te: /nslookup|ping|ipconfig|curl|navigateur|fenêtre de|resolve-dns/ },
    { id: 'tout', t: 'Tout le réseau de l\'entreprise est coupé', te: /ping|test vers|navigateur|curl|sh(ow?)? ip/ }],
  essai: (p, t) => { const v = manque(t.w), g = voit(t.w); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : g ? `Mon ordinateur remarche. Il reste ce que tout le monde a : ${g}.` : 'Ça y est, l\'intranet et Internet s\'ouvrent. Merci !' }; }, va: (p, t) => !manque(t.w),
  veille: [['17 h 30', 'Prestataire présent dans les bureaux du siège et de l\'agence : nettoyage et étiquetage des postes.'], ['18 h 10', 'SRV-DC1 : mises à jour de sécurité, services relus un par un.'], ['18 h 30', 'Étage : bureaux déplacés pour l\'électricien.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais que ce poste est seul touché.', a: () => ['Une seule personne ou toute l\'entreprise ? La réponse change tout.', 'Demande ce qui s\'ouvre encore, puis si les collègues ont le même problème. Le voyant du câble se vérifie aussi par téléphone.', 'Pose les questions 1, 3 et 4. Si les autres travaillent, le réseau de l\'entreprise marche : regarde ce poste, pas les routeurs.'] },
    { t: 'Trouve ce qui manque à ce poste, répare, puis fais réessayer', ok: 'Le poste travaille de nouveau.',
      a: (w, c) => ['De quatre choses, laquelle manque : le lien, l\'adresse, la passerelle, le DNS ?', `Sur le plan, ouvre ${posteDe(w)}, puis son invite de commandes. Lis ses réglages et compare-les, ligne par ligne, avec la documentation et avec un poste qui marche.`, `Sur ${posteDe(w)} :\nipconfig /all : adresse, passerelle et DNS du poste.\nping de sa passerelle : le poste peut-il sortir ?\nnslookup intranet.tssr.lan : trouve-t-il les noms ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} attend pour travailler. Que veut-on savoir à ce moment-là ?`, 'Trois choses : c\'est réparé, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence.', 'Exemple : Bonjour, votre ordinateur marche de nouveau, vous pouvez reprendre votre travail. Un réglage du réseau avait changé hier soir. Si cela recommence, prévenez-moi tout de suite.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Un collègue aura le même appel un jour. Qu\'est-ce qui lui ferait gagner vingt minutes ?', 'La cause exacte (quelle machine, quel réglage, quelle valeur), ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : l'intranet et Internet s'ouvrent sur ${posteDe(w)}.`] }
  ],
  reponse: DIT, verif: ['Comment tu as vérifié', t => /intranet|internet|page|site|ping|ipconfig|reessa/.test(t) && /ouvr|affich|march|fonctionn|repond|test|verifi|ok|bon/.test(t)], verifie: 'L\'intranet et Internet s\'ouvrent sur le poste de la personne.',
  C: [
    { id: 'passerelle', f: 0, h: 'sortie', z: /^PC-AG[12] : réglages/, k: ['diag', 'ip'], V: ['192.168.20.1', '192.168.20.245', '192.168.20.25'], pose: (p, w, v) => { p.N.devs[posteDe(w)].gw = C.ip2n(v); }, sol: (p, w) => { p.N.devs[posteDe(w)].gw = C.ip2n('192.168.20.254'); },
      aide: 'l\'adresse est bonne, mais la passerelle du poste est 192.168.20.1. La documentation dit 192.168.20.254. Corrige-la dans les réglages du poste, sur le plan.', cause: 'La passerelle du poste était 192.168.20.1 au lieu de 192.168.20.254 : il ne pouvait plus sortir de l\'agence.', fait: 'Passerelle remise à 192.168.20.254.',
      pts: [['Le poste en cause', t => /pc-?ag|poste|ordinateur/.test(t)], ['Ce qui n\'allait pas', t => /passerelle|gateway|20\.1\b/.test(t)]], act: t => /passerelle|\.254|corrig|remis|modif|chang/.test(t) },
    { id: 'dns', f: 1, h: 'noms', z: /^PC-AG[12] : réglages/, k: ['diag', 'dns'], pose: (p, w) => { p.N.devs[posteDe(w)].dns = C.ip2n('192.168.20.254'); }, sol: (p, w) => { p.N.devs[posteDe(w)].dns = C.ip2n(S + '10'); },
      aide: 'l\'adresse et la passerelle sont bonnes, ping 192.168.10.10 répond, mais nslookup échoue : le DNS du poste est 192.168.20.254, un routeur qui ne connaît pas les noms. Mets 192.168.10.10 dans les réglages du poste, sur le plan.', cause: 'Le DNS du poste était 192.168.20.254 (le routeur) au lieu de 192.168.10.10 (SRV-DC1) : il ne trouvait plus aucun nom.', fait: 'DNS du poste remis à 192.168.10.10.',
      pts: [['Le poste en cause', t => /pc-?ag|poste|ordinateur/.test(t)], ['Ce qui n\'allait pas', t => /dns|noms?\b/.test(t)]], act: t => /dns|\.10\b|corrig|remis|modif|chang/.test(t) },
    { id: 'cable', f: 2, h: 'lien', z: /^(Câble PC-|SW-ETAGE : configuration|PC-(RH|COMPTA))/, k: ['diag', 'cablage'], pose: (p, w) => { coupe(p, posteDe(w)); }, sol: (p, w) => { rebranche(p, posteDe(w)); if (!intranet(w)) cli(p, posteDe(w), 'ipconfig /renew'); },
      aide: 'le voyant est éteint : le câble du poste est débranché. Rebranche-le sur le plan, ou demande à la personne de le remettre dans la prise.', cause: 'Le câble réseau du poste était débranché depuis le déplacement des bureaux.', fait: 'Câble rebranché, voyant allumé.',
      pts: [['Le poste en cause', t => /pc-?(rh|compta)|poste|ordinateur|bureau/.test(t)], ['Ce qui n\'allait pas', t => /cable|branch|prise|voyant|lien/.test(t)]], act: t => /branch|remis|remet|chang|cable/.test(t) },
    { id: 'service', f: 3, h: 'recu', z: /^(SRV-DC1 : services|PC-(RH|COMPTA))/, k: ['diag', 'dhcp'], pose: (p, w) => { service(p, 0, 'Manual'); cli(p, posteDe(w), 'ipconfig /release'); cli(p, posteDe(w), 'ipconfig /renew'); }, sol: (p, w) => { service(p, 1, 'Automatic'); cli(p, posteDe(w), 'ipconfig /renew'); },
      aide: 'le poste a une adresse en 169.254 : personne ne lui a répondu. Les autres marchent encore sur leur ancien bail. Sur SRV-DC1, le service Serveur DHCP est arrêté : Set-Service DHCPServer -StartupType Automatic, puis Start-Service DHCPServer. Ensuite, sur le poste, ipconfig /renew, ou fais-le redémarrer.', cause: 'Le service Serveur DHCP de SRV-DC1 était arrêté : le poste, rallumé ce matin, n\'a pas reçu d\'adresse (169.254).', fait: 'Service lancé et remis en démarrage automatique, adresse redemandée sur le poste.',
      pts: [['La machine et le service en cause', t => /dhcp|srv-?dc1/.test(t)], ['Ce qui n\'allait pas', t => /arret|stop|eteint|169|pas d'adresse|pas recu|demarr/.test(t)]], act: t => /start|demarr|lanc|relanc|activ|automati|renew/.test(t) },
    { id: 'etendue', f: 3, h: 'recu', z: /^(SRV-DC1 : DHCP|PC-(RH|COMPTA))/, k: ['diag', 'dhcp'], pose: (p, w) => { etendue(p).on = 0; cli(p, posteDe(w), 'ipconfig /release'); cli(p, posteDe(w), 'ipconfig /renew'); }, sol: (p, w) => { etendue(p).on = 1; cli(p, posteDe(w), 'ipconfig /renew'); },
      aide: 'le poste a une adresse en 169.254 : personne ne lui a répondu. Sur SRV-DC1, le service DHCP tourne, mais son étendue est désactivée. Fenêtre DHCP, clic droit sur l\'étendue, Activer (ou Set-DhcpServerv4Scope 192.168.10.0 -State Active). Ensuite, sur le poste, ipconfig /renew, ou fais-le redémarrer.', cause: 'Sur SRV-DC1, l\'étendue DHCP du siège était désactivée : le poste, rallumé ce matin, n\'a pas reçu d\'adresse (169.254).', fait: 'Étendue réactivée, adresse redemandée sur le poste.',
      pts: [['La machine et le service en cause', t => /dhcp|srv-?dc1/.test(t)], ['Ce qui n\'allait pas', t => /etendue|scope|desactiv|inacti|169|pas d'adresse|pas recu/.test(t)]], act: t => /activ|active|renew|remis|retabli/.test(t) }
  ],
  bilan: {
    retenir: ['Une seule personne touchée : ses réglages d\'abord. Tout le monde : le serveur ou le réseau d\'abord.', 'Une adresse en 169.254 veut dire « j\'ai demandé, personne n\'a répondu ». Cherche du côté du câble ou du serveur DHCP, pas du poste.', 'Une panne du DHCP avance sans bruit : les postes allumés gardent leur adresse, puis tombent un par un.'],
    piege: 'Donner une adresse fixe au poste pour « dépanner vite ». Ça marche aujourd\'hui, et la vraie panne reste : demain, un autre poste tombera.',
    vrai: 'Tu prendrais la main à distance ou tu irais sur place. Windows retente aussi sa demande d\'adresse tout seul, au bout de quelques minutes. Le simulateur, lui, attend ipconfig /renew ou un redémarrage.' }
});

/* ---------- « L'imprimante boude encore » ---------- */
const imp = p => p.N.devs.IMP1, hors = w => imprime(w) ? 'mon document reste en attente, et l\'imprimante est marquée « Hors connexion »' : '';
Tickets.ajoute({
  id: 'imprimante', t: 'L\'imprimante boude encore', min: 20, sav: 'diag',
  msg: w => `Bonjour,\nL'imprimante boude encore. J'ai une pile de documents à sortir avant midi.\nMerci d'avance,\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nJe lance mes documents, et rien ne sort. On fait comment ?', 'Bonjour,\nIl me faut des papiers signés pour midi, et la machine ne veut rien savoir.'],
  but: 'Tu sauras distinguer une imprimante arrêtée, une imprimante injoignable et une imprimante cherchée au mauvais endroit.', pre: 'ping et nslookup. Le reste est donné par l\'aide.',
  notion: {
    p: ['Une imprimante réseau est une machine comme une autre : elle a une alimentation, un câble, une adresse et un nom. Le poste cherche son nom, trouve une adresse, puis lui envoie le document.', 'La question la plus rapide se pose par téléphone : « Est-elle allumée, et que dit son écran ? ». Ensuite, compare l\'adresse affichée avec la documentation.'],
    schema: 'poste\n  | 1. imp1.tssr.lan ?\n  v\nDNS -> 192.168.10.40\n  | 2. cette adresse\n  v\nIMP1\n  allumée ? reliée ?\n  a-t-elle bien .40 ?',
    mots: [['File d\'attente', 'la liste des documents qui attendent leur tour sur le poste.'], ['Hors connexion', 'le poste n\'arrive pas à parler à l\'imprimante.'], ['Adresse fixe', 'une adresse réglée à la main, qui ne change pas. Une imprimante en a besoin : tous les postes la cherchent au même endroit.'], ['Enregistrement A', 'la ligne du DNS qui donne l\'adresse d\'un nom.']] },
  sources: [['Dépanner l\'impression (Microsoft)', LEARN + 'troubleshoot/windows-server/printing/troubleshoot-printing-and-best-practices'], ['Dépanner un client DNS (Microsoft)', LEARN + 'windows-server/networking/dns/troubleshoot/troubleshoot-dns-client']], lu: '28/12/2026',
  tirage: 'Quatre pannes possibles. Le simulateur ne joue pas l\'impression elle-même (pilote, file d\'attente, papier) : il vérifie que chaque poste trouve l\'imprimante et peut lui parler.',
  cles: [2, 3],
  questions: [
    ['Que se passe-t-il quand vous imprimez ?', (p, w) => hors(w) ? `Rien ne sort : ${hors(w)}.` : 'Ah, ça sort !'],
    ['Depuis quand ?', () => 'Depuis ce matin. Hier après-midi, j\'ai imprimé sans problème.'],
    ['Vos collègues ont-ils le même problème ?', (p, w) => { const k = POSTES.filter(x => x !== w && imprime(x)); return k.length === POSTES.length - 1 ? 'Oui, personne n\'arrive à imprimer.' : k.length ? `Oui, ${k.map(prenom).join(' et ')} aussi.` : 'Non, les autres impriment.'; }],
    ['Pouvez-vous aller voir l\'imprimante : est-elle allumée ?', p => imp(p).off ? 'J\'y suis. L\'écran est noir, il n\'y a aucun voyant.' : 'J\'y suis. Elle est allumée, l\'écran dit « Prête ».'],
    ['Que dit son écran, dans le menu Réseau ?', p => imp(p).off ? 'Rien, l\'écran est noir.' : `Il est écrit : adresse ${C.n2ip(imp(p).ip)}, liaison ${relie(p, 'IMP1') ? 'active' : 'absente'}.`],
    ['Y a-t-il du papier et de l\'encre ?', () => 'Oui, j\'ai regardé en premier.']
  ],
  gestes: [['Appuyer sur le bouton Marche de l\'imprimante', p => { if (!imp(p).off) return 'Elle était déjà allumée. Je n\'ai rien fait de plus.'; delete imp(p).off; return 'Elle démarre… Voilà, l\'écran dit « Prête ».'; }], ['Remettre le câble réseau de l\'imprimante', p => { if (!cable(p, 'IMP1')[4]) return 'Je l\'ai enlevé et remis. Il était bien branché.'; rebranche(p, 'IMP1'); return 'C\'est remis.'; }]],
  hyp: [
    { id: 'courant', t: 'L\'imprimante est éteinte', te: /ping|fenêtre de|test vers|test-net|sh(ow?)? (int|mac)/ }, { id: 'lien', t: 'L\'imprimante n\'est plus reliée au réseau', te: /ping|sh(ow?)? (int|mac|vlan|run)|test vers|fenêtre de/ },
    { id: 'adresse', t: 'L\'imprimante a changé d\'adresse', te: /ping|fenêtre de|arp|ipconfig|nslookup|test vers/ }, { id: 'nom', t: 'Les postes la cherchent au mauvais endroit', te: /nslookup|dns|ping\s+(-\S+\s+)*[a-z]|resolve|dig|navigateur/ },
    { id: 'poste', t: 'Seul son poste a un problème', te: /^pc-|^cli|navigateur/ }],
  essai: (p, t) => { const v = hors(t.w); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : 'Ça sort ! Merci, je vais pouvoir finir à temps.' }; }, va: (p, t) => !imprime(t.w),
  veille: [['17 h 20', 'Rez-de-chaussée du siège : imprimante nettoyée et déplacée de deux mètres.'], ['18 h 05', 'SRV-DC1 : vieux noms retirés du DNS.'], ['18 h 25', 'Baie du siège : ports du switch vérifiés.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais qui est touché, et ce que dit l\'imprimante.', a: () => ['Si personne n\'imprime, est-ce la faute d\'un poste ?', 'Demande si les collègues impriment, puis fais regarder l\'imprimante : allumée, message, adresse affichée.', 'Pose les questions 3, 4 et 5. L\'adresse lue sur l\'écran se compare avec la documentation : 192.168.10.40.'] },
    { t: 'Trouve où ça casse, répare, puis fais réessayer', ok: 'Les documents sortent.',
      a: (w, c) => ['Où s\'arrête le document : au nom, sur le chemin, ou devant l\'imprimante ?', 'Trois tests, dans l\'ordre. 1 : le nom imp1 donne-t-il l\'adresse de la documentation ? 2 : cette adresse répond-elle ? 3 : l\'écran de l\'imprimante montre-t-il la même adresse ?', `Depuis PC-ADMIN ou CLI-W11 :\nnslookup imp1.tssr.lan : où les postes la cherchent.\nping 192.168.10.40 : répond-elle à cette adresse ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} attend ses documents. Que faut-il lui dire en premier ?`, 'Que ça marche, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence. Pense aux documents déjà en attente : ils vont sortir.', 'Exemple : Bonjour, l\'imprimante fonctionne de nouveau, vos documents en attente vont sortir. Elle n\'était plus joignable depuis hier soir. Si cela recommence, prévenez-moi avant de renvoyer vos documents.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['« Encore » : ce ticket reviendra. Que doit savoir le prochain technicien ?', 'La cause exacte, ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : un document sort, depuis le siège et depuis l'agence.`] }
  ],
  reponse: DIT, verif: ['Comment tu as vérifié', t => /imprim|document|page|ping|nslookup|sort/.test(t) && /sort|imprim|march|fonctionn|repond|test|verifi|ok|bon/.test(t)], verifie: 'Un document sort, depuis le siège et depuis l\'agence.',
  C: [
    { id: 'eteinte', f: 0, h: 'courant', z: /^IMP1 : alimentation/, k: ['diag'], pose: p => { imp(p).off = true; }, sol: p => { delete imp(p).off; },
      aide: 'l\'imprimante est éteinte. Rallume-la sur le plan, ou demande à la personne d\'appuyer sur Marche.', cause: 'L\'imprimante IMP1 était éteinte depuis son déplacement.', fait: 'Imprimante rallumée.',
      pts: [['La machine en cause', t => /imp1|imprimante/.test(t)], ['Ce qui n\'allait pas', t => /etein|courant|arret|aliment|debranch/.test(t)]], act: t => /allum|marche|demarr|branch/.test(t) },
    { id: 'adresse', f: 1, h: 'adresse', z: /^IMP1 : réglages/, k: ['diag', 'ip'], V: ['192.168.10.45', '192.168.10.41', '192.168.10.14'], pose: (p, w, v) => { imp(p).ip = C.ip2n(v); }, sol: p => { imp(p).ip = C.ip2n(S + '40'); },
      aide: 'l\'écran de l\'imprimante montre 192.168.10.45. La documentation dit 192.168.10.40, et c\'est là que les postes la cherchent. Remets .40 dans les réglages d\'IMP1, sur le plan.', cause: 'L\'imprimante IMP1 avait l\'adresse 192.168.10.45 au lieu de 192.168.10.40.', fait: 'Adresse remise à 192.168.10.40.',
      pts: [['La machine en cause', t => /imp1|imprimante/.test(t)], ['Ce qui n\'allait pas', t => /adresse|\bip\b|\.45/.test(t)]], act: t => /adresse|\.40|remis|corrig|modif|chang/.test(t) },
    { id: 'nom', f: 2, h: 'nom', z: /^SRV-DC1 : DNS/, k: ['diag', 'dns'], V: ['192.168.10.45', '192.168.10.14', '192.168.10.41'], pose: (p, w, v) => dns(p, () => { rec(p, 'imp1').d = v; imprime('pgirard'); }), sol: p => dns(p, () => { rec(p, 'imp1').d = S + '40'; }),
      aide: 'l\'imprimante est allumée, avec la bonne adresse, et elle répond au ping. Mais nslookup imp1.tssr.lan donne 192.168.10.45. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : corrige imp1. Puis ipconfig /flushdns sur CLI-W11.', cause: 'Dans le DNS de SRV-DC1, imp1 menait à 192.168.10.45 au lieu de 192.168.10.40 : les postes cherchaient l\'imprimante au mauvais endroit.', fait: 'Enregistrement A corrigé, cache DNS du poste vidé.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement/.test(t)], ['Ce qui n\'allait pas', t => /\.45|mauvais|fauss|ancien|incorrect|erron|adresse/.test(t)]], act: t => /corrig|modif|remis|chang|\.40|supprim|recre|cree/.test(t) },
    { id: 'port', f: 3, h: 'lien', z: /^(SW-SIEGE : configuration|Câble IMP1)/, k: ['diag', 'ios'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/5', 'shutdown']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/5', 'no shutdown']),
      aide: 'l\'imprimante est allumée, mais son écran dit « liaison absente ». Son câble arrive sur SW-SIEGE, port Fa0/5 : « show interfaces status » le montre éteint (disabled). Pour le rallumer : enable, configure terminal, interface f0/5, no shutdown.', cause: 'Le port Fa0/5 de SW-SIEGE, celui de l\'imprimante, avait été éteint (shutdown).', fait: 'Port rallumé avec « no shutdown ».',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|imp1|imprimante|f(a|astethernet)? ?0\/5/.test(t)], ['Ce qui n\'allait pas', t => /shut|eteint|ferm|desactiv|coup|disable|inactif/.test(t)]], act: t => /no shut|rallum|activ|remis|rouvert|ouvert|allum|autre port|chang/.test(t) }
  ],
  bilan: {
    retenir: ['« Est-elle allumée ? » n\'est pas une question bête : c\'est la plus rapide, et souvent la bonne.', 'Compare trois adresses : celle de la documentation, celle du DNS, celle de l\'écran. Elles doivent être les mêmes.', 'Si personne n\'imprime, laisse les postes tranquilles : cherche ce qu\'ils ont en commun.'],
    piege: 'Réinstaller l\'imprimante sur le poste de la personne. Une heure de travail, et le problème est toujours là, puisqu\'il n\'est pas sur le poste.',
    vrai: 'Il faudrait aussi regarder ce que le simulateur ne joue pas : le service Spouleur d\'impression, le pilote, la file d\'attente bloquée par un document, le papier. Souvent, un serveur d\'impression se trouve entre les postes et l\'imprimante.' }
});
})();
