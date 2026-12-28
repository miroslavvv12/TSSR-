/* Page « Ce qui est simulé, ce qui ne l'est pas » (#simule). Les listes viennent du simulateur lui-même :
   commandes reconnues (CiscoSim.CMD), lignes gardées sans effet (SANS), vraies commandes non simulées (VRAI). Seuls ECARTS et DOCS sont écrits à la main. */
if (typeof document !== 'undefined') (() => {
const S = CiscoSim, $q = s => document.querySelector('#simule ' + s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
if (!document.getElementById('simule')) return;
const MOD = { user: 'mode utilisateur (>)', priv: 'mode privilégié (#)', conf: 'configuration globale', if: 'interface de routeur', subif: 'sous-interface', swport: 'port de switch', ifr: 'plusieurs ports à la fois', svi: 'interface VLAN', line: 'console et accès à distance', router: 'RIP', ospf: 'OSPF', ospf6: 'OSPFv3 (IPv6)', eigrp: 'EIGRP', vlan: 'VLAN', dhcp: 'pool DHCP', acl: 'liste de contrôle nommée', arpacl: 'liste ARP (inspection ARP)', isakmp: 'VPN : politique ISAKMP', trans: 'VPN : transform-set', cmap: 'VPN : crypto map', ipsprof: 'VPN : profil IPsec', v2prop: 'VPN : proposal IKEv2', v2pol: 'VPN : policy IKEv2', v2ring: 'VPN : trousseau IKEv2', v2peer: 'VPN : voisin d\'un trousseau', v2prof: 'VPN : profil IKEv2' }, DE_RT = /^(if|subif|router|ospf|ospf6|eigrp|dhcp|isakmp|trans|cmap|ipsprof|v2\w+)$/;
const PAR = { 'A.B.C.D': '‹adresse›', MASK: '‹masque›', IF: '‹interface›', IFR: '‹plage de ports›', WORD: '‹nom›', LINE: '‹texte›', N: '‹nombre›', VLIST: '‹VLAN›', NH: '‹adresse ou interface›', 'X:X:X:X::X': '‹adresse IPv6›', 'X:X:X:X::X/N': '‹préfixe IPv6›' };
const joli = c => c.p.map(w => PAR[w] || w).join(' ');
/* Ce qui diffère d'un vrai appareil alors que la commande marche */
const ECARTS = [
  ['Le temps', 'OSPF, EIGRP, RIP et le spanning-tree se mettent d\'accord tout de suite. Sur un vrai réseau, compte jusqu\'à 30 secondes pour un port de switch, 40 secondes pour un voisin OSPF perdu. Les durées affichées (Dead Time, âge d\'une route) sont des exemples.'],
  ['Les chemins', 'OSPF et EIGRP gardent un seul chemin, même si deux chemins sont aussi bons. Un vrai routeur partage le trafic entre les deux.'],
  ['OSPF', 'Un seul processus par routeur. Une zone qui ne touche pas la zone 0 n\'est pas signalée comme une erreur, alors qu\'elle devrait l\'être.'],
  ['Les VLAN d\'un switch', 'show running-config montre les VLAN. Sur un vrai switch réglé d\'origine, ils se voient avec show vlan brief : ils sont dans le fichier vlan.dat.'],
  ['Les trunks', 'Pas de négociation automatique (DTP) : un trunk se règle des deux côtés avec switchport mode trunk.'],
  ['Les mots de passe', 'L\'empreinte de enable secret est inventée, elle ne se compare pas à une vraie. Une empreinte copiée d\'un vrai appareil est gardée, mais ton mot de passe habituel ne l\'ouvrira pas ici.'],
  ['Les compteurs', 'Les octets et les erreurs de show interfaces, les numéros de série, l\'âge et la somme de contrôle de la base OSPF ne sont pas calculés.'],
  ['Le ping', 'ping -t s\'arrête tout seul. Les temps de réponse sont inventés. Le reste est comme en vrai : premier paquet perdu le temps de la demande ARP (.!!!!), routeur qui refuse (U), PC qui dit « Impossible de joindre l\'hôte de destination ».'],
  ['L\'inspecteur de paquets', 'Il suit un ping, ou la première demande d\'une connexion TCP, puis la réponse. La demande ARP est expliquée, mais pas suivie comme un paquet à part. DHCP, DNS, OSPF, EIGRP et le spanning-tree ne se suivent pas. Les sommes de contrôle ne sont pas montrées. Le TTL de départ est la valeur habituelle : 128 pour un PC Windows, 255 pour un appareil Cisco, 64 pour une imprimante ou un téléphone.'],
  ['Les baux DHCP', 'Un bail ne se termine jamais tout seul.'],
  ['La sécurité des switchs', 'Les réglages agissent tout de suite. En vrai, un poste garde sa table ARP quelques minutes : une coupure ou une réparation se voit plus tard. La limite de messages par seconde (limit rate) est gardée, mais jamais atteinte. Les compteurs avancent de 1 par échange. Le contrôle « validate » de l\'inspection ARP s\'affiche, mais aucun poste du simulateur ne l\'enfreint. Pas de fichier pour garder la table des liaisons (ip dhcp snooping database).'],
  ['Un port coupé par le switch', 'La reprise automatique (errdisable recovery) attend le vrai délai, puis le port se rallume à ton action suivante. Le texte exact des messages %DHCP_SNOOPING, %SW_DAI et %SPANTREE vient de documents Cisco sur des switchs voisins : il peut changer d\'un modèle à l\'autre.'],
  ['Un poste qui se fait passer pour un autre', 'Il est posé par un lab, pour apprendre à s\'en protéger. Aucune commande du simulateur ne permet de le faire.'],
  ['L\'heure et NTP', 'La synchronisation est immédiate, et un appareil très en retard n\'est jamais refusé. En vrai, elle demande plusieurs minutes, et un écart de plus d\'une heure peut la bloquer. Les écarts et les délais affichés sont des exemples. Un serveur du plan est toujours de strate 2. La protection de NTP par une clé n\'est pas simulée. La phrase de « show ntp status » quand l\'heure n\'est pas synchronisée n\'a pas été confirmée chez Cisco.'],
  ['Le journal', 'Un message part au moment où il est écrit. Si le serveur n\'est pas joignable à cet instant, il est perdu, comme en vrai. Quand un câble est coupé, le message apparaît tout de suite. « debug » n\'est pas simulé : le niveau 7 n\'ajoute rien.'],
  ['SNMP', 'Le serveur interroge un appareil quand tu le demandes : son nom, son lieu et l\'état de ses interfaces, rien de plus. Alertes simulées : lien perdu, lien revenu, configuration modifiée, port coupé par le switch, machine inconnue sur une prise, mauvaise communauté. Les autres types sont acceptés, mais n\'envoient rien. Personne ne peut modifier un appareil par SNMP ici. Un mot de passe de moins de 8 caractères est accepté, ce qu\'un vrai appareil peut refuser.'],
  ['TFTP', 'Le transfert réussit toujours du premier coup. Le texte exact des erreurs (« Timed out », « No such file or directory ») n\'a pas été trouvé dans la documentation de Cisco : il peut être un peu différent sur un vrai appareil. Seule la configuration se copie, pas le système.'],
  ['Une ACL sur un switch 2960', 'Elle protège l\'administration du switch : SNMP et accès à distance. La poser sur une prise n\'est pas simulé.'],
  ['IPv6 : où ça marche', 'Sur les routeurs, les PC et les serveurs. Un switch transmet l\'IPv6 sans avoir lui-même d\'adresse. Le pare-feu et l\'Internet simulé restent en IPv4. Pas d\'ACL IPv6 : rien n\'est filtré. L\'inspecteur de paquets ne suit pas l\'IPv6 ; le ping dit quand même où et pourquoi un paquet s\'arrête.'],
  ['IPv6 : les adresses', 'Une annonce de routeur agit tout de suite, et ce qu\'elle a donné disparaît avec elle. En vrai, un poste garde son adresse jusqu\'à la fin de sa durée de vie. L\'adresse temporaire de Windows n\'est pas montrée. Un vrai Windows peut appeler un serveur DHCPv6 sans annonce de routeur ; ici, il attend l\'annonce. Quand deux appareils ont la même adresse, c\'est le dernier posé sur le plan qui la perd. Pas de nom de machine en IPv6 (enregistrement AAAA).'],
  ['DHCPv6', 'Il se règle dans la fenêtre « Services » d\'un serveur du même réseau. Le routeur ne fait que l\'annonce : ni « ipv6 dhcp pool », ni relais. ipconfig /release6 n\'a pas d\'effet durable.'],
  ['IPv6 : les affichages', 'Plusieurs textes n\'ont pas été trouvés mot à mot chez Cisco : la dernière ligne de « show ipv6 interface » quand un drapeau DHCPv6 est mis ou quand les annonces sont coupées, « % Interface has to be specified for a link-local nexthop », « % No valid route for destination », l\'alerte sur l\'identifiant OSPFv3 absent, la question de « clear ipv6 ospf process » et le détail de « show ipv6 ospf interface ». Sur le PC, le tableau de « netsh interface ipv6 show addresses » est écrit de mémoire.'],
  ['OSPFv3', 'Mêmes limites qu\'OSPF : voisins immédiats, un seul chemin, un seul processus. Pas d\'authentification entre voisins.'],
  ['VPN : ce qui passe dans le tunnel', 'Rien n\'est vraiment chiffré : le simulateur compare les réglages des deux côtés, puis montre aux appareils du milieu la seule enveloppe. Les clés WireGuard sont inventées. Elles ont la bonne forme, mais ne protègent rien : ne t\'en sers jamais sur un vrai appareil.'],
  ['VPN : le temps', 'Le tunnel s\'ouvre au premier paquet, et ce paquet passe. En vrai, il est souvent perdu pendant la négociation. Une clé changée agit tout de suite, alors qu\'un vrai tunnel déjà ouvert continue jusqu\'à sa fin de vie. Les durées de vie sont gardées, mais jamais atteintes.'],
  ['VPN : ce qui manque', 'Pas de certificats : l\'identité se prouve par une clé partagée (IPsec) ou une paire de clés (WireGuard). Pas d\'IPsec à travers un NAT (UDP 4500), ni d\'AES-GCM. La taille des paquets n\'est pas prise en compte : en vrai, il faut souvent la réduire. Un poste en télétravail utilise WireGuard, pas le client VPN de Windows ni celui de Cisco. « Garder la connexion » (PersistentKeepalive) n\'est pas proposé.'],
  ['VPN : les affichages', 'Plusieurs textes n\'ont pas été trouvés mot à mot chez Cisco : le mot-clé esp-sha256-hmac, la note « This new crypto map will remain disabled », le message %CRYPTO-6-ISAKMP_ON_OFF, « show crypto map », « show crypto session », « show crypto ipsec transform-set » et l\'alerte d\'un profil IKEv2 incomplet. Ils peuvent être un peu différents sur un vrai routeur. « wg show » suit le manuel de WireGuard. La fenêtre du VPN est redessinée.'],
  ['Le PC', 'Une seule carte réseau. Il ne comprend que les commandes réseau de la liste.'],
  ['Les versions', 'Les affichages suivent IOS 15 (routeur 1941 ou 2911, switch 2960 ou 3560). Un autre modèle peut montrer des lignes en plus ou dans un autre ordre.']
];
const B = 'https://www.cisco.com/c/en/us/td/docs/';
const DOCS = [
  ['show ip route', 'IP Routing: Protocol-Independent Command Reference', B + 'ios-xml/ios/iproute_pi/command/iri-cr-book/iri-cr-s1.html'],
  ['OSPF', 'IP Routing: OSPF Command Reference', B + 'ios-xml/ios/iproute_ospf/command/iro-cr-book/ospf-s1.html'],
  ['EIGRP', 'IP Routing: EIGRP Command Reference', B + 'ios-xml/ios/iproute_eigrp/command/ire-cr-book/ire-s1.html'],
  ['HSRP', 'First Hop Redundancy Protocols Command Reference', B + 'ios-xml/ios/ipapp_fhrp/command/fhp-cr-book/fhp-s1.html'],
  ['CDP', 'Cisco Discovery Protocol Command Reference', B + 'ios-xml/ios/cdp/command/cdp-cr-book/cdp-cr-a1.html'],
  ['DHCP, show ip interface', 'IP Addressing Services Command Reference', B + 'ios-xml/ios/ipaddr/command/ipaddr-cr-book/ipaddr-r1.html'],
  ['VLAN et trunk', 'LAN Switching Command Reference', B + 'ios-xml/ios/lanswitch/command/lsw-cr-book/lsw-s1.html'],
  ['Spanning-tree, sécurité des ports, table MAC', 'Catalyst 2960 Switch Command Reference, 15.0(2)SE', B + 'switches/lan/catalyst2960/software/release/15-0_2_se/command/reference/cr2960/cli2.html'],
  ['DHCP snooping, option 82', 'Catalyst 2960 Configuration Guide, 15.0(2)SE, DHCP', B + 'switches/lan/catalyst2960/software/release/15-0_2_se/configuration/guide/scg2960/swdhcp82.html'],
  ['Inspection ARP', 'Catalyst 2960 Configuration Guide, 15.0(2)SE, Dynamic ARP Inspection', B + 'switches/lan/catalyst2960/software/release/15-0_2_se/configuration/guide/scg2960/swdynarp.html'],
  ['PortFast et BPDU guard', 'Catalyst 2960 Configuration Guide, 15.0(2)SE, Optional Spanning-Tree Features', B + 'switches/lan/catalyst2960/software/release/15-0_2_se/configuration/guide/scg2960/swstpopt.html'],
  ['Sécurité des ports', 'Catalyst 2960 Configuration Guide, 15.0(2)SE, Port-Based Traffic Control', B + 'switches/lan/catalyst2960/software/release/15-0_2_se/configuration/guide/scg2960/swtrafc.html'],
  ['Ports désactivés (err-disabled)', 'Recover Errdisable Port State on Cisco IOS Platforms', 'https://www.cisco.com/c/en/us/support/docs/lan-switching/spanning-tree-protocol/69980-errdisable-recovery.html'],
  ['Affichages de la sécurité des switchs', 'Layer 2 Security Features on Cisco Catalyst Layer 3 Fixed Configuration Switches', 'https://www.cisco.com/c/en/us/support/docs/switches/catalyst-3750-series-switches/72846-layer2-secftrs-catl3fixed.html'],
  ['NTP', 'Basic System Management Command Reference', B + 'ios-xml/ios/bsm/command/bsm-cr-book/bsm-cr-n1.html'],
  ['show ntp associations, show ntp status', 'Troubleshoot and Debug Network Time Protocol (NTP) Issues', 'https://www.cisco.com/c/en/us/support/docs/ip/network-time-protocol-ntp/116161-trouble-ntp-00.html'],
  ['Journal (Syslog)', 'Catalyst 2960 Configuration Guide, 15.0(2)SE, System Message Logging', B + 'switches/lan/catalyst2960/software/release/15-0_2_se/configuration/guide/scg2960/swlog.html'],
  ['SNMP', 'SNMP Support Command Reference', B + 'ios-xml/ios/snmp/command/nm-snmp-cr-book/nm-snmp-cr-s1.html'],
  ['SNMP sur un switch', 'Catalyst 2960 Configuration Guide, 15.0(2)SE, SNMP', B + 'switches/lan/catalyst2960/software/release/15-0_2_se/configuration/guide/scg2960/swsnmp.html'],
  ['Copie TFTP', 'Back Up and Restore Configuration Files', 'https://www.cisco.com/c/en/us/support/docs/ios-nx-os-software/ios-software-releases-122-mainline/46741-backup-config.html'],
  ['TFTP, ni mot de passe ni chiffrement', 'RFC 1350, The TFTP Protocol', 'https://www.rfc-editor.org/rfc/rfc1350.txt', 'IETF'],
  ['IPv6, adresses et annonces', 'IPv6 Command Reference', B + 'ios-xml/ios/ipv6/command/ipv6-cr-book/ipv6-i1.html'],
  ['show ipv6 interface', 'IPv6 Command Reference', B + 'ios-xml/ios/ipv6/command/ipv6-cr-book/ipv6-s2.html'],
  ['Attribution des adresses IPv6, DHCPv6', 'Troubleshoot IPv6 Dynamic Address Assignment', 'https://www.cisco.com/c/en/us/support/docs/ip/ip-version-6-ipv6/213272-troubleshoot-ipv6-dynamic-address-assign.html'],
  ['OSPFv3, show ipv6 route', 'OSPFv3 Configuration Example', 'https://www.cisco.com/c/en/us/support/docs/ip/ip-version-6-ipv6/112100-ospfv3-config-guide.html'],
  ['Adresses IPv6 lien-local', 'Understand IPv6 Link-Local Address', 'https://www.cisco.com/c/en/us/support/docs/ip/ip-version-6-ipv6/113328-ipv6-lla.html'],
  ['Adresse fabriquée par le poste (SLAAC)', 'RFC 4862, IPv6 Stateless Address Autoconfiguration', 'https://www.rfc-editor.org/rfc/rfc4862.txt', 'IETF'],
  ['VPN, phase 1 (IKE)', 'Configuring Internet Key Exchange for IPsec VPNs', B + 'ios-xml/ios/sec_conn_ikevpn/configuration/15-mt/sec-ike-for-ipsec-vpns-15-mt-book/sec-key-exch-ipsec.html'],
  ['VPN, phase 2 et crypto map', 'Configuring Security for VPNs with IPsec', B + 'ios-xml/ios/sec_conn_vpnips/configuration/15-mt/sec-sec-for-vpns-w-ipsec-15-mt-book/sec-cfg-vpn-ipsec.html'],
  ['VPN, états et pannes', 'IP Security Troubleshooting', 'https://www.cisco.com/c/en/us/support/docs/security-vpn/ipsec-negotiation-ike-protocols/5409-ipsec-debug-00.html'],
  ['VPN, IKEv2', 'Configuring Internet Key Exchange Version 2', B + 'ios-xml/ios/sec_conn_ike2vpn/configuration/15-mt/sec-flex-vpn-15-mt-book/sec-cfg-ikev2-flex.html'],
  ['VPN, interface Tunnel', 'IPsec Virtual Tunnel Interfaces', B + 'ios-xml/ios/sec_conn_vpnips/configuration/15-mt/sec-sec-for-vpns-w-ipsec-15-mt-book/sec-ipsec-virt-tunnl.html'],
  ['VPN, fin d\'IKEv1', 'RFC 9395, Deprecation of IKEv1', 'https://www.rfc-editor.org/rfc/rfc9395.txt', 'IETF'],
  ['WireGuard', 'WireGuard, Conceptual Overview', 'https://www.wireguard.com/', 'WireGuard'],
  ['wg show', 'wg(8), page de manuel', 'https://man7.org/linux/man-pages/man8/wg.8.html', 'WireGuard'],
  ['Inspecteur, ordre du NAT et du routage', 'Understand the NAT Order of Operation', 'https://www.cisco.com/c/en/us/support/docs/ip/network-address-translation-nat/6209-5.html'],
  ['Inspecteur, lecture d\'une ACL', 'Configure Commonly Used IP ACLs', 'https://www.cisco.com/c/en/us/support/docs/ip/access-lists/26448-ACLsamples.html'],
  ['Inspecteur, étiquettes et VLAN natif', 'Catalyst 2960 Configuration Guide, 15.0(2)SE, VLAN', B + 'switches/lan/catalyst2960/software/release/15-0_2_se/configuration/guide/scg2960/swvlan.html'],
  ['Inspecteur, TTL et paquet jeté', 'RFC 1812, Requirements for IP Version 4 Routers', 'https://www.rfc-editor.org/rfc/rfc1812.txt', 'IETF'],
  ['Inspecteur, demande ARP', 'RFC 826, An Ethernet Address Resolution Protocol', 'https://www.rfc-editor.org/rfc/rfc826.txt', 'IETF']
];
let K = 'router';
const modes = k => Object.keys(MOD).filter(m => liste(k, m).length);
const liste = (k, m) => [...new Set((S.CMD[m] || []).filter(c => !c.kind || c.kind === k).filter(c => !(k === 'router' && /^(swport|ifr|svi|vlan|arpacl)$/.test(m)) && !(k === 'switch' && DE_RT.test(m))).map(joli))].filter(t => !/^no /.test(t)).sort();
const PC = ['ipconfig', 'ipconfig /all', 'ipconfig /renew', 'ipconfig /release', 'ipconfig /flushdns', 'ping ‹adresse ou nom›', 'ping -t', 'ping -n ‹nombre›', 'tracert ‹adresse ou nom›', 'arp -a', 'arp -d', 'route print', 'netstat -an', 'getmac', 'hostname', 'nslookup ‹nom›', 'curl http://‹adresse›', 'Test-NetConnection ‹adresse› -Port ‹port›', 'ssh -l ‹nom› ‹adresse›', 'telnet ‹adresse›', 'netsh interface ip set address', 'ping ‹adresse IPv6›', 'tracert ‹adresse IPv6›', 'curl http://[‹adresse IPv6›]/', 'netsh interface ipv6 add address', 'netsh interface ipv6 add route', 'netsh interface ipv6 show addresses', 'netsh interface ipv6 show neighbors', 'wg show'];
/* Réponse à « cette commande marche-t-elle ici ? » : [oui | sans | non | inconnue, phrase] */
function verifie(raw, k) {
  const t = raw.trim().replace(/\s+/g, ' ').replace(/^\S+(\([a-z-]+\))?[#>] ?/i, ''), l = t.toLowerCase(); if (!l) return null;
  if (k === 'pc') { const w = l.split(' ')[0]; if (PC.some(p => { const f = p.replace(/ ‹.*/, '').toLowerCase(); return l === f || l.startsWith(f + ' ') && / ‹|-t|address$/.test(p); }) || /^(tnc|help)\b/.test(l) || /^ssh \S+@\S+$/.test(l)) return ['oui', 'Cette commande marche sur les PC du simulateur' + (/^wg\b/.test(l) ? ', une fois WireGuard installé (onglet « VPN »).' : '.')]; return S.VRAI_PC.includes(w) ? ['non', 'Vraie commande de Windows, mais les PC du simulateur ne la font pas.'] : ['inconnue', 'Commande inconnue sur un PC. Vérifie l\'orthographe, ou choisis Routeur ou Switch.']; }
  const u = l.replace(/^do /, ''), sans = S.SANS.find(([p]) => { const d = p.split(' ').filter(w => !PAR[w]).join(' '); return u === d || u.startsWith(d + ' ') || u === 'no ' + d || u.startsWith('no ' + d + ' '); }); if (sans) return ['sans', `Acceptée et gardée dans la configuration, mais sans effet ici. En vrai, « ${sans[0].split(' ').filter(w => !PAR[w]).join(' ')} » ${sans[1]}.`];
  const M = Object.keys(MOD).filter(m => liste(k, m).length || liste(k, m === 'user' ? 'priv' : m).length).map(m => [m, S.match({ mode: m, kind: k }, u)]), bon = M.filter(([, r]) => r && !r.err && !r.empty).map(x => x[0]);
  const N = bon.filter(m => k === 'router' ? !/^(swport|ifr|svi|vlan|arpacl)$/.test(m) : !DE_RT.test(m)); if (N.length) return ['oui', `Elle marche sur un ${k === 'router' ? 'routeur' : 'switch'}, ici : ${N.map(m => MOD[m]).join(', ')}.`];
  if (k === 'switch' && Object.keys(MOD).some(m => { const r = S.match({ mode: m, kind: k, model: '3560' }, u); return r && !r.err && !r.empty; })) return ['oui', 'Elle marche sur un switch de niveau 3 (le 3560 de « Monter un réseau »), pas sur un 2960.'];
  if (M.some(([, r]) => r && r.err === 'incomplete')) return ['oui', 'Le début est bon, mais il manque la fin de la commande. Dans un lab, tape un espace puis ? pour voir ce qui est attendu.'];
  const v = S.vraie(u, { kind: k }); if (v) return ['non', `Vraie commande Cisco, mais le simulateur ne la fait pas${v.q === 'bientôt' ? ' encore : elle est prévue' : ''}. Thème : ${v.t}.`];
  const a = k === 'router' ? 'switch' : 'router', o = Object.keys(MOD).map(m => S.match({ mode: m, kind: a }, u)).some(r => r && !r.err && !r.empty); return ['inconnue', o ? `Elle n'existe pas sur un ${k === 'router' ? 'routeur' : 'switch'} du simulateur, mais elle marche sur un ${k === 'router' ? 'switch' : 'routeur'}.` : 'Commande inconnue du simulateur. Vérifie l\'orthographe. Si elle est dans ton cours ou dans Packet Tracer, elle manque ici.'];
}
const ETAT = { oui: ['Simulée', 'check', 'ok'], sans: ['Sans effet', 'info', 'info'], non: ['Pas simulée', 'x', 'warn'], inconnue: ['Inconnue', 'info', 'info'] };
function repond() { const r = verifie($q('#smIn').value, K), z = $q('#smRep'); if (!r) { z.innerHTML = '<p class="empty">Tape une commande : tu sauras si elle marche dans les labs, et dans quel mode.</p>'; return; } const e = ETAT[r[0]]; z.innerHTML = `<p class="smr ${e[2]}"><svg class="i" aria-hidden="true"><use href="#i-${e[1]}"/></svg><span><b>${e[0]}.</b> ${esc(r[1])}</span></p>`; }
function rend() {
  const nb = k => k === 'pc' ? PC.length : modes(k).reduce((n, m) => n + liste(k, m).length, 0), cmd = L => `<ul class="smc">${L.map(c => `<li><code>${esc(c)}</code></li>`).join('')}</ul>`;
  const bloc = (t, n, h) => `<details class="smd"><summary><span>${esc(t)}</span><span class="n">${n}</span></summary>${h}</details>`;
  const vr = q => S.VRAI.filter(x => x[0] === q).map(([, t, L, w]) => bloc(t, L.length, `<p>${esc(w[0].toUpperCase() + w.slice(1))}.</p>${cmd(L.map(l => l.replace(/\bN\b/g, '‹nombre›').replace('A.B.C.D', '‹adresse›')))}`)).join('');
  $q('#smBody').innerHTML = `<div class="card"><h3>Ce qui marche</h3><p>Chaque commande peut être abrégée, comme sur un vrai appareil. La forme « no … » existe pour la plupart.</p>${K === 'pc' ? cmd(PC) : modes(K).map(m => bloc(MOD[m][0].toUpperCase() + MOD[m].slice(1), liste(K, m).length, cmd(liste(K, m)))).join('')}<p class="empty">${nb(K)} commandes pour ${K === 'pc' ? 'le PC' : K === 'router' ? 'le routeur' : 'le switch'}. Le choix de l'appareil se fait plus haut.</p></div>
  <div class="card"><h3>Ce qui marche un peu différemment d'un vrai appareil</h3><dl class="sme">${ECARTS.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>
  <div class="card"><h3>Accepté, mais sans effet</h3><p>Ces lignes viennent souvent d'une configuration copiée. Le simulateur les garde sans rien changer.</p><dl class="sme">${S.SANS.map(([p, w]) => `<div><dt><code>${esc(p.split(' ').map(x => PAR[x] || x).join(' '))}</code></dt><dd>En vrai, elle ${esc(w)}.</dd></div>`).join('')}</dl></div>
  <div class="card"><h3>Pas encore simulé, prévu</h3>${vr('bientôt')}</div>
  <div class="card"><h3>Pas simulé, et pas prévu</h3><p>Dans un lab, ces commandes affichent un message clair : ce n'est pas une faute de frappe.</p>${vr('non')}</div>
  <div class="card"><h3>Sources des affichages</h3><ul class="smo">${DOCS.map(([a, t, u, o]) => `<li>${esc(a)} : <a href="${u}" target="_blank" rel="noopener noreferrer">${o || 'Cisco'}, ${esc(t)}</a></li>`).join('')}</ul><p class="empty">Hors cours. Pages consultées le 25 décembre 2026. Les messages du PC sont ceux de Windows 11 en français.</p></div>`;
  repond();
}
document.querySelectorAll('#smK button').forEach(b => b.onclick = () => { K = b.dataset.v; document.querySelectorAll('#smK button').forEach(x => x.setAttribute('aria-pressed', x === b)); rend(); });
$q('#smIn').oninput = repond;
let fait = false; window.SIMULE_RENDER = () => { if (!fait) { fait = true; rend(); } }; window.SIMULE = { verifie, liste, modes, ECARTS, PC };
})();
