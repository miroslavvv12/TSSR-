"""Les labs réseau de Windows Server (DNS, DHCP, jonction) joués à la souris, à l'écran : fenêtres, poste client, deux consoles, mêmes effets des deux côtés, preuves.

    python outils/tests/reseau_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
L, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1366, 768)
THEME, PHOTOS = (sys.argv[4], sys.argv[5]) if len(sys.argv) > 5 else (None, None)
cdp.HERE = d
mal = 0
VUE = {'dns': '#wsDns', 'dhcp': '#wsDhcp', 'cli': '#wsCli', 'gui': '#wsGui'}
v = 'dns'


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:700])


j = json.dumps
txt = lambda s: p.js("(document.querySelector(%s)||{}).innerText||''" % j(s))
vu = lambda s: p.js("(e=>!!e&&e.getClientRects().length>0)(document.querySelector(%s))" % j(s))
fait = lambda: p.js("[...document.querySelectorAll('#wsTasks li')].map(l=>l.classList.contains('ok')?'x':'-').join('')")
avis = lambda: ' / '.join(p.js("[...document.querySelectorAll('#wsTasks .ws-dv')].map(e=>e.textContent).filter(Boolean)"))


def photo(n):
    if PHOTOS:
        time.sleep(.08)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def cote():
    """rien ne dépasse de la page, et les onglets restent entiers"""
    return p.js("""(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');
      for(const s of ['#wsTabs','#wsOng'])for(const e of document.querySelectorAll(s+' button')){if(!e.offsetParent)continue;const r=e.getBoundingClientRect(),c=e.closest(s).getBoundingClientRect();if(r.right>c.right+1||e.scrollWidth>e.clientWidth+1)o.push(s+' '+e.textContent)}return o.join(', ')})()""")


def lab(i, garde=''):
    p.go('file:///' + d + '/essai.html' + garde)
    p.js("Porte.ouvre();Mod.charge(['winsrv']).then(()=>1)")
    p.js("go('winsrv');document.querySelector('#wsList .sc[data-id=%s]').click();1" % i)
    time.sleep(.15)


def vue(k):
    global v
    v = k
    p.js("document.querySelector('#wsTabs [data-v=%s]').click();1" % k)


def noeud(t):
    p.js("[...document.querySelectorAll('%s .ws-nn')].find(b=>b.textContent.trim().startsWith(%s)).click();1" % (VUE[v], j(t)))


def bouton(t):
    p.js("[...document.querySelectorAll('%s button')].filter(b=>b.offsetParent&&!b.closest('.ws-dlg')).find(b=>b.textContent.trim().startsWith(%s)).click();1" % (VUE[v], j(t)))


def menu(sel, t):
    p.js("document.querySelector(%s).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:300,clientY:300}));1" % j(sel))
    p.js("[...document.querySelectorAll('.ws-menu button')].find(b=>b.textContent.includes(%s)).click();1" % j(t))


def remplit(**o):
    for n, x in o.items():
        p.js("(e=>{if(e.type==='checkbox'){if(e.checked!==%s)e.click()}else{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}))}})(document.querySelector('%s .ws-dlg [name=%s]'));1" % (j(bool(x)), j(x), VUE[v], n))


def choix(n, x):
    p.js("document.querySelector('%s .ws-dlg [name=%s][value=\"%s\"]').click();1" % (VUE[v], n, x))


def valide():
    """clique sur le bouton principal, et rend le texte de la boîte qui suit ('' si elle est fermée)"""
    p.js("(b=>b&&b.click())(document.querySelector('%s .ws-dlg [type=submit]'));1" % VUE[v])
    return txt(VUE[v] + ' .ws-dlg')


def session(qui, mdp):
    p.js("(f=>{f.u.value=%s;f.p.value=%s;f.requestSubmit()})(document.querySelector('#wsCli form'));1" % (j(qui), j(mdp)))


def console(k, *C):
    p.js("(e=>e&&e.offsetParent||document.querySelector('#wsView .b-cli').click())(document.querySelector('#wsIn'));1")
    time.sleep(.15)
    p.js("document.querySelector('#wsOng [data-o=%s]').click();1" % k)
    for c in C:
        p.js("document.querySelector('#wsIn').focus();1")
        p.type(c)
        p.key('Enter', txt='\r')
        time.sleep(.12)
    return txt('#wsOut')


p = cdp.Page(new=True)
try:
    if THEME:
        p.theme(THEME)
    p.size(L, H)
    # ---- 1. DNS
    lab('wsdns')
    ok('DNS : le lab s’ouvre sur la fenêtre DNS, avec ses deux fenêtres seulement', vu('#wsDns') is True and p.js("document.querySelectorAll('#wsTabs button').length") == 2, txt('#wsTabs'))
    photo('lab-dns')
    v = 'dns'
    noeud('tssr.lan')
    bouton('Hôte (A)')
    remplit(h='srv-web', d='192.168.10.20')
    ok('hôte créé, avec la commande équivalente', valide() == '' and 'Add-DnsServerResourceRecordA' in txt('#wsDns .ws-eq'), txt('#wsDns .ws-eq'))
    bouton('Alias')
    remplit(h='intranet', d='srv-web')
    valide()
    ok('alias sans domaine : objectif refusé, avec un retour précis', fait() == 'x-----' and 'sans domaine' in avis(), [fait(), avis()])
    menu('#wsDns tbody tr:last-child', 'Supprimer')
    valide()
    if 'x' in fait()[1:]:
        ok('alias supprimé', False, fait())
    bouton('Alias')
    remplit(h='intranet', d='srv-web.tssr.lan')
    valide()
    noeud('Zones de recherche inversée')
    bouton('Nouvelle zone')
    remplit(r='192.168.10')
    valide()
    for ip, n in (('192.168.10.20', 'srv-web.tssr.lan'), ('192.168.10.10', 'srv-dc1.tssr.lan')):
        bouton('Pointeur')
        remplit(ip=ip, d=n)
        valide()
    ok('zone inversée et pointeurs : quatre objectifs', fait() == 'xxxx--', [fait(), avis()])
    photo('lab-dns-zone')
    ok('les données des enregistrements sont visibles', 'srv-web.tssr.lan' in txt('#wsDns tbody'), txt('#wsDns tbody'))
    noeud('SRV-DC1')
    bouton('Redirecteurs')
    remplit(l='8.8.8.8')
    valide()
    ok('redirecteur bloqué par le pare-feu : retour précis', 'pare-feu' in avis(), avis())
    bouton('Redirecteurs')
    remplit(l='192.168.10.254')
    valide()
    s = console('cli', 'nslookup intranet.tssr.lan', 'nslookup www.exemple.fr')
    ok('nslookup sur le poste : le nom du serveur, l’alias et l’adresse', 'srv-dc1.tssr.lan' in s and '192.168.10.20' in s and 'UnKnown' not in s, s[-500:])
    ok('lab DNS réussi, bilan affiché', txt('#wsProg') == 'Lab réussi' and 'Le piège classique' in txt('#wsFin'), [fait(), avis()])
    ok('console ouverte : onglets entiers, rien ne dépasse', cote() == '', cote())
    photo('lab-dns-fin')
    s = console('srv', 'Get-DnsServerResourceRecord -ZoneName tssr.lan -Name intranet')
    ok('ce qui est fait à la souris se lit en PowerShell', 'CNAME' in s and 'srv-web.tssr.lan.' in s, s[-400:])

    # ---- 2. DHCP
    lab('wsdhcp', '?garde')
    v = 'dhcp'
    ok('DHCP : la console n’existe pas avant le rôle', 'pas installé' in txt('#wsDhcp'))
    bouton('Ajouter des')
    choix('r', 'DHCP')
    valide()
    valide()
    ok('rôle installé, serveur pas encore autorisé', fait() == 'x------' and 'pas autorisé' in txt('#wsDhcp'), [fait(), txt('#wsDhcp')])
    bouton('Terminer la conf')
    valide()
    noeud('IPv4')
    bouton('Nouvelle étendue')
    remplit(n='Postes', a='192.168.10.100', z='192.168.10.200')
    photo('lab-dhcp-etendue')
    valide()
    remplit(x='192.168.10.100', y='192.168.10.109')
    valide()
    remplit(gw='192.168.10.254', dn='tssr.lan', ds='192.168.10.10')
    valide()
    ok('assistant : étendue, exclusion et options en une fois', fait() == 'xxxxx--', [fait(), avis()])
    noeud('Réservations')
    bouton('Nouvelle réservation')
    remplit(n='IMP-RDC', ip='192.168.10.150', m='00-1B-A9-4C-20-17')
    valide()
    vue('cli')
    session('.\\admin', 'Tssr2026!')
    bouton('Propriétés IPv4')
    choix('a', '1')
    valide()
    ok('DNS du poste resté à la main : retour précis', 'encore écrit à la main' in avis(), [fait(), avis()])
    bouton('Propriétés IPv4')
    choix('b', '1')
    valide()
    ok('lab DHCP réussi', txt('#wsProg') == 'Lab réussi' and fait() == 'xxxxxxx', [fait(), avis()])
    ok('le poste affiche son bail', '192.168.10.110' in txt('#wsCli') and 'automatique (DHCP)' in txt('#wsCli'), txt('#wsCli'))
    photo('lab-dhcp-poste')
    vue('dhcp')
    noeud('Baux')
    ok('le bail est dans la console, avec sa fin, et la réservation inactive', 'Réservation (inactive)' in txt('#wsDhcp tbody') and 'CLI-W11' in txt('#wsDhcp tbody') and '/20' in txt('#wsDhcp tbody'), txt('#wsDhcp tbody'))
    photo('lab-dhcp-baux')
    s = console('srv', 'Get-DhcpServerv4Lease -ScopeId 192.168.10.0')
    ok('le même bail en PowerShell', '192.168.10.110' in s, s[-300:])
    ok('un tableau large défile sans se replier', p.js("getComputedStyle(document.querySelector('.ws-con .term')).whiteSpace") == 'pre')
    ok('fenêtre DHCP et console : rien ne dépasse', cote() == '', cote())
    photo('lab-dhcp-console')

    # ---- 3. Jonction
    lab('wsjoint', '?garde')
    v = 'cli'
    ok('jonction : l’écran de connexion ne propose pas le domaine', 'TSSR' not in txt('#wsCli'), txt('#wsCli'))
    session('.\\admin', 'Tssr2026!')
    bouton('Modifier le nom')
    choix('k', 'd')
    remplit(n='PC-COMPTA-01', d='tssr.lan')
    ok('DNS de la box : le domaine est introuvable', 'DNS' in valide(), txt('#wsCli .ws-dlg'))
    photo('lab-joint-dns')
    valide()
    p.js("document.querySelector('#wsCli .ws-dlg [data-b=no]').click();1")
    bouton('Propriétés IPv4')
    remplit(d1='192.168.10.10')
    valide()
    ok('DNS du domaine : premier objectif', fait() == 'x----', [fait(), avis()])
    bouton('Modifier le nom')
    choix('k', 'd')
    remplit(n='PC-COMPTA-01', d='tssr.lan')
    valide()
    remplit(u='TSSR\\Administrateur', p='Tssr2026!')
    ok('bienvenue dans le domaine', 'Bienvenue dans le domaine' in valide(), txt('#wsCli .ws-dlg'))
    valide()
    valide()
    ok('avant le redémarrage : pas validé, et c’est dit', fait()[1] == '-' and 'redémarrer' in avis(), [fait(), avis()])
    bouton('Redémarrer')
    ok('après le redémarrage : l’écran propose TSSR', fait()[1] == 'x' and 'TSSR' in txt('#wsCli') and 'conteneur Computers' in avis(), [fait(), avis(), txt('#wsCli')])
    photo('lab-joint-login')
    ok('l’onglet porte le nouveau nom, en entier', 'PC-COMPTA-01' in txt('#wsTabs') and cote() == '', [txt('#wsTabs'), cote()])
    vue('gui')
    noeud('Computers')
    menu('#wsGui tbody tr[data-i]', 'Déplacer')
    photo('lab-joint-deplacer')
    p.js("[...document.querySelectorAll('#wsGui .ws-dlg button,#wsGui .ws-dlg label')].find(b=>b.textContent.trim().startsWith('Postes')).click();1")
    valide()
    ok('poste rangé dans l’OU Postes', fait()[:3] == 'xxx', [fait(), avis()])
    p.js("document.querySelector('#wsGui [data-k=aff]').click();1")
    p.js("[...document.querySelectorAll('.ws-menu button')].find(b=>b.textContent.includes('avancées')).click();1")
    menu('#wsGui .ws-n[data-i="1"]', 'Propriétés')
    p.js("[...document.querySelectorAll('#wsGui .ws-dlg button')].find(b=>b.textContent.includes('attributs')).click();1")
    remplit(quota='0')
    photo('lab-joint-quota')
    valide()
    ok('limite de jonction à 0', fait() == 'xxx-x', [fait(), avis(), txt('#wsGui .ws-dlg')])
    vue('cli')
    session('pgirard', 'Bienvenue2026!')
    ok('la session du domaine s’ouvre : lab réussi', txt('#wsProg') == 'Lab réussi', [fait(), avis(), txt('#wsCli')])
    photo('lab-joint-fin')
    s = console('cli', 'whoami', 'hostname')
    ok('la console du poste est celle de son administrateur local, et suit le nouveau nom', 'administrateur du poste' in s and 'pc-compta-01\\admin' in s and 'PC-COMPTA-01' in s, s[-300:])

    ok('nom long : les onglets de la console restent entiers', cote() == '', cote())
    photo('lab-joint-console')

    pr = p.js("JSON.parse(localStorage.getItem('tssr2-winsrv'))")
    ok('trois réussites sans aide enregistrées', all(pr['pr'][i][0]['h'] == 0 for i in ('wsdns', 'wsdhcp', 'wsjoint')), pr.get('pr'))
    ok('DNS, DHCP et entrée dans le domaine passent à Autonome', json.loads(p.js('__T(%s)' % j("JSON.stringify(['dns','dhcp','domaine'].map(k=>savoirs().find(m=>m.s.id===k).niv))"))) == [3, 3, 3])
    p.js("document.querySelector('#wsVar').click();1")
    time.sleep(.15)
    ok('variante : autres valeurs, sans indice', 'DESKTOP-M81TZ5' in txt('#wsBrief') and vu('#wsTasks .hb') is False, txt('#wsBrief')[:300])
    ok('aucune erreur dans la page', p.js("__er.join('/')") == '', p.js("__er.join('/')"))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
