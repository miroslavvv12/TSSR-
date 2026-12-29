/* =====================================================================
   L'entretien d'un sujet d'examen : le jury a regardé les machines rendues, et pose des questions dessus. Aucun DOM ici.

   Entretien.tire(v, n) → 5 sujets de discussion { id, i : relance tirée, q, rq, pq, pm } d'après la note n de la partie pratique : la première demande du bloc, la panne, et les trois demandes qui ont perdu le plus de points.
     Une demande sans entrée dans T (le message au personnel) n'est pas abordée. Les entrées des blocs 1 et 3 sont dans 5a-entretien-blocs.js.
     q : la question, selon ce qui a été fait ; rq : la relance ; pq : une preuve à montrer en une commande ; pm : la machine.
   Entretien.note(P, v, n, L, rep) → { L : [{ id, t, q, a, P : [[point attendu, trouvé, accordé]], m : ce qu'un bon candidat dit, r : { q, a, P, m }, c : { q, m, a, ok, x : la réponse de la machine, ex : une commande qui marche } }] }
     rep : [{ a : réponse, b : réponse à la relance, c : commande }].
   Entretien.compte(o) recalcule la note : un point vaut s'il est trouvé dans le texte (recherche de mots), sauf si l'élève le corrige lui-même. La preuve est jugée par l'appli : la commande est jouée
   sur une copie de ses machines, puis sur l'entreprise corrigée. Toute commande dont la réponse montre ce qui est demandé est acceptée.
   Une entrée de T : { c(v) : « comment … », p : [[point, mots]], m(v), rel : [{ q(v), p, m }], pr : { q(v), h(v) : machine, ex(v) : une commande, vu(réponse, v, commande) } }.
   ===================================================================== */
const Entretien = (() => {
const S = Societe, C = CiscoSim, nm = S.noms, G = Demandes, nu = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), PREUVE_PTS = 2, NB = 5;
const dit = (x, v) => typeof x === 'function' ? x(v) : x, salle = v => `la salle « ${v.nv.toLowerCase()} »`;
/* « 1,10-20,40 » contient-il ce VLAN ? */
const dans = (s, n) => /^(all|none)$/i.test(s) ? /all/i.test(s) : String(s).split(',').some(x => { const [a, b] = x.split('-').map(Number); return n >= a && n <= (b || a); });
const T = {
reseau: {
  c: v => `isoler ${salle(v)} des bureaux, de la prise du poste jusqu'à Internet`,
  p: [['Un VLAN à part, et les ports des postes dedans', /vlan/], ['Le VLAN autorisé sur les liens entre switchs (trunk)', /trunk|autoris|lien entre|allowed/], ['Une passerelle sur le routeur, par une sous-interface', /passerelle|sous-?\s?interface|dot1q|routeur/], ['La traduction d\'adresses pour sortir', /\bnat\b|\bpat\b|tradui|traduction/]],
  m: v => `Les ports des deux postes sont en mode access, dans le VLAN ${v.vn}. Les liens entre les switchs et vers le routeur sont des trunks : le VLAN ${v.vn} est ajouté à leur liste. Le routeur a une sous-interface pour ce VLAN, avec l'adresse ${v.gw} : c'est la passerelle. Le réseau est ajouté à la liste du NAT pour sortir. J'ai vérifié avec un ping vers la passerelle, puis vers 8.8.8.8.`,
  rel: [{ q: v => `Un collègue tape « switchport trunk allowed vlan ${v.vn} » sur le lien entre les deux switchs, sans « add ». Que se passe-t-il ?`, p: [['La liste est remplacée : les autres VLAN n\'y sont plus', /remplac|ecras|efface|uniquement|seulement|plus que|perd|retire/], ['Les postes des bureaux sur le second switch sont coupés', /coup|bureau|panne|plus (de |d'|acces|rien)|isole/]], m: v => `La liste ne contient plus que ${v.vn}. Le VLAN ${v.vb} ne passe plus : les postes des bureaux branchés sur ${nm(v).s2} perdent le réseau.` },
    { q: v => `La salle va passer à 130 postes. Votre /${v.px} suffit-il ? Que proposez-vous ?`, p: [['Non : il n\'offre pas assez d\'adresses', /\bnon\b|insuffisant|pas assez|trop petit|suffit pas/], ['Un /24, qui offre 254 adresses', /\/ ?24|\b254\b|255\.255\.255\.0/]], m: v => `Non : un /${v.px} offre ${2 ** (32 - v.px) - 2} adresses. Un /25 en offre 126, c'est encore trop peu. Il faut un /24 (254 adresses), donc un réseau libre, et changer la passerelle, le NAT et le filtre.` }],
  pr: { q: v => `Montrez-moi que le VLAN ${v.vn} est autorisé sur le lien de ${nm(v).s2} vers ${nm(v).s1}.`, h: v => nm(v).s2, ex: () => 'show interfaces trunk',
    vu: (o, v) => (o.match(/^(?:Gi0\/1|Gig\S*0\/1)\s+[\d,-]+\s*$/gm) || []).some(l => dans(l.trim().split(/\s+/)[1], v.vn)) || (o.match(/(?:switchport trunk allowed vlan|Trunking VLANs Enabled:)\s*(\S+)/gi) || []).some(l => dans(l.trim().split(/\s+/).pop(), v.vn)) } },
filtre: {
  c: v => `laisser à ${salle(v)} seulement l'intranet, le DNS et Internet`,
  p: [['Une liste d\'accès posée du côté de la salle', /liste|acl|access/], ['D\'abord ce qui est permis : web et DNS', /\b80\b|http|web|\b53\b|dns|intranet/], ['Ensuite le refus du reste des bureaux', /refus|deny|bloqu|interdi/], ['À la fin, l\'autorisation d\'aller sur Internet', /internet|permit ip|any|le reste/]],
  m: v => `J'ai écrit une liste d'accès étendue sur ${nm(v).r}. Elle permet le port 80 vers SRV-WEB et le port 53 vers SRV-DC1, puis refuse tout le réseau des bureaux, puis permet le reste. Elle est posée en entrée, sur l'interface de la salle. J'ai vérifié les deux sens : ce qui doit marcher marche, et le SSH vers SRV-WEB est refusé.`,
  rel: [{ q: v => 'Pourquoi avoir placé ce filtre à l\'entrée de l\'interface de la salle ?', p: [['Au plus près de la source : le paquet interdit est arrêté tout de suite', /source|pres|tout de suite|des l|plus tot|avant/], ['Les autres réseaux ne sont pas touchés', /autre|seul|bureau|uniquement|que (la salle|ce reseau)/]], m: () => 'Une liste étendue se place au plus près de la source. Le paquet interdit est jeté avant d\'être routé, et les bureaux ne passent pas par ce filtre.' },
    { q: () => 'L\'intranet passe en HTTPS. Que changez-vous dans ce filtre, et à quel endroit ?', p: [['Permettre le port 443 vers SRV-WEB', /443/], ['La ligne va avant celle qui refuse les bureaux', /avant|dessus|ordre|premier|debut/]], m: v => `J'ajoute une ligne qui permet le port 443 vers ${v.b}.30, avant la ligne qui refuse les bureaux. Placée après, elle ne servirait jamais.` }],
  pr: { q: () => 'Montrez-moi les lignes de ce filtre, sur le routeur.', h: v => nm(v).r, ex: () => 'show access-lists', vu: o => /permit tcp .*(eq (80|www)|80)\b/i.test(o) && /\bdeny\b/i.test(o) } },
ssh: {
  c: v => `administrer ${nm(v).s1} à distance, et décider qui peut le faire`,
  p: [['SSH, dont l\'échange est chiffré', /ssh|chiffr/], ['Un compte avec un mot de passe caché (secret)', /compte|secret|identifiant|utilisateur|username/], ['Une liste qui ne laisse passer que PC-ADMIN', /pc-?admin|access-class|liste|acl/], ['Telnet refusé', /telnet|que (le |du )?ssh|seulement (le |du )?ssh/]],
  m: v => `${nm(v).s1} a un nom de domaine et une clé RSA de 2048 bits, donc SSH version 2 marche. Le compte ${v.usr} a un mot de passe gardé sous forme d'empreinte. Les lignes vty n'acceptent que SSH, donc Telnet est refusé, et une liste d'accès ne laisse entrer que PC-ADMIN. J'ai vérifié depuis PC-ADMIN, puis depuis un autre poste.`,
  rel: [{ q: () => 'Le réseau est interne. Pourquoi refuser Telnet ?', p: [['Le mot de passe circule en clair', /clair|lisible|pas chiffr|non chiffr|sans chiffr/], ['Une personne ou un poste du réseau interne peut le lire', /ecout|captur|intercept|wireshark|lire|voir|interne|pirat/]], m: () => 'Telnet envoie tout en clair, mot de passe compris. Un poste infecté du réseau interne suffit pour le lire.' },
    { q: v => `PC-ADMIN tombe en panne. Comment reprenez-vous la main sur ${nm(v).s1} ?`, p: [['Avec le câble console, sur place', /console/], ['Puis en ajoutant un autre poste à la liste', /ajout|autre poste|second|liste|acl|autoris/]], m: () => 'Je me branche sur la console, qui ne passe pas par le réseau. Ensuite j\'ajoute à la liste un deuxième poste d\'administration, prévu d\'avance.' }],
  pr: { q: v => `Montrez-moi que les lignes distantes de ${nm(v).s1} n'acceptent que SSH.`, h: v => nm(v).s1, ex: () => 'show running-config | section line vty', vu: o => /transport input ssh\s*$/im.test(o) } },
arrivee: {
  c: v => `préparer l'arrivée de ${v.neuf.p} ${v.neuf.n}`,
  p: [['Un compte, rangé dans l\'OU de son service', /\bou\b|unite|compte|annuaire/], ['Un mot de passe provisoire, à changer à la première connexion', /provisoire|temporaire|premiere|changer/], ['Le groupe du service, qui donne les accès', /groupe|gg_/], ['Une vérification avant son arrivée', /verif|test|essay|ouvert une session|controle/]],
  m: v => `J'ai créé le compte ${v.neuf.sam} dans l'OU ${v.neuf.s}, avec un mot de passe provisoire à changer à la première connexion. Je l'ai ajouté au groupe GG_${v.neuf.s}, comme ses collègues : c'est ce groupe qui donne les accès. J'ai vérifié ses groupes et l'état du compte.`,
  rel: [{ q: v => `Dans un an, ${v.neuf.p} ${v.neuf.n} quitte l'entreprise. Supprimez-vous le compte ?`, p: [['Je le désactive d\'abord', /desactiv/], ['Le temps de récupérer ses fichiers, ou de revenir en arrière', /fichier|donnee|recuper|delai|gard|retour|document|sid|mois/]], m: () => 'Je le désactive le jour du départ. Je ne le supprime qu\'après le délai fixé par l\'entreprise : un compte recréé avec le même nom ne retrouve pas ses droits, car son identifiant (SID) est différent.' },
    { q: v => `${v.neuf.p} ${v.neuf.n} appelle : « compte verrouillé ». Que faites-vous avant de le déverrouiller ?`, p: [['Vérifier que c\'est bien cette personne', /identit|bien (elle|lui|la personne)|rappel|qui (appelle|parle)|prouv/], ['Chercher d\'où viennent les mauvais mots de passe', /ancien|enregistr|journal|cause|origine|telephone|d'ou|pourquoi/]], m: () => 'Je vérifie l\'identité de la personne, par la procédure de l\'entreprise. Puis je cherche l\'origine : un téléphone ou un lecteur réseau qui garde l\'ancien mot de passe le bloquera de nouveau.' }],
  pr: { q: v => `Montrez-moi que ${v.neuf.p} ${v.neuf.n} est bien dans le groupe de son service.`, h: () => 'SRV-DC1', ex: v => `Get-ADGroupMember GG_${v.neuf.s} | Format-Table name`, vu: (o, v, c) => { const g = nu('GG_' + v.neuf.s), x = nu(o); return x.includes(g) || nu(c).includes(g) && (x.includes(nu(v.neuf.sam)) || x.includes(nu(`${v.neuf.p} ${v.neuf.n}`))); } } },
partage: {
  c: v => `ouvrir le dossier ${v.dos} à deux services, avec des droits différents`,
  p: [[v => `${v.ser[0]} modifie, ${v.ser[1]} lit seulement`, /modif|ecri/], ['Des groupes : GG_ dans DL_, et le droit au DL_', /dl_|gg_|groupe/], ['L\'héritage coupé, pour que les autres n\'entrent pas', /herit|utilisateurs|autres/], ['Deux contrôles, le partage et le dossier : le plus strict gagne', /ntfs|strict|restrictif|deux (droit|niveau|porte|control)/]],
  m: v => `Les droits sont donnés à deux groupes DL_ : un qui modifie, un qui lit. Chacun contient le groupe GG_ d'un service. J'ai coupé l'héritage du dossier, car « Utilisateurs » pouvait lire. Le partage et le dossier disent la même chose, et le plus strict des deux gagne. J'ai vérifié l'accès effectif d'une personne de chaque service.`,
  rel: [{ q: () => 'Pourquoi ne pas donner le droit directement à chaque personne ? Elles ne sont que quatre.', p: [['Une arrivée ou un départ se règle à un seul endroit', /arriv|depart|quitt|change|un seul endroit|nouve/], ['On sait qui a accès à quoi', /savoir|sait|audit|control|lisible|clair|retrouv|qui a/]], m: () => 'Au prochain départ, il faudrait relire chaque dossier. Avec un groupe, on change une ligne, et la liste des membres dit qui a accès.' },
    { q: v => `Une personne du service ${v.ser[1]} modifie quand même un fichier. Où cherchez-vous ?`, p: [['Ses groupes : elle est peut-être dans un autre', /groupe|membre/], ['Ses droits effectifs, sur le dossier et le partage', /effecti|ntfs|partage|herit|droits/]], m: () => 'Je regarde d\'abord ses groupes : les droits de plusieurs groupes s\'additionnent. Puis l\'onglet Accès effectif du dossier, et les droits du partage.' }],
  pr: { q: v => `Montrez-moi les droits posés sur ce dossier, ou sur son partage.`, h: () => 'SRV-DC1', ex: v => `icacls C:\\Partages\\${v.dos}`, vu: (o, v, c) => (nu(o) + nu(c)).includes(nu(v.dos)) && /\((OI|CI|F|M|RX)\)|AccessRight|FileSystemRights|AccessToString/i.test(o) } },
adresses: {
  c: v => `régler les adresses des écrans, de ${nm(v).a} et de l'imprimante`,
  p: [['Une exclusion pour les écrans', /exclu/], ['Une réservation pour le poste', /reserv/], ['La réservation se fait avec l\'adresse MAC', /\bmac\b|physique/], ['Un enregistrement DNS pour l\'imprimante', /dns|enregistrement|\bnom\b/]],
  m: v => `Dans l'étendue de SRV-DC1, j'ai exclu les dix adresses des écrans. J'ai réservé ${G.RES(v)} à l'adresse MAC de ${nm(v).a}, puis renouvelé son bail. Dans le DNS, un enregistrement A donne l'adresse de l'imprimante. J'ai vérifié avec ipconfig /all et nslookup.`,
  rel: [{ q: v => `Pourquoi une réservation, plutôt qu'une adresse fixe réglée sur ${nm(v).a} ?`, p: [['Tout se règle au même endroit, sur le serveur', /serveur|centr|meme endroit|un seul/], ['Le poste reçoit encore les autres réglages, et aucun doublon n\'est possible', /doublon|conflit|automati|passerelle|dns|change|suit/]], m: () => 'La liste des adresses reste au même endroit, sur le serveur. Si la passerelle ou le DNS change, le poste reçoit le nouveau réglage tout seul, et l\'adresse ne peut pas être donnée à un autre.' },
    { q: () => 'Un poste affiche une adresse en 169.254. Que vous apprend-elle, et que vérifiez-vous ?', p: [['Aucun serveur DHCP ne lui a répondu', /dhcp/], ['Le chemin et le service : câble, port, VLAN, étendue pleine', /cable|vlan|port|service|etendue|plein|switch/]], m: () => 'Le poste n\'a reçu aucune réponse du DHCP. Je vérifie le câble et le port, puis le VLAN, puis le service et les adresses encore libres dans l\'étendue.' }],
  pr: { q: v => `Montrez-moi la réservation de ${nm(v).a}.`, h: () => 'SRV-DC1', ex: v => `Get-DhcpServerv4Reservation -ScopeId ${v.b}.0`, vu: (o, v) => o.includes(G.RES(v)) && /([0-9a-f]{2}-){5}[0-9a-f]{2}/i.test(o) } },
site: {
  c: v => `publier le site « ${v.site[0]} », et par où passe une page avant d'arriver au navigateur`,
  p: [['Le DNS donne l\'adresse de SRV-WEB', /dns|cname|alias|enregistrement|\bnom\b/], ['Le navigateur demande la page à SRV-WEB, sur le port 80', /\b80\b|http|port|navigateur/], ['nginx choisit le site d\'après le nom demandé (server_name)', /server_name|nginx/], ['La page est un fichier dans /var/www', /\/var\/www|index|fichier|dossier/]],
  m: v => `Le poste demande au DNS l'adresse de ${v.site[0]}.tssr.lan : c'est celle de SRV-WEB. Il lui demande la page sur le port 80. nginx reçoit la demande, compare le nom avec ses server_name et prend le bon dossier, /var/www/${v.site[0]}. J'ai testé la configuration avec nginx -t avant de la recharger, puis ouvert les deux sites depuis un poste.`,
  rel: [{ q: () => 'Que faut-il pour passer ce site en HTTPS ?', p: [['Un certificat au nom du site, que les postes reconnaissent', /certificat/], ['nginx qui écoute sur le port 443', /443|ssl|listen/]], m: () => 'Un certificat au nom du site, signé par une autorité que les postes connaissent. Puis nginx écoute sur le port 443 avec ce certificat et sa clé, et le port 80 renvoie vers HTTPS.' },
    { q: () => 'Une nuit, le serveur redémarre. Au matin, plus aucun site ne répond. Que regardez-vous en premier ?', p: [['L\'état du service nginx', /systemctl|status|service|nginx/], ['Le journal, ou le test de la configuration', /journal|\blog|nginx -t|config|erreur/]], m: () => 'L\'état du service : systemctl status nginx. S\'il est en erreur, nginx -t et journalctl -u nginx donnent la ligne fautive. S\'il est seulement arrêté, je regarde s\'il est activé au démarrage.' }],
  pr: { q: () => 'Montrez-moi que nginx repartira tout seul au prochain démarrage.', h: () => 'SRV-WEB', ex: () => 'systemctl is-enabled nginx', vu: (o, v, c) => /nginx/.test(c + o) && (/;\s*enabled;/.test(o) || /^enabled\s*$/m.test(o) || /nginx\.service\s+enabled/.test(o)) } },
equipe: {
  c: v => `permettre à ${v.lu.join(' et ')} de travailler dans ${v.ld}, sans l'ouvrir aux autres`,
  p: [['Un groupe qui contient les deux comptes', /groupe/], ['Le groupe a tous les droits sur le dossier', /rwx|\b2?77[05]\b|ecri|droits|chmod/], ['Le setgid : chaque nouveau fichier prend le groupe du dossier', /setgid|\b2770\b|g\+s|automati|herit/], ['Aucun droit pour les autres', /autres|aucun|personne d'autre/]],
  m: v => `J'ai créé le groupe ${v.lg} et les deux comptes, membres de ce groupe. Le dossier appartient au groupe, avec les droits 2770 : tout pour le propriétaire et le groupe, rien pour les autres. Le 2 du début, le setgid, donne le groupe ${v.lg} à chaque nouveau fichier. J'ai vérifié en créant un fichier avec chaque compte.`,
  rel: [{ q: () => 'Que se passe-t-il si on oublie le setgid ?', p: [['Un nouveau fichier prend le groupe personnel de son auteur', /auteur|createur|propri|personnel|principal|celui qui/], ['Le collègue ne peut plus le modifier', /collegue|autre|modif|plus|acces/]], m: () => 'Le fichier prend le groupe principal de celui qui le crée. Le collègue n\'est pas dans ce groupe : il n\'a plus les droits de l\'équipe sur ce fichier.' },
    { q: v => `Une troisième personne rejoint l'équipe. Que faites-vous ?`, p: [['Je l\'ajoute au groupe, sans retirer les siens (usermod -aG)', /usermod|groupe|gpasswd|adduser/], ['Elle rouvre sa session pour que ce soit pris en compte', /session|reconnect|deconnect|relog/]], m: v => `usermod -aG ${v.lg}, avec le a : sans lui, la personne perd ses autres groupes. Elle doit rouvrir sa session, car les groupes sont lus à la connexion. Les droits du dossier ne changent pas.` }],
  pr: { q: v => `Montrez-moi les droits du dossier ${v.ld}.`, h: () => 'SRV-WEB', ex: v => `ls -ld ${v.ld}`, vu: (o, v, c) => (o + c).includes(v.ld.split('/').pop()) && (/\bd[rwx-]{5}[sSx-][rwxtT-]{3}/.test(o) || /\b2?[0-7]{3}\b/.test(o) && /stat/.test(c)) } },
cron: {
  c: () => 'sauvegarder les sites toutes les nuits, et être sûr que ça marche',
  p: [['Une tâche planifiée, à heure fixe', /cron|timer|minuterie|planifi/], ['Une archive tar de /var/www', /\btar\b|archive|tar\.gz|tgz/], ['La date dans le nom, pour garder les jours précédents', /date|jour/], ['L\'archive ouverte ou restaurée, pour vérifier', /restaur|tar t|ouvr|extrai|contenu|verif/]],
  m: v => `Une tâche cron lance tar chaque nuit et range l'archive dans ${v.cr.d}. La date est dans le nom, donc chaque jour a son fichier. Pour vérifier, j'ai lancé la commande une fois, puis listé le contenu de l'archive. La vraie preuve est une restauration, dans un autre dossier.`,
  rel: [{ q: () => 'Le disque de SRV-WEB meurt cette nuit. Que valent vos archives ?', p: [['Rien : elles sont sur le même disque', /meme (disque|serveur|machine)|perdu|\brien\b|perd/], ['Il faut une copie ailleurs, hors du serveur', /ailleurs|autre|copi|distant|3-2-1|externe|hors|\bnas\b/]], m: () => 'Elles sont perdues avec le reste, car elles sont sur le même disque. Il faut une copie sur un autre appareil, et une hors du site : c\'est la règle 3-2-1.' },
    { q: () => 'Dans six mois, le disque de SRV-WEB est plein. Qu\'est-ce qui manquait à votre solution ?', p: [['Effacer les archives trop vieilles', /supprim|effac|ancien|vieil|rotation|retention|garder|purge/], ['Surveiller la place libre, avec une alerte', /surveil|alert|supervis|\bdf\b|place|espace/]], m: () => 'Une durée de conservation : effacer les archives de plus de 30 jours, par exemple avec find … -mtime +30 -delete. Et une surveillance de la place libre, pour être prévenu avant que le serveur ne s\'arrête.' }],
  pr: { q: () => 'Montrez-moi la tâche planifiée.', h: () => 'SRV-WEB', ex: () => 'cat /etc/cron.d/*', vu: (o, v) => new RegExp(`^\\s*0?${v.cr.m}\\s+0?${v.cr.h}\\s+\\*\\s+\\*\\s+\\*\\s+\\S`, 'm').test(o) || /OnCalendar=|\.timer\b/.test(o) } },
panne: {
  c: () => 'trouver la cause de cette panne : ce que vous regardez d\'abord, et ce qui vous mène à la cause',
  p: [['Qui est touché : une personne, ou tout le monde ?', /collegue|\bseul|tout le monde|les autres|personne|chez/], ['Des tests dans l\'ordre, du poste vers le serveur', /ping|ipconfig|test|nslookup|verifi|essay|show/], ['La vraie cause', v => G.PAN[v.pan].m], ['La preuve que c\'est réparé', /ouvre|refait|repond|remarche|remarch|fonctionne|marche|verifi/]],
  m: v => `Je demande d'abord qui est touché, et ce qui marche encore : cela élimine déjà la plupart des causes. Puis je teste du poste vers le serveur : adresse, passerelle, nom, page. ${G.PAN[v.pan].c(v)} J'ai réparé la cause, puis refait devant la personne ce qui ne marchait pas.`,
  rel: [{ q: () => 'La personne vous dit : « Il me le faut dans dix minutes. » Que lui répondez-vous ?', p: [['Dire où j\'en suis, sans promettre une heure que je ne tiendrai pas', /rappel|courant|delai|inform|previen|honnete|promet|estim|tiens/], ['Proposer une solution en attendant', /provisoire|autre poste|contourn|en attendant|pret|solution|collegue/]], m: () => 'Je dis ce que je sais et quand je la rappelle, sans promettre une heure de fin. Et je cherche comment elle peut travailler en attendant : le poste d\'un collègue, une copie du document.' },
    { q: () => 'Comment éviter que cette panne revienne, ou qu\'elle dure aussi longtemps ?', p: [['Être prévenu avant les utilisateurs (supervision, alerte)', /supervis|alert|surveil/], ['Noter chaque changement, et vérifier après', /not(e|er)|document|ticket|historique|changement|procedure|apres|compte rendu/]], m: () => 'Une supervision teste la page et le DNS toutes les cinq minutes, et prévient l\'équipe. Chaque changement est noté et vérifié : la plupart des pannes suivent un changement de la veille.' }],
  pr: { q: v => ({ port: `Montrez-moi que le port Fa0/1 de ${nm(v).s2} est actif.`, vlan: `Montrez-moi que le port Fa0/1 de ${nm(v).s2} est dans le bon VLAN.`, dns: 'Montrez-moi que srv-web mène à la bonne adresse.', stop: 'Montrez-moi que nginx tourne.', passe: 'Montrez-moi la passerelle que le serveur DHCP donne maintenant.' })[v.pan], h: v => ({ port: nm(v).s2, vlan: nm(v).s2, dns: 'SRV-DC1', stop: 'SRV-WEB', passe: 'SRV-DC1' })[v.pan],
    ex: v => ({ port: 'show interfaces status', vlan: 'show vlan brief', dns: 'Resolve-DnsName srv-web.tssr.lan', stop: 'systemctl status nginx', passe: `Get-DhcpServerv4OptionValue -ScopeId ${v.b}.0` })[v.pan],
    vu: (o, v, c) => ({ port: () => /^Fa0\/1\s.*\bconnected\b/m.test(o) || /FastEthernet0\/1 is up/i.test(o) || /^FastEthernet0\/1\s.*\bup\s+up/m.test(o), vlan: () => new RegExp(`^${v.vb}\\s.*\\bFa0/1\\b`, 'm').test(o) || new RegExp(`^Fa0/1\\s.*connected\\s+${v.vb}\\b`, 'm').test(o) || new RegExp(`interface FastEthernet0/1\\n(?: .*\\n)*? switchport access vlan ${v.vb}\\b`).test(o) || /switchport/.test(c) && new RegExp(`Access Mode VLAN: ${v.vb}\\b`).test(o),
      dns: () => /srv-web/i.test(o) && new RegExp(`\\b${v.b.replace(/\./g, '\\.')}\\.30\\b`).test(o), stop: () => /active \(running\)/.test(o) || /^active\s*$/m.test(o) || /nginx: master/.test(o), passe: () => new RegExp(`\\b${v.b.replace(/\./g, '\\.')}\\.254\\b`).test(o) })[v.pan]() } }
};

/* ---------- Les questions du jury ---------- */
const jouee = (D, id) => D.find(x => x.id === id), raison = D => D.Q.find(q => q.got < q.p);
function tire(v, n) {
  const base = n.L.filter(D => T[D.id]), un = base[0].id, autres = base.filter(D => D.id !== un && D.id !== 'panne').map((D, i) => [D.max - D.got, -i, D.id]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, NB - 2).map(x => x[2]), h = S.suite(v.no * 104729 + 17);
  return base.filter(D => D.id === un || D.id === 'panne' || autres.includes(D.id)).map(D => {
    const E = T[D.id], i = h() < .5 ? 0 : 1, c = dit(E.c, v), etat = D.got === D.max ? 2 : D.got ? 1 : 0;
    const q = etat === 2 ? `Expliquez-moi comment vous avez fait pour ${c}.` : etat ? `J'ai regardé vos machines, et un point n'est pas obtenu : « ${raison(D).n} ». Expliquez-moi comment faire pour ${c}, et dites ce que vous corrigeriez.` : `Cette demande n'est pas faite. Expliquez-moi comment vous feriez pour ${c}.`;
    return { id: D.id, i, etat, q, rq: dit(E.rel[i].q, v), pq: dit(E.pr.q, v), pm: dit(E.pr.h, v) };
  });
}

/* ---------- La preuve : jouer la commande, et regarder si la réponse montre ce qui est demandé ---------- */
function lance(P, m, c) {
  Pont.lie(P); if (m === 'SRV-WEB') return Tickets.root(P, [c.replace(/^\s*sudo\s+(?!-)/, '')]);
  if (m === 'SRV-DC1' || m === 'CLI-W11') { let o = ''; new WsSh.Shell(() => m === 'CLI-W11' ? WsNet.poste(P.A) : P.A, { vite: 1, out: t => { o += t + '\n'; }, clear() {}, gui() {}, maj() {}, ask() {} }).joue(c, []); return o; }
  const d = P.N.devs[m]; d.mode = d.kind === 'pc' ? d.mode : 'priv'; return String((C.execRaw(P.N, m, c.replace(/^\s*do\s+/i, '')) || {}).out || '');
}
const essai = (P, m, c) => { try { return lance(S.ouvre(S.sauve(P)), m, c).replace(/^\n+|\s+$/g, ''); } catch (e) { console.error(e); return ''; } };
/* Écrire soi-même la réponse n'est pas la montrer */
const TRICHE = /^\s*(sudo\s+)?(echo|printf|write-(host|output)|["'])/i;
/* L'entreprise du sujet, entièrement corrigée */
function modele(v) { const P = S.monte(v); for (const D of G.ordre(v)) Correction.joue(P, v, D); return P; }
function preuve(P, M, v, id, c) {
  const pr = T[id].pr, m = dit(pr.h, v), ex = pr.ex(v); c = String(c || '').trim().split('\n')[0]; if (!c) return { ok: 0, x: '', ex }; if (TRICHE.test(c)) return { ok: 0, x: 'Écrire la réponse soi-même ne montre rien.', ex };
  const vu = o => { try { return !!pr.vu(o, v, c); } catch (e) { return false; } }, a = essai(P, m, c); if (vu(a)) return { ok: 1, x: a, ex }; const b = essai(M(), m, c); return vu(b) ? { ok: 1, x: b, ex, mod: 1 } : { ok: 0, x: a, ex };
}

/* ---------- La note ---------- */
const points = (L, v, a) => { const t = nu(a).replace(/[’]/g, '\''); return L.map(([n, m]) => { const re = typeof m === 'function' ? m(v) : m; return [dit(n, v), re && t.length > 15 && re.test(t) ? 1 : 0]; }); };
function note(P, v, n, L, rep) {
  let mod = null; const M = () => mod || (mod = modele(v)), R = L.map((x, i) => {
    const E = T[x.id], r = E.rel[x.i], D = jouee(n.L, x.id), a = (rep && rep[i]) || {}, pt = points(E.p, v, a.a), p = preuve(P, M, v, x.id, a.c); if (x.etat === 1) pt.push(['Ce que tu corrigerais', 0]);
    return { id: x.id, t: D.t, q: x.q, a: a.a || '', P: pt, m: dit(E.m, v) + (x.etat === 1 ? ` À corriger : ${raison(D).d}` : ''), r: { q: x.rq, a: a.b || '', P: points(r.p, v, a.b), m: dit(r.m, v) }, c: { q: x.pq, m: x.pm, a: a.c || '', ok: p.ok, x: String(p.x).slice(0, 1500), ex: p.ex, mod: p.mod || 0 } };
  });
  Pont.lie(P); return compte({ L: R });
}
const vaut = p => p[2] == null ? p[1] : p[2];
function compte(o) {
  o.got = o.max = o.soi = 0; for (const x of o.L) { const Q = [...x.P, ...x.r.P]; x.got = Q.reduce((a, p) => a + vaut(p), 0) + (x.c.ok ? PREUVE_PTS : 0); x.max = Q.length + PREUVE_PTS; o.got += x.got; o.max += x.max; o.soi += Q.filter(p => p[2] != null && p[2] !== p[1]).length; } o.sur20 = Math.round(40 * o.got / o.max) / 2; return o;
}
/* La note globale : la pratique compte pour 60 %, le questionnaire et l'entretien pour 20 % chacun */
const global = (n, q, o) => Math.round(2 * (.6 * n.sur20 + .2 * q.sur20 + .2 * o.sur20)) / 2;
return { tire, note, compte, vaut, global, preuve, modele, T };
})();
