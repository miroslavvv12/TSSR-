"""Stratégies de groupe à la souris : gestion, éditeur, effets sur le poste, labs.
Après chaque geste qui a une commande équivalente, elle est rejouée sur une copie de l'état d'avant : le résultat doit être le même.

    python outils/tests/gpo_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
Z = '#wsGpo'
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
    Z = {'gpo': '#wsGpo', 'cli': '#wsCli', 'gui': '#wsGui'}[k]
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


ETAT = """(B=>{const g=B.gp,net=(k,v)=>['cr','mo','vu','vc','t','gp0'].includes(k)?undefined:v,cli=B.net&&B.net.cli||{};return JSON.stringify([Object.values(g.o).map(x=>Object.assign({},x,{f:x.f.slice().sort((a,b)=>String(a.q)<String(b.q)?-1:1)})).sort((a,b)=>a.n<b.n?-1:1),Object.values(B.o).filter(o=>o.gl||o.gb).map(o=>[o.i,(o.gl||[]).filter(l=>g.o[l.g]),o.gb||0]),g.pw],net)})"""


def pareil(nom, qui='srv'):
    """la commande affichée donne le même état que le geste"""
    c = p.js("(e=>e?e.textContent:'')(document.querySelector('%s .ws-eq code'))" % Z)
    r = p.js("""(()=>{const E=%s,B=JSON.parse(window.__av),e=[],s=new WsSh.Shell(()=>B,{vite:1,out:(t,c)=>{if(c==='er')e.push(t)},clear(){},gui(){},bug:x=>e.push('PANNE '+x.stack)});s.cwd='C:\\\\';s.joue(%s);
      const a=E(WinSrv._t.A),b=E(B);let i=0;while(i<a.length&&a[i]===b[i])i++;return e.concat(a===b?[]:['souris '+a.slice(Math.max(0,i-60),i+120)+' // commande '+b.slice(Math.max(0,i-60),i+120)]).slice(0,3).join('\\n')})()""" % (ETAT, j(c)))
    ok(nom + ' : la commande affichée fait la même chose', bool(c) and r == '', c + '\n' + r)
    return c


dit = lambda: txt(Z + ' .ws-eq')
liste = lambda: txt(Z + ' .ws-list')


def session(sam, mdp='Bienvenue2026!'):
    vue('cli')
    if vu('#clOut'):
        p.js("document.querySelector('#clOut').click();1")
    if vu('#clLu'):
        p.js("document.querySelector('#clLu').click();1")
    p.js("(f=>{f.u.value=%s;f.p.value=%s;f.querySelector('.btn.primary').click()})(document.querySelector('#wsCli form'));1" % (j(sam), j(mdp)))


p = cdp.Page(new=True)
try:
    if THEME:
        p.theme(THEME)
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();Mod.charge(['winsrv']).then(()=>1)")
    p.js("go('winsrv');document.querySelector('#wsList .sc[data-id=libre]').click();1")
    time.sleep(.2)
    p.js("(()=>{const A=WinSrv._t.A;WsFs.dossier(A,'C:\\\\P\\\\Compta');WsDr.partage.cree(A,{n:'Compta',c:'C:\\\\P\\\\Compta',a:[{q:'tlm',t:'A',r:'F'}]});})()")

    # ---- 1. créer, lier, ordre, appliqué, héritage
    vue('gpo')
    ok('l’arbre montre le domaine, ses OU et ses GPO', all(x in txt(Z + ' .ws-tree') for x in ('tssr.lan', 'Default Domain Policy', 'Compta', 'Objets de stratégie de groupe')), txt(Z + ' .ws-tree'))
    photo('gpo-depart')
    avant()
    menuA('Compta', 'Créer un objet GPO')
    champ('n', 'U_Compta_Essai')
    ok('créer et lier', valide() == '' and 'U_Compta_Essai' in txt(Z + ' .ws-tree'), dlg())
    pareil('créer et lier')
    clic('#wsTete button', 'Annuler')
    ok('Annuler retire la GPO et son lien', 'U_Compta_Essai' not in txt(Z + ' .ws-tree'), txt(Z + ' .ws-tree'))
    clic('#wsTete button', 'Rétablir')
    ok('Rétablir les remet', 'U_Compta_Essai' in txt(Z + ' .ws-tree'), txt(Z + ' .ws-tree'))
    menuA('Compta', 'Créer un objet GPO')
    champ('n', 'u_compta_essai')
    ok('nom déjà pris : refusé', 'existe déjà' in valide(), dlg())
    b('OK')
    champ('n', 'U_Compta_Deux')
    ok('deuxième GPO liée', valide() == '' and 'U_Compta_Deux' in liste(), liste())
    avant()
    clic(Z + ' .ws-list tr[data-i]', '2')
    clic(Z + ' .ws-tb', 'Monter')
    ok('monter : ordre 1', liste().index('U_Compta_Deux') < liste().index('U_Compta_Essai'), liste())
    pareil('ordre des liens')
    avant()
    menuA('U_Compta_Essai', 'Lien activé')
    ok('lien désactivé', 'lien désactivé' in txt(Z + ' .ws-tree'))
    pareil('désactiver le lien')
    menuA('U_Compta_Essai', 'Lien activé')
    avant()
    menuA('Default Domain Policy', 'Appliqué')
    ok('appliqué', 'Default Domain Policy (appliqué)' in txt(Z + ' .ws-tree'))
    pareil('appliqué')
    menuA('Default Domain Policy', 'Appliqué')
    avant()
    menuA('Compta', "Bloquer l'héritage")
    pareil('bloquer l’héritage')
    arbre('Compta')
    clic(Z + ' .ws-list [data-t]', 'Héritage')
    ok('héritage bloqué : la GPO du domaine n’arrive plus', 'Default Domain Policy' not in liste() and 'U_Compta_Deux' in liste(), liste())
    photo('gpo-heritage')
    menuA('Compta', "Bloquer l'héritage")
    ok('blocage retiré : elle revient, en dernière priorité', '3' in liste() and 'Default Domain Policy' in liste(), liste())
    clic(Z + ' .ws-list [data-t]', 'Objets')
    avant()
    menuA('U_Compta_Deux', 'Supprimer le lien')
    ok('supprimer le lien : confirmation', "n'est pas supprimé" in dlg(), dlg())
    b('Oui')
    pareil('supprimer le lien')
    arbre('Objets de stratégie')
    ok('la GPO reste dans les objets', 'U_Compta_Deux' in liste(), liste())
    avant()
    p.js("document.querySelector('%s .ws-list').focus();1" % Z)
    menuA('Objets de', 'Nouveau')
    champ('n', 'Essai trois')
    ok('nouvelle GPO sans lien', valide() == '' and 'Essai trois' in liste(), liste())
    pareil('nouvelle GPO')
    deplie('Objets de')
    avant()
    menuA('Essai trois', 'Renommer')
    champ('n', 'U_Trois')
    valide()
    pareil('renommer')
    avant()
    menuA('U_Trois', 'Supprimer')
    b('Oui')
    ok('supprimer la GPO', 'U_Trois' not in txt(Z + ' .ws-body'), dlg())
    pareil('supprimer la GPO')
    menuA('Domain Controllers', 'Mise à jour')
    ok('mise à jour d’une OU : ses ordinateurs', 'Invoke-GPUpdate -Computer SRV-DC1' in dit(), dit())

    # ---- 2. onglets d'une GPO : filtrage, état, délégation
    arbre('U_Compta_Essai')
    ok('étendue : lien et filtrage', 'tssr.lan/Compta' in liste() and 'Utilisateurs authentifiés' in liste(), liste())
    photo('gpo-etendue')
    clic(Z + ' .ws-list [data-q]', 'AUTORITE')
    avant()
    clic(Z + ' [data-x=fmoins]')
    ok('retirer du filtrage', 'Personne' in liste(), liste())
    pareil('retirer du filtrage')
    avant()
    clic(Z + ' [data-x=fplus]')
    champ('q', str(p.js("WsAD.bySam(WinSrv._t.A,'GG_Compta').i")))
    ok('ajouter au filtrage', valide() == '' and 'GG_Compta' in liste(), dlg())
    pareil('ajouter au filtrage')
    clic(Z + ' .ws-list [data-t]', 'Délégation')
    ok('délégation : Utilisateurs authentifiés n’y est plus', 'authentifiés' not in liste(), liste())
    avant()
    clic(Z + ' [data-x=dplus]')
    champ('q', 'ua')
    valide()
    champ('n', 'GpoRead')
    ok('délégation : lecture seule', valide() == '' and 'Lecture' in liste(), dlg())
    pareil('délégation')
    photo('gpo-delegation')
    clic(Z + ' .ws-list [data-t]', 'Détails')
    avant()
    p.js("(e=>{e.value='1';e.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('%s [name=etat]'));1" % Z)
    ok('état de la GPO', p.js("WsGpo.nomme(WinSrv._t.A,'U_Compta_Essai').st") == 1)
    pareil('état de la GPO')
    p.js("(e=>{e.value='0';e.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('%s [name=etat]'));1" % Z)

    # ---- 3. éditeur : paramètres, règles de comptes, lecteurs
    menuA('U_Compta_Essai', 'Modifier')
    ok('l’éditeur s’ouvre', 'Éditeur de gestion' in txt(Z + ' .ws-ttl') and 'Configuration ordinateur' in txt(Z + ' .ws-tree'), txt(Z))
    p.js("document.querySelector('%s [data-n=\"cu/s/Modèles d\\'administration\"] .ws-nn').click();1" % Z)
    ouvre('Panneau de configuration')
    avant()
    ouvre('Interdire')
    coche('e', '1')
    ok('activer un paramètre', valide() == '' and 'Activé' in liste(), liste())
    pareil('activer un paramètre')
    ouvre('Personnalisation')
    ouvre('délai')
    ok('options grisées tant que rien n’est activé', p.js("document.querySelector('%s [data-opt]').disabled" % Z) is True)
    coche('e', '1')
    champ('ScreenSaveTimeOut', 'dix')
    ok('valeur refusée', 'pas valide' in valide(), dlg())
    b('OK')
    champ('ScreenSaveTimeOut', '600')
    avant()
    ok('valeur acceptée', valide() == '', dlg())
    pareil('paramètre avec une valeur')
    photo('gpo-editeur')
    avant()
    ouvre('délai')
    coche('e', '0')
    valide()
    pareil('désactiver un paramètre')
    avant()
    ouvre('délai')
    coche('e', '')
    valide()
    pareil('non configuré')
    p.js("document.querySelector('%s [data-n=\"cu/p\"] .ws-nn').click();1" % Z)
    ouvre('Paramètres Windows')
    ouvre('Mappages')
    clic(Z + ' .ws-tb', 'Nouveau lecteur')
    champ('u', 'C:\\\\Compta')
    ok('chemin local refusé', 'chemin réseau' in valide(), dlg())
    b('OK')
    champ('u', r'\\srv-dc1\Compta')
    champ('lab', 'Commun Compta')
    onglet('Commun')
    coche('ret', True)
    clic(Z + ' [data-x=cib]')
    champ('q', str(p.js("WsAD.bySam(WinSrv._t.A,'GG_Compta').i")))
    ok('ciblage choisi', 'GG_Compta' in valide(), dlg())
    photo('gpo-lecteur')
    ok('lecteur créé', valide() == '' and 'P:' in liste() and 'Remplacer' in liste(), liste())
    ok('pas de commande équivalente : dit', 'Aucune commande' in dit(), dit())
    clic(Z + ' .ws-tb', "Fermer l'éditeur")
    clic(Z + ' .ws-list [data-t]', 'Paramètres')
    ok('onglet Paramètres', 'Interdire' in liste() and 'Compta' in liste(), liste())
    photo('gpo-parametres')

    # ---- 4. ce que voit la personne
    session('pgirard')
    ok('session ouverte, essais proposés', 'Essayer sur ce poste' in txt(Z), txt(Z))
    clic(Z + ' [data-g=pc]')
    ok('Panneau de configuration bloqué', 'restrictions sur cet ordinateur' in dlg(), dlg())
    photo('gpo-poste-bloque')
    b('OK')
    clic(Z + ' [data-g=cmd]')
    ok('invite de commandes libre', "aucune stratégie" in dlg(), dlg())
    b('OK')
    clic(Z + ' [data-cv]', 'Explorateur')
    ok('le lecteur P: est là, avec son nom', 'Commun Compta' in txt(Z) and '(P:)' in txt(Z), p.js("JSON.stringify(Object.values(WsNet.net(WinSrv._t.A).cli.gp.u).map(x=>[x.l,x.er,x.sig]))"))
    photo('gpo-poste-lecteur')
    session('jbernard')
    clic(Z + ' [data-cv]', 'Session')
    clic(Z + ' [data-g=pc]')
    ok('une autre OU n’est pas concernée', "aucune stratégie" in dlg(), dlg())
    b('OK')

    # ---- 5. message avant l'ouverture de session, règles de mots de passe
    p.js("(()=>{const A=WinSrv._t.A,g=WsGpo.nomme(A,'Default Domain Policy');WsGpo.op.regle(A,g,'titre',1,{LegalNoticeCaption:'Avertissement <b>'});WsGpo.op.regle(A,g,'texte',1,{LegalNoticeText:'Usage professionnel'})})()")
    vue('cli')
    p.js("document.querySelector('#clReb').click();1")
    ok('après redémarrage : le message passe avant la session', 'Usage professionnel' in txt(Z) and '<b>' in txt(Z) and vu('#clLu') is True, txt(Z))
    photo('gpo-message')
    session('pgirard')
    ok('puis la session s’ouvre', vu('#clOut') is True, txt(Z))
    vue('gpo')
    menuA('Default Domain Policy', 'Modifier')
    p.js("document.querySelector('%s [data-n=\"cc/s/Paramètres Windows\"] .ws-nn').click();1" % Z)
    for x in ('Paramètres de sécurité', 'Stratégies de comptes', 'Stratégie de mot de passe', 'Longueur'):
        ouvre(x)
    champ('v', '12')
    ok('longueur minimale réglée', valide() == '' and '12 caractères' in liste(), liste())
    ok('pas encore en vigueur', p.js("WinSrv._t.A.gp.pw.len") == 7)
    clic(Z + ' .ws-tb', "Fermer l'éditeur")
    menuA('Domain Controllers', 'Mise à jour')
    ok('en vigueur après la mise à jour du serveur', p.js("WinSrv._t.A.gp.pw.len") == 12)
    ok('rien ne dépasse', p.js("document.documentElement.scrollWidth<=innerWidth") is True)
    # ---- 6. les trois labs
    fait = lambda: p.js("[...document.querySelectorAll('#wsTasks li')].map(l=>l.classList.contains('ok')?'x':'-').join('')")
    avis = lambda: ' / '.join(p.js("[...document.querySelectorAll('#wsTasks .ws-dv')].map(e=>e.textContent).filter(Boolean)"))

    def lab(i):
        p.js("document.querySelector('#wsBack')&&document.querySelector('#wsBack').click();WinSrv.open(%s);1" % j(i))
        time.sleep(.15)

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

    def largeur():
        return p.js("""(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');for(const s of ['#wsTabs','#wsOng'])for(const e of document.querySelectorAll(s+' button')){if(!e.offsetParent)continue;const r=e.getBoundingClientRect(),c=e.closest(s).getBoundingClientRect();if(r.right>c.right+1||e.scrollWidth>e.clientWidth+1)o.push(s+' '+e.textContent)}
          for(const e of document.querySelectorAll('#wsBrief pre, #wsNotion pre'))if(e.offsetParent&&e.scrollWidth>e.clientWidth+1)o.push('schéma');return o.join(' / ')})()""")

    X = lambda s: s.replace('/', '\\')
    lab('wsgpo')
    ok('lab 1 : s’ouvre sur les stratégies, rien de fait', vu('#wsGpo') is True and fait() == '------' and avis() == '', [fait(), avis()])
    ok('lab 1 : rien ne dépasse', largeur() == '', largeur())
    photo('lab-gpo')
    vue('gpo')
    menuA('Compta', 'Créer un objet GPO')
    champ('n', 'U_Compta_Lecteur')
    valide()
    ok('lab 1 : créer et lier', fait() == 'x-----', [fait(), avis()])
    menuA('U_Compta_Lecteur', 'Modifier')
    p.js("document.querySelector('%s [data-n=\"cu/p\"] .ws-nn').click();1" % Z)
    ouvre('Paramètres Windows')
    ouvre('Mappages')
    clic(Z + ' .ws-tb', 'Nouveau lecteur')
    champ('u', X('//srv-dc1/Factures'))
    valide()
    ok('lab 1 : retour sur l’onglet Commun', fait() == 'x-----' and 'restera chez une personne' in avis(), [fait(), avis()])
    ouvre('P:')
    onglet('Commun')
    coche('ret', True)
    valide()
    ok('lab 1 : lecteur réglé', fait() == 'xx----', [fait(), avis(), dlg()])
    clic(Z + ' .ws-tb', "Fermer l'éditeur")
    session('pgirard')
    ok('lab 1 : lecteur reçu', fait() == 'xxx---', [fait(), avis()])
    clic(Z + ' [data-cv]', 'Explorateur')
    photo('lab-gpo-lecteur')
    session('jbernard')
    ok('lab 1 : l’autre service ne le reçoit pas', fait() == 'xxxx--', [fait(), avis()])
    vue('gpo')
    menuA('Compta', 'Créer un objet GPO')
    champ('n', 'U_Compta_Restrictions')
    valide()
    menuA('U_Compta_Restrictions', 'Modifier')
    p.js("document.querySelector('%s [data-n=\"cu/s\"] .ws-nn').click();1" % Z)
    ouvre('Modèles')
    ouvre('Panneau de configuration')
    ouvre('Interdire')
    coche('e', '1')
    valide()
    ouvre('Personnalisation')
    ouvre('délai')
    coche('e', '1')
    champ('ScreenSaveTimeOut', '10')
    valide()
    ok('lab 1 : minutes et secondes', 'unité est la seconde' in avis(), avis())
    ouvre('délai')
    champ('ScreenSaveTimeOut', '600')
    valide()
    ouvre('mot de passe')
    coche('e', '1')
    valide()
    ok('lab 1 : règles posées', fait() == 'xxxxx-', [fait(), avis()])
    session('pgirard')
    ok('lab 1 réussi à la souris', fait() == 'xxxxxx' and txt('#wsProg') == 'Lab réussi', [fait(), avis()])
    photo('lab-gpo-fin')

    lab('wsfiltre')
    ok('lab 2 : rien de fait', fait() == '------' and avis() == '', [fait(), avis()])
    ok('lab 2 : rien ne dépasse', largeur() == '', largeur())
    photo('lab-filtre')
    console('srv', 'New-ADOrganizationalUnit Postes; Get-ADComputer CLI-W11 | Move-ADObject -TargetPath "OU=Postes,DC=tssr,DC=lan"')
    vue('gpo')
    menuA('Postes', 'Créer un objet GPO')
    champ('n', 'C_Securite_Postes')
    valide()
    menuA('C_Securite_Postes', 'Modifier')
    p.js("document.querySelector('%s [data-n=\"cc/s\"] .ws-nn').click();1" % Z)
    for x in ('Paramètres Windows', 'Paramètres de sécurité', 'Stratégies locales', 'Options de sécurité'):
        ouvre(x)
    for x, k, w in (('titre du message', 'LegalNoticeCaption', 'Avertissement'), ('contenu du message', 'LegalNoticeText', 'Réservé au personnel de TSSR.')):
        ouvre(x)
        coche('def', True)
        champ(k, w)
        valide()
    photo('lab-filtre-securite')
    p.js("document.querySelector('%s [data-n=\"cc/s\"] .ws-nn').click();1" % Z)
    for x in ('Modèles', 'Système', 'Accès au stockage', 'Toutes les classes'):
        ouvre(x)
    coche('e', '1')
    valide()
    clic(Z + ' .ws-tb', "Fermer l'éditeur")
    ok('lab 2 : GPO des postes', fait() == 'xx----', [fait(), avis(), dlg()])
    menuA('Postes', 'Mise à jour')
    ok('lab 2 : mise à jour depuis le serveur', fait() == 'xxx---', [fait(), avis(), dlg()])
    console('srv', 'New-GPO U_Stagiaires_Restrictions | New-GPLink -Target "DC=tssr,DC=lan"')
    vue('gpo')
    p.js("(A=>{const g=WsGpo.nomme(A,'U_Stagiaires_Restrictions');WsGpo.op.regle(A,g,'cmd',1);WsGpo.op.regle(A,g,'reged',1)})(WinSrv._t.A)")
    menuA('U_Stagiaires', 'Actualiser')
    clic(Z + ' [data-x=fplus]')
    champ('q', str(p.js("WsAD.bySam(WinSrv._t.A,'GG_Stagiaires').i")))
    valide()
    clic(Z + ' .ws-list [data-q]', 'AUTORITE')
    clic(Z + ' [data-x=fmoins]')
    ok('lab 2 : le piège de la lecture est expliqué', 'ne peut lire' in avis(), avis())
    clic(Z + ' .ws-list [data-t]', 'Délégation')
    clic(Z + ' [data-x=dplus]')
    champ('q', 'ua')
    valide()
    valide()
    ok('lab 2 : filtrage juste', fait() == 'xxxx--', [fait(), avis(), dlg()])
    session('tleroy')
    s = console('ses', 'gpresult /r')
    session('jbernard')
    ok('lab 2 réussi', fait() == 'xxxxxx' and txt('#wsProg') == 'Lab réussi', [fait(), avis()])
    photo('lab-filtre-fin')

    lab('wsgpopanne')
    ok('lab 3 : rien de fait, aucun reproche', fait() == '-----' and avis() == '', [fait(), avis()])
    ok('lab 3 : rien ne dépasse', largeur() == '', largeur())
    photo('lab-pannes')
    vue('gpo')
    menuA('U_RH_Lecteur', 'Lien activé')
    session('nroux')
    vue('gpo')
    arbre('U_Informatique_Lecteur')
    clic(Z + ' .ws-list [data-t]', 'Détails')
    p.js("(e=>{e.value='0';e.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('%s [name=etat]'));1" % Z)
    session('hlefevre')
    vue('gpo')
    arbre('Compta')
    clic(Z + ' .ws-list tr[data-i]', '2')
    clic(Z + ' .ws-tb', 'Monter')
    session('pgirard')
    ok('lab 3 : trois pannes réparées', fait() == 'xxx--', [fait(), avis()])
    vue('gpo')
    menuA('Commercial', "Bloquer l'héritage")
    ok('lab 3 : débloquer est refusé, avec la raison', 'ne le voulait pas' in avis(), avis())
    menuA('Commercial', "Bloquer l'héritage")
    menuA('U_Societe_Registre', 'Appliqué')
    session('jbernard')
    vue('gpo')
    menuA('tssr.lan', 'Lier un objet')
    p.js("(s=>{s.value=[...s.options].find(o=>o.text==='C_MotsDePasse').value})(document.querySelector('%s .ws-dlg select'));1" % Z)
    valide()
    ok('lab 3 : liée en dernier, le retour parle de l’ordre', 'passe avant elle' in avis(), [fait(), avis()])
    clic(Z + ' .ws-list tr[data-i]', '4')
    for _ in range(3):
        clic(Z + ' .ws-tb', 'Monter')
    photo('lab-pannes-ordre')
    menuA('Domain Controllers', 'Mise à jour')
    ok('lab 3 réussi', fait() == 'xxxxx' and txt('#wsProg') == 'Lab réussi', [fait(), avis()])
    p.js("document.querySelector('#wsVar').click();1")
    time.sleep(.15)
    ok('variante : autres valeurs, sans indice', 'Factures' in txt('#wsBrief') + str(p.js("JSON.stringify(WinSrv._t.A.gp.o)")) and vu('#wsTasks .hb') is False, txt('#wsBrief')[:300])
    ok('aucune erreur de script', p.js("window.__wsbug?String(window.__wsbug.stack):''") == '', p.js("window.__wsbug?String(window.__wsbug.stack):''"))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
