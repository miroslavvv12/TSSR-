"""4e passe : new3.html -> new4.html. Corrections verifiees, page Cours ou realite, page Pannes et trajets."""
import json, re
s = open('new3.html', encoding='utf-8', newline='').read()
R = lambda f: open(f, encoding='utf-8').read()
def r(a, b, n=1):
    global s
    c = s.count(a); assert c == n, (c, ascii(a[:150])); s = s.replace(a, b)
def load(tag):
    m = s.index(tag); a = min(i for i in (s.find('[', m), s.find('{', m)) if i > 0)
    d, e = json.JSONDecoder().raw_decode(s[a:]); return a, a + e, d
def dump(d): return json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')

# ---------- QCM : t, index -> o{i:texte}, x{i:texte}, e, vf ----------
C, N, M, P, D, H, L, V, O_ = 'Câblage réseau', 'Droits NTFS et partage', 'Machines virtuelles', 'Partitionnement', 'DNS', 'Hardware', 'Linux', 'VLAN', 'Modèle OSI'
W = 'Windows Server et PowerShell'
QE = {
(C,6): dict(vf='vdi', e="Le cours cite la norme NF C 15-100, qui encadre les installations électriques des logements. La date exacte de l'obligation dépend de l'édition de la norme."),
(C,9): dict(vf='blind', e="FTP : feuille d'aluminium autour de toutes les paires (nom normalisé : F/UTP). STP : chaque paire est blindée. S/FTP : une feuille par paire et une tresse générale. S/STP : chaque paire blindée + blindage général."),
(C,11): dict(vf='cat6', e="Tableau du cours : Cat5 100 Mbit/s, Cat5e et Cat6 1 Gbit/s, Cat6a et Cat7 10 Gbit/s, Cat8 25 ou 40 Gbit/s. En réalité, le Cat6 peut aussi porter 10 Gbit/s, mais sur environ 55 m au plus."),
(C,12): dict(vf='cat6', e="Cat5 et Cat5e : 100 MHz. Cat6 : 250 MHz. Cat6a : 500 MHz. Cat7 : 600 MHz. Cat8 : 2000 MHz."),
(C,18): dict(vf='traction', e="À éviter : angles trop fermés, serrage trop fort, traction trop forte (plus de 15 kg dans le cours, souvent moins sur la fiche du câble), trop de torsion."),
(C,21): dict(vf='mono', e="En monomode, la lumière suit un seul trajet (un seul mode) : pas de chevauchement entre plusieurs trajets, donc plus de débit et plus de distance."),
(C,22): dict(vf='mono', e="Les deux sont multimodes : la lumière y suit plusieurs trajets (modes) dans le cœur."),
(N,22): dict(e="Par le partage administratif, on contourne les droits du partage : si l'écriture marche, le problème vient du partage. Il faut un compte administrateur du serveur pour ouvrir C$."),
(N,26): dict(vf='casse', o={0:"Les rendre sensibles à la casse, si on l'active sur un dossier"}, e="Par défaut, Windows garde les majuscules mais ne fait pas la différence : Bilan.txt et bilan.txt sont le même fichier. Le cours dit « sensible à la casse » : c'est une possibilité de NTFS, pas son comportement normal sous Windows."),
('Systèmes Windows',12): dict(x={1:"LDAP sert surtout à interroger l'annuaire."}),
(M,0): dict(e="Tout est « traduit » par le logiciel de virtualisation. Autres formats courants : .vhdx (Hyper-V) et .vdi (VirtualBox)."),
(M,1): dict(vf='fixe', o={0:"Plus performant, mais il prend toute sa place dès le départ"}, x={1:"Un disque virtuel n'est pas chiffré par défaut."}, e="La taille dynamique démarre petite et grossit jusqu'à un maximum. Le cours ajoute que le disque fixe est impossible à agrandir : en réalité, cela dépend du logiciel."),
(M,4): dict(vf='sid', o={0:"L'adresse MAC et l'identifiant (UUID) de la VM"}, e="Copie → nouvelle MAC et nouvel UUID. Déplacement → il peut les garder. Le SID, lui, est dans Windows : on le renouvelle avec sysprep /generalize."),
(M,9): dict(vf='vmdk', o={0:"Seulement si cet autre logiciel sait lire le format .vmdk"}, x={2:"Le problème n'est pas la lecture ou l'écriture, mais le format du fichier."}, e="Chaque logiciel a son format : .vmdk (VMware), .vhd et .vhdx (Microsoft), .vdi (VirtualBox). VirtualBox sait aussi lire le .vmdk."),
(M,16): dict(vf='sid', e="C'est pour ça que le logiciel demande s'il s'agit d'une copie ou d'un déplacement : pour une copie, il change la MAC. Le SID, lui, se change dans Windows avec sysprep."),
(P,4): dict(vf='gpt', o={0:"Pas pour Windows : il lui faut l'UEFI", 3:"Oui, mais seulement Windows"}, x={0:"Non : Windows a besoin de l'UEFI.", 2:"C'est l'inverse : Windows exige l'UEFI, alors que Linux peut démarrer ainsi avec GRUB."}, e="Règle du cours à retenir : GPT va avec UEFI, MBR avec BIOS. Windows en mode UEFI ne démarre que sur un disque GPT."),
(P,10): dict(e="Le GPT garde une copie de la table à la fin du disque. Avec le MBR, elle n'existe qu'en un seul exemplaire : si elle est corrompue, il faut un outil de récupération ou une sauvegarde."),
(P,11): dict(vf='nompart', o={0:"L'emplacement, la taille et le type des partitions"}, e="C'est une petite portion du disque. Le nom de la partition n'est noté que dans le GPT."),
(P,13): dict(vf='ntldr', e="Le chargeur d'amorçage est lancé par le MBR ou le GPT. NTLDR ne concerne que Windows XP et avant : depuis Vista, c'est bootmgr avec la BCD."),
(P,20): dict(vf='gpt', o={0:"Avec le MBR, il ne pourra pas utiliser plus de 2,2 To ; le GPT lèverait la limite, mais Windows ne démarre pas dessus avec un BIOS"}),
(D,3): dict(vf='tld', o={0:"Un domaine de premier niveau, juste sous la racine (.fr, .de, .uk…)"}),
(D,7): dict(vf='racine', e="Chaque identité correspond à de nombreuses copies dans le monde : plus de 130 sites d'après le cours, bien plus aujourd'hui."),
(D,21): dict(vf='cname', e="CNAME = canonical name. L'alias vaut pour ce nom seulement, pas pour ses sous-domaines."),
(D,24): dict(vf='cachenav', o={0:"Non, il peut garder une réponse plus ou moins longtemps que le TTL"}, e="Ce cache est généralement de l'ordre de la minute. Le cours parle de 30 minutes au maximum : c'était la valeur d'Internet Explorer."),
(D,31): dict(vf='tld', o={0:".fr"}, e="Le cours cite .fr, .de et .co.uk. Attention au dernier : le vrai TLD est .uk."),
(H,6): dict(e="Moore annonçait en 1997 une limite vers 2017. Le cours parle d'une gravure de l'ordre de 7 nanomètres ; les fabricants sont descendus plus bas depuis."),
(H,12): dict(vf='ghz', e="1 GHz = 1 milliard de cycles par seconde. C'est la réponse du cours ; en toute rigueur, ce sont des cycles, pas des opérations."),
(H,15): dict(vf='fsb', e="Le cours l'appelle aussi bus processeur. Sur les PC actuels, la RAM est reliée directement au processeur."),
(H,18): dict(e="« Système élémentaire d'entrée/sortie », stocké dans une mémoire de la carte mère : mémoire morte (ROM) dans le cours, mémoire flash sur les cartes actuelles, ce qui permet de le mettre à jour."),
(W,11): dict(vf='wsus', e="Les postes sont dirigés vers WSUS par GPO. On valide les mises à jour avant de les déployer."),
(W,13): dict(vf='lastlogon', e="Utile pour repérer les comptes inactifs à désactiver. La liste contient aussi les comptes jamais connectés, car leur date est vide : vérifie avant d'agir."),
(L,4): dict(vf='syslog', e="Avec systemd : journalctl -f, ou journalctl -u ssh -f pour un service. Sur Debian 12 et plus, /var/log/syslog n'existe pas par défaut : utilise journalctl."),
(L,19): dict(vf='gpl', e="Étudiant finlandais. Son noyau passe sous licence GPL en 1992."),
(L,27): dict(vf='liens', e="Un fichier est identifié par un inode. On ne peut pas créer de lien physique vers un répertoire, pour éviter les boucles."),
(L,31): dict(o={0:"Au propriétaire, au groupe du fichier, aux autres"}),
(L,34): dict(o={0:"init (aujourd'hui, le plus souvent systemd)"}),
(L,35): dict(vf='zombie', o={0:"Un processus terminé, dont le parent n'a pas encore lu le code de retour"}, e="Il ne fait plus rien, il occupe seulement une ligne dans la table des processus. On ne peut pas le tuer : on agit sur son parent."),
(L,40): dict(vf='rhel', e="Red Hat publiait ses codes sources, ce qui a permis à CentOS d'exister légalement. Depuis 2023, ceux de RHEL sont réservés aux clients et partenaires."),
('Scripts (Bash, PowerShell)',11): dict(vf='mtime', e="find compte en jours entiers : -mtime +7 supprime à partir de 8 jours pleins. Teste d'abord sans -delete pour voir la liste."),
('ITIL et support',2): dict(vf='itil', o={0:"La cause, connue ou possible, d'un ou plusieurs incidents"}),
('NAT / PAT',16): dict(o={0:"Une redirection du port 80 vers le serveur (port forwarding)"}),
('NAT / PAT',21): dict(vf='nvi', o={2:"ip nat lan côté LAN, ip nat wan côté Internet"}, x={1:"Ces commandes n'existent pas."}),
('NAT / PAT',25): dict(e="C'est ce qui permet à tous les appareils de la maison d'aller sur Internet. Ils partagent une seule adresse publique grâce aux ports : c'est la forme appelée PAT."),
(O_,25): dict(vf='arpanet', e="C'est le modèle utilisé par Internet."),
(O_,32): dict(vf='netstat', o={2:"ip route show"}, x={1:"C'est une commande Linux."}, e="Cisco : show ip route. Linux : ip route. Sous Windows, netstat -r affiche la même chose que route print."),
('Initiation aux réseaux',4): dict(e="PAN = Personal Area Network, le réseau individuel : par exemple un casque Bluetooth et un téléphone."),
('Initiation aux réseaux',7): dict(e="Le MAN couvre une ville ou une région. Dans la pratique, « campus » désigne plutôt quelques bâtiments voisins."),
('Routeurs',2): dict(e="Le switch reste dans un même réseau ; le routeur passe d'un réseau IP à un autre. Un switch de niveau 3 sait aussi le faire, car il a une fonction de routage."),
(V,11): dict(vf='tag', e="Il contient notamment l'identifiant de VLAN, codé sur 12 bits."),
(V,16): dict(vf='ok-natif'),
(V,20): dict(vf='vlandat', x={0:"La running-config ne garde pas les VLAN en mode VTP server, celui par défaut."}),
(V,21): dict(vf='v2960', x={2:"C'est la limite des modèles LAN Lite ; le cours donne 255."}),
(V,22): dict(vf='vmps', e="VMPS = VLAN Membership Policy Server. C'est l'ancienne méthode : aujourd'hui, on utilise 802.1X avec un serveur RADIUS."),
(V,30): dict(e="Éviter les masques variables limite les erreurs d'administration : c'est le conseil du cours. En entreprise, le VLSM est courant pour ne pas gaspiller d'adresses."),
}
a, b, Q = load('/*QUIZ_DEBUT*/'); by = {}
for q in Q: by.setdefault(q['t'], []).append(q)
CH = {}
for (t, i), c in QE.items():
    q = by[t][i]; old = json.loads(json.dumps(q))
    for k, v in c.get('o', {}).items(): q['o'][k] = v
    for k, v in c.get('x', {}).items(): q['x'][k] = v
    if 'e' in c: q['e'] = c['e']
    if 'vf' in c: q['vf'] = c['vf']
    assert len(set(q['o'])) == 4, q['q']
    CH[t + '|' + q['q']] = (old, q)
s = s[:a] + dump(Q) + s[b:]

# ---------- mêmes questions dans les soirs de révision ----------
a, b, SO = load('var SOIRS='); n = [0]
TXT = [  # textes des soirs, aussi appliqués aux fiches
 ("(.fr, .de, .co.uk…)", "(.fr, .de, .uk…)"),
 ("Paire torsadée : la torsion supprime la diaphonie. UTP non blindé, FTP feuille alu, STP paires blindées, S/FTP, S/STP (le plus protégé).", "Paire torsadée : la torsion réduit la diaphonie. UTP non blindé, FTP feuille alu, STP paires blindées, S/FTP et S/STP (paires blindées + blindage général, les plus protégés)."),
 ("le logiciel change alors le SID et l'adresse MAC, sinon il y a des conflits sur le réseau", "le logiciel change alors l'adresse MAC et l'UUID, sinon il y a des conflits sur le réseau. Le SID de Windows, lui, se change avec sysprep"),
 ("le logiciel de virtualisation doit changer le <b>SID</b> et l'<b>adresse MAC</b>, sinon conflits sur le réseau.", "le logiciel de virtualisation doit changer l'<b>adresse MAC</b>, et il faut renouveler le <b>SID</b> avec <b>sysprep</b>, sinon conflits sur le réseau."),
 ("Il faut que le logiciel de virtualisation les change (nouvelle MAC à la copie), et donner un nom unique à chaque machine.", "Il faut que le logiciel de virtualisation donne une nouvelle MAC à la copie, renouveler le SID avec <b>sysprep</b> dans Windows, et donner un nom unique à chaque machine."),
 ("une copie de VM doit changer de SID et d'adresse MAC.", "une copie de VM doit changer d'adresse MAC (le logiciel s'en charge) et de SID (avec sysprep)."),
 ("3 GHz = <b>3 milliards</b> d'opérations par seconde.", "3 GHz = <b>3 milliards</b> de cycles par seconde (le cours dit « opérations »)."),
 ("et c'est le seul équipement capable de faire passer un paquet d'un réseau à un autre.", "et c'est lui qui fait passer un paquet d'un réseau à un autre (un switch de niveau 3 sait aussi le faire)."),
 ("le noyau Linux, publié sous licence GPL.", "le noyau Linux, passé sous licence GPL en 1992."),
 ("Pour supprimer les bruits (diaphonie)", "Pour réduire les bruits (diaphonie)"),
 ("less /var/log/syslog (more avance", "less /var/log/syslog (sur Debian 12 et plus : journalctl ; more avance"),
 ("Processus : PID, init = 1,", "Processus : PID, init ou systemd = 1,"),
]
used = {x: 0 for x, _ in TXT}
def walk(o):
    if isinstance(o, dict):
        k = o.get('key')
        if o.get('k') == 'qcm' and k in CH:
            old, new = CH[k]
            for j, t in enumerate(o['o']):
                assert t in old['o'], (k, t); i = old['o'].index(t); o['o'][j] = new['o'][i]
                o['x'][j] = '' if i == 0 else new['x'][i - 1]
            o['e'] = new['e']; n[0] += 1
            if 'vf' in new: o['vf'] = new['vf']
        return {kk: (vv if kk in ('key',) else walk(vv)) for kk, vv in o.items()}
    if isinstance(o, list): return [walk(v) for v in o]
    if isinstance(o, str):
        if o == 'Changer le SID': return 'Changer le SID (avec sysprep)'
        for x, y in TXT:
            if x in o: used[x] += 1; o = o.replace(x, y)
    return o
SO = walk(SO); s = s[:a] + dump(SO) + s[b:]
print('soirs : QCM alignes', n[0], used); assert all(used.values()), used

# ---------- questions ouvertes ----------
a, b, OU = load('/*OUV_DEBUT*/')
def ou(i, x, y): assert OU[i]['r'].count(x) == 1, (i, x); OU[i]['r'] = OU[i]['r'].replace(x, y)
ou(5, "publié sous licence GPL.", "passé sous licence GPL en 1992."); OU[5]['vf'] = 'gpl'
ou(17, "Il supprime les archives de plus de 7 jours avec find /sauv -mtime +7 -delete.", "Il supprime les vieilles archives avec find /sauv -mtime +7 -delete (à partir de 8 jours pleins)."); OU[17]['vf'] = 'mtime'
ou(43, "le logiciel change alors le SID et l'adresse MAC, sinon il y a des conflits sur le réseau.", "le logiciel change alors l'adresse MAC et l'UUID, sinon il y a des conflits sur le réseau. Le SID est dans Windows : on le renouvelle avec sysprep /generalize."); OU[43]['vf'] = 'sid'
assert OU[43]['p'][1][0] == 'Changer le SID'; OU[43]['p'][1] = ['Changer le SID (avec sysprep)', ['sid', 'sysprep']]
ou(55, ", qui hérite de ses sous-domaines", " (pour ce nom seulement)"); OU[55]['vf'] = 'cname'
ou(56, ".fr, .de, .co.uk.", ".fr, .de, .uk."); OU[56]['vf'] = 'tld'
ou(64, "c'est le seul équipement capable de faire passer un paquet d'un réseau à un autre.", "c'est lui qui fait passer un paquet d'un réseau à un autre (un switch de niveau 3 sait aussi le faire).")
s = s[:a] + dump(OU) + s[b:]

# ---------- fiches ----------
r("Coffret VDI obligatoire dans les logements neufs depuis 2010 (norme NF C 15-100).", "Coffret VDI obligatoire dans les logements neufs (norme NF C 15-100). Le cours dit depuis 2010 : date à vérifier.")
r("La torsion supprime la diaphonie (bruit entre paires) et les parasites.", "La torsion réduit la diaphonie (bruit entre paires) et les parasites.")
r("S/FTP feuille + tresse ; S/STP paires blindées", "S/FTP une feuille par paire + une tresse générale ; S/STP paires blindées")
r("traction limitée (moins de 15 kg)", "traction limitée (moins de 15 kg dans le cours, regarde la fiche du câble)")
r("(TLD : .fr, .de, .co.uk)", "(TLD : .fr, .de, .uk)")
r("sur plus de 130 sites.", "réparties sur un très grand nombre de sites (plus de 130 dans le cours, bien plus aujourd'hui).")
r("3 GHz = 3 milliards d'opérations par seconde.", "3 GHz = 3 milliards de cycles par seconde (le cours dit « opérations »).")
r("FSB (bus mémoire) : processeur ↔ RAM ;", "FSB (bus mémoire) : processeur ↔ RAM, remplacé depuis 2008 par une liaison directe ;")
r("un zombie est terminé mais pas nettoyé.", "un zombie est terminé, mais son parent n'a pas encore lu son code de retour.")
r("route print (Windows), netstat -r (Linux).", "route print ou netstat -r (Windows), ip route (Linux).")

r("Pour supprimer les bruits (diaphonie)", "Pour réduire les bruits (diaphonie)")
# ---------- commandes, OSI ----------
r("['netstat -ano','netstat -an','netstat -aon']", "['netstat -ano','netstat -aon']")
r("['ss -tlnp','ss -ltnp','ss -tulnp','ss -tuln','sudo ss -tlnp','netstat -tlnp']", "['ss -tlnp','ss -ltnp','ss -tulnp','sudo ss -tlnp','sudo ss -tulnp','netstat -tlnp']")
r("'-i pour ignorer la casse.'],", "'-i pour ignorer la casse. Sur Debian 12 et plus, ce fichier n\\'existe pas par défaut : journalctl | grep -i error.'],")
r("['tail -f /var/log/syslog','journalctl -f'],''],", "['tail -f /var/log/syslog','journalctl -f'],'Sur Debian 12 et plus, seul journalctl -f marche par défaut.'],")
r("(frames de 100 à 1000 octets)", "(en Ethernet : 64 à 1518 octets ; le cours dit 100 à 1000)")

# ---------- leçons du parcours ----------
r("Un processeur à 3 GHz enchaîne environ 3 milliards d\\'opérations par seconde (c\\'est l\\'image donnée par ton cours).", "Un processeur à 3 GHz fait 3 milliards de **cycles** par seconde (ton cours dit « opérations », c\\'est une image).")
r("Le **bus mémoire (FSB)** relie le processeur à la RAM.", "Le **bus mémoire (FSB)** relie le processeur à la RAM. Sur les PC actuels, cette liaison est directe.")
r("La table des partitions note l\\'emplacement, la taille et le nom de chaque partition.", "La table des partitions note l\\'emplacement, la taille et le type de chaque partition (et son nom avec le GPT).")
r("Les fils sont torsadés par paires pour annuler la **diaphonie**", "Les fils sont torsadés par paires pour réduire la **diaphonie**")
r("['Pour annuler les perturbations entre paires'", "['Pour réduire les perturbations entre paires'")
r("C\\'est la diaphonie que l\\'on supprime.", "Ces perturbations s\\'appellent la diaphonie.")
r("les nouveaux fichiers prennent le groupe compta, donc toute l\\'équipe y accède.", "les nouveaux fichiers prennent le groupe compta. Avec l\\'umask habituel (022), l\\'équipe peut les lire ; pour qu\\'elle puisse aussi les modifier, il faut un umask 002.")
r("['Suivre un journal en direct', '[[tail -f /var/log/syslog]]']", "['Suivre un journal en direct', '[[journalctl -f]] ([[tail -f /var/log/syslog]] avant Debian 12)']")
r("La **cause** inconnue d\\'un ou plusieurs incidents", "La **cause**, connue ou possible, d\\'un ou plusieurs incidents")

# ---------- page « Cours ou réalité » et bloc dans les corrections ----------
r('const qKey=x=>', R('verif.js') + 'const qKey=x=>')
r("<div>${esc(qCur.e)}</div><div class=\"empty\">Source", "<div>${esc(qCur.e)}</div>${vfBox(qCur)}<div class=\"empty\">Source")
r("<div class=\"ans\">${esc(x.e)}</div><div class=\"ans\">Source", "<div class=\"ans\">${esc(x.e)}</div>${vfBox(x)}<div class=\"ans\">Source")
r("</li>`:'').join('')}</ul>`:''}${src}</div>`:''}</div>`}", "</li>`:'').join('')}</ul>`:''}${vfBox(it)}${src}</div>`:''}</div>`}")
r("${x.e?`<p style=\"margin:0\">${esc(x.e)}</p>`:''}<p class=\"empty\"", "${x.e?`<p style=\"margin:0\">${esc(x.e)}</p>`:''}${vfBox(x)}<p class=\"empty\"")
r("  I.forEach(e=>e.n=nk(e.tx));return SIDX=I}", "  for(const f of VERIF)I.push({ty:'Cours ou réalité',ti:f.th,tx:f.th+' '+(f.c||'')+' '+f.v,body:(f.c?'Ton cours : '+f.c+' ':'')+'En vrai : '+f.v,go:()=>{$('#navPages button[data-tab=\"verif\"]').click()},gl:'Voir les sources'});\n  I.forEach(e=>e.n=nk(e.tx));return SIDX=I}")
r("const ORD=['Leçon','Mise en situation',", "const ORD=['Leçon','Cours ou réalité','Mise en situation',")
r("$('#glIn').oninput=", "$('#vfIn').oninput=e=>{vfQ=e.target.value;vfRender()};\n$('#glIn').oninput=")
r('<section id="glo" hidden>', '''<section id="verif" hidden>
  <div class="card"><span class="eyebrow">Mémo</span><h2 style="margin:0;font-size:22px">⚖️ Cours ou réalité</h2>
    <p class="empty" style="margin:0">Les points où ton cours simplifie, n'est plus à jour ou se trompe, avec ce qui est vrai et les sources. À l'examen, donne la bonne réponse ; en cas de doute, demande à ton formateur.</p>
    <input type="text" id="vfIn" class="sein" placeholder="Filtrer : DNS, SID, GPT…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Filtrer les points vérifiés"></div>
  <div id="vfBody"></div>
</section>

<section id="glo" hidden>''')

# ---------- page « Pannes et trajets » (module réseau) ----------
r('<section id="dep" hidden>', R('../res/sec.html') + '<section id="dep" hidden>')
i = s.rindex('/* =====', 0, s.index('   5. DÉPANNAGE PAR SCÉNARIO'))
s = s[:i] + R('../res/mod.js') + s[i:]
r("['quiz','ouv','sr','cmd','ports','ordre','dep'].forEach(renderScore)", "['quiz','ouv','sr','cmd','ports','ordre','dep','reseau'].forEach(renderScore)", 2)

# ---------- menu ----------
b1 = '<button data-tab="dep" data-sec="memo">'
r(b1, '<button data-tab="reseau" data-sec="memo"><span class="ic" aria-hidden="true">🌐</span><span class="lb">Pannes et trajets</span></button>' + b1)
b2 = '<button data-tab="clib" data-sec="memo">'
r(b2, '<button data-tab="verif" data-sec="memo"><span class="ic" aria-hidden="true">⚖️</span><span class="lb">Cours ou réalité</span></button>' + b2)
r("{g:'res',p:['netlab','cisco','dep',", "{g:'res',p:['netlab','reseau','cisco','dep',")
r("{g:'memo',p:['quiz:fiche','glo',", "{g:'memo',p:['quiz:fiche','verif','glo',")
r("({glo:'memo',", "({glo:'memo',verif:'memo',reseau:'prat',")
r("if(t==='glo')gloRender();", "if(t==='glo')gloRender();if(t==='verif')vfRender();if(t==='reseau')RZ.show();")
r("</style>\n<script>\n/* Téléchargements", "</style>\n<style>\n" + R('../res/css.css') + R('css4.css') + "</style>\n<script>\n/* Téléchargements")

for f in re.findall(r"vf\\?\"?:\\?\"([a-z0-9-]+)", dump(Q)): assert ("{id:'%s'" % f) in s, f
open('new4.html', 'w', encoding='utf-8', newline='').write(s)
print('ok', len(s))
