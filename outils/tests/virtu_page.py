"""WSUS et Hyper-V à la souris : console Update Services, page Windows Update du poste, Gestionnaire Hyper-V et écran des machines.
Après chaque geste qui a une commande équivalente, elle est rejouée sur une copie de l'état d'avant : le résultat doit être le même.

    python outils/tests/virtu_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
Z = '#wsMaj'
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:700])


txt = lambda s: p.js("(document.querySelector(%s)||{}).innerText||''" % j(s))
vu = lambda s: p.js("(e=>!!e&&e.getClientRects().length>0)(document.querySelector(%s))" % j(s))
dlg = lambda: txt(Z + ' .ws-dlg').replace('\u2019', "'")


def photo(n):
    if PHOTOS:
        time.sleep(.08)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def clic(sel, texte=None):
    r = p.js("(b=>b?(b.disabled?'inactif':(b.click(),'')):'absent')([...document.querySelectorAll(%s)].filter(b=>b.getClientRects().length)%s)" % (j(sel), ".find(b=>b.textContent.trim().startsWith(%s))" % j(texte) if texte else '[0]'))
    if r:
        ok('clic sur %s %s' % (sel, texte or ''), False, r + ' : ' + dlg())


b = lambda t: clic(Z + ' .ws-dlg button', t)
onglet = lambda t: clic(Z + ' .ws-dlg [data-t]', t)


def champ(n, v):
    p.js("(e=>{if(e.type==='checkbox'){if(e.checked!==%s)e.click()}else{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}})(document.querySelector('%s .ws-dlg [name=%s]'));1" % (j(bool(v)), j(v), Z, n))


def valide():
    p.js("(b=>b&&b.click())(document.querySelector('%s .ws-dlg [type=submit]'));1" % Z)
    return dlg()


def menu(sel, t):
    p.js("document.querySelector(%s).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:300,clientY:300}));1" % j(sel))
    p.js("[...document.querySelectorAll('.ws-menu button')].find(b=>b.textContent.includes(%s)).click();1" % j(t))


def vue(k):
    global Z
    Z = {'gpo': '#wsGpo', 'cli': '#wsCli', 'gui': '#wsGui', 'evt': '#wsEvt', 'tac': '#wsTac', 'dhcp': '#wsDhcp', 'maj': '#wsMaj', 'hyp': '#wsHyp', 'fic': '#wsFic'}[k]
    p.js("document.querySelector('#wsTabs [data-v=%s]').click();1" % k)


def coche(n, v=True):
    """bouton radio ou case de la boîte ouverte"""
    p.js("(L=>{const e=L.find(x=>x.type==='checkbox'||x.value===%s);if(e.type==='checkbox'?e.checked!==%s:!e.checked)e.click()})([...document.querySelectorAll('%s .ws-dlg [name=%s]')]);1" % (j(str(v)), j(bool(v)), Z, n))


def arbre(t):
    """choisit un dossier de l'arbre"""
    clic(Z + ' .ws-tree .ws-nn', t)


def deplie(t):
    p.js("(b=>{const l=b.closest('li');if(l.getAttribute('aria-expanded')==='false')b.parentNode.querySelector('.ws-x').click()})([...document.querySelectorAll('%s .ws-tree .ws-nn')].find(b=>b.textContent.trim().startsWith(%s)));1" % (Z, j(t)))


def menuA(t, geste):
    """clic droit dans l'arbre"""
    p.js("[...document.querySelectorAll('%s .ws-tree .ws-nn')].find(b=>b.textContent.trim().startsWith(%s)).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:300,clientY:300}));1" % (Z, j(t)))
    r = p.js("(b=>b?(b.click(),''):'absent : '+[...document.querySelectorAll('.ws-menu button')].map(x=>x.textContent).join(' | '))([...document.querySelectorAll('.ws-menu button')].find(b=>b.textContent.includes(%s)))" % j(geste))
    if r:
        ok('menu %s > %s' % (t, geste), False, r)


def ouvre(t):
    """double-clic sur une ligne de la liste"""
    r = p.js("(e=>e?(e.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})),''):'absente')([...document.querySelectorAll('%s .ws-list tr[data-i]')].find(e=>e.textContent.includes(%s)))" % (Z, j(t)))
    if r:
        ok('ligne ' + t, False, txt(Z + ' .ws-list'))


def avant():
    p.js("window.__av=JSON.stringify(WinSrv._t.A);1")


# sans les heures : la commande est rejouée un instant plus tard
ETAT = """(B=>JSON.stringify([B.maj?[B.maj.on,B.maj.outils,B.maj.post,B.maj.cat,Object.keys(B.maj.prod).filter(k=>B.maj.prod[k]).sort(),Object.keys(B.maj.cls).filter(k=>B.maj.cls[k]).sort(),B.maj.plan,B.maj.cib,Object.keys(B.maj.eu).sort(),Object.keys(B.maj.ref),Object.entries(B.maj.ap).map(([k,x])=>[k,Object.entries(x).map(([g,y])=>[g,y.a]).sort()]).sort(),Object.values(B.maj.grp).map(g=>[g.n,g.p]),Object.values(B.maj.pc).map(x=>[x.n,x.g,x.lcu,x.att])]:0,B.hv||0,(B.net.cli.maj||{}).tr,(B.net.cli.maj||{}).att,B.net.hot,Object.values(B.m['SRV-DC1'].f).filter(x=>x.sz).map(x=>[x.n,x.sz,x.vd]).sort((a,b)=>a[0]<b[0]?-1:1)],(k,v)=>['t','cr','up'].includes(k)?undefined:k==='n'&&typeof v==='string'?v.replace(/ - [0-9:]{8}\\)$/,')'):v))"""


def pareil(nom, qui='srv'):
    """la commande affichée donne le même état que le geste"""
    c = p.js("(e=>e?e.textContent:'')(document.querySelector('%s :is(.ws-eq,.ws-dit) code'))" % Z)
    r = p.js("""(()=>{const E=%s,B=JSON.parse(window.__av),e=[],s=new WsSh.Shell((WsAD.cale(B),()=>%s),{vite:1,out:(t,c)=>{if(c==='er')e.push(t)},clear(){},gui(){},bug:x=>e.push('PANNE '+x.stack)});s.cwd='C:\\\\';s.joue(%s);WsAD.cale(WinSrv._t.A);
      const a=E(WinSrv._t.A),b=E(B);let i=0;while(i<a.length&&a[i]===b[i])i++;return e.concat(a===b?[]:['souris '+a.slice(Math.max(0,i-60),i+120)+' // commande '+b.slice(Math.max(0,i-60),i+120)]).slice(0,3).join('\\n')})()""" % (ETAT, 'B' if qui == 'srv' else 'WsNet.poste(B)', j(c)))
    ok(nom + ' : la commande affichée fait la même chose', bool(c) and r == '', c + '\n' + r)
    return c


dit = lambda: txt(Z + ' .ws-eq')
liste = lambda: txt(Z + ' .ws-list')


def session(sam, mdp='Bienvenue2026!'):
    vue('cli')
    if vu('#clOut'):
        p.js("document.querySelector('#clOut').click();1")
    p.js("(f=>{f.u.value=%s;f.p.value=%s;f.querySelector('.btn.primary').click()})(document.querySelector('#wsCli form'));1" % (j(sam), j(mdp)))


def remplit(sel, v):
    """champ d'un formulaire qui n'est pas dans une boîte"""
    p.js("(e=>{if(e.type==='radio')e.click();else e.value=%s})(document.querySelector(%s));1" % (j(v), j(Z + ' ' + sel)))


p = cdp.Page(new=True)
try:
    if THEME:
        p.theme(THEME)
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();Mod.charge(['winsrv']).then(()=>1)")
    # il est toujours 14 h : la nuit doit passer par 1 h 30, même si le test est lancé à 2 h du matin
    p.js("(()=>{const v=Date.now,d=(38-new Date().getHours())%24*36e5;Date.now=()=>v()+d})();1")
    p.js("go('winsrv');document.querySelector('#wsList .sc[data-id=libre]').click();1")
    time.sleep(.2)
    J = lambda e: p.js("(()=>{const A=WinSrv._t.A;return %s})()" % e)

    def heure(t):
        p.js("document.querySelector('#wsHor').click();1")
        p.js("[...document.querySelectorAll('.ws-menu button')].find(b=>b.textContent.includes(%s)).click();1" % j(t))

    # ---- 1. WSUS : installation, produits, synchronisation
    vue('maj')
    ok('rôle absent : page d\'installation', "n'est pas installé" in txt(Z), txt(Z))
    photo('wsus-absent')
    avant(); clic(Z + ' [data-a=ins]'); pareil('installer le rôle')
    ok('post-installation demandée', "Terminer l'installation" in txt(Z), txt(Z))
    remplit('[name=d]', 'Z:\\WSUS'); clic(Z + ' .ws-post .btn')
    ok('disque inconnu refusé', 'C: et E:' in dlg(), dlg())
    b('OK')
    remplit('[name=d]', 'E:\\WSUS')
    avant(); clic(Z + ' .ws-post .btn'); pareil('post-installation')
    ok('la console s\'ouvre et dit quoi faire', 'Première étape' in txt(Z), txt(Z))
    photo('wsus-debut')
    avant(); clic(Z + ' [data-a=avis]')
    ok('produits et classifications', 'Office 2016' in dlg(), dlg())
    photo('wsus-produits')
    p.js("window.__av=JSON.stringify(WinSrv._t.A);1")
    for k in ('p_off', 'p_w10'):
        champ(k, False)
    champ('p_srv', True); valide(); pareil('choisir les produits')
    avant(); clic(Z + ' [data-a=avis]')
    ok('résultat de la synchronisation', 'Synchronisation terminée' in dlg(), dlg())
    b('OK'); pareil('synchroniser')
    arbre('Mises à jour')
    ok('le catalogue arrive', 'KB5135566' in liste() and 'Office' not in liste(), liste())
    photo('wsus-liste')
    arbre('Tous les ordinateurs')
    ok('aucun ordinateur au départ', 'Aucun ordinateur' in liste(), liste())
    avant(); clic(Z + ' .ws-bar [data-b]', 'Ajouter un groupe'); champ('n', 'Pilote'); valide(); pareil('créer un groupe')
    menuA('Pilote', 'Ajouter un groupe'); avant(); champ('n', 'Pilote compta'); valide(); pareil('créer un sous-groupe')
    menuA('Pilote', 'Supprimer'); b('Oui')
    ok('un groupe qui en contient un autre est gardé', "contient d'autres groupes" in dlg(), dlg())
    b('OK')

    # ---- 2. GPO, puis le poste
    p.js("(()=>{const A=WinSrv._t.A,g=WsGpo.op.cree(A,'C_MAJ');WsGpo.op.lie(A,A.o[1],g)})()")
    vue('gpo')
    p.js("(()=>{const A=WinSrv._t.A,g=WsGpo.nomme(A,'C_MAJ');WsGpo.op.regle(A,g,'wsus',1,{WUServer:'http://srv-dc1.tssr.lan:8530',WUStatusServer:'http://srv-dc1.tssr.lan:8530'});WsGpo.op.regle(A,g,'auto',1,{})})()")
    session('.\\admin', 'Tssr2026!')
    clic('#wsCli [data-cv=maj]')
    ok('sans la GPO, le poste va chez Microsoft', 'Microsoft, par Internet' in txt('#wsCli'), txt('#wsCli'))
    photo('poste-windows-update')
    avant(); clic('#wsCli [data-m=ch]'); pareil('chercher sur le poste', 'cli')
    p.js("WsGpo.actualise(WsNet.poste(WinSrv._t.A));1")
    clic('#wsCli [data-m=ch]')
    ok('avec la GPO, le poste va sur WSUS', '8530' in txt('#wsCli') and 'Vous êtes à jour' in txt('#wsCli'), txt('#wsCli'))
    vue('maj')
    arbre('Tous les ordinateurs')
    ok('le poste apparaît dans la console', 'cli-w11.tssr.lan' in liste(), liste())
    ouvre('cli-w11'); avant(); champ('g_g1', True); valide(); pareil('ranger le poste dans Pilote')
    arbre('Mises à jour')
    menu(Z + ' tr[data-i=w1112]', 'Approuver')
    photo('wsus-approuver')
    champ('g_g1', 'Install'); avant(); valide(); pareil('approuver pour Pilote')
    ok('elle quitte l\'onglet des non approuvées', 'KB5135566' not in liste(), liste())
    menu(Z + ' tr[data-i=w1110]', 'Refuser'); avant(); b('Oui'); pareil('refuser')
    clic(Z + ' [role=tab]', 'Approuvées')
    ouvre('KB5135566')
    ok('état par ordinateur', 'Nécessaire' in dlg() and 'Installer' in dlg(), dlg())
    photo('wsus-etat')
    b('Fermer')
    vue('cli')
    clic('#wsCli [data-m=ch]')
    ok('la mise à jour approuvée arrive sur le poste', 'KB5135566' in txt('#wsCli') and 'disponible' in txt('#wsCli'), txt('#wsCli'))
    photo('poste-disponible')
    avant(); clic('#wsCli [data-m=ins]'); pareil('installer sur le poste', 'cli')
    ok('redémarrage demandé', 'Redémarrage requis' in txt('#wsCli'), txt('#wsCli'))
    clic('#wsCli [data-m=red]')
    session('.\\admin', 'Tssr2026!')
    ok('installée après le redémarrage', '26100.10248' in txt('#wsCli'), txt('#wsCli'))
    vue('maj')
    ok('et la console le sait', '100 %' in liste(), liste())
    arbre('Options')
    ouvre('Planning'); coche('m', 'a'); champ('h', '01:30'); avant(); valide(); pareil('planifier la synchronisation')
    ouvre('Ordinateurs'); coche('m', 'cli'); avant(); valide(); pareil('ciblage par la GPO')
    photo('wsus-options')
    ouvre('Ordinateurs'); coche('m', 'srv'); valide()
    ouvre('Approbations'); champ('on', True); champ('x', True); valide()
    ok('règle automatique', 'approuvées' in dit() and J("WsMaj.etatAp(A,WsMaj.U.srv12)") == 'Approved', dit())
    heure('Passer la nuit')
    ok('la nuit : synchronisation dans le message', 'synchronisation WSUS à 01:30' in dit(), dit())

    # ---- 3. Hyper-V : rôle, commutateur, machine
    vue('hyp')
    avant(); clic(Z + ' [data-a=ins]'); pareil('installer Hyper-V')
    ok('redémarrage demandé', 'pas encore actif' in txt(Z), txt(Z))
    photo('hyperv-redemarrer')
    clic(Z + ' [data-a=red]')
    ok('actif après le redémarrage', 'Aucun ordinateur virtuel' in liste(), txt(Z))
    clic(Z + ' .ws-bar [data-b]', 'Commutateur virtuel'); champ('n', 'LAN'); avant(); valide(); pareil('commutateur externe')
    clic(Z + ' .ws-bar [data-b]', 'Nouvel ordinateur'); photo('hyperv-nouvelle')
    sw = J("A.hv.sw[0].i")
    champ('n', 'SRV-DEB'); coche('g', 2); champ('m', '2048'); champ('sw', sw); champ('d', 'E:\\VM\\SRV-DEB.vhdx'); champ('t', '40'); champ('iso', 'E:\\ISO\\debian-12-amd64-netinst.iso')
    avant(); valide(); pareil('créer une machine')
    ok('elle s\'ouvre dans l\'arbre', 'est éteint' in liste(), liste())
    avant(); clic(Z + ' .ws-bar [data-b]', 'Démarrer'); pareil('démarrer')
    ok('le démarrage sécurisé refuse Debian', 'hash is not allowed' in liste(), liste())
    photo('hyperv-demarrage-securise')
    v = "WsHv.lu(A).vm[0]"
    menuA('SRV-DEB', 'Éteindre'); avant(); b('Oui'); pareil('éteindre')
    clic(Z + ' .ws-bar [data-b]', 'Paramètres'); photo('hyperv-parametres'); champ('tpl', 'MicrosoftUEFICertificateAuthority'); champ('c', '2'); avant(); valide(); pareil('paramètres')
    clic(Z + ' .ws-bar [data-b]', 'Démarrer')
    ok('l\'installation démarre', 'Installation de Debian 12' in liste(), liste())
    photo('hyperv-installation')
    p.js("document.querySelector('#wsHyp [data-f=inst] [name=d][value=\"0\"]').click();1")
    for n, x in (('n', 'srv-deb'), ('ip', '192.168.10.31'), ('gw', '192.168.10.254')):
        remplit('[data-f=inst] [name=%s]' % n, x)
    clic(Z + ' [data-f=inst] .btn')
    ok('système installé', '192.168.10.31/24' in liste() and "pas de commande Hyper-V" in dit().replace('\u2019', "'"), liste() + dit())
    remplit('[data-f=ping] [name=ip]', '192.168.10.10'); clic(Z + ' [data-f=ping] .btn')
    ok('la machine joint le serveur', 'Réponse reçue' in liste(), liste())
    photo('hyperv-machine')

    # ---- 4. points de contrôle
    clic(Z + ' .ws-bar [data-b]', 'Point de contrôle'); champ('n', 'Avant'); avant(); valide(); pareil('point de contrôle')
    ok('un point, et « Maintenant »', 'Avant' in liste() and 'Maintenant' in liste(), liste())
    clic(Z + ' [role=tab]', 'Écran'); remplit('[data-f=fic] [name=n]', 'apres.txt'); clic(Z + ' [data-f=fic] .btn')
    ok('fichier créé dans la machine', 'apres.txt' in liste(), liste())
    clic(Z + ' [role=tab]', 'Points'); clic(Z + ' .ws-pc', 'Avant'); photo('hyperv-points'); clic(Z + ' [data-pa=ap]')
    ok('les trois choix d\'Hyper-V', 'Créer un point de contrôle et appliquer' in dlg(), dlg())
    photo('hyperv-appliquer')
    avant(); b('Créer un point de contrôle et appliquer'); pareil('garder l\'état actuel, puis revenir')
    ok('machine revenue, éteinte', J(v + ".st") == 'Off' and J(v + ".sn.length") == 2 and J("Object.keys(WsHv.dd(A,%s).fi).length" % v) == 0, liste())
    clic(Z + ' [role=tab]', 'Points'); clic(Z + ' .ws-pc', 'Avant'); clic(Z + ' [data-pa=re]'); champ('n', 'Avant essai'); avant(); valide(); pareil('renommer un point')
    clic(Z + ' .ws-pc', 'Avant essai'); clic(Z + ' [data-pa=su]'); avant(); b('Oui'); pareil('supprimer un point')
    clic(Z + ' [role=tab]', 'Résumé'); photo('hyperv-resume')
    menuA('SRV-DEB', 'Exporter'); avant(); valide(); pareil('exporter')
    menuA('SRV-DEB', 'Supprimer'); avant(); b('Oui'); pareil('supprimer la machine')
    menuA('SRV-DC1', 'Importer'); avant(); valide(); pareil('importer')
    ok('elle est revenue', 'SRV-DEB' in txt(Z + ' .ws-tree'), txt(Z))
    arbre('Commutateurs'); photo('hyperv-commutateurs')
    menu(Z + ' tr[data-i]', 'Supprimer'); avant(); b('Oui'); pareil('supprimer le commutateur')

    # ---- 5. la fenêtre des rôles, et ce qui est tapé reste du texte
    p.js("(()=>{const A=WinSrv._t.A,h='<img src=x onerror=window.__inj=1>';WsHv.sw.cree(A,{n:h,t:'Private'});WsHv.vm.regle(A,A.hv.vm[0],{n:h});WsMaj.creeGroupe(A,h.replace(/\\\\//g,''));WsHv.point.cree(A,A.hv.vm[0],h)})()")
    for k, t in (('hyp', ('SRV-DC1', '<img', 'Commutateurs')), ('maj', ('Tous les ordinateurs', 'Mises à jour', 'Options'))):
        vue(k)
        for x in t:
            arbre(x)
    time.sleep(.1)
    ok('un nom piégé reste du texte', p.js("window.__inj||0") == 0 and p.js("document.querySelectorAll('#wsHyp img,#wsMaj img').length") == 0)

    # ---- 6. les labs, à la souris
    def lab(i):
        p.js("document.querySelector('#wsBack').click();1")
        p.js("document.querySelector('#wsList .sc[data-id=%s]').click();1" % i)
        time.sleep(.2)

    fait = lambda: p.js("[...document.querySelectorAll('#wsTasks li')].map(l=>l.classList.contains('ok')?'x':'.').join('')")
    avis = lambda: p.js("[...document.querySelectorAll('#wsTasks .ws-dv')].map(x=>x.textContent).filter(Boolean).join(' / ')").replace('\u2019', "'")
    onglets = lambda: p.js("document.querySelectorAll('#wsTabs [data-v]').length")

    lab('wswsus')
    ok('lab 1 : quatre fenêtres, l\'horloge, rien de fait', onglets() == 4 and '14:0' in txt('#wsHor') and fait() == '......' and avis() == '', [onglets(), txt('#wsHor'), fait(), avis()])
    photo('lab-wsus')
    vue('maj')
    clic(Z + ' [data-a=ins]')
    ok('lab 1 : il manque la post-installation', 'post-installation' in avis(), avis())
    remplit('[name=d]', 'E:\\WSUS'); clic(Z + ' .ws-post .btn'); clic(Z + ' [data-a=avis]')
    for k in ('p_off', 'p_w10'):
        champ(k, False)
    champ('p_srv', True); valide(); clic(Z + ' [data-a=avis]'); b('OK')
    ok('lab 1 : serveur et catalogue', fait() == 'xx....', [fait(), avis()])
    J("(()=>{const g=WsGpo.op.cree(A,'C_MisesAJour');WsGpo.op.lie(A,Object.values(A.o).find(o=>o.n==='Postes'),g);WsGpo.op.regle(A,g,'wsus',1,{WUServer:'http://srv-dc1.tssr.lan:8530',WUStatusServer:'http://srv-dc1.tssr.lan:8530'});WsGpo.op.regle(A,g,'auto',1,{AUOptions:4,ScheduledInstallTime:5});WsGpo.actualise(WsNet.poste(A));return 1})()")
    session('.\\admin', 'Tssr2026!')
    clic('#wsCli [data-cv=maj]'); clic('#wsCli [data-m=ch]')
    ok('lab 1 : le poste est dans la console', fait() == 'xxx...', [fait(), avis()])
    vue('maj'); arbre('Tous les ordinateurs')
    clic(Z + ' .ws-bar [data-b]', 'Ajouter un groupe'); champ('n', 'Pilote'); valide()
    arbre('Tous les ordinateurs'); ouvre('cli-w11'); champ('g_g1', True); valide()
    arbre('Mises à jour'); menu(Z + ' tr[data-i=w1112]', 'Approuver'); champ('g_g1', 'Install'); valide()
    ok('lab 1 : groupe et approbation', fait() == 'xxxx..' and 'chercher de nouveau' in avis(), [fait(), avis()])
    vue('cli'); clic('#wsCli [data-m=ch]'); clic('#wsCli [data-m=ins]'); clic('#wsCli [data-m=red]')
    ok('lab 1 : le pilote est à jour', fait() == 'xxxxx.', [fait(), avis()])
    vue('maj'); clic(Z + ' [role=tab]', 'Approuvées'); menu(Z + ' tr[data-i=w1112]', 'Approuver'); champ('g_all', 'Install'); valide()
    ok('lab 1 : le poste mal rangé est signalé', 'PC-ACCUEIL ne reçoit pas la GPO' in avis(), avis())
    photo('lab-wsus-fin')
    J("(()=>{const v=Object.values(A.o),c=v.find(o=>o.n==='PC-ACCUEIL');c.p=v.find(o=>o.n==='Postes').i;return 1})()")
    heure('Passer la nuit')
    ok('lab 1 réussi', fait() == 'xxxxxx' and txt('#wsProg') == 'Lab réussi', [fait(), avis()])

    lab('wshyperv')
    ok('lab 2 : trois fenêtres', onglets() == 3, onglets())
    p.js("document.querySelector('#wsSol').click();1")
    ok('lab 2 : la solution montre le geste dans la machine', 'Dans la machine virtuelle' in txt('#wsTasks') and 'installe Debian' in txt('#wsTasks'), txt('#wsTasks')[:900])
    p.js("document.querySelector('#wsSol').click();1")
    vue('hyp')
    clic(Z + ' [data-a=ins]'); clic(Z + ' [data-a=red]')
    clic(Z + ' .ws-bar [data-b]', 'Commutateur virtuel'); champ('n', 'LAN'); valide()
    clic(Z + ' .ws-bar [data-b]', 'Nouvel ordinateur'); champ('n', 'SRV-WEB'); coche('g', 2); champ('m', '2048'); champ('sw', J("A.hv.sw[0].i")); champ('d', 'E:\\VM\\SRV-WEB.vhdx'); champ('t', '20'); champ('iso', 'E:\\ISO\\debian-12-amd64-netinst.iso'); valide()
    clic(Z + ' .ws-bar [data-b]', 'Démarrer')
    ok('lab 2 : machine créée, Debian refusé', fait() == 'xxx...' and 'ne reconnaît que Windows' in avis(), [fait(), avis()])
    photo('lab-hyperv')
    menuA('SRV-WEB', 'Éteindre'); b('Oui'); clic(Z + ' .ws-bar [data-b]', 'Paramètres'); champ('tpl', 'MicrosoftUEFICertificateAuthority'); valide(); clic(Z + ' .ws-bar [data-b]', 'Démarrer')
    p.js("document.querySelector('#wsHyp [data-f=inst] [name=d][value=\"0\"]').click();1")
    for n, x in (('n', 'srv-web'), ('ip', '192.168.10.30'), ('gw', '192.168.10.254')):
        remplit('[data-f=inst] [name=%s]' % n, x)
    clic(Z + ' [data-f=inst] .btn')
    ok('lab 2 : installée et joignable', fait() == 'xxxxx.', [fait(), avis()])

    lab('wspoint')
    vue('hyp'); arbre('SRV-STOCK')
    ok('lab 3 : le logiciel fonctionne au départ', fait() == '......' and 'fonctionne' in liste(), [fait(), liste()])
    clic(Z + ' .ws-bar [data-b]', 'Point de contrôle'); champ('n', 'Avant'); valide()
    clic(Z + ' [role=tab]', 'Écran'); clic(Z + ' [data-v=maj]')
    ok('lab 3 : la mise à jour casse le logiciel', fait() == 'xx....' and 'ne démarre plus' in liste(), [fait(), liste()])
    photo('lab-point-panne')
    clic(Z + ' [role=tab]', 'Points'); clic(Z + ' .ws-pc', 'Avant'); clic(Z + ' [data-pa=ap]'); b('Créer un point de contrôle et appliquer')
    ok('lab 3 : panne gardée, machine revenue mais éteinte', fait() == 'xxx...' and 'éteinte' in avis(), [fait(), avis()])
    clic(Z + ' .ws-bar [data-b]', 'Démarrer')
    menuA('SRV-STOCK', 'Exporter'); champ('d', 'C:\\Export'); valide()
    ok('lab 3 : copie sur l\'autre disque', fait() == 'xxxxx.', [fait(), avis(), dlg()])
    for _ in (0, 1):
        clic(Z + ' [role=tab]', 'Points'); clic(Z + ' .ws-pc'); clic(Z + ' [data-pa=su]'); b('Oui')
    ok('lab 3 réussi', fait() == 'xxxxxx' and txt('#wsProg') == 'Lab réussi', [fait(), avis(), liste()])
    photo('lab-point-fin')
    p.js("document.querySelector('#wsVar').click();1")
    time.sleep(.15)
    ok('variante : autres valeurs, sans indice', 'SRV-PAIE' in txt('#wsBrief') and vu('#wsTasks .hb') is False, txt('#wsBrief')[:300])
    ok('aucune erreur de script', p.js("window.__wsbug?String(window.__wsbug.stack):''") == '', p.js("window.__wsbug?String(window.__wsbug.stack):''"))
finally:
    cdp.ferme()
print('%d ÉCHEC(S)' % mal if mal else 'TOUT EST BON')
sys.exit(1 if mal else 0)
