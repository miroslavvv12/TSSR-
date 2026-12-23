"""Labs Cisco, Linux et Windows Server en trois colonnes : place, repli, réglages, onglets, autre fenêtre.

    python outils/tests/colonnes_labs.py DOSSIER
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
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:500])


def quand(x, s=6):
    fin = time.time() + s
    while time.time() < fin:
        if p.js(x) is True:
            return True
        time.sleep(.05)
    return False


# page, vue, carte à ouvrir, panneau CLI, saisie, cadre d'interface, commandes longues
LABS = [
    ('Cisco', 'cisco', '#ciView', '#ciLabs .sc[data-v=ospf]', '#ciCli', '#ciIn', 'CiscoUI.cols', ['enable'] + ['show running-config'] * 3),
    ('Linux', 'linux', '#lxView', '#lxLabs .sc[data-v=arbo]', '#lxCli', '#lxIn', 'LinuxUI.cols', ['ls -la /etc', 'cat /etc/passwd'] * 5),
    ('Windows Server', 'winsrv', '#wsView', '#wsList .sc', '#wsPs1', '#wsIn', 'WinSrv.cols', ['Get-ADUser -Filter * | Select-Object Name,SamAccountName'] * 4),
]
images = lambda: p.js("new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>f(1)))))")


def mes():
    images()
    return json.loads(p.js("""(()=>{const v=document.querySelector('%s'),r=e=>{if(!e||!e.offsetParent)return null;const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]},q=s=>r(v.querySelector(s)),b=document.querySelector('.pane.act .pbody'),s=v.querySelector('.ci-sch'),c=s&&s.getBoundingClientRect();
      return JSON.stringify({page:[b.scrollHeight-b.clientHeight,b.scrollWidth-b.clientWidth],cons:q('.col-cons'),rail:q('.tri-rail'),plan:q('.col-main'),cli:q('.col-cli'),saisie:q('%s'),h:innerHeight,w:innerWidth,
      dehors:s?[...s.querySelectorAll('.dv,text')].filter(e=>{const d=e.getBoundingClientRect();return d.left<c.left-1||d.right>c.right+1||d.top<c.top-1||d.bottom>c.bottom+1}).length:0})})()""" % (VUE, SAISIE)))


larg = lambda r: r[2] - r[0]


def cote_a_cote(m, cons=True):
    g = m['cons'] if cons else m['rail']
    return bool(g and m['plan'] and m['cli'] and m['saisie'] and g[2] <= m['plan'][0] and m['plan'][2] <= m['cli'][0] and abs(m['cli'][1] - m['plan'][1]) < 2 and abs(m['cli'][3] - m['plan'][3]) < 2
                and m['cli'][2] <= m['w'] and m['saisie'][3] <= min(m['h'], m['cli'][3]) and m['page'] == [0, 0] and m['dehors'] == 0)


def souris(t, x, y):
    p.c('Input.dispatchMouseEvent', type=t, x=x, y=y, button='left', buttons=0 if t == 'mouseReleased' else 1, clickCount=1)


def centre(sel):
    return json.loads(p.js("(()=>{const r=document.querySelector(%s).getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2])})()" % json.dumps(sel)))


def clic(sel):
    x, y = centre(VUE + ' ' + sel)
    souris('mousePressed', x, y)
    souris('mouseReleased', x, y)


def tire(sel, dx):
    x, y = centre(VUE + ' ' + sel)
    souris('mousePressed', x, y)
    for k in (.4, 1):
        p.c('Input.dispatchMouseEvent', type='mouseMoved', x=x + dx * k, y=y, button='left', buttons=1)
    souris('mouseReleased', x + dx, y)


def tape(L, doc='document'):
    for c in L:
        p.js("__T(%s);1" % json.dumps("(d=>{const i=d.querySelector('%s');i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(%s)" % (SAISIE, json.dumps(c), doc)))
        time.sleep(.05)


def lance(suite=''):
    p.go('file:///' + d + '/essai.html' + suite)
    p.js("Porte.ouvre();Mod.charge(['labs']).then(()=>Mod.charge(['winsrv'])).then(()=>1)")


def entre():
    p.js("go('%s');document.querySelector(%s).click();1" % (PAGE, json.dumps(CARTE)))
    if p.js("document.querySelector('%s').hidden" % CLI) is True:
        clic('.b-cli')


p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    lance()
    for NOM, PAGE, VUE, CARTE, CLI, SAISIE, COL, LONG in LABS:
        entre()
        ok(NOM + ' : la CLI est à droite, la saisie est prête', cote_a_cote(mes()) and p.js("document.activeElement===document.querySelector('%s')" % SAISIE) is True, mes())
        tape(LONG)
        for w, h in ((1366, 768), (1920, 1080), (1093, 614)):
            p.size(w, h)
            ok('%s : côte à côte en %d × %d, saisie visible après un long affichage' % (NOM, w, h), cote_a_cote(mes()), mes())
        p.size(1366, 768)
        a = mes()
        clic(CLI + ' .col-x')
        m = mes()
        ok(NOM + ' : CLI fermée, le milieu prend sa place', m['cli'] is None and larg(m['plan']) > larg(a['plan']) + 300 and m['dehors'] == 0, m)
        clic('.b-cli')
        ok(NOM + ' : CLI rouverte à la même place', cote_a_cote(mes()) and abs(larg(mes()['cli']) - larg(a['cli'])) < 2, mes())
        tire('.s-d', 60)
        tire('.s-g', 40)
        b = mes()
        ok(NOM + ' : les deux largeurs se règlent à la souris', abs(larg(a['cli']) - larg(b['cli']) - 60) < 6 and abs(larg(b['cons']) - larg(a['cons']) - 40) < 6 and cote_a_cote(b), [a, b])
        p.size(860, 700)
        ok(NOM + ' : trop étroit, les consignes se replient et la CLI reste à droite', mes()['cons'] is None and cote_a_cote(mes(), False), mes())
        p.size(683, 384)
        ok(NOM + ' : zoom à 200 %, la saisie reste visible', cote_a_cote(mes(), False), mes())
        p.size(1366, 768)
        # Autre fenêtre
        clic(CLI + ' .col-det')
        ext = COL + '.ext.cli'
        ok(NOM + ' : la CLI se détache', quand("__T('!!%s')" % ext) and mes()['cli'] is None and p.js("__T(%s)" % json.dumps("!!%s.document.querySelector('%s')" % (ext, SAISIE))) is True)
        r = json.loads(p.js("__T(%s)" % json.dumps("(d=>JSON.stringify([d.querySelector('%s').getBoundingClientRect().bottom,d.defaultView.innerHeight,d.documentElement.scrollHeight-d.defaultView.innerHeight]))(%s.document)" % (SAISIE, ext))))
        ok(NOM + ' : là-bas aussi la saisie est visible, sans défilement', r[0] <= r[1] and r[2] <= 0, r)
        if PAGE == 'cisco':
            tape(['conf t', 'interface g0/0', 'shutdown'], ext + '.document')
            ok('Cisco : une commande tapée là-bas éteint le port sur le schéma d’ici', p.js("[...document.querySelectorAll('#ciSch title')].some(e=>e.textContent==='R1 Gi0/0 : éteint (down)')") is True)
            p.js("document.querySelector('#ciSch .dv[data-v=R2]').dispatchEvent(new MouseEvent('click',{bubbles:true}));1")
            ok('Cisco : cliquer un appareil ici ouvre son onglet là-bas', p.js("__T(%s)" % json.dumps("[...%s.document.querySelectorAll('#ciDevs [role=tab]')].map(e=>e.textContent+(e.getAttribute('aria-selected')==='true'?'*':'')).join(' ')" % ext)) == 'R1 R2*')
        elif PAGE == 'linux':
            tape(['pwd', 'mkdir essai', 'cd essai'], ext + '.document')
            ok('Linux : l’arborescence d’ici suit les commandes de là-bas', p.js("document.querySelector('#lxArbre .ici .lx-n').textContent") == 'essai')
            ok('Linux : les objectifs se valident ici', p.js("document.querySelector('#lxProg').textContent") == '2 objectifs sur 7', p.js("document.querySelector('#lxProg').textContent"))
        else:
            tape(['New-ADOrganizationalUnit -Name "Essai" -Path "DC=tssr,DC=lan"'], ext + '.document')
            ok('Windows : l’OU créée là-bas apparaît ici', quand("/Essai/.test(document.querySelector('#wsGui .ws-list').textContent)"))
        clic('.col-cons .col-det')
        ok(NOM + ' : les consignes se détachent aussi', quand("__T('!!%s.ext.cons')" % COL) and mes()['cons'] is None and mes()['rail'] is None)
        p.js("__T('%s.close();%s.ext.cons.close()');1" % (ext, COL))
        ok(NOM + ' : fermer ces fenêtres remet tout en place', quand("!!document.querySelector('%s .tri>.col-cli %s')&&!!document.querySelector('%s .tri>.col-cons .ci-brief')" % (VUE, SAISIE, VUE)) and cote_a_cote(mes()), mes())
        if PAGE == 'cisco':
            onglets = lambda: p.js("[...document.querySelectorAll('#ciDevs [role=tab]')].map(e=>e.textContent+(e.getAttribute('aria-selected')==='true'?'*':'')).join(' ')")
            p.js("document.querySelector('#ciIn').value='sho';1")
            clic('#ciDevs [data-o=R1]')
            ok('Cisco : chaque onglet garde son écran', onglets() == 'R1* R2' and p.js("/show running-config/.test(document.querySelector('#ciOut').textContent)&&document.querySelector('#ciIn').value===''") is True, onglets())
            clic('#ciDevs [data-o=R2]')
            ok('Cisco : une commande commencée est gardée', p.js("document.querySelector('#ciIn').value") == 'sho')
            clic('#ciDevs [data-x=R2]')
            ok('Cisco : fermer un onglet passe au voisin', onglets() == 'R1*', onglets())
            clic('#ciDevs [data-x=R1]')
            ok('Cisco : le dernier fermé ferme la CLI', mes()['cli'] is None)
            clic('.b-cli')
            ok('Cisco : le bouton CLI rouvre un appareil', onglets() == 'R1*' and cote_a_cote(mes()), onglets())
        if PAGE == 'winsrv':
            p.js("document.querySelector('.ws-list tbody tr[data-i]').click();document.querySelector('.ws-list').focus();1")
            p.c('Input.dispatchKeyEvent', type='keyDown', key='a', code='KeyA', text='a')
            ok('Windows : une touche dans Active Directory n’écrit pas dans PowerShell', p.js("document.querySelector('#wsIn').value") == '')
            p.js("[...document.querySelectorAll('#wsTabs button')][1].click();1")
            ok('Windows : le poste client et PowerShell sont visibles ensemble', p.js("!!document.querySelector('#wsCli').offsetParent&&!!document.querySelector('#wsIn').offsetParent"))
    # Mission à faire en PowerShell : la console s'ouvre seule, la correction arrive
    p.js("__T(\"WinSrv.start?1:0;WinSrv.open(WsMis.L.find(m=>m.mode==='ps').id)\");1")
    ok('Windows : une mission PowerShell ouvre la console', cote_a_cote(mes()), mes())
    # Largeurs retenues, propres à chaque sorte de lab
    v = {}
    for NOM, PAGE, VUE, CARTE, CLI, SAISIE, COL, LONG in LABS:
        entre()
        v[NOM] = mes()
    lance('?garde')
    for NOM, PAGE, VUE, CARTE, CLI, SAISIE, COL, LONG in LABS:
        entre()
        m = mes()
        ok(NOM + ' : largeurs retenues après rechargement', abs(larg(m['cli']) - larg(v[NOM]['cli'])) < 4 and abs(larg(m['cons']) - larg(v[NOM]['cons'])) < 4, [v[NOM], m])
    ok('le terminal Linux a sa propre largeur', larg(v['Linux']['cli']) > larg(v['Cisco']['cli']) + 60)
    # Arborescence Linux : ne montre pas ce qui n'a pas été listé
    VUE, SAISIE = '#lxView', '#lxIn'
    p.js("go('linux');document.querySelector('#lxLabs .sc[data-v=arbo]').click();document.querySelector('#lxReset').click();document.querySelector('#lxReset').click();1")
    noms = lambda: p.js("[...document.querySelectorAll('#lxArbre .lx-n')].map(e=>e.textContent).join(' ')")
    ok('Linux : au départ, seulement le chemin jusqu’à toi', noms() == '/ home dimitri', noms())
    tape(['ls /'])
    ok('Linux : « ls / » remplit la racine', ' etc ' in noms() and 'passwd' not in noms(), noms())
    tape(['cd /etc'])
    ok('Linux : entrer dans un dossier ne le montre pas', 'passwd' not in noms(), noms())
    tape(['ls'])
    ok('Linux : le lister, oui', 'passwd' in noms() and p.js("document.querySelector('#lxOu').textContent") == 'dimitri dans /etc', noms())
    ok('aucune erreur', p.js('__er.length') == 0, p.js('__er.join(" / ")'))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
