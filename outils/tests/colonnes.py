"""Un lab en trois colonnes (« Monter un réseau ») : place de chaque panneau, réglages à la souris, onglets, autre fenêtre.

    python outils/tests/colonnes.py DOSSIER
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
cdp.HERE = d
mal = 0


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:400])


def quand(x, s=6):
    fin = time.time() + s
    while time.time() < fin:
        if p.js(x) is True:
            return True
        time.sleep(.05)
    return False


MESURE = """(()=>{const r=e=>{if(!e||!e.offsetParent)return null;const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]},q=s=>r(document.querySelector(s)),b=document.querySelector('.pane.act .pbody'),cv=q('#nlCv');
return JSON.stringify({page:[b.scrollHeight-b.clientHeight,b.scrollWidth-b.clientWidth],cons:q('#nlCons'),rail:q('#nlView .tri-rail'),plan:q('.nl-plan'),cli:q('#nlCli'),saisie:q('#nlIn'),h:innerHeight,w:innerWidth,
dehors:[...document.querySelectorAll('#nlSvg .dv')].filter(e=>{const d=e.getBoundingClientRect();return d.left<cv[0]-1||d.right>cv[2]+1||d.top<cv[1]-1||d.bottom>cv[3]+1}).length})})()"""
images = lambda: p.js("new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>f(1)))))")
mes = lambda: (images(), json.loads(p.js(MESURE)))[1]
ouvre = lambda i: p.js("__T(\"NetLab.act('%s')\");1" % i)
larg = lambda r: r[2] - r[0]


def souris(t, x, y, b='left'):
    p.c('Input.dispatchMouseEvent', type=t, x=x, y=y, button=b, buttons=0 if t == 'mouseReleased' else 1, clickCount=1)


def clic(sel, b='left'):
    x, y = json.loads(p.js("(()=>{const r=document.querySelector(%s).getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2])})()" % json.dumps(sel)))
    souris('mousePressed', x, y, b)
    souris('mouseReleased', x, y, b)


def tire(sel, dx):
    x, y = json.loads(p.js("(()=>{const r=document.querySelector('%s').getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2])})()" % sel))
    souris('mousePressed', x, y)
    for k in (.3, .7, 1):
        p.c('Input.dispatchMouseEvent', type='mouseMoved', x=x + dx * k, y=y, button='left', buttons=1)
    souris('mouseReleased', x + dx, y)


def touche(k, code, texte=None, mod=0):
    a = dict(key=k, code=k, windowsVirtualKeyCode=code, modifiers=mod)
    p.c('Input.dispatchKeyEvent', type='keyDown', **a, **({'text': texte} if texte else {}))
    p.c('Input.dispatchKeyEvent', type='keyUp', **a)


def tape(cmd):
    p.c('Input.insertText', text=cmd)
    touche('Enter', 13, '\r')


def cote_a_cote(m, cons=True):
    """Consignes | schéma | CLI, sans recouvrement, la CLI sur la hauteur du schéma, la saisie à l'écran."""
    g = m['cons'] if cons else m['rail']
    return bool(g and m['plan'] and m['cli'] and m['saisie'] and g[2] <= m['plan'][0] and m['plan'][2] <= m['cli'][0] and abs(m['cli'][1] - m['plan'][1]) < 2 and abs(m['cli'][3] - m['plan'][3]) < 2
                and m['cli'][2] <= m['w'] and m['saisie'][3] <= min(m['h'], m['cli'][3]) and m['page'] == [0, 0] and m['dehors'] == 0)


def lance(suite=''):
    p.go('file:///' + d + '/essai.html' + suite)
    p.js("Porte.ouvre();Mod.charge(['labs']).then(()=>1)")
    p.js("go('netlab');1")
    p.js("__T(\"NetLab.openEx('lyon')\");1")


p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    lance()
    m = mes()
    ok('au départ : consignes et schéma, pas de CLI', bool(m['cons'] and m['plan'] and not m['cli'] and m['cons'][2] <= m['plan'][0] and m['page'] == [0, 0] and m['dehors'] == 0), m)
    seul = larg(m['plan'])
    for w, h in ((1366, 768), (1920, 1080), (1093, 614)):
        p.size(w, h)
        for i in ('SW1', 'PC1', 'R1'):
            ouvre(i)
        ok('trois colonnes côte à côte en %d × %d' % (w, h), cote_a_cote(mes()), mes())
    p.size(1366, 768)
    m = mes()
    # Beaucoup de texte dans le terminal : la ligne de saisie ne bouge pas de l'écran
    for c in ['enable'] + ['show running-config'] * 3:
        tape(c)
    ok('après 3 longs affichages, la saisie est toujours visible et la page ne défile pas', cote_a_cote(mes()), mes())
    ok('un tableau n’est pas coupé en deux lignes', p.js("(()=>{const i=document.querySelector('#nlIn');i.value='show ip interface brief';i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));const L=[...document.querySelectorAll('#nlWin .tt')];return L.length>4&&L.every(e=>e.getClientRects().length===1)})()"))
    # Onglets
    onglets = lambda: p.js("[...document.querySelectorAll('#nlTabs [role=tab]')].map(e=>e.textContent+(e.getAttribute('aria-selected')==='true'?'*':'')).join(' ')")
    ok('un onglet par appareil', onglets() == 'SW1 PC1 R1*', onglets())
    clic('#nlTabs [data-o=SW1]')
    ok('changer d’onglet change d’appareil', onglets() == 'SW1* PC1 R1' and p.js("document.querySelector('#nlSvg .dv.sel').dataset.id") == 'SW1', onglets())
    p.c('Input.insertText', text='sho')
    clic('#nlTabs [data-o=R1]')
    ok('chaque appareil garde son écran', p.js("/show running-config/.test(document.querySelector('#nlWin .term').textContent)"))
    clic('#nlTabs [data-o=SW1]')
    ok('une commande commencée est gardée', p.js("document.querySelector('#nlIn').value") == 'sho', p.js("document.querySelector('#nlIn').value"))
    clic('#nlTabs [data-x=SW1]')
    ok('fermer un onglet passe au voisin', onglets() == 'PC1* R1', onglets())
    clic('#nlTabs [data-o=PC1]')
    p.js("document.querySelector('#nlTabs .on [role=tab]').focus();1")
    touche('ArrowRight', 39)
    touche('Enter', 13, '\r')
    ok('au clavier : flèche puis Entrée', onglets() == 'PC1 R1*', onglets())
    # Fermer, rouvrir : le schéma se réajuste
    clic('#nlCli .col-x')
    m = mes()
    ok('CLI fermée : le schéma reprend la place, entier', m['cli'] is None and abs(larg(m['plan']) - seul) < 2 and m['dehors'] == 0, m)
    clic('#nlView .b-cli')
    ok('CLI rouverte par son bouton, avec ses onglets', onglets() == 'PC1 R1*' and cote_a_cote(mes()), mes())
    p.js("__T('(()=>{for(let i=0;i<6;i++)document.querySelector(\"#nlZoom [data-z=\\'1\\'],#nlZoom button:nth-of-type(2)\").click()})()');1")
    clic('#nlCli .col-x')
    ok('même après un zoom, il redevient entièrement visible', mes()['dehors'] == 0, mes())
    clic('#nlView .b-cli')
    # Largeurs à la souris et au clavier
    a = mes()
    tire('#nlView .s-g', 60)
    tire('#nlView .s-d', -70)
    b = mes()
    ok('tirer les séparations règle les deux colonnes', abs(larg(b['cons']) - larg(a['cons']) - 60) < 6 and abs(larg(b['cli']) - larg(a['cli']) - 70) < 6 and cote_a_cote(b), [a, b])
    p.js("document.querySelector('#nlView .s-d').focus();1")
    touche('ArrowLeft', 37)
    c = mes()
    ok('les flèches aussi', abs(larg(c['cli']) - larg(b['cli']) - 24) < 6, [b['cli'], c['cli']])
    tire('#nlView .s-d', -900)
    ok('trop large : la CLI s’arrête avant de cacher le schéma', cote_a_cote(mes()) and larg(mes()['plan']) >= 299, mes())
    tire('#nlView .s-d', larg(mes()['cli']) - larg(b['cli']))
    b = mes()
    clic('#nlCons .col-x')
    m = mes()
    ok('consignes repliées : une bande reste à gauche', m['cons'] is None and cote_a_cote(m, False), m)
    lance('?garde')   # sans « ?garde », la page de test vide la mémoire
    ouvre('R1')
    m = mes()
    ok('après rechargement, repli et largeur sont retenus', m['cons'] is None and m['rail'] is not None and abs(larg(m['cli']) - larg(b['cli'])) < 8, [b, m])
    clic('#nlView .tri-rail')
    m = mes()
    ok('la bande les rouvre à la même largeur', cote_a_cote(m) and abs(larg(m['cons']) - larg(b['cons'])) < 8, [b, m])
    # Fenêtre étroite
    p.size(860, 700)
    m = mes()
    ok('trop étroit pour trois colonnes : les consignes se replient, la CLI reste à droite', m['cons'] is None and cote_a_cote(m, False), m)
    clic('#nlView .tri-rail')
    m = mes()
    ok('on peut les rouvrir par-dessus le schéma, jamais sur la CLI', bool(m['cons']) and m['cons'][2] <= m['cli'][0], m)
    touche('Escape', 27)
    ok('Échap les replie', mes()['cons'] is None)
    p.size(683, 384)
    ok('zoom à 200 % : toujours côte à côte, saisie visible', cote_a_cote(mes(), False), mes())
    p.size(1366, 768)
    ok('la place revenue, les consignes aussi', cote_a_cote(mes()), mes())
    # Double-clic : tailles de départ
    p.js("for(const s of ['#nlView .s-g','#nlView .s-d'])document.querySelector(s).dispatchEvent(new MouseEvent('dblclick'));1")
    ok('double-clic : largeurs de départ', abs(larg(mes()['cons']) - .22 * 1334) < 6 and abs(larg(mes()['cli']) - .36 * 1334) < 6, mes())
    # Trajet d'un paquet
    p.js("__T(\"NetLab.setTool('ping');NetLab.act('PC1');NetLab.act('SRV1')\");1")
    ok('le trajet du paquet a son onglet, sans fermer l’appareil', onglets() == 'R1 Trajet*' and p.js("!!document.querySelector('#nlWin .nl-path')"), onglets())
    clic('#nlTabs [data-o=R1]')
    ok('on revient à l’appareil sans perdre le trajet', onglets() == 'R1* Trajet', onglets())
    p.js("__T(\"NetLab.setTool('sel')\");1")
    # Autre fenêtre
    F = 'NetLab.cols.ext.%s.document'
    dans = lambda n, x: p.js("__T(%s)" % json.dumps('(d=>%s)(%s)' % (x, F % n)))
    clic('#nlCli .col-det')
    ok('Détacher ouvre la CLI dans une autre fenêtre', quand("__T('!!NetLab.cols.ext.cli')") and dans('cli', "!!d.querySelector('#nlWin .term')&&d.styleSheets.length>0") is True)
    m = mes()
    ok('ici, le schéma prend sa place', m['cli'] is None and larg(m['plan']) > 900 and m['dehors'] == 0, m)
    dans('cli', "(()=>{const i=d.querySelector('#nlIn');for(const c of ['enable','conf t','interface g0/0','shutdown']){i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))}})()")
    ok('une commande tapée là-bas agit sur le schéma d’ici', p.js("__T('NetLab.N.devs.R1.ifs[\"GigabitEthernet0/0\"].shut')") is True)
    ouvre('SW1')
    ok('cliquer un appareil ici l’ouvre là-bas', dans('cli', "d.querySelector('#nlTabs .on').textContent") == 'SW1' and p.js("document.querySelector('#nlCli')") is None)
    r = json.loads(dans('cli', "JSON.stringify([d.querySelector('#nlIn').getBoundingClientRect().bottom,d.defaultView.innerHeight,d.documentElement.scrollHeight-d.defaultView.innerHeight])"))
    ok('là-bas aussi la saisie est visible, sans défilement', r[0] <= r[1] and r[2] <= 0, r)
    clic('#nlCons .col-det')
    ok('les consignes aussi se détachent', quand("__T('!!NetLab.cols.ext.cons')") and mes()['cons'] is None and mes()['rail'] is None)
    ok('l’objectif en cours reste affiché ici', p.js("/^Objectif 1 sur 5/.test(document.querySelector('#nlView .ltask').textContent)"))
    p.js("document.documentElement.dataset.theme='dark';1")
    ok('le thème suit', dans('cons', "d.documentElement.dataset.theme") == 'dark')
    p.js("document.querySelector('#nlBack').click();1")
    ok('exercice quitté : la fenêtre attend le suivant', dans('cli', "!d.querySelector('.fen-att').hidden&&d.querySelector('.pane').hidden") is True)
    p.js("__T(\"NetLab.openEx('lyon')\");1")
    ok('exercice ouvert : elle le reprend', dans('cons', "/Lyon/.test(d.querySelector('#nlBrief').innerText)&&d.querySelector('.fen-att').hidden") is True)
    p.js("__T('NetLab.cols.ext.cli.close()');1")
    ok('fermer cette fenêtre remet la CLI ici', quand("!!document.querySelector('.tri>#nlCli')&&!document.querySelector('#nlCli').hidden"))
    clic('#nlView .b-cons')
    ok('« Ramener les consignes » aussi', quand("!!document.querySelector('.tri>#nlCons')"))
    ouvre('R1')
    ok('tout est revenu à sa place', cote_a_cote(mes()), mes())
    # Second écran : simulé, ce PC de test n'en a pas
    p.js("""Object.defineProperty(screen,'isExtended',{value:true,configurable:true});const e1={availLeft:0,availTop:0,availWidth:1366,availHeight:728},e2={availLeft:1366,availTop:0,availWidth:1920,availHeight:1040};
      window.getScreenDetails=async()=>({currentScreen:e1,screens:[e1,e2]});window.__o=window.open;window.open=(u,n,f)=>{window.__f=f;return window.__o(u,n,f)};__T('for(const k in LabVue.V.c.p)delete LabVue.V.c.p[k]');1""")
    clic('#nlCli .col-det')
    quand("__T('!!NetLab.cols.ext.cli')")
    f = p.js("window.__f") or ''
    ok('avec un second écran, la fenêtre s’y ouvre', 1366 <= int((f.split('left=') + ['0'])[1].split(',')[0]) < 3286, f)
    p.js("__T(\"NetLab.cols.ramene('cli')\");1")
    ok('aucune erreur', p.js('__er.length') == 0, p.js('__er.join(" / ")'))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
