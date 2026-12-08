// node outils/tests/test_vmlabs.js : chaque commande de contrôle des labs sur VM accepte une sortie correcte
// (exemples au format de Windows en français, PowerShell, Debian) et refuse une sortie vide ou fausse.
const { VMLABS, VM_ERR } = require('../vmlabs/labs.js');
const GOOD = {
  'prep:1': '"SRV-DC1" {0b1c}\n"CLI-W11" {1a2b}\n"SRV-LNX" {3c4d}',
  'prep:2': 'nic1="intnet"\nintnet1="tssr-lan"',
  'srv:0': 'SRV-DC1',
  'srv:1': 'IPAddress    : 192.168.10.10\nPrefixLength : 24\nPrefixOrigin : Manual\n\nIPAddress    : 127.0.0.1\nPrefixLength : 8\nPrefixOrigin : WellKnown\n\nServerAddresses : {127.0.0.1}\n\nServerAddresses : {}',
  'ad:0': 'Name         : AD-Domain-Services\nInstallState : Installed',
  'ad:1': 'DNSRoot     : tssr.lan\nNetBIOSName : TSSR\n\nName Status\n---- ------\nDNS  Running\nNTDS Running',
  'ad:2': 'Name                  Type   TTL   Section    IPAddress\n----                  ----   ---   -------    ---------\nsrv-dc1.tssr.lan      A      3600  Answer     192.168.10.10',
  'ou:0': 'Name         DistinguishedName\n----         -----------------\nDomain Controllers OU=Domain Controllers,DC=tssr,DC=lan\nCompta       OU=Compta,DC=tssr,DC=lan\nInformatique OU=Informatique,DC=tssr,DC=lan',
  'ou:1': 'SamAccountName    : alice.martin\nEnabled           : True\nDistinguishedName : CN=Alice Martin,OU=Compta,DC=tssr,DC=lan\n\nSamAccountName    : bob.durand\nEnabled           : True\nDistinguishedName : CN=Bob Durand,OU=Informatique,DC=tssr,DC=lan',
  'ou:2': 'SamAccountName\n--------------\nalice.martin\n\nSamAccountName\n--------------\nGG_Compta\n\nName            GroupScope\n----            ----------\nGG_Compta           Global\nGG_Informatique     Global\nDL_Compta_M    DomainLocal',
  'dhcp:0': 'Name         : DHCP\nInstallState : Installed\n\nName       Status\n----       ------\nDHCPServer Running',
  'dhcp:1': 'IPAddress            DnsName\n---------            -------\n192.168.10.10        srv-dc1.tssr.lan',
  'dhcp:2': 'ScopeId    : 192.168.10.0\nStartRange : 192.168.10.100\nEndRange   : 192.168.10.200\nState      : Active\n\nOptionId Value\n-------- -----\n       3 {192.168.10.254}\n      51 {691200}\n       6 {192.168.10.10}\n      15 {tssr.lan}',
  'client:0': 'CLI-W11',
  'client:1': 'Configuration IP de Windows\n\n   Nom de l\'hôte . . . . . . . . . . : CLI-W11\n   Suffixe DNS principal . . . . . . :\n\nCarte Ethernet Ethernet :\n\n   Suffixe DNS propre à la connexion. . . : tssr.lan\n   Adresse IPv4. . . . . . . . . . . . . .: 192.168.10.100(préféré)\n   Masque de sous-réseau. . . . . . . . . : 255.255.255.0\n   Passerelle par défaut. . . . . . . . . : 192.168.10.254\n   Serveur DHCP . . . . . . . . . . . . . : 192.168.10.10\n   Serveurs DNS. . .  . . . . . . . . . . : 192.168.10.10',
  'client:2': 'tssr.lan',
  'client:3': 'tssr\\alice.martin',
  'share:0': 'AccountName           AccessControlType AccessRight\n-----------           ----------------- -----------\nTSSR\\DL_Compta_M                  Allow      Change\nTSSR\\GG_Informatique              Allow        Full',
  'share:1': 'C:\\Partages\\Compta TSSR\\GG_Informatique:(OI)(CI)(F)\n                   TSSR\\DL_Compta_M:(OI)(CI)(M)\n                   AUTORITE NT\\Système:(OI)(CI)(F)\n                   BUILTIN\\Administrateurs:(OI)(CI)(F)\n                   CREATEUR PROPRIETAIRE:(OI)(CI)(IO)(F)\n\n1 fichiers correctement traités ; échec du traitement de 0 fichiers',
  'share:2': '    Répertoire : \\\\SRV-DC1\\Compta\n\nMode   LastWriteTime   Length Name\n----   -------------   ------ ----\n-a---- 08/12/2026 19:02   0 test-alice.txt',
  'gpo:0': 'DisplayName            Enabled\n-----------            -------\nGPO_Compta_SansPanneau    True',
  'gpo:1': 'ValueName      Value\n---------      -----\nNoControlPanel     1',
  'gpo:2': 'PARAMÈTRES UTILISATEUR\n    Objets Stratégie de groupe appliqués\n    -------------------------------------\n        GPO_Compta_SansPanneau',
  'lnx:0': 'srv-lnx\nactive',
  'lnx:1': '1: lo: <LOOPBACK,UP,LOWER_UP>\n    inet 127.0.0.1/8 scope host lo\n2: enp0s3: <BROADCAST,MULTICAST,UP,LOWER_UP>\n    inet 192.168.10.20/24 brd 192.168.10.255 scope global enp0s3',
  'lnx:2': 'dimitri  pts/0        2026-12-08 19:10 (192.168.10.100)',
  'backup:0': 'InstallState : Installed\n\nDriveLetter : E\nFileSystem  : NTFS',
  'backup:1': 'Heure de la sauvegarde : 08/12/2026 19:05\nCible de la sauvegarde : Disque dur fixe étiqueté E:\nIdentificateur de version : 12/08/2026-19:05\nPouvant être récupéré : Volume(s), Fichier(s)',
  'backup:2': 'Mode LastWriteTime Length Name\n-a---- 08/12/2026 19:02 0 test-alice.txt'
};
// Sorties fausses typiques : chaque contrôle doit les refuser.
const BAD = {
  'srv:1': 'IPAddress    : 169.254.12.4\nPrefixLength : 16\nPrefixOrigin : WellKnown\n\nServerAddresses : {}',
  'ou:1': 'SamAccountName    : alice.martin\nEnabled           : False\nDistinguishedName : CN=Alice Martin,OU=Compta,DC=tssr,DC=lan',
  'dhcp:2': 'ScopeId    : 192.168.10.0\nStartRange : 192.168.10.100\nEndRange   : 192.168.10.200\nState      : Inactive',
  'share:1': 'C:\\Partages\\Compta TSSR\\DL_Compta_M:(OI)(CI)(M)\n                   TSSR\\GG_Informatique:(OI)(CI)(F)\n                   BUILTIN\\Utilisateurs:(I)(OI)(CI)(RX)',
  'client:1': '   Adresse IPv4 autoconfigurée . . . . : 169.254.33.2(préféré)',
  'gpo:2': 'Get-ADUser : Le terme « gpresult » n\'est pas reconnu comme nom d\'applet de commande'
};
let ko = 0, n = 0;
const fail = m => { ko++; console.log('ÉCHEC', m); };
for (const l of VMLABS) l.etapes.forEach((e, i) => {
  const k = l.id + ':' + i;
  if (!e.t || !e.sur || !e.faire || !e.faire.length || !e.ind) fail(k + ' : champ manquant (t, sur, faire, ind)');
  if (!e.v && !e.man) fail(k + ' : ni vérification ni validation manuelle');
  if (!e.v) return;
  n++;
  const run = txt => e.v.chk.every(([r]) => r.test(txt));
  if (!(k in GOOD)) return fail(k + ' : pas d\'exemple de sortie correcte');
  if (!run(GOOD[k])) fail(k + ' refuse une sortie correcte : ' + e.v.chk.filter(([r]) => !r.test(GOOD[k])).map(x => x[1]).join(' | '));
  if (run('')) fail(k + ' accepte une sortie vide');
  if (BAD[k] && run(BAD[k])) fail(k + ' accepte une sortie fausse');
});
for (const l of VMLABS) { if (!l.notion || !l.notion.mots.length || !l.recap.length || !l.src.length) fail(l.id + ' : notion, récapitulatif ou sources manquants'); }
if (!VM_ERR[0][0].test(BAD['gpo:2'])) fail('VM_ERR ne reconnaît pas une commande inconnue');
console.log(`${VMLABS.length} labs, ${n} vérifications testées, ${ko} échec(s)`);
process.exit(ko ? 1 : 0);
