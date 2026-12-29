/* =====================================================================
   Ticket « Ça ne marche plus depuis ce matin » : l'intranet ne s'ouvre plus. Six pannes, trois familles : le nom, le chemin, le service.
   Format d'un ticket : en tête de 3-tickets.js.
   ===================================================================== */
(() => {
const { sw, root, dns, zone, rec, vu, bonne, prenom, posteDe, hote, POSTES, URL: U } = Tickets, W = WsNet, G = PME.GENS;
const ouvrePage = (p, w) => Pont.web(hote(w), U);
const dit = r => r.k === 'page' ? r.c === 200 ? 'une autre page s\'affiche, ce n\'est pas l\'intranet' : `une page d'erreur s'affiche, avec le nombre ${r.c}` : `la page ne s'ouvre pas : « ${vu(r)[0]} (${vu(r)[1]}) »`;
const SITE = '/etc/nginx/sites-available/intranet';
const VERIF = ['Comment tu as vérifié', t => /intranet|page|site/.test(t) && /ouvr|affich|march|fonctionn|repond|charg|test|verifi/.test(t)];

Tickets.ajoute({
  id: 'intranet', t: 'Ça ne marche plus depuis ce matin', min: 30, sav: 'diag',
  msg: w => `Bonjour,\nÇa ne marche plus depuis ce matin. Vous pouvez regarder ? J'en ai besoin pour travailler.\nMerci,\n${G[w].n}, ${G[w].r}`,
  dits: ['Bonjour,\nHier, tout allait bien. Ce matin, plus moyen d\'avancer. C\'est normal ?', 'Bonjour,\nIl y a un souci chez nous : je n\'ai plus ce qu\'il me faut pour travailler. Vous êtes au courant ?'],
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
  cles: [0, 2],
  questions: [
    ['Que faites-vous, et quel message voyez-vous ?', (p, w) => { const r = ouvrePage(p, w); return bonne(r) ? 'J\'ouvre l\'intranet, http://intranet.tssr.lan. Ah, là, il s\'ouvre !' : `J'ouvre l'intranet, http://intranet.tssr.lan, et ${dit(r)}.`; }],
    ['Depuis quand exactement ?', () => 'Hier soir vers 17 h, l\'intranet s\'ouvrait. Ce matin en arrivant, à 8 h, plus rien.'],
    ['Vos collègues ont-ils le même problème ?', (p, w) => { const L = POSTES.filter(x => x !== w), k = L.filter(x => !bonne(ouvrePage(p, x))); return !k.length ? 'J\'ai demandé : chez les autres, l\'intranet s\'ouvre.' : k.length === L.length ? 'Oui, tout le monde. Au siège comme à l\'agence, personne n\'ouvre l\'intranet.' : `Seulement ${k.map(prenom).join(' et ')}. Pour les autres, ça marche.`; }],
    ['Et le reste, Internet par exemple ?', (p, w) => Pont.va(hote(w), '8.8.8.8').ok && ['page', 'delai'].includes(Pont.web(hote(w), 'http://www.exemple.fr').k) ? 'Internet marche, mes fichiers aussi. C\'est seulement l\'intranet.' : 'Non, Internet ne marche pas non plus.'],
    ['Avez-vous changé quelque chose sur votre poste ?', () => 'Non, rien. Je l\'ai allumé comme tous les matins.'],
    ['Pouvez-vous redémarrer votre poste ?', (p, w) => `Je l'ai déjà fait deux fois. ${bonne(ouvrePage(p, w)) ? 'Mais là, ça remarche.' : 'C\'est pareil.'}`]
  ],
  essai: (p, t) => { const r = ouvrePage(p, t.w), ok = bonne(r); return { ok, z: dit(r), x: ok ? 'Ça y est, l\'intranet s\'ouvre. Merci !' : `J'ai réessayé, et ${dit(r)}.` }; },
  va: (p, t) => bonne(ouvrePage(p, t.w)),
  hyp: [
    { id: 'poste', t: 'Son poste a un problème', te: /navigateur|curl|^pc-/ }, { id: 'internet', t: 'Tout le réseau de l\'entreprise est coupé', te: /8\.8\.8\.8|exemple\.fr|ping|test vers/ },
    { id: 'nom', t: 'Le nom ne mène pas à la bonne machine', te: /nslookup|resolve-dns|dig |host |getent|dns|ping\s+(-\S+\s+)*[a-z]/ }, { id: 'chemin', t: 'La machine de l\'intranet n\'est plus joignable', te: /ping|trace|sh(ow?)? (int|ip int|vlan|mac|run)|test vers|fenêtre de|ip (-\S+ )*(a|r|l)/ },
    { id: 'service', t: 'La machine est là, mais le site ne tourne plus', te: /port 80|curl|navigateur|systemctl|nginx|\bss\b|netstat|journalctl|error\.log|\(http 80\)/ }],
  tirage: 'Six pannes possibles : dans le réseau, sur le serveur ou dans les noms. L\'utilisateur ne sait pas laquelle, et ne dit même pas ce qui ne marche plus.',
  verif: VERIF, verifie: 'La page s\'ouvre au siège et à l\'agence.',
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
    { id: 'port', f: 0, h: 'chemin', z: /^(SW-SIEGE : configuration|Câble SRV-WEB)/, k: ['diag', 'ios'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'shutdown']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'no shutdown']),
      aide: 'le nom est bon mais la machine ne répond pas : la panne est sur le chemin. Sur SW-SIEGE, « show interfaces status » montre le port de SRV-WEB éteint à la main (disabled). Pour le rallumer : enable, configure terminal, interface f0/2, no shutdown.',
      cause: 'Le port Fa0/2 de SW-SIEGE, celui de SRV-WEB, avait été éteint (shutdown).', fait: 'Port rallumé avec « no shutdown ».',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|srv-?web|f(a|astethernet)? ?0\/2/.test(t)], ['Ce qui n\'allait pas', t => /shut|eteint|ferm|desactiv|coup|disable|inactif/.test(t)]], act: t => /no shut|rallum|activ|remis|rouvert|ouvert|allum|rebranch|autre port|chang/.test(t) },
    { id: 'vlan', f: 0, h: 'chemin', z: /^(SW-SIEGE : configuration|Câble SRV-WEB)/, k: ['diag', 'vlan'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'switchport access vlan 66']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'switchport access vlan 10']),
      aide: 'le nom est bon mais la machine ne répond pas : la panne est sur le chemin. Le câble est bien branché et le port est allumé. Sur SW-SIEGE, « show vlan brief » montre le port de SRV-WEB dans le VLAN des visiteurs. Pour le remettre : enable, configure terminal, interface f0/2, switchport access vlan 10.',
      cause: 'Le port Fa0/2 de SW-SIEGE, celui de SRV-WEB, était dans le VLAN 66 (visiteurs) au lieu du VLAN 10.', fait: 'Port remis dans le VLAN 10.',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|srv-?web|f(a|astethernet)? ?0\/2/.test(t)], ['Ce qui n\'allait pas', t => /vlan/.test(t)]], act: t => /vlan|remis|chang|corrig|autre port|deplac/.test(t) },
    { id: 'conf', f: 1, h: 'service', z: /^(SRV-WEB : (fichiers|services))/, k: ['diag', 'lxweb'], pose: p => root(p, [`sed -i 's/index index.html;/index index.html/' ${SITE}`, 'systemctl restart nginx'], 1), sol: p => root(p, [`sed -i 's/index index.html$/index index.html;/' ${SITE}`, 'systemctl restart nginx']),
      aide: 'le nom est bon, la machine répond au ping, mais son port 80 refuse : la panne est dans le service. Sur SRV-WEB, « systemctl status nginx » montre qu\'il n\'a pas démarré, et « sudo nginx -t » donne le fichier et la ligne en faute. Il manque un point-virgule à la fin de la ligne « index » : sudo nano /etc/nginx/sites-available/intranet, puis sudo nginx -t, puis sudo systemctl restart nginx.',
      cause: 'Sur SRV-WEB, nginx ne démarrait plus : un point-virgule manquait dans /etc/nginx/sites-available/intranet.', fait: 'Point-virgule remis, configuration testée avec « nginx -t », nginx redémarré.',
      pts: [['La machine et le service en cause', t => /nginx|srv-?web|serveur web/.test(t)], ['Ce qui n\'allait pas', t => /point|virgule|;|syntaxe|configuration|\bconf\b|fichier/.test(t)]], act: t => /corrig|ajout|remis|repar|redemarr|relanc|restart|start|demarr/.test(t) },
    { id: 'stop', f: 1, h: 'service', z: /^(SRV-WEB : (fichiers|services))/, k: ['diag', 'lxservices'], pose: p => root(p, ['systemctl disable nginx', 'systemctl stop nginx'], 1), sol: p => root(p, ['systemctl enable --now nginx']),
      aide: 'le nom est bon, la machine répond au ping, mais son port 80 refuse : la panne est dans le service. Sur SRV-WEB, « systemctl status nginx » le montre arrêté (inactive) et non prévu au démarrage (disabled). Pour le lancer et le garder après un redémarrage : sudo systemctl enable --now nginx.',
      cause: 'Sur SRV-WEB, nginx était arrêté et n\'était plus prévu au démarrage : il n\'est pas reparti après le redémarrage de la nuit.', fait: 'nginx lancé et remis au démarrage (systemctl enable --now nginx).',
      pts: [['La machine et le service en cause', t => /nginx|srv-?web|serveur web/.test(t)], ['Ce qui n\'allait pas', t => /arret|stop|eteint|inacti|demarr|desactiv|disable/.test(t)]], act: t => /start|demarr|lanc|enable|activ|allum/.test(t) },
    { id: 'adresse', f: 2, h: 'nom', z: /^(SRV-DC1 : DNS)/, k: ['diag', 'dns'], V: ['192.168.10.31', '192.168.10.13', '192.168.10.33'], pose: (p, w, v) => dns(p, () => { rec(p, 'srv-web').d = v; Pont.web('cli', U); }), sol: p => dns(p, () => { rec(p, 'srv-web').d = '192.168.10.30'; }),
      aide: 'la première étape échoue déjà : le nom mène à 192.168.10.31, alors que la documentation dit .30. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : corrige l\'adresse de srv-web. Puis, sur CLI-W11, vide les anciennes réponses gardées en mémoire : ipconfig /flushdns.',
      cause: 'Dans le DNS de SRV-DC1, srv-web menait à 192.168.10.31 au lieu de 192.168.10.30.', fait: 'Enregistrement A corrigé, cache DNS du poste vidé.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement/.test(t)], ['Ce qui n\'allait pas', t => /\.31|mauvais|fauss|ancien|incorrect|erron|pas la bonne|adresse/.test(t)]], act: t => /corrig|modif|remis|chang|\.30|supprim|recre|cree/.test(t) },
    { id: 'alias', f: 2, h: 'nom', z: /^(SRV-DC1 : DNS)/, k: ['diag', 'dns'], pose: p => dns(p, () => { zone(p).r = zone(p).r.filter(r => r.h.toLowerCase() !== 'intranet'); }), sol: p => dns(p, () => { W.dns.ajoute(p.A, zone(p), { h: 'intranet', t: 'CNAME', d: 'srv-web.tssr.lan' }); }),
      aide: 'la première étape échoue déjà : le DNS ne connaît pas le nom intranet. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : l\'alias a disparu. Recrée-le : alias (CNAME) « intranet », cible srv-web.tssr.lan. Si un poste dit encore « introuvable », ipconfig /flushdns.',
      cause: 'Dans le DNS de SRV-DC1, l\'alias intranet avait été supprimé : le nom ne menait plus nulle part.', fait: 'Alias (CNAME) intranet recréé vers srv-web.tssr.lan.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement|alias|cname/.test(t)], ['Ce qui n\'allait pas', t => /supprim|manqu|absent|efface|disparu|plus|introuvable|inconnu/.test(t)]], act: t => /cree|ajout|remis|recre|refait|retabli/.test(t) }
  ],
  bilan: {
    retenir: ['Le même message d\'utilisateur peut cacher trois pannes très différentes. Les tests dans l\'ordre les séparent en deux minutes.', '« Trop de temps à répondre » : la machine est injoignable. « N\'autorise pas la connexion » : elle est là, mais le service non. « Adresse introuvable » : c\'est le nom.', 'Réparé ne veut pas dire fini : l\'utilisateur vérifie, tu réponds, tu écris.'],
    piege: 'Commencer par le poste de la personne qui appelle. Si toute l\'entreprise est touchée, le redémarrer fait perdre du temps.',
    vrai: 'Tu ne serais pas seul : tu regarderais l\'outil de supervision et tu demanderais à la personne qui est intervenue la veille. Un navigateur qui passe par un serveur mandataire (proxy) afficherait un autre message.'
  }
});
})();
