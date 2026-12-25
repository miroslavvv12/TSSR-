/* Administrer un réseau (4c-administrer.js) : heure (NTP), journal (Syslog), supervision (SNMP), sauvegarde (TFTP).
   Ce qui est attendu vient de la documentation Cisco relevée le 25/12/2026 (bsm-cr-n1, 116161, 220303, swlog, esm-cr-a1, swsnmp, nm-snmp-cr-s1 et s5, 46741). Ce qui n'y est pas est marqué « non confirmé ». */
const S = require('cisco_sim.js');
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
let N; const x = (d, c) => String((S.exec(N, d, c) || {}).out || '');
const joue = (d, L) => { for (const c of L.split(';')) { const r = x(d, c.trim()); if (/^\s*% (Inv|Inc|Amb)|\^$|Simulateur/m.test(r)) say(d, c, '→', r); } };
const veut = (d, c, oui, non) => { const r = x(d, c); if (oui && !oui.test(r)) say(d, c, '→', r || '(rien)'); if (non && non.test(r)) say(d, c, 'ne devait pas contenir', String(non), '→', r); return r; };
const vrai = (t, v) => { if (!v) say(t); }, D = i => N.devs[i], M = '255.255.255.0';
const srv = (id, a, gw, k) => Object.assign(S.newPC(id, a, M, gw), { role: 'srv' }, k);
/* SRV et PC1 sur SW1 (192.168.1.0/24), R1 au milieu, R2 au bout (10.0.0.0/30), SW2 derrière R2 */
const reseau = k => { N = S.mkNet([S.R('R1'), S.R('R2'), S.SW('SW1'), S.newPC('PC1', '192.168.1.10', M, '192.168.1.254'), srv('SRV', '192.168.1.5', '192.168.1.254', Object.assign({ ntpOn: 1, sysOn: 1, snmpOn: 1, tftpOn: 1 }, k))],
  [['PC1', '', 'SW1', 'f0/1'], ['SRV', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1']]);
  joue('R1', 'enable;conf t;hostname R1;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;int g0/1;ip address 10.0.0.1 255.255.255.252;no shut;end');
  joue('R2', 'enable;conf t;hostname R2;int g0/1;ip address 10.0.0.2 255.255.255.252;no shut;ip route 0.0.0.0 0.0.0.0 10.0.0.1;end');
  joue('SW1', 'enable;conf t;hostname SW1;int vlan 1;ip address 192.168.1.2 255.255.255.0;no shut;exit;ip default-gateway 192.168.1.254;end'); for (const d of Object.values(N.devs)) d.logq = []; };

/* --- L'heure --- */
reseau(); veut('R1', 'show clock', /^\*\d\d:\d\d:\d\d\.\d{3} UTC \w{3} \w{3} \d+ \d{4}$/); veut('R1', 'show clock detail', /No time source/);
x('R1', 'clock set 10:00:00 15 July 2026'); veut('R1', 'show clock', /^10:00:0\d\.\d{3} UTC Wed Jul 15 2026$/); veut('R1', 'show clock detail', /Time source is user configuration/);
joue('R1', 'conf t;clock timezone CET 1;end'); veut('R1', 'show clock', /^11:00:0\d\.\d{3} CET Wed Jul 15 2026$/);
joue('R1', 'conf t;clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00;end'); veut('R1', 'show clock', /^12:00:0\d\.\d{3} CEST Wed Jul 15 2026$/);
x('R1', 'clock set 08:30:00 15 January 2026'); veut('R1', 'show clock', /^08:30:0\d\.\d{3} CET Thu Jan 15 2026$/); x('R1', 'clock set 09:00:00 15 July 2026'); veut('R1', 'show clock', /^09:00:0\d\.\d{3} CEST Wed Jul 15 2026$/);
/* les bascules, à la minute près */
const a = [['01:59:00 29 March 2026', 'CET', '01:59'], ['03:01:00 29 March 2026', 'CEST', '03:01'], ['01:59:00 25 October 2026', 'CEST', '01:59'], ['03:01:00 25 October 2026', 'CET', '03:01']]; for (const [h, z, v] of a) { x('R1', 'clock set ' + h); veut('R1', 'show clock', new RegExp(`^${v}:0\\d\\.\\d{3} ${z} `)); }
veut('R1', 'show running-config', /^clock timezone CET 1 0\nclock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00$/m);
joue('R1', 'conf t;no clock summer-time;clock timezone IST 5 30;end'); veut('R1', 'show running-config', /^clock timezone IST 5 30$/m, /summer-time/); joue('R1', 'conf t;clock timezone NST -3 30;end'); veut('R1', 'show running-config', /^clock timezone NST -3 30$/m);
joue('R1', 'conf t;no clock timezone;end'); veut('R1', 'show running-config', null, /clock timezone/);
veut('R1', 'conf t', /Enter/); veut('R1', 'clock timezone CET 25', /% Invalid/); veut('R1', 'clock timezone CET', /% Incomplete/); x('R1', 'end');

/* --- NTP --- */
reseau(); veut('R1', 'show ntp status', /%NTP is not enabled/);
joue('R1', 'conf t;ntp server 192.168.1.5;end'); D('SRV').clkOff = 0;
veut('R1', 'show ntp status', /^Clock is synchronized, stratum 3, reference is 192\.168\.1\.5\nnominal freq is 250\.0000 Hz, actual freq is 250\.0000 Hz, precision is 2\*\*18\nreference time is [0-9A-F]{8}\.[0-9A-F]{8} \(\d\d:\d\d:\d\d\.\d{3} UTC \w{3} \w{3} \d+ \d{4}\)\nclock offset is [\d.]+ msec, root delay is [\d.]+ msec\nroot dispersion is [\d.]+ msec, peer dispersion is [\d.]+ msec$/);
veut('R1', 'show ntp associations', /^  address +ref clock +st +when +poll reach +delay +offset +disp\n\*~192\.168\.1\.5 +\S+ +2 +\d+ +64 +377 /); veut('R1', 'show clock', /^\d/); veut('R1', 'show clock detail', /Time source is NTP/);
/* en chaîne : R2 prend l'heure sur R1, une strate plus loin */
joue('R2', 'conf t;ntp server 10.0.0.1;end'); veut('R2', 'show ntp status', /synchronized, stratum 4, reference is 10\.0\.0\.1$/m); veut('R2', 'show running-config', /^ntp server 10\.0\.0\.1\nend$/m);
/* une machine ne se synchronise jamais sur une machine non synchronisée */
D('SRV').ntpOn = 0; S.surveille(N); veut('R1', 'show ntp status', /^Clock is unsynchronized, stratum 16, no reference clock$/m); veut('R2', 'show ntp status', /unsynchronized/); veut('R1', 'show ntp associations', /^ ~192\.168\.1\.5 .* 16 +- +64 +0 /m); veut('R1', 'show clock', /^\.\d/);
joue('R1', 'conf t;ntp master 5;end'); veut('R1', 'show ntp status', /stratum 5, reference is 127\.127\.1\.1/); veut('R2', 'show ntp status', /stratum 6/); veut('R1', 'show running-config', /^ntp master 5\nntp server 192\.168\.1\.5$/m);
joue('R1', 'conf t;ntp master;end'); veut('R1', 'show ntp status', /stratum 8/); veut('R1', 'show running-config', /^ntp master$/m); veut('R1', 'conf t', /./); veut('R1', 'ntp master 16', /% Invalid/); x('R1', 'end');
D('SRV').ntpOn = 1; S.surveille(N); veut('R1', 'show ntp status', /stratum 3/);   // le serveur, plus proche de la source, gagne
/* deux appareils qui se citent l'un l'autre, sans source : personne n'est à l'heure */
reseau({ ntpOn: 0 }); joue('R1', 'conf t;ntp server 10.0.0.2;end'); joue('R2', 'conf t;ntp server 10.0.0.1;end'); veut('R1', 'show ntp status', /unsynchronized/); veut('R2', 'show ntp status', /unsynchronized/);
/* l'heure du serveur est vraiment prise, l'heure du fuseau n'est que l'affichage */
reseau({ clkOff: 36e5 * 24 * 40 }); joue('R1', 'conf t;clock timezone CET 1;ntp server 192.168.1.5;end'); joue('R2', 'conf t;ntp server 10.0.0.1;end'); vrai('le fuseau ne passe pas par NTP', D('R1').clkOff === D('R2').clkOff && D('R1').clkOff === 36e5 * 24 * 40);
/* une ACL qui bloque UDP 123 */
reseau(); joue('R1', 'conf t;ip access-list extended F;deny udp any any eq 123;permit ip any any;exit;int g0/1;ip access-group F in;end'); joue('R2', 'conf t;ntp server 192.168.1.5;end'); veut('R2', 'show ntp status', /unsynchronized/); veut('R2', 'ping 192.168.1.5', /!!!!/); joue('R1', 'conf t;int g0/1;no ip access-group F in;end'); veut('R2', 'show ntp status', /stratum 3/);
/* un switch aussi */
joue('SW1', 'conf t;ntp server 192.168.1.5 prefer;end'); veut('SW1', 'show ntp status', /stratum 3/); veut('SW1', 'show running-config', /^ntp server 192\.168\.1\.5 prefer$/m); joue('SW1', 'conf t;no ntp server 192.168.1.5;end'); veut('SW1', 'show ntp status', /not enabled/);

/* --- Le journal --- */
reseau(); veut('SW1', 'show logging', /^Syslog logging: enabled \(0 messages dropped, 0 messages rate-limited,\n {16}0 flushes, 0 overruns, xml disabled, filtering disabled\)\n[\s\S]*Buffer logging:  level debugging, \d+ messages logged[\s\S]*Trap logging: level informational, 0 message lines logged[\s\S]*Log Buffer \(4096 bytes\):/); veut('R1', 'show logging', /Buffer logging:  disabled/, /Log Buffer/);
veut('R1', 'conf t', /./); veut('R1', 'end', /%SYS-5-CONFIG_I: Configured from console by console$/);
joue('R1', 'conf t;logging host 192.168.1.5;logging buffered 16384;service timestamps log datetime msec localtime show-timezone;clock timezone CET 1;end'); const J = () => (D('SRV').jour || []).map(m => m.m);
vrai('le message part au serveur', J().some(m => /%SYS-5-CONFIG_I/.test(m))); vrai('avec l\'adresse d\'envoi', D('SRV').jour[0].de === '192.168.1.254' && D('SRV').jour[0].id === 'R1');
veut('R1', 'show logging', /Buffer logging:  level debugging, 1 messages logged[\s\S]*Logging to 192\.168\.1\.5  \(udp port 514,  audit disabled,\n[\s\S]*1 message lines logged,[\s\S]*Log Buffer \(16384 bytes\):\n\n\*\w{3} +\d+ \d\d:\d\d:\d\d\.\d{3} CET: %SYS-5-CONFIG_I: Configured from console by console$/);
veut('R1', 'show running-config', /^service timestamps debug|^service timestamps log datetime msec localtime show-timezone$/m); veut('R1', 'show running-config', /^logging buffered 16384$[\s\S]*^logging host 192\.168\.1\.5$/m);
/* un port coupé : le message part */
{ const n = J().length; joue('R1', 'conf t;int g0/1;shutdown;end'); const L = J().slice(n); vrai('LINK, LINEPROTO et CONFIG au serveur : ' + L.join(' | '), L.some(m => /LINK-5-CHANGED: Interface GigabitEthernet0\/1/.test(m)) && L.some(m => /LINEPROTO-5-UPDOWN/.test(m))); }
/* l'autre bout voit la coupure tout seul */
veut('R2', 'show ip interface brief', /GigabitEthernet0\/1 .*down/); joue('R1', 'conf t;int g0/1;no shut;end');
{ const a0 = N.links.pop(); joue('R1', 'show clock'); x('R1', ''); S.surveille(N); vrai('câble débranché : message sur R1', (D('R1').logq || []).some(m => /%LINK-3-UPDOWN: Interface GigabitEthernet0\/1, changed state to down/.test(String(m))) || J().some(m => /LINK-3-UPDOWN/.test(m))); const bas = () => J().filter(m => /LINK-3.*to down/.test(m)).length, n = bas(); S.surveille(N); S.surveille(N); vrai('une seule fois', bas() === n && n === 1, n); N.links.push(a0); S.surveille(N); vrai('rebranché', J().some(m => /LINK-3-UPDOWN: Interface GigabitEthernet0\/1, changed state to up/.test(m))); }
/* niveaux : trap warnings ne laisse passer que 0 à 4 */
joue('R1', 'conf t;logging trap warnings;end'); { const n = J().length; joue('R1', 'conf t;int g0/1;shutdown;no shutdown;end'); const L = J().slice(n); vrai('trap warnings : le niveau 5 est arrêté, le niveau 3 passe', L.length === 1 && /LINK-3-UPDOWN/.test(L[0]), L); } veut('R1', 'show logging', /Trap logging: level warnings/); veut('R1', 'show running-config', /^logging trap warnings$/m); joue('R1', 'conf t;logging trap 6;end'); veut('R1', 'show running-config', null, /logging trap/);
/* console coupée : le message va quand même au serveur */
joue('R1', 'conf t;no logging console;end'); { const n = J().length; x('R1', 'conf t'); veut('R1', 'end', /^$/); vrai('console coupée, serveur averti', J().length === n + 1); } joue('R1', 'conf t;no logging on;end'); { const n = J().length; joue('R1', 'conf t;end'); vrai('no logging on arrête l\'envoi', J().length === n); } joue('R1', 'conf t;logging on;logging console;service sequence-numbers;end'); veut('R1', 'show logging', /^\d{6}: \*/m); veut('R1', 'show running-config', /^service sequence-numbers$/m);
D('SRV').sysOn = 0; { const n = J().length; joue('R1', 'conf t;end'); vrai('service arrêté : rien n\'arrive', J().length === n); } D('SRV').sysOn = 1; joue('R1', 'conf t;no logging host 192.168.1.5;end'); { const n = J().length; joue('R1', 'conf t;end'); vrai('serveur retiré', J().length === n); }
joue('R1', 'conf t;logging 192.168.1.5;end'); veut('R1', 'show running-config', /^logging host 192\.168\.1\.5$/m); veut('R1', 'conf t', /./); veut('R1', 'logging trap truc', /% Invalid/); veut('R1', 'logging buffered 100', /% Invalid/); x('R1', 'end');
x('R1', 'clear logging'); x('R1', ''); veut('R1', 'show logging', /Log Buffer \(16384 bytes\):\n$/); joue('SW1', 'conf t;int f0/5;shutdown;end'); veut('SW1', 'show logging', /%LINK-5-CHANGED: Interface FastEthernet0\/5/);
joue('SW1', 'conf t;service timestamps log uptime;end'); veut('SW1', 'show logging', /^\d\d:\d\d:\d\d: %SYS-5-CONFIG_I/m); x('SW1', 'write'); x('SW1', 'reload'); x('SW1', ''); joue('SW1', 'enable'); veut('SW1', 'show logging', null, /FastEthernet0\/5/);

/* --- SNMP --- */
reseau(); const q = (o, ip) => S.supervise(N, 'SRV', Object.assign({ ip: ip || '192.168.1.254', v: '2c' }, o)); veut('R1', 'show snmp', /^%SNMP agent not enabled$/); vrai('agent éteint', q({ c: 'public' }).why === 'agent');
joue('R1', 'conf t;snmp-server community lecture ro;snmp-server location Salle A;snmp-server contact Equipe reseau;end'); { const r = q({ c: 'lecture' }); vrai('lecture : ' + JSON.stringify(r), r.ok && r.nom === 'R1' && r.lieu === 'Salle A' && !r.chiffre && !r.ecrit && r.ifs.some(i => i[0] === 'Gi0/0' && i[1])); } vrai('mauvaise communauté', q({ c: 'public' }).why === 'communauté');
veut('R1', 'show snmp', /^Chassis: \S+\nContact: Equipe reseau\nLocation: Salle A\n2 SNMP packets input\n    0 Bad SNMP version errors\n    1 Unknown community name[\s\S]*SNMP logging: disabled$/); veut('R1', 'show running-config', /^snmp-server community lecture RO\nsnmp-server location Salle A\nsnmp-server contact Equipe reseau$/m);
/* une ACL limite qui interroge */
joue('R1', 'conf t;access-list 10 permit host 192.168.1.5;snmp-server community lecture ro 10;end'); vrai('ACL : le serveur passe', q({ c: 'lecture' }).ok); { const p = D('PC1'); p.snmpOn = 1; vrai('ACL : un autre poste est refusé', S.supervise(N, 'PC1', { ip: '192.168.1.254', v: '2c', c: 'lecture' }).why === 'acl'); }
/* version 3 */
joue('R1', 'conf t;no snmp-server community lecture;snmp-server group SUP v3 priv;snmp-server user superviseur SUP v3 auth sha MotDePasse1 priv aes 128 MotDePasse2;end'); const v3 = o => q(Object.assign({ v: '3', u: 'superviseur', l: 'priv', ap: 'MotDePasse1', pp: 'MotDePasse2' }, o));
vrai('v3 chiffré', v3().ok && v3().chiffre); vrai('v3 mauvais mot de passe', v3({ ap: 'x' }).why === 'auth'); vrai('v3 mauvaise clé', v3({ pp: 'x' }).why === 'priv'); vrai('v3 niveau trop bas refusé', v3({ l: 'auth' }).why === 'niveau'); vrai('v3 inconnu', v3({ u: 'autre' }).why === 'utilisateur'); vrai('v2c n\'est plus acceptée', q({ c: 'lecture' }).why === 'communauté');
veut('R1', 'show running-config', /^snmp-server group SUP v3 priv$/m, /snmp-server user|MotDePasse/); veut('R1', 'show snmp user', /^User name: superviseur\n[\s\S]*Authentication Protocol: SHA\nPrivacy Protocol: AES128\nGroup-name: SUP$/m); veut('R1', 'show snmp group', /groupname: SUP +security model:v3 priv/);
/* alertes */
joue('R1', 'conf t;snmp-server host 192.168.1.5 version 2c alerte;int g0/1;shutdown;end'); vrai('sans « enable traps », aucune alerte', !(D('SRV').alertes || []).length); joue('R1', 'conf t;snmp-server enable traps snmp linkdown linkup;int g0/1;no shutdown;end'); vrai('alerte linkUp', (D('SRV').alertes || []).some(t => t.k === 'linkUp' && t.i === 'GigabitEthernet0/1' && t.v === 'v2c' && t.de === '192.168.1.254'));
joue('R1', 'conf t;int g0/1;shutdown;end'); vrai('alerte linkDown, et pas config', D('SRV').alertes.some(t => t.k === 'linkDown') && !D('SRV').alertes.some(t => /Config/.test(t.k))); veut('R1', 'show snmp host', /^Notification host: 192\.168\.1\.5 +udp-port: 162 +type: trap\nuser: alerte +security model: v2c$/m); veut('R1', 'show running-config', /^snmp-server enable traps snmp linkdown linkup\nsnmp-server host 192\.168\.1\.5 version 2c alerte$/m);
joue('R1', 'conf t;snmp-server host 192.168.1.5 version 3 priv superviseur;snmp-server enable traps config;end'); vrai('alerte v3', D('SRV').alertes.slice(-1)[0].v === 'v3 priv'); joue('R1', 'conf t;no snmp-server;end'); veut('R1', 'show snmp', /not enabled/); veut('R1', 'show running-config', null, /snmp-server/);
joue('SW1', 'conf t;snmp-server community c1;snmp-server host 192.168.1.5 public;snmp-server enable traps;end'); veut('SW1', 'show running-config', /^snmp-server community c1 RO$[\s\S]*^snmp-server host 192\.168\.1\.5 public$/m); veut('SW1', 'show snmp community', /^Community name: c1\nCommunity Index: c1\nCommunity SecurityName: c1\nstorage-type: nonvolatile +active$/m);

/* --- TFTP --- */
reseau(); x('R1', 'copy running-config tftp:'); vrai('demande l\'adresse', S.prompt(D('R1')) === 'Address or name of remote host []? '); x('R1', '192.168.1.5'); vrai('nom proposé', S.prompt(D('R1')) === 'Destination filename [r1-confg]? '); veut('R1', '', /^!!\n(\d+) bytes copied in [\d.]+ secs \(\d+ bytes\/sec\)$/); vrai('fichier rangé', /hostname R1/.test((D('SRV').fich || {})['r1-confg'].x)); { x('R1', 'write'); const n = D('SRV').fich['r1-confg'].x.length; vrai('même taille dans show running-config, show startup-config et TFTP', x('R1', 'show running-config').includes(`Current configuration : ${n} bytes`) && x('R1', 'show startup-config').startsWith(`Using ${n} bytes`), n); }
/* Allumée : LINK-3-UPDOWN. Éteinte à la main : LINK-5-CHANGED (guide du 2960, « System Message Logging ») */
{ const r = x('R1', 'configure terminal') + x('R1', 'interface g0/1') + x('R1', 'shutdown') + x('R1', 'no shutdown'); x('R1', 'end'); vrai('messages d\'une interface éteinte puis allumée', /%LINK-5-CHANGED: Interface GigabitEthernet0\/1, changed state to administratively down/.test(r) && /%LINK-3-UPDOWN: Interface GigabitEthernet0\/1, changed state to up/.test(r), r); }
const txt = D('SRV').fich['r1-confg'].x; vrai('le texte commence comme une configuration : ' + txt.slice(0, 40), /^!\nversion 15\.1/.test(txt) && /\nend\n$/.test(txt));
/* retour dans running-config : fusion, rien n'est effacé */
joue('R1', 'conf t;hostname PERDU;ip route 172.16.0.0 255.255.0.0 10.0.0.2;int g0/1;shutdown;end'); x('PERDU'.length ? 'R1' : '', 'copy tftp: running-config'); x('R1', '192.168.1.5'); x('R1', 'r1-confg'); { const r = x('R1', ''); if (!/^Accessing tftp:\/\/192\.168\.1\.5\/r1-confg\.\.\.\nLoading r1-confg from 192\.168\.1\.5 \(via GigabitEthernet0\/0\): !\n\[OK - \d+ bytes\]\n\n\d+ bytes copied/.test(r)) say('copy tftp running', r); if (!/%SYS-5-CONFIG_I: Configured from tftp:\/\/192\.168\.1\.5\/r1-confg by console/.test(r)) say('message CONFIG_I', r); }
vrai('fusion : le nom revient', D('R1').hostname === 'R1'); veut('R1', 'show running-config', /ip route 172\.16\.0\.0/); vrai('fusion : le port reste coupé (no shutdown n\'est pas dans la copie)', D('R1').ifs['GigabitEthernet0/1'].shut === true); vrai('retour en mode privilégié', S.prompt(D('R1')) === 'R1#');
/* retour dans startup-config puis reload : copie exacte */
x('R1', 'copy tftp: startup-config'); x('R1', '192.168.1.5'); x('R1', 'r1-confg'); veut('R1', '', /\[OK - \d+ bytes\]/); x('R1', 'reload'); if (/Save/.test(S.prompt(D('R1')))) x('R1', 'no'); x('R1', ''); joue('R1', 'enable'); veut('R1', 'show running-config', /^hostname R1$/m, /172\.16\.0\.0/); vrai('après reload, g0/1 est ouvert', !D('R1').ifs['GigabitEthernet0/1'].shut);
/* tout sur une ligne, et depuis startup-config */
x('R1', 'copy startup-config tftp://192.168.1.5/r1-demarrage'); x('R1', ''); veut('R1', '', /^!!\n/); vrai('fichier startup', /hostname R1/.test(D('SRV').fich['r1-demarrage'].x)); joue('SW1', 'show clock'); x('SW1', 'copy startup-config tftp:'); vrai('pas de startup : pas de question', S.prompt(D('SW1')) === 'SW1#');
/* erreurs (textes non confirmés chez Cisco) */
x('R1', 'copy tftp: running-config'); x('R1', '192.168.1.5'); x('R1', 'absent'); veut('R1', '', /%Error opening tftp:\/\/192\.168\.1\.5\/absent \(No such file or directory\)/); D('SRV').tftpOn = 0; x('R1', 'copy running-config tftp:'); x('R1', '192.168.1.5'); veut('R1', '', /%Error opening tftp:\/\/192\.168\.1\.5\/r1-confg \(Timed out\)/); D('SRV').tftpOn = 1;
x('R2', 'copy running-config tftp:'); x('R2', '192.168.1.5'); veut('R2', '', /^!!/); x('SW1', 'copy running-config tftp:'); x('SW1', '192.168.1.5'); veut('SW1', '', /^!!/); vrai('trois appareils sauvegardés', ['r1-confg', 'r2-confg', 'sw1-confg'].every(f => D('SRV').fich[f]));
/* un switch remis en place : ses VLAN et ses ports reviennent */
joue('SW1', 'conf t;vlan 10;name ADMIN;int f0/7;switchport mode access;switchport access vlan 10;end'); x('SW1', 'copy running-config tftp://192.168.1.5/sw'); x('SW1', ''); x('SW1', ''); joue('SW1', 'conf t;int f0/7;switchport access vlan 1;no vlan 10;end'); x('SW1', 'copy tftp://192.168.1.5/sw running-config'); veut('SW1', '', /OK - /); vrai('VLAN et port remis', D('SW1').vlans[10] === 'ADMIN' && D('SW1').ifs['FastEthernet0/7'].vlan === 10);

/* --- Une ACL sur un switch protège son administration (SNMP, accès à distance) --- */
reseau(); joue('SW1', 'conf t;access-list 10 permit host 192.168.1.5;snmp-server community c ro 10;username a secret Mdp-1234;line vty 0 15;login local;transport input telnet;access-class 10 in;end'); veut('SW1', 'show running-config', /^access-list 10 permit host 192\.168\.1\.5$|^access-list 10 permit 192\.168\.1\.5$/m); veut('SW1', 'show access-lists', /Standard IP access list 10/); vrai('SRV lit SW1', q({ c: 'c' }, '192.168.1.2').ok); D('PC1').snmpOn = 1; vrai('PC1 non', S.supervise(N, 'PC1', { ip: '192.168.1.2', v: '2c', c: 'c' }).why === 'acl');
veut('PC1', 'telnet 192.168.1.2', /chec|refus|Impossible/); veut('SRV', 'telnet 192.168.1.2', null, /chec lors|refus|Impossible/);

/* --- Enregistrement, anciennes sauvegardes --- */
reseau(); joue('R1', 'conf t;ntp server 192.168.1.5;logging host 192.168.1.5;snmp-server community c ro;clock timezone CET 1;end'); const s1 = S.snap(D('R1')); x('R1', 'write'); x('R1', 'reload'); x('R1', ''); vrai('tout revient après un redémarrage', S.snap(D('R1')) === s1); vrai('sans réglage, rien n\'est ajouté à la sauvegarde', D('R2').plus === undefined);
/* recopier show running-config redonne la même configuration */
const t1 = x('R1', 'enable') + x('R1', 'show running-config'); { const n = S.newDev('router', 'R1'); const N2 = { devs: Object.assign({}, N.devs, { R1: n }), links: N.links }; S.charge(N2, 'R1', t1); const u = S._.runCfg(N2, n), net = t => t.replace(/bytes|Current.*/g, ''); if (net(u) !== net(t1)) say('aller-retour', u); }
JSON.stringify(N); vrai('journal en texte simple', (D('SRV').jour || []).every(m => typeof m.m === 'string'));
console.log(fails ? fails + ' échec(s)' : 'administrer : tout est bon');
