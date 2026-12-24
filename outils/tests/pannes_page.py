"""Pannes à la souris : fenêtre Services, date de fin d'un compte, et les trois labs de panne.
Après chaque geste qui a une commande équivalente, elle est rejouée sur une copie de l'état d'avant : le résultat doit être le même.

    python outils/tests/pannes_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
Z = '#wsSvc'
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
    Z = {'gpo': '#wsGpo', 'cli': '#wsCli', 'gui': '#wsGui', 'evt': '#wsEvt', 'tac': '#wsTac', 'sav': '#wsSav', 'fic': '#wsFic', 'svc': '#wsSvc', 'dns': '#wsDns', 'dhcp': '#wsDhcp'}[k]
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


ETAT = """(B=>{const m=B.m['SRV-DC1'];return JSON.stringify([m.svc,Object.values(B.o).map(x=>[x.i,x.en,x.exp,x.lock,x.bad,x.sam,x.upn]),(m.ev||[]).map(e=>[e[0],e[3]]),B.net.dns.fwd,B.net.dns.z.map(z=>z.r.map(r=>[r.h,r.t,r.d]).sort()),B.net.dhcp.sc.map(e=>[e.a,e.z,e.on,e.opt]),B.net.dhcp.aut])})"""


def pareil(nom, qui='srv'):
    """la commande affichée donne le même état que le geste"""
    c = p.js("(e=>e?e.textContent:'')(document.querySelector('%s .ws-eq code'))" % Z)
    c0 = c.replace('********', 'Tssr2026!')
    r = p.js("""(()=>{const E=%s,B=JSON.parse(window.__av),e=[],s=new WsSh.Shell((WsAD.cale(B),()=>B),{vite:1,out:(t,c)=>{if(c==='er')e.push(t)},clear(){},gui(){},bug:x=>e.push('PANNE '+x.stack)});s.cwd='C:\\\\';s.joue(%s);WsAD.cale(WinSrv._t.A);
      const a=E(WinSrv._t.A),b=E(B);let i=0;while(i<a.length&&a[i]===b[i])i++;return e.concat(a===b?[]:['souris '+a.slice(Math.max(0,i-60),i+120)+' // commande '+b.slice(Math.max(0,i-60),i+120)]).slice(0,3).join('\\n')})()""" % (ETAT, j(c0)))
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

    J = lambda c: p.js('(()=>{const A=WinSrv._t.A;return %s})()' % c)
    svc = lambda k: J("(s=>(s.r?'marche ':'arrêt ')+s.m)(WsEx.services.lu(A,%s))" % j(k))
    ligne = lambda t: p.js("(e=>e?e.innerText:'')([...document.querySelectorAll('%s .ws-list tr[data-i]')].find(e=>e.textContent.includes(%s)))" % (Z, j(t)))

    def droit(t, geste):
        """clic droit sur la ligne qui contient t"""
        p.js("[...document.querySelectorAll('%s tr[data-i]')].find(e=>e.textContent.includes(%s)).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:300,clientY:300}));1" % (Z, j(t)))
        r = p.js("(b=>b?(b.click(),''):'absent : '+[...document.querySelectorAll('.ws-menu button')].map(x=>x.textContent).join(' | '))([...document.querySelectorAll('.ws-menu button')].find(b=>b.textContent.trim()===%s))" % j(geste))
        if r:
            ok('menu %s > %s' % (t, geste), False, r)

    # ---- 1. la fenêtre Services, dans le bac à sable
    J("WsNet.dhcp.role(A,1,1)&&0")
    vue('svc')
    ok('la fenêtre Services liste les services, avec leur description', 'Serveur DNS' in liste() and 'Automatique' in liste() and 'Serveur DHCP' in liste(), liste())
    photo('services')
    clic(Z + ' .ws-bar [data-b]', 'Démarrer')
    ok('sans choix : on dit quoi faire', 'Choisis' in dlg(), dlg()); b('OK')
    avant(); droit('Serveur DNS', 'Arrêter'); pareil('arrêter')
    ok('l\'état change dans la liste', svc('DNS') == 'arrêt Automatic' and 'En cours' not in ligne('Serveur DNS'), [svc('DNS'), ligne('Serveur DNS')])
    vue('dns')
    ok('la fenêtre DNS le dit', 'est arrêté' in txt(Z), txt(Z)[:300])
    avant(); clic(Z + ' [data-a=avis]'); pareil('démarrer depuis la fenêtre DNS')
    ok('le DNS est reparti', svc('DNS') == 'marche Automatic', svc('DNS'))
    vue('svc')
    ouvre('Serveur DHCP'); champ('m', 'Manual'); avant(); valide(); pareil('type Manuel')
    avant(); droit('Serveur DHCP', 'Redémarrer'); pareil('redémarrer')
    p.js("[...document.querySelectorAll('%s .ws-list tr[data-i]')].find(e=>e.textContent.includes('Serveur DHCP')).click();1" % Z)
    avant(); clic(Z + ' .ws-bar [data-b]', 'Arrêter'); pareil('arrêter par la barre')
    ok('manuel, arrêté', svc('DHCPServer') == 'arrêt Manual', svc('DHCPServer'))
    vue('dhcp')
    avant(); clic(Z + ' [data-a=avis]'); pareil('démarrer depuis la fenêtre DHCP')
    ok('le bandeau ne change pas le type de démarrage', svc('DHCPServer') == 'marche Manual', svc('DHCPServer'))
    vue('svc')
    ouvre("Spouleur d"); photo('service-proprietes'); champ('m', 'Disabled'); champ('r', '0'); avant(); valide(); pareil('désactiver et arrêter')
    ok('désactivé et arrêté', svc('Spooler') == 'arrêt Disabled', svc('Spooler'))
    droit("Spouleur d", 'Démarrer')
    ok('un service désactivé ne démarre pas, et on dit pourquoi', 'Désactivé' in dlg() and svc('Spooler') == 'arrêt Disabled', dlg())
    photo('service-refus'); b('OK')
    ouvre("Spouleur d"); champ('r', '1')
    ok('même refus dans les propriétés', bool(valide()) and svc('Spooler') == 'arrêt Disabled', dlg())
    b('OK'); champ('m', 'Automatic'); avant(); valide(); pareil('remettre en automatique et démarrer')
    ok('annuler rend l\'état d\'avant', (p.js("document.querySelector('#wsTete [data-r=a]').click();1"), svc('Spooler'))[1] == 'arrêt Disabled', svc('Spooler'))
    ok('douze onglets sans débordement', p.js("(e=>e.scrollWidth<=e.clientWidth+1)(document.querySelector('#wsTabs'))"), p.js("(e=>e.scrollWidth+' / '+e.clientWidth)(document.querySelector('#wsTabs'))"))

    # ---- 2. la date de fin d'un compte : le dernier jour dans la fenêtre, le lendemain dans l'annuaire
    def compte(sam):
        """ouvre les propriétés d'un compte, page Compte"""
        vue('gui')
        L = p.js("(o=>{const L=[];for(let x=o;x;x=WinSrv._t.A.o[x.p])L.unshift(x.i);return L})(WsAD.all(WinSrv._t.A).find(o=>o.sam===%s))" % j(sam))
        for i in L[:-1]:   # de la racine au dossier du compte
            p.js("document.querySelector('#wsGui .ws-n[data-i=\"%d\"] .ws-nn').click();1" % i)
        p.js("document.querySelector('#wsGui tr[data-i=\"%d\"]').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));1" % L[-1])
        if '$' not in sam:
            onglet('Compte')
    compte('pgirard')
    champ('exp', '2027-06-30'); photo('compte-expire'); avant(); valide()
    c = pareil('date de fin')
    ok('30 juin choisi : expire le 1er juillet à 0 h', '01/07/2027' in c and J("new Date(WsAD.bySam(A,'pgirard','user').exp).toLocaleString('sv')") == '2027-07-01 00:00:00', c)
    compte('pgirard')
    ok('la fenêtre rouverte montre le 30 juin', p.js("document.querySelector('#wsGui .ws-dlg [name=exp]').value") == '2027-06-30', p.js("document.querySelector('#wsGui .ws-dlg [name=exp]').value"))
    b('Annuler')

    # ---- 3. les labs, à la souris
    def lab(i):
        p.js("document.querySelector('#wsBack').click();1")
        p.js("document.querySelector('#wsList .sc[data-id=%s]').click();1" % i)
        time.sleep(.2)

    def ferme():
        p.js("(b=>b&&b.click())(document.querySelector('#clOut'));1")

    fait = lambda: p.js("[...document.querySelectorAll('#wsTasks li')].map(l=>l.classList.contains('ok')?'x':'.').join('')")
    avis = lambda: p.js("[...document.querySelectorAll('#wsTasks .ws-dv')].map(x=>x.textContent).filter(Boolean).join(' / ')")

    def adresse():
        clic('#wsCli button', 'Désactiver puis activer')

    lab('wsmatin')
    ok('lab 1 : quatre fenêtres, le poste d\'abord', p.js("[...document.querySelectorAll('#wsTabs [data-v]')].map(x=>x.dataset.v).join()") == 'cli,dhcp,dns,svc', txt('#wsTabs'))
    photo('lab-matin')
    session('pgirard')
    ok('lab 1 : la session est refusée', not vu('#clOut'), txt('#wsCli'))
    session('.\\admin', 'Tssr2026!')
    ok('lab 1 : adresse 169.254', '169.254' in txt('#wsCli'), txt('#wsCli'))
    vue('dhcp'); deplie('srv-dc1'); deplie('IPv4'); menuA('Étendue [192.168.10.0]', 'Activer')
    ok('lab 1 : serveur réparé, poste pas encore', fait() == '.....' and 'pas encore redemandé' in avis(), [fait(), avis()])
    vue('cli'); adresse()
    ok('lab 1 : le poste a une adresse', fait() == 'x....', [fait(), avis()])
    vue('dhcp'); deplie('Étendue [192.168.10.0]'); menuA("Options d'étendue", 'Configurer'); champ('o6', '192.168.10.10'); valide()
    vue('cli'); adresse()
    ok('lab 1 : le bon serveur DNS', fait() == 'xx...', [fait(), avis()])
    vue('dns'); deplie('Zones de recherche directes'); arbre('tssr.lan'); ouvre('intranet'); champ('d', '192.168.10.31'); valide()
    ok('lab 1 : le nom mène au bon serveur', fait() == 'xxx..', [fait(), avis()])
    menuA('SRV-DC1', 'Redirecteurs'); champ('l', '192.168.10.254'); valide()
    ok('lab 1 : les noms d\'Internet', fait() == 'xxxx.', [fait(), avis()])
    vue('cli'); ferme(); session('pgirard')
    ok('lab 1 réussi', fait() == 'xxxxx' and txt('#wsProg') == 'Lab réussi', [fait(), avis(), txt('#wsCli')[:300]])
    photo('lab-matin-fin')

    lab('wssession')
    vue('cli'); session('pgirard')
    ok('lab 2 : relation d\'approbation', 'approbation' in txt('#wsCli') + dlg(), txt('#wsCli') + dlg())
    photo('lab-session')
    compte('CLI-W11$')
    ok('lab 2 : les propriétés du poste s\'ouvrent', 'CLI-W11' in dlg(), dlg()); b('Annuler')
    avant(); droit('CLI-W11', 'Activer le compte'); pareil('activer le compte d\'un ordinateur'); b('OK')
    ok('lab 2 : ticket 1', fait() == 'x....', [fait(), avis()])
    vue('cli'); session('pgirard')
    ok('lab 2 : verrouillé, le message le dit', 'verrouillé' in txt('#wsCli') + dlg(), txt('#wsCli') + dlg())
    compte('pgirard'); champ('un', True); valide()
    ok('lab 2 : déverrouillé, à essayer', 'doit maintenant ouvrir' in avis(), avis())
    vue('cli'); session('pgirard'); ferme()
    ok('lab 2 : ticket 2', fait() == 'xx...', [fait(), avis()])
    session('nroux')
    ok('lab 2 : ancien nom refusé', 'incorrect' in txt('#wsCli') + dlg(), txt('#wsCli') + dlg())
    session('nmercier'); ferme()
    ok('lab 2 : ticket 3, sans rien changer', fait() == 'xxx..', [fait(), avis()])
    compte('tleroy'); champ('exp', '2027-06-30'); valide()
    vue('cli'); session('tleroy'); ferme()
    ok('lab 2 : ticket 4', fait() == 'xxxx.', [fait(), avis()])
    compte('spetit'); onglet('Général')
    c = p.js("document.querySelector('#wsGui .ws-dlg [name=desc]').value")
    ok('lab 2 : la description dit pourquoi, et date le départ de six jours', 'Ne pas réactiver' in c and p.js("(d=>{d.setDate(d.getDate()-6);return d.toLocaleDateString('fr-FR')})(new Date())") in c, c)
    onglet('Compte'); champ('dis', True); valide()
    ok('lab 2 réussi', fait() == 'xxxxx' and txt('#wsProg') == 'Lab réussi', [fait(), avis()])
    photo('lab-session-fin')

    lab('wscoupure')
    vue('evt'); arbre('Système')
    ouvre('6008')
    ok('lab 3 : l\'heure de l\'arrêt est dans le message', '02:14:07' in dlg(), dlg())
    photo('lab-coupure'); b('Fermer')
    J("WsDr.F.ecris(A,'C:\\\\Incident\\\\coupure.txt','Arrêt à 02:14, retour à 02:31','utf8')&&0")
    vue('svc'); photo('lab-coupure-services'); ouvre('Serveur DHCP'); champ('m', 'Automatic'); champ('r', '1'); valide()
    ok('lab 3 : heure et service', fait() == 'xx....', [fait(), avis()])
    vue('tac'); menu(Z + ' tr[data-i]', 'Exécuter')
    ok('lab 3 : la tâche a tourné, mais la prochaine coupure ?', 'manquera encore' in avis(), [fait(), avis(), liste()])
    ouvre('Export du stock'); champ('swa', True); valide()
    ok('lab 3 : la tâche se rattrapera', fait() == 'xxx...', [fait(), avis()])
    vue('sav'); clic(Z + ' .ws-bar [data-b]', 'Récupérer'); champ('i', 'C:\\Partages\\Stocks\\commandes.csv'); coche('e', 'Overwrite'); valide(); b('OK')
    ok('lab 3 : un seul fichier récupéré', fait() == 'xxxx..', [fait(), avis()])
    clic(Z + ' .ws-bar [data-b]', 'Sauvegarde unique'); champ('q', 'C:\\Partages'); champ('c', 'E:'); valide()
    ok('lab 3 : nouvelle sauvegarde', fait() == 'xxxxx.', [fait(), avis()])
    vue('cli'); session('.\\admin', 'Tssr2026!'); adresse(); ferme(); session('ifaure')
    clic('#wsCli [data-cv=exp]')
    p.js("(f=>{f.adr.value=%s;f.requestSubmit()})(document.querySelector('#wsCli .ws-adr'));1" % j('\\\\srv-dc1\\Stocks'))
    ok('lab 3 : ouvrir le dossier ne suffit pas', fait() == 'xxxxx.', [fait(), avis()])
    p.js("[...document.querySelectorAll('#wsCli tr[data-i]')].find(e=>e.textContent.includes('commandes.csv')).dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));1")
    ok('lab 3 réussi', fait() == 'xxxxxx' and txt('#wsProg') == 'Lab réussi', [fait(), avis(), dlg()])
    photo('lab-coupure-fin')
    b('Fermer')
    p.js("document.querySelector('#wsVar').click();1")
    time.sleep(.15)
    ok('variante : autres valeurs, sans indice', 'primes.csv' in txt('#wsBrief') and vu('#wsTasks .hb') is False, txt('#wsBrief')[:300])

    # ---- 4. la mission S7, retirée des anciennes fenêtres : une progression qui s'arrêtait dessus s'ouvre quand même
    p.js("Mod.charge(['droits']).then(()=>1)")
    ok('S7 retirée, les autres sont là et démarrent', p.js("(L=>L.map(m=>{m.start();return m.id}).join())(WINSIM_EXT.MISS.filter(m=>m.srv))") == 's1,s2,s3,s4,s5,s6,s8', p.js("WINSIM_EXT.MISS.map(m=>m.id).join()"))
    p.js("(()=>{const S=WINSIM_EXT.ST();S.m='s7';S.W={vieux:1};S.ok.s7=1;WINSIM.mount(document.body.appendChild(document.createElement('div')))})();1")
    ok('elle s\'ouvre sur la première mission, sans l\'ancien bureau', p.js("(S=>S.m+' '+!!S.W.vieux+' '+S.ok.s7+' '+WINSIM_EXT.M().id)(WINSIM_EXT.ST())") == 'm1 false 1 m1', p.js("(S=>S.m+' '+!!S.W.vieux+' '+S.ok.s7)(WINSIM_EXT.ST())"))
    p.js("WINSIM_OPEN('s7');1")
    ok('rouvrir une erreur de S7 : on dit où aller', 'a été retirée' in p.js("document.body.innerText") and p.js("WINSIM_EXT.ST().m") == 'm1')
    ok('aucune erreur de script', p.js("window.__wsbug?String(window.__wsbug.stack):''") == '', p.js("window.__wsbug?String(window.__wsbug.stack):''"))
finally:
    cdp.ferme()
print('%d ÉCHEC(S)' % mal if mal else 'TOUT EST BON')
sys.exit(1 if mal else 0)
