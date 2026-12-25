"""Second écran : deux vraies fenêtres de l'appli. Elles s'échangent des pages, et aucune n'efface la progression de l'autre.

    python outils/tests/deux_fenetres.py DOSSIER
"""
import functools, http.server, json, os, sys, threading, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = os.path.abspath(sys.argv[1]).replace('\\', '/')
cdp.HERE = d
mal = 0


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail or vrai)[:400], flush=True)


class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muet, directory=d))
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = 'http://127.0.0.1:%d/essai.html?garde' % srv.server_port   # « garde » : la page de test n'efface pas la mémoire en s'ouvrant


def quand(p, x, s=8):
    """Attend qu'une expression soit vraie."""
    t = time.time()
    while time.time() - t < s:
        r = p.js(x)
        if r is True:
            return True
        time.sleep(.08)
    return r


def cibles():
    return [t for t in cdp._get('/json/list') if t['type'] == 'page' and 'essai.html' in t['url'] and '#ecran-' in t['url']]


def seconde():
    """Se branche sur la seconde fenêtre dès qu'elle est prête."""
    for _ in range(100):
        L = cibles()
        if L:
            q = cdp.Page.__new__(cdp.Page)
            q._open(L[0]['webSocketDebuggerUrl'].split(str(cdp.PORT), 1)[1])
            q.n, q.ev = 0, []
            for k in ('Page', 'Runtime', 'Log'):
                q.c(k + '.enable')
            if quand(q, "!!window.__T&&!!window.__T('Ecran.second')") is True:
                q.js('Porte.ouvre();1')
                return q
        time.sleep(.1)
    raise SystemExit('la seconde fenêtre ne s’est pas ouverte')


def fermee(s=6):
    t = time.time()
    while time.time() - t < s:
        if not cibles():
            return True
        time.sleep(.1)
    return False


T = lambda p, x: p.js('__T(%s)' % json.dumps(x))
sel = lambda p: p.js("document.querySelector('#ecranBtn').innerText.trim()")
choix = lambda p, t: p.js("(()=>{document.querySelector('#ecranBtn').click();const b=[...document.querySelectorAll('.ws-menu.ctx button')].find(x=>x.textContent.startsWith(%s));if(!b)return 'pas de choix : '+document.querySelector('.ws-menu.ctx').innerText;b.click();return true})()" % json.dumps(t))
sur = lambda p, k: quand(p, '__T(%s)' % json.dumps("Volet.cle('a')===%s" % json.dumps(k)))
garde = lambda p, k: json.loads(p.js("localStorage.getItem('tssr2-%s')" % k) or '{}')

p = cdp.Page(new=True)
q = None
try:
    p.size(1366, 768)
    p.go(U)
    p.js("Porte.ouvre();Mod.charge(['labs','clib','examens','atelier','nat','droits']).then(()=>1)")
    # Ouverture : la page, et l'endroit où on en était
    ok('un seul bouton, sans autre fenêtre', sel(p) == 'Second écran', sel(p))
    T(p, "parcOpen('pc','e')")
    p.js("(()=>{const b=document.querySelector('.pane.act .pbody');b.scrollTop=(b.scrollHeight-b.clientHeight)*.5;return 1})()")
    p.js("document.querySelector('#ecranBtn').click();1")
    q = seconde()
    ok('la seconde fenêtre s’ouvre sur la même leçon', quand(q, "__T(\"Volet.vu('parc')&&S.parc.cur==='pc'\")&&!!document.querySelector('#parcBody .plec')"), q.js('location.href'))
    ok('… au même endroit', quand(q, "(()=>{const b=document.querySelector('.pane.act .pbody'),r=b.scrollTop/(b.scrollHeight-b.clientHeight);return r>.4&&r<.6})()"), q.js("document.querySelector('.pane.act .pbody').scrollTop"))
    ok('la première dit ce que l’autre affiche', quand(p, "document.querySelector('#ecranBtn').innerText.trim()==='Second écran : Parcours'"), sel(p))
    ok('dans la seconde, le bouton dit « Ramener »', sel(q) == 'Ramener' and quand(q, "document.title.startsWith('Second écran')") is True, sel(q) + q.js('document.title'))
    # Chacune sa page
    p.js("go('cisco');1")
    ok('changer de page ici ne change pas l’autre', sur(p, 'cisco') and T(q, "Volet.cle('a')") == 'parc')
    q.js("go('glo');1")
    ok('le bouton suit la page de l’autre fenêtre', quand(p, "/Glossaire/.test(document.querySelector('#ecranBtn').innerText)"), sel(p))
    # Envoyer, avec l'endroit exact
    F = json.loads(T(p, "JSON.stringify(FICHES.map(f=>f.t))"))
    p.js("go('quiz','fiche');1")
    T(p, "fiTheme=S.pref.fiTheme=%s;fiRender()" % json.dumps(F[4]))
    ok('le menu propose d’envoyer', choix(p, 'Y envoyer'))
    ok('« Y envoyer » : la bonne fiche', sur(q, 'quiz:fiche') is True and quand(q, "document.querySelector('#fiBody h2').textContent.replace(/\\u00a0/g,' ')===%s" % json.dumps(F[4])), q.js("document.querySelector('#fiBody').innerText.slice(0,60)"))
    ok('la première garde sa page', T(p, "Volet.cle('a')") == 'quiz:fiche')
    p.js("go('clib');1")
    c = T(p, "CLIB.F[7].id")
    T(p, "CLIB.open(%s)" % json.dumps(c))
    choix(p, 'Y envoyer')
    ok('une fiche de commande Cisco aussi', quand(q, "!!window.CLIB&&CLIB.ouverte===%s" % json.dumps(c)), T(q, "window.CLIB&&CLIB.ouverte"))
    # Échanger
    p.js("go('cisco');document.querySelector('#ciLabs .sc[data-v=vlan]').click();1")
    choix(p, 'Échanger')
    ok('échanger : le lab part dans l’autre fenêtre', quand(q, "!document.querySelector('#ciView').hidden&&document.querySelector('#ciView').dataset.lab==='vlan'"), q.js('location.hash'))
    ok('échanger : la fiche vient ici', quand(p, "__T(\"Volet.cle('a')\")==='clib'&&CLIB.ouverte===%s" % json.dumps(c)), T(p, "Volet.cle('a')"))
    # Dans un lab, l'en-tête est caché : le bouton est dans la barre du lab
    ok('lab dans la seconde : « Ramener » est visible', q.js("(()=>{const b=document.querySelector('#ciView .b-ecran');return b.getClientRects().length>0&&b.innerText.trim()==='Ramener'})()"))
    p.js("go('linux');document.querySelector('#lxLabs .sc').click();1")
    ok('lab ici : le bouton du second écran est visible et ouvre le menu', p.js("(()=>{const b=document.querySelector('#lxView .b-ecran');if(!b.getClientRects().length)return 'caché';b.click();const n=document.querySelectorAll('.ws-menu.ctx button').length;MenuCtx.ferme();return n===4})()"))
    # Clic droit sur une page, dans la seconde
    m = q.js("""(()=>{const b=document.querySelector('#sideNav .gb[data-grp=home]');b.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:40,clientY:90}));const t=document.querySelector('.ws-menu.ctx').innerText;MenuCtx.ferme();return t})()""")
    ok('clic droit dans la seconde : vers la fenêtre principale', 'Ouvrir dans la fenêtre principale' in m, m)
    T(q, "Ecran.ouvre('sr')")
    ok('… et la page s’y ouvre', sur(p, 'sr'), T(p, "Volet.cle('a')"))
    ok('Ctrl+K propose le second écran', T(p, "Ecran.actions().map(a=>a.t).join('|')").count('Second écran : ') == 3 and 'Ramener' in T(q, "Ecran.actions()[0].t"))
    # Leçon là-bas, exercice ici
    q.size(1366, 768)
    T(q, "parcOpen('vlan','p')") if T(q, "!!parcGet('vlan')") else None
    L = T(q, "(parcAll().find(o=>(o.x.p||[]).some(k=>k.startsWith('cisco:')&&!o.proj))||{}).id")
    k = T(q, "parcGet('%s').x.p.find(k=>k.startsWith('cisco:'))" % L)
    T(q, "parcOpen('%s','p')" % L)
    q.js("document.querySelector('#parcBody [data-pp=\"%s\"]').click();1" % k)
    ok('exercice lancé depuis la leçon : il s’ouvre dans la première', quand(p, "!document.querySelector('#ciView').hidden&&document.querySelector('#ciView').dataset.lab===%s" % json.dumps(k.split(':')[1])), (L, k, T(p, "Volet.cle('a')")))
    ok('la leçon reste affichée dans la seconde', T(q, "Volet.cle('a')+S.parc.cur") == 'parc' + L)
    ok('les boutons « Ouvrir » ne sont pas écrasés', q.js("[...document.querySelectorAll('#parcBody .plstep .btn')].every(b=>b.offsetWidth>80&&b.getBoundingClientRect().left>b.parentNode.querySelector('.mn').getBoundingClientRect().right)"))
    # La réussite se voit dans la leçon
    fait = "!!document.querySelector('#parcBody .plstep.ok')"
    avant = q.js(fait)
    # le lab s'enregistre en s'ouvrant : on attend qu'il ait fini, sinon il remet son propre état par-dessus celui du test
    quand(p, "!!(JSON.parse(localStorage.getItem('tssr2-cisco')||'{}').labs||{})[%s]" % json.dumps(k.split(':')[1]))
    time.sleep(.5)
    p.js("(()=>{const o=JSON.parse(localStorage.getItem('tssr2-cisco'));o.labs[%s].done=true;o.labs[%s].pr=[{d:1,h:0}];localStorage.setItem('tssr2-cisco',JSON.stringify(o))})();1" % ((json.dumps(k.split(':')[1]),) * 2))
    ok('lab réussi ici : la leçon l’affiche là-bas', avant is False and quand(q, fait), avant)
    # Progression : aucune n'efface l'autre
    T(p, "tally('quiz',true);S.goal=30;save()")
    quand(q, "__T('S.goal')===30")
    T(q, "tally('quiz',false);save()")
    e = garde(p, 'entrainement')
    ok('QCM : les réponses des deux fenêtres comptent', e['score']['quiz'] == {'ok': 1, 'n': 2} and e['goal'] == 30, e.get('score'))
    ok('au prochain démarrage : la page et la leçon de la première', e['pref']['tab'] == 'cisco' and e['parc'].get('cur') != L or e['parc'].get('cur') == T(p, "S.parc.cur"), (e['pref'].get('tab'), e['parc'].get('cur')))
    q.js("Mod.charge(['labs','clib','examens','atelier','nat','droits']).then(()=>1)")
    # Modules : la seconde a déjà lu sa progression quand la première en ajoute, puis elle enregistre à son tour
    q.js("go('exb');1")
    p.js("go('exb');1")
    ids = json.loads(p.js("JSON.stringify(EXB_DATA.map(x=>x.id))"))
    for w, i in ((p, 0), (q, 1)):
        w.js("(()=>{const b=document.querySelector('#exb [data-a=open][data-id=\"%s\"]')||document.querySelector('#exb [data-id=\"%s\"]');if(b)b.click();return !!b})()" % (ids[i], ids[i]))
        time.sleep(.3)
    x = garde(p, 'exb')
    ok('examens : chaque fenêtre garde son sujet, les deux sont enregistrés', {ids[0], ids[1]} <= set(x.get('e', {})) and p.js("document.querySelector('#exb').innerText") != q.js("document.querySelector('#exb').innerText"), list(x.get('e', {})))
    for i, w in enumerate((p, q, p)):
        w.js("go('clib');CLIB.open(CLIB.F[%d].id);document.querySelector('#clDet [data-fav]').click();1" % (i * 2))
        time.sleep(.25)
    ok('bibliothèque : les favoris des deux', len(garde(p, 'ciscolib-fav')) == 3, garde(p, 'ciscolib-fav'))
    for w in (p, q, p):
        w.js("CLIB.view('cartes');document.querySelector('#clFcGot').click();1")
        time.sleep(.25)
    ok('cartes : les cartes sues des deux', len(garde(p, 'ciscolib-cartes')) >= 2 and garde(p, 'ciscolib-cartes') == json.loads(q.js("localStorage.getItem('tssr2-ciscolib-cartes')")), garde(p, 'ciscolib-cartes'))
    # Tous les modules, d'un coup : une valeur ajoutée par l'une survit à l'enregistrement de l'autre
    for cle, page, geste in (('natg', 'natg', "document.querySelector('#natg [data-ch=\"%s\"]')"), ('ecf', 'atelier', None)):
        p.js("go('%s');1" % page)
        q.js("go('%s');1" % page)
        time.sleep(.2)
        q.js("window.__recu=false;addEventListener('storage',e=>{if(e.key==='tssr2-%s'&&(e.newValue||'').includes('zz'))window.__recu=true});1" % cle)
        p.js("(()=>{const o=JSON.parse(localStorage.getItem('tssr2-%s')||'{}');o.zz={v:1};localStorage.setItem('tssr2-%s',JSON.stringify(o))})();1" % (cle, cle))
        ok('%s : l’autre fenêtre est prévenue' % page, quand(q, 'window.__recu'))
        if cle == 'natg':
            q.js("[...document.querySelectorAll('#natg [data-ch]')].pop().click();1")
        else:
            q.js("(()=>{const b=[...document.querySelectorAll('#atelier button')].filter(b=>b.getClientRects().length);window.__n=localStorage.getItem('tssr2-ecf');for(const x of b){if(localStorage.getItem('tssr2-ecf')!==window.__n)break;if(!/examen|effacer|zéro/i.test(x.textContent)&&x.isConnected)x.click()}})();1")
        time.sleep(.3)
        g = garde(p, cle)
        ok('%s : l’enregistrement de l’une garde celui de l’autre' % page, g.get('zz') == {'v': 1} and len(g) > 1, g)
    # Thème
    T(p, "S.pref.theme='dark';save();lookApply()")
    ok('le thème change des deux côtés', quand(q, "document.documentElement.dataset.theme==='dark'"))
    T(p, "S.pref.theme='light';save();lookApply()")
    # Ramener, place gardée
    q.js("go('glo');1")
    quand(p, "/Glossaire/.test(document.querySelector('#ecranBtn').innerText)")
    p.js("go('home');1")
    choix(p, 'Ramener')
    ok('ramener : la page vient ici', sur(p, 'glo'), T(p, "Volet.cle('a')"))
    ok('… et l’autre fenêtre se ferme', fermee())
    ok('le bouton redevient « Second écran »', quand(p, "document.querySelector('#ecranBtn').innerText.trim()==='Second écran'"), sel(p))
    v = garde(p, 'lab-vue').get('c', {}).get('p', {}).get('page') or {}
    ok('la place de la fenêtre est gardée', v.get('w', 0) > 200, v)
    # Second écran simulé : la fenêtre s'y ouvre
    p.js("""Object.defineProperty(screen,'isExtended',{value:true,configurable:true});const e1={availLeft:0,availTop:0,availWidth:1366,availHeight:728},e2={availLeft:1366,availTop:0,availWidth:1920,availHeight:1040};
      window.getScreenDetails=async()=>({currentScreen:e1,screens:[e1,e2]});window.__o=window.open;window.open=(u,n,f)=>{window.__f=f;return window.__o(u,n,f)};delete LabVue.V.c.p.page;1""")
    p.js("go('ports');document.querySelector('#ecranBtn').click();1")
    q = seconde()
    f = p.js('window.__f')
    ok('avec un second écran : la fenêtre l’occupe en entier', 'left=1366,top=0' in f and 'width=1920,height=1040' in f, f)
    ok('elle affiche la page demandée', sur(q, 'ports'), T(q, "Volet.cle('a')"))
    # « Ramener » depuis la seconde
    quand(q, "!!__T('Ecran.autre')")
    q.js("document.querySelector('#ecranBtn').click();1") if quand(p, "/Ports/.test(document.querySelector('#ecranBtn').innerText)") else None
    ok('« Ramener » depuis la seconde : elle se ferme', fermee())
    ok('… et sa page est ici', sur(p, 'ports'), T(p, "Volet.cle('a')"))
    # Fenêtre principale rechargée : elle retrouve l'autre
    p.js("document.querySelector('#ecranBtn').click();1")
    q = seconde()
    quand(q, "!!__T('Ecran.autre')")
    p.go(U)
    p.js('Porte.ouvre();1')
    ok('première fenêtre rechargée : elle retrouve l’autre', quand(p, "/Ports/.test(document.querySelector('#ecranBtn').innerText)"), sel(p))
    choix(p, 'Fermer')
    ok('« Fermer l’autre fenêtre »', fermee())
    # Fenêtre bloquée par le navigateur
    p.js("window.open=()=>null;document.querySelector('#ecranBtn').click();1")
    ok('fenêtre bloquée : le message dit quoi faire', quand(p, "/bloqué la fenêtre. Autorise/.test((document.querySelector('#toast')||{}).textContent)"))
    ok('aucune erreur', p.js('__er.length') == 0, p.js('__er.join(" / ")'))
finally:
    srv.shutdown()
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
