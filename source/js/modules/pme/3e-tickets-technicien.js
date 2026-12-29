/* =====================================================================
   Trois tickets de niveau technicien (niv: 2) : la panne traverse le réseau, Windows et Linux, et il faut parfois passer la main.
   En plus du format décrit en tête de 3-tickets.js :
     cause.h peut être une liste : deux pannes à la fois, donc deux bonnes hypothèses
     cause.esc : à qui il FAUT passer le ticket (la panne n'est pas chez nous) ; cause.rep : ce que cette personne répond
     cause.piste : ce qu'Alice répond si on lui demande de l'aide. Elle ne nomme jamais la cause.
   L'escalade est jouée par Tickets.escalade ; la note la compte (4-demarche.js).
   ===================================================================== */
(() => {
const { sw, root, dns, prenom, posteDe, intranet, internet, voit, vu, hote, DIT, POSTES } = Tickets, C = CiscoSim, W = WsNet, G = PME.GENS, S = '192.168.10.', LEARN = 'https://learn.microsoft.com/';
const AGENCE = ['jbernard', 'tleroy'], SIEGE = POSTES.filter(w => !AGENCE.includes(w)), VERIF = ['Comment tu as vérifié', t => /intranet|internet|page|site|ping|agence|siege|poste|reessa/.test(t) && /ouvr|affich|march|fonctionn|repond|test|verifi|bon/.test(t)];
const NIV2 = 'les tickets de support, et de quoi lire une table de routage (show ip route), un pare-feu et l\'état d\'un service.';

/* ---------- « À l'agence, on ne peut plus travailler » ---------- */
const IFACE = '/etc/network/interfaces', NFT = '/etc/nftables.conf', REGLE = 'ip saddr != 192.168.10.0/24 tcp dport 80 drop';
const PFDNS = ['DNSSrv-DNS-UDP-In', 'DNSSrv-DNS-TCP-In'], pare = (p, ra) => { for (const id of PFDNS) WsPf.change(p.A, WsPf.trouve(p.A, id), { ra: [ra] }); };
Tickets.ajoute({
  id: 'agence', niv: 2, t: 'À l\'agence, on ne peut plus travailler', min: 35, sav: 'diag',
  msg: w => `Bonjour,\nÀ l'agence, on ne peut plus travailler depuis ce matin. J'ai appelé le siège, eux ne voient rien d'anormal. Vous pouvez regarder ?\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nL\'agence est à l\'arrêt ce matin. Au siège, on me dit que tout va bien. Quelqu\'un s\'en occupe ?', 'Bonjour,\nOn a un problème à l\'agence, et pas qu\'un petit. Vous pouvez regarder avant l\'arrivée des clients ?'],
  but: 'Tu sauras suivre une demande d\'un site à l\'autre, aller et retour, et dire quelle machine l\'arrête.', pre: NIV2,
  notion: {
    p: ['Un poste de l\'agence traverse quatre zones : son site, la liaison, le réseau du siège, puis le serveur. Le siège, lui, ne traverse rien. Si l\'agence seule est coupée, cherche ce qui la traite autrement : une route, une passerelle, une règle de pare-feu.',
      'Une réponse doit savoir revenir. Le serveur reçoit bien la demande de l\'agence, mais s\'il n\'a pas la bonne passerelle, ou si un routeur n\'a pas la route du retour, la réponse se perd. Vu de l\'agence, c\'est le même silence.',
      'Le ping et le service se testent à part. Un ping qui passe et une page qui ne vient pas : regarde le pare-feu du serveur.'],
    schema: 'PC-AG1\n  | sa passerelle\n  v\nR-AGENCE\n  | liaison 10.0.0.0/30\n  v\nR-SIEGE\n  | VLAN 10\n  v\nSRV-DC1 ou SRV-WEB\n  | passerelle, pare-feu\n  v\net retour, par le même\nchemin à l\'envers',
    mots: [['Route', 'une ligne du routeur : « pour aller dans ce réseau, passe par là ».'], ['Route du retour', 'celle dont la réponse a besoin. Elle se règle sur l\'autre routeur.'], ['Passerelle', 'le routeur par lequel une machine sort de son réseau. Un serveur en a besoin aussi, pour répondre aux autres sites.'], ['LocalSubnet', 'dans une règle du pare-feu Windows : seulement les machines du même réseau.'], ['nftables', 'le pare-feu de Debian. « nft list ruleset » montre ses règles, /etc/nftables.conf celles du prochain démarrage.']] },
  sources: [['Règles du pare-feu Windows (Microsoft)', LEARN + 'windows/security/operating-system-security/network-security/windows-firewall/rules'], ['Gérer les règles de nftables', 'https://wiki.nftables.org/wiki-nftables/index.php/Simple_rule_management'], ['nftables sous Debian', 'https://wiki.debian.org/nftables']], lu: '29/12/2026',
  tirage: 'Cinq pannes possibles, sur un routeur, un serveur Windows ou un serveur Linux. Le siège travaille : la différence entre les deux sites est ta meilleure piste.',
  qui: () => AGENCE, cles: [0, 2],
  questions: [
    ['Que voyez-vous exactement ?', (p, w) => voit(w) ? `J'ouvre le navigateur, et ${voit(w)}.` : 'Ah, là, tout s\'ouvre !'],
    ['Depuis quand ?', () => 'Depuis l\'ouverture, à 8 h. Hier soir, tout marchait.'],
    ['Votre collègue de l\'agence a-t-il la même chose ?', (p, w) => { const x = AGENCE.find(y => y !== w); return voit(x) === voit(w) && voit(w) ? `Oui, ${prenom(x)} a exactement la même chose que moi.` : voit(x) ? `Pas tout à fait. Chez ${prenom(x)}, ${voit(x)}.` : `Non, chez ${prenom(x)}, tout marche.`; }],
    ['Que dit le siège, précisément ?', () => { const L = SIEGE.filter(voit); return !L.length ? 'Ils ont vérifié avec moi : chez eux, l\'intranet et Internet s\'ouvrent.' : `En insistant, ils ont fini par voir quelque chose : chez ${L.map(prenom).join(', ')}, ${voit(L[0])}.`; }],
    ['Quelqu\'un a-t-il touché au matériel de l\'agence ?', () => 'Non, personne. L\'armoire est fermée à clé, et toutes les lumières clignotent.'],
    ['Avez-vous redémarré vos postes ?', (p, w) => `Oui, tous les deux. ${voit(w) ? 'C\'est pareil.' : 'Et là, ça remarche.'}`]
  ],
  essai: (p, t) => { const v = voit(t.w); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : 'Ça y est, l\'intranet et Internet s\'ouvrent. L\'agence peut travailler, merci !' }; }, va: (p, t) => !voit(t.w),
  hyp: [
    { id: 'poste', t: 'Les postes de l\'agence sont mal réglés', te: /^pc-ag\d (ipconfig|fenêtre de)/ }, { id: 'liaison', t: 'Le chemin entre l\'agence et le siège est coupé', te: /^r-(siege|agence) |tracert|traceroute|10\.0\.0\.|192\.168\.20\.|\bping|test vers/ },
    { id: 'noms', t: 'Le serveur de noms ne répond plus à l\'agence', te: /nslookup|resolve-dns|\bdig |\bhost |^srv-dc1 |192\.168\.10\.10\b|srv-dc1/ }, { id: 'web', t: 'Le serveur de l\'intranet ne répond plus à l\'agence', te: /^srv-web |192\.168\.10\.30|srv-web|intranet|curl|navigateur/ },
    { id: 'sortie', t: 'L\'accès à Internet est coupé', te: /8\.8\.8\.8|exemple|203\.0\.113/ }],
  veille: [['17 h 20', 'R-SIEGE et R-AGENCE : configurations relues et nettoyées.'], ['17 h 50', 'SRV-WEB : réglages réseau et pare-feu revus.'], ['18 h 15', 'SRV-DC1 : pare-feu et services contrôlés.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais que toute l\'agence est touchée, et ce qui s\'ouvre encore.', a: () => ['Un poste, ou tout le site ? Et tout est coupé, ou seulement une chose ?', 'Demande ce qui s\'ouvre encore à l\'agence, si le collègue a la même chose, et ce que voit le siège.', 'Pose les questions 1, 3 et 4. Si Internet s\'ouvre mais pas l\'intranet, la liaison marche : ne cherche plus de ce côté.'] },
    { t: 'Trouve qui arrête la demande, répare, puis fais réessayer', ok: 'L\'agence travaille de nouveau.',
      a: (w, c) => ['Jusqu\'où va la demande de l\'agence, et la réponse sait-elle revenir ?', `Pars de ${posteDe(w)}. 1 : ping vers chaque serveur du siège. 2 : s'il échoue, regarde les routes des deux routeurs, puis la passerelle du serveur. 3 : s'il passe, teste le service lui-même : le nom, puis la page. Un service muet sur une machine qui répond, c'est souvent un pare-feu.`,
        `Sur ${posteDe(w)} :\nping 192.168.10.10 et ping 192.168.10.30 : les deux serveurs répondent-ils ?\nnslookup intranet.tssr.lan : le DNS répond-il ?\ntracert 192.168.10.30 : où la demande s'arrête-t-elle ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} parle pour toute l'agence. Que doit-on savoir là-bas ?`, 'Trois choses : c\'est réparé pour toute l\'agence, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence.', 'Exemple : Bonjour, l\'agence peut de nouveau travailler. Un réglage changé hier soir au siège vous bloquait, votre matériel n\'y est pour rien. Si cela recommence, prévenez-moi tout de suite.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Le siège ne voyait rien. Pourquoi l\'agence, et elle seule ?', 'La cause exacte (quelle machine, quel réglage), pourquoi seule l\'agence était touchée, ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : l'intranet et Internet s'ouvrent à l'agence et au siège.`] }
  ],
  reponse: DIT, verif: VERIF, verifie: 'L\'intranet et Internet s\'ouvrent à l\'agence et au siège.',
  C: [
    { id: 'route', f: 0, h: 'liaison', z: /^R-(SIEGE|AGENCE) : configuration/, k: ['diag', 'routage'], pose: p => sw(p, 'R-SIEGE', ['no ip route 192.168.20.0 255.255.255.0 10.0.0.2']), sol: p => sw(p, 'R-SIEGE', ['ip route 192.168.20.0 255.255.255.0 10.0.0.2']),
      piste: 'Tu testes l\'aller. Et la réponse, elle passe par où ? Demande à chaque routeur s\'il connaît le réseau de l\'autre site.',
      aide: 'aucun serveur du siège ne répond, et tracert s\'arrête après 10.0.0.1 : la demande arrive à R-SIEGE, la réponse ne revient pas. Sur R-SIEGE, « show ip route » ne connaît plus 192.168.20.0. Pour la remettre : enable, configure terminal, ip route 192.168.20.0 255.255.255.0 10.0.0.2, end, puis copy running-config startup-config.',
      cause: 'R-SIEGE n\'avait plus de route vers le réseau de l\'agence, 192.168.20.0/24 : les réponses du siège se perdaient.', fait: 'Route statique remise sur R-SIEGE, vers 10.0.0.2, configuration enregistrée.',
      pts: [['L\'appareil en cause', t => /r-?siege|routeur/.test(t)], ['Ce qui n\'allait pas', t => /route/.test(t)]], act: t => /route|ajout|remis|corrig/.test(t) },
    { id: 'serie', f: 0, h: 'liaison', z: /^R-(SIEGE|AGENCE) : configuration/, k: ['diag', 'routage', 'ip'], V: ['10.0.0.6', '10.0.0.22', '10.0.0.10'], pose: (p, w, v) => sw(p, 'R-AGENCE', ['interface s0/0/0', `ip address ${v} 255.255.255.252`]), sol: p => sw(p, 'R-AGENCE', ['interface s0/0/0', 'ip address 10.0.0.2 255.255.255.252']),
      piste: 'Les deux bouts d\'une liaison doivent être dans le même petit réseau. Lis l\'adresse et le masque de chaque côté, et compare avec la documentation.',
      aide: 'aucun serveur du siège ne répond, et R-AGENCE ne joint même pas 10.0.0.1, l\'autre bout de la liaison. Sur R-AGENCE, « show ip interface brief » montre la liaison allumée, mais avec 10.0.0.6 au lieu de 10.0.0.2. Pour corriger : enable, configure terminal, interface s0/0/0, ip address 10.0.0.2 255.255.255.252, end, puis copy running-config startup-config.',
      cause: 'Sur R-AGENCE, la liaison vers le siège (S0/0/0) avait l\'adresse 10.0.0.6 au lieu de 10.0.0.2 : les deux bouts n\'étaient plus dans le même réseau.', fait: 'Adresse 10.0.0.2 remise sur S0/0/0 de R-AGENCE, configuration enregistrée.',
      pts: [['L\'appareil en cause', t => /r-?agence|routeur|liaison|s(erial)? ?0\/0\/0/.test(t)], ['Ce qui n\'allait pas', t => /10\.0\.0\.6|adresse/.test(t)]], act: t => /adresse|10\.0\.0\.2|remis|corrig|chang/.test(t) },
    { id: 'passeweb', f: 1, h: 'web', z: /^SRV-WEB : (réseau|fichiers|services)/, k: ['diag', 'lxreseau'], V: ['192.168.10.1', '192.168.10.245', '192.168.10.25'], pose: (p, w, v) => root(p, [`sed -i 's/gateway 192.168.10.254/gateway ${v}/' ${IFACE}`, `ip route replace default via ${v}`], 1), sol: p => root(p, [`sed -i 's/gateway 192.168.10.*$/gateway 192.168.10.254/' ${IFACE}`, 'ip route replace default via 192.168.10.254']),
      piste: 'Le siège joint ce serveur sans passer par un routeur, l\'agence non. De quoi une machine a-t-elle besoin pour répondre à un autre réseau ?',
      aide: 'SRV-DC1 répond au ping, SRV-WEB non, alors que le siège le joint : il ne sait pas répondre hors de son réseau. Sur SRV-WEB, « ip route » montre une passerelle, 192.168.10.1, qui n\'existe pas. Corrige la ligne gateway : sudo nano /etc/network/interfaces, mets 192.168.10.254, puis sudo systemctl restart networking.',
      cause: 'SRV-WEB avait une mauvaise passerelle, 192.168.10.1 au lieu de 192.168.10.254 : il répondait au siège, mais pas aux autres réseaux.', fait: 'Passerelle corrigée dans /etc/network/interfaces, réseau relancé.',
      pts: [['La machine en cause', t => /srv-?web|serveur (web|de l'intranet)/.test(t)], ['Ce qui n\'allait pas', t => /passerelle|gateway|192\.168\.10\.1\b|route/.test(t)]], act: t => /passerelle|gateway|254|corrig|remis|chang/.test(t) },
    { id: 'feuweb', f: 1, h: 'web', z: /^SRV-WEB : (pare-feu|fichiers|services)/, k: ['diag', 'parefeu'], pose: p => root(p, [`sed -i 's|hook input priority filter;|hook input priority filter;\\n\\t\\t${REGLE}|' ${NFT}`, 'systemctl enable --now nftables'], 1), sol: p => root(p, [`sed -i '/dport 80 drop/d' ${NFT}`, 'systemctl restart nftables']),
      piste: 'La machine répond, le site aussi vu du siège. Qu\'est-ce qui, sur un serveur, trie les demandes selon leur origine ?',
      aide: 'SRV-WEB répond au ping depuis l\'agence, mais sa page ne vient pas, alors qu\'elle s\'ouvre au siège : un pare-feu trie selon l\'origine. Sur SRV-WEB, « sudo nft list ruleset » montre une ligne qui jette le port 80 pour tout ce qui ne vient pas de 192.168.10.0/24. Retire cette ligne : sudo nano /etc/nftables.conf, puis sudo systemctl restart nftables.',
      cause: 'Le pare-feu de SRV-WEB jetait les demandes de page (port 80) venant d\'un autre réseau que 192.168.10.0/24 : l\'agence était exclue.', fait: 'Règle retirée de /etc/nftables.conf, pare-feu relancé.',
      pts: [['La machine en cause', t => /srv-?web|serveur (web|de l'intranet)/.test(t)], ['Ce qui n\'allait pas', t => /pare-?feu|nft|filtr|regle|bloqu/.test(t)]], act: t => /regle|retir|supprim|ajout|autoris|corrig|pare-?feu/.test(t) },
    { id: 'feudns', f: 2, h: 'noms', z: /^SRV-DC1 : pare-feu/, k: ['diag', 'dns', 'parefeu'], pose: p => pare(p, 'LocalSubnet'), sol: p => pare(p, 'Any'),
      piste: 'Le serveur est là, et son service aussi, vu du siège. Qu\'est-ce qui, sur un serveur, trie les demandes selon leur origine ?',
      aide: 'les deux serveurs répondent au ping, mais nslookup expire : le DNS ne répond pas à l\'agence. Au siège, il répond. Sur SRV-DC1, les deux règles entrantes « DNS » du pare-feu ne valent que pour le réseau local (LocalSubnet). En PowerShell : Set-NetFirewallRule -Name DNSSrv-DNS-UDP-In,DNSSrv-DNS-TCP-In -RemoteAddress Any. Ou dans la fenêtre du pare-feu, onglet Étendue de chaque règle.',
      cause: 'Le pare-feu de SRV-DC1 n\'acceptait plus les questions DNS que depuis son propre réseau (LocalSubnet) : l\'agence ne trouvait plus aucun nom.', fait: 'Les deux règles DNS acceptent de nouveau tous les réseaux de l\'entreprise.',
      pts: [['La machine ou le service en cause', t => /srv-?dc1|dns/.test(t)], ['Ce qui n\'allait pas', t => /pare-?feu|regle|localsubnet|filtr|bloqu/.test(t)]], act: t => /regle|pare-?feu|accept|autoris|any|ouvert|corrig|remis/.test(t) }
  ],
  bilan: {
    retenir: ['Quand un site marche et l\'autre non, cherche ce qui les traite différemment : route, passerelle, règle de pare-feu.', 'Un silence ne dit pas si la demande est perdue à l\'aller ou au retour. Regarde les deux routeurs, et la passerelle du serveur.', 'Ping qui passe, service qui se tait : pense au pare-feu du serveur.'],
    piege: 'Croire le siège quand il dit « chez nous, tout va bien ». Un serveur peut très bien servir son propre réseau et ignorer tous les autres.',
    vrai: 'Les deux sites seraient reliés par un opérateur ou par un VPN (un tunnel chiffré), et une coupure de cette liaison se signale à l\'opérateur. Une capture sur le serveur (tcpdump, Wireshark) montrerait tout de suite si la demande arrive.' }
});

/* ---------- « Internet ne marche plus » : chez nous, ou chez le fournisseur ? ---------- */
const FAI = '203.0.113.1', lignes = (p, non) => sw(p, 'NET1', ['interface g0/0', non]), dela = (p, non) => sw(p, 'NET1', ['interface loopback0', non, 'interface loopback1', non]);
const site = w => { const r = Pont.web(hote(w), 'http://www.exemple.fr'); return r.k === 'page' ? '' : `j'ouvre www.exemple.fr, et le navigateur dit : « ${vu(r)[0]} »`; };
Tickets.ajoute({
  id: 'internet', niv: 2, t: 'Internet ne marche plus', min: 30, sav: 'diag',
  msg: w => `Bonjour,\nInternet ne marche plus depuis ce matin, et un client attend sa réponse. C'est chez nous, ou chez l'opérateur ?\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nPlus moyen d\'aller sur le site d\'un client ce matin. Le reste, je ne sais pas.', 'Bonjour,\nInternet est parti. On a bien payé la facture ?'],
  but: 'Tu sauras prouver de quel côté se trouve une panne, et passer un ticket au fournisseur avec les bons éléments.', pre: NIV2,
  notion: {
    p: ['Pour sortir sur Internet, il faut quatre choses, dans l\'ordre : arriver au routeur, qu\'il connaisse la sortie (route par défaut), qu\'il traduise les adresses privées (NAT), et que les noms soient trouvés (DNS). Après le routeur, c\'est le fournisseur.',
      'Passer un ticket à quelqu\'un d\'autre s\'appelle escalader. C\'est justifié quand la panne n\'est pas de ton ressort, ou quand tu as fait tes tests et que tu es bloqué. Ce n\'est pas se débarrasser du ticket : tu en restes responsable devant l\'utilisateur.',
      'Une bonne escalade tient en quatre points : ce qui ne marche pas, depuis quand, ce que tu as testé avec le résultat, et ta référence de contrat. Sans preuve, le fournisseur te renvoie la question.'],
    schema: 'poste\n  v\nR-SIEGE\n  1. route par défaut\n  2. NAT\n  v\n---- chez nous / chez eux\n203.0.113.1\n  (le fournisseur)\n  v\nInternet\n\nÀ part : les noms.\nSRV-DC1 demande à\n8.8.8.8',
    mots: [['Escalader', 'passer un ticket à une personne ou à une entreprise mieux placée, avec tout ce que tu sais déjà.'], ['Fournisseur d\'accès (FAI)', 'l\'entreprise qui apporte Internet jusqu\'à ton routeur.'], ['Route par défaut', 'la sortie de secours du routeur : tout ce qu\'il ne connaît pas part par là.'], ['NAT', 'le routeur remplace l\'adresse privée du poste par son adresse publique. Sans lui, les réponses d\'Internet ne reviennent pas.'], ['Redirecteur DNS', 'le serveur à qui SRV-DC1 demande les noms qu\'il ne connaît pas.']] },
  sources: [['Vérifier et dépanner le NAT (Cisco)', 'https://www.cisco.com/c/en/us/support/docs/ip/network-address-translation-nat/221481-8605-13.html'], ['Dépanner les redirecteurs DNS (Microsoft)', LEARN + 'troubleshoot/windows-server/networking/troubleshoot-dns-forwarders-related-failures'], ['Niveaux de support d\'un incident (Microsoft)', LEARN + 'system-center/scsm/incident-mgt']], lu: '29/12/2026',
  tirage: 'Cinq pannes possibles. Certaines se réparent chez nous, d\'autres non : à toi de prouver de quel côté elle est avant d\'appeler.',
  cles: [0, 1],
  questions: [
    ['Que voyez-vous, et l\'intranet s\'ouvre-t-il ?', (p, w) => `${site(w) ? `Alors, ${site(w)}.` : 'Ah, là, Internet s\'ouvre !'} ${intranet(w) ? 'L\'intranet, lui, s\'ouvre normalement.' : 'L\'intranet ne s\'ouvre pas non plus.'}`],
    ['Vos collègues ont-ils le même problème ?', (p, w) => { const L = POSTES.filter(x => x !== w && site(x)); return L.length === POSTES.length - 1 ? 'Oui, tout le monde, au siège et à l\'agence.' : L.length ? `Seulement ${L.map(prenom).join(' et ')}.` : 'Non, chez les autres ça marche.'; }],
    ['Depuis quand ?', () => 'Depuis ce matin, 8 h. Hier à 17 h, j\'envoyais encore des messages.'],
    ['Un site en particulier, ou tous ?', (p, w) => site(w) ? 'Tous. J\'en ai essayé quatre.' : 'Là, ils s\'ouvrent tous.'],
    ['Avez-vous redémarré votre poste ?', (p, w) => `Oui, une fois. ${site(w) ? 'Ça n\'a rien changé.' : 'Et là, ça marche.'}`]
  ],
  essai: (p, t) => { const v = site(t.w) || (intranet(t.w) ? '' : 'Internet s\'ouvre, mais plus l\'intranet'); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : 'Ça y est, les sites s\'ouvrent. Merci !' }; }, va: (p, t) => !site(t.w) && intranet(t.w),
  hyp: [
    { id: 'poste', t: 'Son poste a un problème', te: /^(pc-|cli-w11 ).*(ipconfig|fenêtre de)/ }, { id: 'interne', t: 'Le réseau de l\'entreprise est coupé avant le routeur', te: /ping|test vers|tracert|192\.168\.10\.254|sh(ow?)? (vlan|int)/ },
    { id: 'sortie', t: 'Notre routeur ne laisse plus sortir', te: /^r-siege |tracert|traceroute|8\.8\.8\.8/ }, { id: 'noms', t: 'Les noms d\'Internet ne sont plus trouvés', te: /nslookup|resolve-dns|dnsserver|fenêtre .*dns|\bdig |\bhost |navigateur|curl|8\.8\.8\.8/ },
    { id: 'fai', t: 'La panne est chez le fournisseur d\'accès', te: /203\.0\.113\.1|8\.8\.8\.8|tracert|traceroute|^r-siege (do )?sh/ }],
  veille: [['17 h 30', 'R-SIEGE : configuration nettoyée, vieilles lignes retirées.'], ['18 h', 'SRV-DC1 : réglages du service DNS relus.'], ['18 h 10', 'Courriel du fournisseur d\'accès : travaux possibles sur la ligne cette semaine.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais que toute l\'entreprise est touchée, et que l\'intranet marche.', a: () => ['Est-ce Internet, ou tout le réseau ? Une personne, ou tout le monde ?', 'Demande si l\'intranet s\'ouvre encore : s\'il s\'ouvre, le réseau de l\'entreprise marche. Puis demande qui est touché.', 'Pose les questions 1 et 2. Tout le monde, et seulement Internet : regarde le routeur, le DNS et la ligne, pas les postes.'] },
    { t: 'Prouve de quel côté est la panne, fais-la réparer, puis fais réessayer', ok: 'Internet s\'ouvre de nouveau.',
      a: (w, c) => ['Quel est le dernier appareil qui répond, et à qui appartient-il ?', 'Va sur R-SIEGE et avance pas à pas. 1 : sa sortie Gi0/1 est-elle allumée ? 2 : connaît-il une route par défaut ? 3 : joint-il 203.0.113.1, puis 8.8.8.8 ? 4 : un poste joint-il 8.8.8.8 ? 5 : les noms répondent-ils ? Si tout est bon chez nous, passe la main au fournisseur, avec tes résultats.',
        `Sur R-SIEGE, après « enable » :\nshow ip interface brief : l'état de chaque prise.\nshow ip route : la dernière ligne S* est la route par défaut.\nping 203.0.113.1 : le fournisseur répond-il ?\nping 8.8.8.8 : et Internet, derrière lui ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} avait posé une question précise. Laquelle ?`, 'Quatre choses : ça marche, de quel côté était la panne, en une phrase simple, et quoi faire si ça recommence.', 'Exemple : Bonjour, Internet fonctionne de nouveau. ' + 'La panne est réparée, votre poste n\'y était pour rien. Si cela recommence, prévenez-moi tout de suite.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['Si la ligne retombe le mois prochain, que voudra montrer l\'entreprise au fournisseur ?', 'La cause et de quel côté elle était, ce que tu as fait ou demandé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : www.exemple.fr s'ouvre au siège et à l'agence.`] }
  ],
  reponse: DIT, verif: VERIF, verifie: 'Les sites Internet s\'ouvrent au siège et à l\'agence.',
  C: [
    { id: 'ligne', f: 0, h: 'fai', esc: 'fai', z: /^$/, k: ['diag', 'tickets'], pose: p => lignes(p, 'shutdown'), sol: p => lignes(p, 'no shutdown'),
      rep: 'Bonjour. Vos relevés nous ont fait gagner du temps : l\'équipement qui alimente votre ligne était en panne de notre côté. Il est remplacé, votre prise doit être rallumée. Pouvez-vous vérifier ?',
      piste: 'Tes tests sont bons. Le câble est branché, notre prise est allumée, et l\'autre bout ne répond pas. Qui est à l\'autre bout ?',
      aide: 'sur R-SIEGE, Gi0/1 est « down / down » : la prise est bien réglée et le câble branché, mais l\'autre bout est muet. L\'autre bout, c\'est le fournisseur. Rien à changer chez nous : ouvre « Passer la main », choisis le fournisseur, et donne-lui ce relevé, l\'heure du début et le contrat LRV-2291.',
      cause: 'Panne chez le fournisseur d\'accès : sa ligne était éteinte, la prise Gi0/1 de R-SIEGE était « down / down » alors que le câble était branché.', fait: 'Ticket ouvert chez le fournisseur avec nos relevés, équipement remplacé chez eux. Rien n\'a été changé chez nous.',
      pts: [['De quel côté était la panne', t => /fournisseur|operateur|fai\b|chez eux/.test(t)], ['Ce qui n\'allait pas', t => /ligne|down|eteint|equipement|coup|prise|g(i|igabitethernet)? ?0\/1/.test(t)]], act: t => /fournisseur|operateur|ticket|appel|signal|escalad|contact|transmis/.test(t) },
    { id: 'dela', f: 0, h: 'fai', esc: 'fai', z: /^$/, k: ['diag', 'tickets'], pose: p => dela(p, 'shutdown'), sol: p => dela(p, 'no shutdown'),
      rep: 'Bonjour. Votre test est clair : vous nous joignez, mais rien derrière nous. Un de nos routeurs avait perdu sa sortie vers Internet. C\'est corrigé. Pouvez-vous vérifier ?',
      piste: 'Tes tests sont bons. Note la dernière adresse qui répond, et cherche à qui elle appartient dans la documentation.',
      aide: 'sur R-SIEGE, la route par défaut est là et 203.0.113.1 répond, mais 8.8.8.8 non. Un tracert le confirme : le dernier qui répond, c\'est le fournisseur. Rien à changer chez nous : ouvre « Passer la main », choisis le fournisseur, et donne-lui ces deux pings, l\'heure du début et le contrat LRV-2291.',
      cause: 'Panne chez le fournisseur d\'accès : son routeur 203.0.113.1 répondait, mais rien ne passait derrière lui.', fait: 'Ticket ouvert chez le fournisseur avec nos relevés, corrigé chez eux. Rien n\'a été changé chez nous.',
      pts: [['De quel côté était la panne', t => /fournisseur|operateur|fai\b|chez eux/.test(t)], ['Ce qui n\'allait pas', t => /203\.0\.113|routeur|derriere|passait|sortie|coup/.test(t)]], act: t => /fournisseur|operateur|ticket|appel|signal|escalad|contact|transmis/.test(t) },
    { id: 'defaut', f: 1, h: 'sortie', z: /^R-SIEGE : configuration/, k: ['diag', 'routage'], pose: p => sw(p, 'R-SIEGE', [`no ip route 0.0.0.0 0.0.0.0 ${FAI}`]), sol: p => sw(p, 'R-SIEGE', [`ip route 0.0.0.0 0.0.0.0 ${FAI}`]),
      piste: 'Le fournisseur te répond quand tu lui parles directement ? Alors demande à R-SIEGE où il envoie ce qu\'il ne connaît pas.',
      aide: 'R-SIEGE joint 203.0.113.1 mais pas 8.8.8.8, et « show ip route » dit « Gateway of last resort is not set » : il n\'a plus de route par défaut. La panne est chez nous. Pour la remettre : enable, configure terminal, ip route 0.0.0.0 0.0.0.0 203.0.113.1, end, puis copy running-config startup-config.',
      cause: 'R-SIEGE n\'avait plus de route par défaut : il ne savait plus où envoyer ce qui part vers Internet.', fait: 'Route par défaut remise vers 203.0.113.1, configuration enregistrée.',
      pts: [['L\'appareil en cause', t => /r-?siege|routeur/.test(t)], ['Ce qui n\'allait pas', t => /route|defaut|0\.0\.0\.0/.test(t)]], act: t => /route|ajout|remis|corrig/.test(t) },
    { id: 'nat', f: 1, h: 'sortie', z: /^R-SIEGE : configuration/, k: ['diag', 'nat'], pose: p => sw(p, 'R-SIEGE', ['interface g0/1', 'no ip nat outside']), sol: p => sw(p, 'R-SIEGE', ['interface g0/1', 'ip nat outside']),
      piste: 'Le routeur sort, les postes non. Quelle différence y a-t-il entre son adresse et la leur, vue d\'Internet ?',
      aide: 'R-SIEGE joint 8.8.8.8, mais aucun poste n\'y arrive : la ligne et la route sont bonnes, les adresses privées ne sont plus traduites. « show ip nat statistics » ne montre plus d\'interface de sortie. La panne est chez nous. Pour la remettre : enable, configure terminal, interface g0/1, ip nat outside, end, puis copy running-config startup-config.',
      cause: 'Sur R-SIEGE, Gi0/1 n\'était plus déclarée comme sortie du NAT : les adresses privées partaient sans être traduites, et les réponses ne revenaient pas.', fait: '« ip nat outside » remis sur Gi0/1, configuration enregistrée.',
      pts: [['L\'appareil en cause', t => /r-?siege|routeur/.test(t)], ['Ce qui n\'allait pas', t => /nat\b|tradui|traduct/.test(t)]], act: t => /nat|remis|corrig|ajout/.test(t) },
    { id: 'redirecteur', f: 2, h: 'noms', z: /^SRV-DC1 : DNS/, k: ['diag', 'dns'], V: ['203.0.113.53', '203.0.113.35', '198.51.100.8'], pose: (p, w, v) => dns(p, () => { W.net(p.A).dns.fwd = [v]; }), sol: p => dns(p, () => { W.net(p.A).dns.fwd = ['8.8.8.8']; }),
      piste: 'Un poste joint 8.8.8.8 ? Alors Internet est là. Demande à SRV-DC1 à qui il pose les questions qu\'il ne connaît pas.',
      aide: 'un poste joint 8.8.8.8 : la ligne, la route et le NAT sont bons. Mais « nslookup www.exemple.fr » échoue, alors qu\'intranet.tssr.lan répond. Sur SRV-DC1, « Get-DnsServerForwarder » montre 203.0.113.53, un serveur qui ne répond pas. La panne est chez nous : Set-DnsServerForwarder -IPAddress 8.8.8.8, puis ipconfig /flushdns sur les postes.',
      cause: 'Sur SRV-DC1, le redirecteur DNS pointait vers 203.0.113.53, qui ne répond pas, au lieu de 8.8.8.8 : les noms d\'Internet n\'étaient plus trouvés.', fait: 'Redirecteur remis à 8.8.8.8, cache DNS vidé.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|redirecteur/.test(t)], ['Ce qui n\'allait pas', t => /redirecteur|203\.0\.113\.53|forward|transf/.test(t)]], act: t => /redirecteur|8\.8\.8\.8|remis|corrig|chang/.test(t) }
  ],
  bilan: {
    retenir: ['La question « chez nous ou chez eux ? » se tranche avec des preuves : l\'état de ta prise de sortie, puis le dernier appareil qui répond.', 'Le routeur sort mais pas les postes : regarde le NAT. L\'adresse répond mais pas le nom : regarde le DNS.', 'Escalader, c\'est transmettre un dossier : symptôme, heure, tests, référence. Et tu restes responsable devant l\'utilisateur.'],
    piege: 'Appeler le fournisseur au premier « Internet ne marche plus ». Il répond que la ligne est bonne, et la panne était dans ton routeur. L\'inverse coûte autant : changer la configuration d\'un routeur qui marchait.',
    vrai: 'Le fournisseur mettrait des heures : tu préviendrais tout le monde, avec une heure de prochain point, et tu proposerais un partage de connexion pour l\'urgent. Un vrai serveur DNS essaie aussi les serveurs racine d\'Internet quand son redirecteur se tait : les sites s\'ouvriraient lentement au lieu de ne pas s\'ouvrir. Ce simulateur ne le fait pas.' }
});

/* ---------- « Depuis la coupure de courant » : deux pannes à la fois ---------- */
const LOCAUX = ['PC-RH', 'PC-COMPTA'], doux = f => { try { f(); } catch (e) {} };
/* Les postes du siège redémarrent : chacun redemande son adresse */
const postes = p => { for (const id of LOCAUX) if (!p.N.devs[id].off && p.N.devs[id].dhcp) { C.exec(p.N, id, 'ipconfig /release'); C.exec(p.N, id, 'ipconfig /renew'); } if (W.net(p.A).cli.dhcp) { doux(() => W.cli.libere(p.A)); doux(() => W.cli.renouvelle(p.A)); } W.net(p.A).cli.cache = []; };
const F = {
  etage: { z: 'SW-ETAGE : configuration', h: 'chemin', pose: p => sw(p, 'SW-ETAGE', ['interface g0/1', 'switchport trunk allowed vlan 66']), sol: p => sw(p, 'SW-ETAGE', ['interface g0/1', 'switchport trunk allowed vlan 10,66']) },
  agence: { z: 'R-SIEGE : configuration', h: 'chemin', pose: p => sw(p, 'R-SIEGE', ['no ip route 192.168.20.0 255.255.255.0 10.0.0.2']), sol: p => sw(p, 'R-SIEGE', ['ip route 192.168.20.0 255.255.255.0 10.0.0.2']) },
  dhcp: { z: 'SRV-DC1 : services', h: 'adresse', pose: p => WsEx.services.regle(p.A, 'DHCPServer', { r: 0, m: 'Manual' }), sol: p => WsEx.services.regle(p.A, 'DHCPServer', { r: 1, m: 'Automatic' }) },
  nginx: { z: 'SRV-WEB : services', h: 'service', pose: p => root(p, ['systemctl disable nginx', 'systemctl stop nginx'], 1), sol: p => root(p, ['systemctl enable --now nginx']) }
};
const deux = (a, b, o) => Object.assign({ h: [F[a].h, F[b].h], z: { test: z => z === F[a].z || z === F[b].z }, pose: p => { F[a].pose(p); F[b].pose(p); postes(p); }, sol: p => { F[a].sol(p); F[b].sol(p); postes(p); } }, o);
const P_TRUNK = ['Le lien de l\'étage', t => /sw-?etage|etage|trunk|vlan/.test(t)], P_DHCP = ['Les adresses qui n\'étaient plus données', t => /dhcp/.test(t)], P_NGINX = ['Le site de l\'intranet arrêté', t => /nginx|srv-?web|serveur web/.test(t)], P_ROUTE = ['La route vers l\'agence', t => /route|r-?siege/.test(t)];
const AIDE_NGINX = 'L\'autre panne : SRV-WEB répond au ping, mais refuse le port 80, chez tout le monde. nginx est arrêté et non prévu au démarrage : sudo systemctl enable --now nginx.', AIDE_TRUNK = 'Une panne : l\'étage seul n\'a pas d\'adresse (169.254.x.x). Sur SW-ETAGE, « show interfaces trunk » montre que le lien vers SW-SIEGE ne porte plus que le VLAN 66. Pour le corriger : enable, configure terminal, interface g0/1, switchport trunk allowed vlan 10,66, end, puis copy running-config startup-config.';
Tickets.ajoute({
  id: 'coupure', niv: 2, t: 'Rien ne va depuis la coupure de courant', min: 40, sav: 'diag',
  msg: w => `Bonjour,\nDepuis la coupure de courant de cette nuit, rien ne va. Tout a pourtant l'air allumé. On fait comment pour travailler ?\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nIl y a eu une coupure de courant cette nuit. Les lumières sont revenues, pas l\'informatique.', 'Bonjour,\nL\'électricité est revenue, mais on n\'arrive à rien ce matin. Par où on commence ?'],
  but: 'Tu sauras séparer deux pannes qui se mélangent, les réparer l\'une après l\'autre, et faire que tout reparte seul la prochaine fois.', pre: NIV2,
  notion: {
    p: ['Après une coupure, plusieurs choses peuvent manquer en même temps. Le signe : tout le monde n\'a pas la même plainte. Note qui voit quoi, puis fais des groupes. Chaque groupe a sa panne.',
      'Répare une panne, reteste, puis passe à la suivante. Si tu changes tout d\'un coup, tu ne sais plus ce qui a réparé quoi. Commence par le plus bas : le chemin, puis l\'adresse, puis le service.',
      'Une coupure révèle ce qui n\'était pas enregistré. Sur un switch ou un routeur, la configuration non enregistrée disparaît. Sur un serveur, un service non prévu au démarrage reste arrêté.'],
    schema: 'QUI VOIT QUOI ?\n\n         intranet  Internet\nétage      non       non\nrez        non       oui\nagence     non       oui\n\ndeux lignes différentes\n= deux pannes ?\n\nordre : chemin, adresse,\n        service',
    mots: [['Démarrage automatique', 'le réglage qui fait repartir un service avec sa machine : « Automatique » sous Windows, « enabled » sous Linux.'], ['running-config', 'la configuration en service, en mémoire. Elle disparaît quand l\'appareil s\'éteint.'], ['startup-config', 'la configuration enregistrée, relue au démarrage.'], ['169.254.x.x (APIPA)', 'l\'adresse qu\'un poste se donne tout seul quand aucun serveur DHCP ne lui répond.'], ['Trunk', 'le lien entre deux switchs. Il ne porte que les VLAN autorisés.']] },
  sources: [['systemctl', 'https://www.freedesktop.org/software/systemd/man/latest/systemctl.html'], ['Dépanner DHCP (Microsoft)', LEARN + 'troubleshoot/windows-server/networking/troubleshoot-dhcp-guidance'], ['Adresse automatique sans DHCP (Microsoft)', LEARN + 'windows-server/troubleshoot/how-to-use-automatic-tcpip-addressing-without-a-dh']], lu: '28/12/2026',
  tirage: 'Deux pannes en même temps, sur deux systèmes différents. Après ta première réparation, la plainte change : c\'est normal.',
  qui: c => c.id === 'agence' ? AGENCE : ['nroux', 'spetit'], cles: [0, 1],
  questions: [
    ['Que voyez-vous exactement ?', (p, w) => voit(w) ? `J'ouvre le navigateur, et ${voit(w)}.` : 'Ah, là, tout s\'ouvre !'],
    ['Qui d\'autre est touché, et de quelle façon ?', (p, w) => { const L = POSTES.filter(x => x !== w), g = {}; for (const x of L) (g[voit(x)] = g[voit(x)] || []).push(prenom(x)); return `J'ai fait le tour. ${Object.entries(g).map(([v, n]) => `${n.join(', ')} : ${v || 'tout s\'ouvre'}.`).join(' ')}`; }],
    ['Que s\'est-il passé cette nuit ?', () => 'Le courant a sauté vers 2 h, pendant une heure, d\'après l\'alarme. Tout s\'est rallumé seul.'],
    ['Les lumières des boîtiers réseau sont-elles allumées ?', () => 'Oui, elles clignotent toutes, comme d\'habitude.'],
    ['Avez-vous redémarré votre poste ?', (p, w) => `Il a redémarré tout seul avec la coupure. ${voit(w) ? 'Je l\'ai refait, c\'est pareil.' : 'Et là, ça marche.'}`]
  ],
  gestes: [['Faire redémarrer tous les postes du siège', p => { postes(p); return 'C\'est fait, tout le monde a redémarré.'; }]],
  essai: (p, t) => { const v = voit(t.w); return { ok: !v, z: v, x: v ? `J'ai réessayé : ${v}.` : 'Ça y est, l\'intranet et Internet s\'ouvrent. Merci !' }; }, va: (p, t) => !voit(t.w),
  hyp: [
    { id: 'chemin', t: 'Un appareil du réseau a perdu un réglage', te: /^(sw-|r-)|tracert|traceroute|\bping|test vers/ }, { id: 'adresse', t: 'Les postes ne reçoivent plus d\'adresse', te: /ipconfig|dhcp|get-service|fenêtre (de|services)/ },
    { id: 'noms', t: 'Le serveur de noms est arrêté', te: /nslookup|resolve-dns|\bdig |dnsserver|get-service|fenêtre (dns|services)/ }, { id: 'service', t: 'Le site de l\'intranet n\'est pas reparti', te: /port 80|curl|navigateur|systemctl|nginx|\bss\b|journalctl|\(http 80\)/ },
    { id: 'internet', t: 'La ligne Internet est coupée', te: /8\.8\.8\.8|203\.0\.113|exemple/ }],
  veille: [['16 h 40', 'SW-ETAGE et R-SIEGE : derniers réglages faits avec le prestataire.'], ['17 h 30', 'SRV-DC1 et SRV-WEB : services relancés à la main après les mises à jour.'], ['18 h', 'Onduleur de la salle : batterie à remplacer, commande faite.']],
  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais qui voit quoi.', a: () => ['Est-ce que tout le monde a exactement la même plainte ?', 'Fais préciser qui est touché et de quelle façon. Des plaintes différentes veulent souvent dire plusieurs pannes.', 'Pose les questions 1 et 2, puis fais deux groupes : ceux qui n\'ont rien du tout, et ceux à qui il manque seulement l\'intranet.'] },
    { t: 'Répare une panne, reteste, puis cherche l\'autre', ok: 'Les deux pannes sont réparées.',
      a: (w, c) => ['Quel groupe a le plus gros problème ? Qu\'est-ce que les gens de ce groupe ont en commun ?', 'Commence par ceux qui n\'ont rien : leur adresse, puis leur chemin. Répare, fais redémarrer les postes, fais réessayer. Ensuite seulement, cherche pourquoi l\'intranet manque, ou pourquoi il reste quelque chose.', `Sur ${posteDe(w)} : ipconfig, pour voir s'il a une vraie adresse.\nSur SRV-DC1 : Get-Service DHCPServer\nSur SW-ETAGE, après « enable » : show interfaces trunk\nDepuis PC-ADMIN : ping 192.168.10.30, puis curl http://192.168.10.30\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.', a: w => [`${prenom(w)} demandait comment travailler. Que réponds-tu ?`, 'Trois choses : tout remarche, ce qui s\'est passé en une phrase simple, quoi faire si ça recommence.', 'Exemple : Bonjour, tout fonctionne de nouveau, vous pouvez travailler. Après la coupure, deux de nos équipements n\'étaient pas bien repartis. Si quelque chose ne va pas, prévenez-moi.'] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.', a: (w, c) => ['À la prochaine coupure, qu\'est-ce qui évitera le même appel ?', 'Les deux causes, ce que tu as changé, ce qui fait que tout repartira seul, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : l'intranet et Internet s'ouvrent au siège et à l'agence.`] }
  ],
  reponse: DIT, verif: VERIF, verifie: 'L\'intranet et Internet s\'ouvrent au siège et à l\'agence.',
  C: [
    deux('etage', 'nginx', { id: 'etage', f: 0, k: ['diag', 'vlan', 'lxservices'], piste: 'Tu cherches une seule panne ? Compare l\'étage et le rez-de-chaussée : ils n\'ont pas la même plainte.', aide: `${AIDE_TRUNK} Puis fais redémarrer les postes. ${AIDE_NGINX}`,
      cause: 'Deux pannes après la coupure. Sur SW-ETAGE, le lien vers SW-SIEGE ne portait plus le VLAN 10 : l\'étage était coupé. Sur SRV-WEB, nginx n\'était pas prévu au démarrage : l\'intranet était arrêté pour tous.', fait: 'VLAN 10 remis sur le trunk et configuration enregistrée. nginx lancé et prévu au démarrage.', pts: [P_TRUNK, P_NGINX], act: t => /vlan|trunk/.test(t) && /nginx|site|service|web/.test(t) }),
    deux('dhcp', 'nginx', { id: 'adresses', f: 1, k: ['diag', 'dhcp', 'lxservices'], piste: 'Tu cherches une seule panne ? Compare le siège et l\'agence : l\'un reçoit ses adresses, l\'autre a des adresses fixes.', aide: `Une panne : tous les postes du siège ont une adresse en 169.254.x.x, l'agence non. Sur SRV-DC1, « Get-Service DHCPServer » le montre arrêté. Set-Service DHCPServer -StartupType Automatic, puis Start-Service DHCPServer, et fais redémarrer les postes. ${AIDE_NGINX}`,
      cause: 'Deux pannes après la coupure. Sur SRV-DC1, le service DHCP était en démarrage manuel, donc arrêté : les postes du siège n\'avaient plus d\'adresse. Sur SRV-WEB, nginx n\'était pas prévu au démarrage : l\'intranet était arrêté pour tous.', fait: 'Service DHCP lancé et mis en démarrage automatique. nginx lancé et prévu au démarrage.', pts: [P_DHCP, P_NGINX], act: t => /dhcp/.test(t) && /nginx|site|web/.test(t) }),
    deux('etage', 'dhcp', { id: 'double', f: 2, k: ['diag', 'vlan', 'dhcp'], piste: 'Le même symptôme peut avoir deux causes empilées. Répare celle que tu vois, reteste, et regarde ce qui reste.', aide: `${AIDE_TRUNK} L'autre panne se cache derrière : même au rez-de-chaussée, aucun poste ne reçoit d'adresse. Sur SRV-DC1, le service DHCP est arrêté : Set-Service DHCPServer -StartupType Automatic, puis Start-Service DHCPServer. Fais ensuite redémarrer les postes.`,
      cause: 'Deux pannes après la coupure. Sur SRV-DC1, le service DHCP était en démarrage manuel, donc arrêté : aucun poste du siège n\'avait d\'adresse. Sur SW-ETAGE, le lien vers SW-SIEGE ne portait plus le VLAN 10 : l\'étage serait resté coupé même avec le DHCP.', fait: 'VLAN 10 remis sur le trunk et configuration enregistrée. Service DHCP lancé et mis en démarrage automatique.', pts: [P_TRUNK, P_DHCP], act: t => /vlan|trunk/.test(t) && /dhcp/.test(t) }),
    deux('agence', 'nginx', { id: 'agence', f: 3, k: ['diag', 'routage', 'lxservices'], piste: 'Tu cherches une seule panne ? Compare l\'agence et le siège : ils n\'ont pas la même plainte.', aide: `Une panne : l'agence seule n'a rien du tout. Sur R-SIEGE, « show ip route » ne connaît plus 192.168.20.0 : ip route 192.168.20.0 255.255.255.0 10.0.0.2, end, puis copy running-config startup-config. ${AIDE_NGINX}`,
      cause: 'Deux pannes après la coupure. R-SIEGE avait perdu sa route vers l\'agence, 192.168.20.0/24 : l\'agence était isolée. Sur SRV-WEB, nginx n\'était pas prévu au démarrage : l\'intranet était arrêté pour tous.', fait: 'Route remise sur R-SIEGE et configuration enregistrée. nginx lancé et prévu au démarrage.', pts: [P_ROUTE, P_NGINX], act: t => /route/.test(t) && /nginx|site|service|web/.test(t) })
  ],
  bilan: {
    retenir: ['Des plaintes différentes au même moment : pense à plusieurs pannes. « Qui voit quoi ? » les sépare.', 'Une réparation, un test. Si la plainte change après ta réparation, tu as avancé.', 'Une réparation qui ne survit pas à un redémarrage n\'est pas finie : enregistre la configuration, mets le service en démarrage automatique.'],
    piege: 'Réparer la première panne, voir que « ça ne marche toujours pas », et défaire ce qui était bon.',
    vrai: 'Un onduleur (une batterie) tient les appareils le temps d\'une courte coupure et les éteint proprement ensuite. Après un incident pareil, on vérifie une liste de services prévue d\'avance, et l\'outil de supervision montre ce qui n\'est pas reparti.' }
});
})();
