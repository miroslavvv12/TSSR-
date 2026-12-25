"""Inspecteur de paquets : on suit un paquet dans « Monter un réseau » et dans un lab Cisco, on arrête le temps, on avance à la souris et au clavier.

    python outils/tests/inspecteur_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:700])


js = lambda x: p.js('__T(%s)' % j(x))
txt = lambda s: js("(document.querySelector(%s)||{}).innerText||''" % j(s))
clic = lambda s: js("(b=>b?(b.click(),true):'absent')(document.querySelector(%s))" % j(s))
visible = lambda s: js("(e=>!!(e&&e.offsetParent&&e.offsetHeight))(document.querySelector(%s))" % j(s))


def photo(n):
    if PHOTOS:
        time.sleep(.2)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def attend(cond, s=8):
    t = time.time()
    while time.time() - t < s:
        if js(cond):
            return True
        time.sleep(.1)
    return False


def touche(zone, k):
    js("(z=>{z.dispatchEvent(new KeyboardEvent('keydown',{key:%s,bubbles:true,cancelable:true}))})(document.querySelector(%s));1" % (j(k), j(zone)))


# La CLI reste à droite du schéma, jamais dessous
COTE = "(()=>{const v=[...document.querySelectorAll('.labview')].find(x=>x.offsetParent),a=v.querySelector('.col-main').getBoundingClientRect(),b=v.querySelector('.col-cli').getBoundingClientRect();return b.left>=a.right-1&&Math.abs(a.top-b.top)<3&&b.width>200})()"
# Rien ne dépasse du panneau en largeur (un tableau peut défiler dans son cadre)
DEBORDE = "(z=>[...z.querySelectorAll('*')].filter(e=>!e.closest('.nl-tw')&&!e.closest('.sr-only')&&e.getBoundingClientRect().right>z.getBoundingClientRect().right+1).map(e=>e.className||e.tagName).slice(0,4).join())(document.querySelector(%s))"
no = lambda z: txt(z + ' .in-no')

p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.theme(THEME or 'light')
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();1")
    attend("!!document.querySelector('#nlList [data-id]')")

    # ---------- Monter un réseau ----------
    js("NetLab.openEx('secu');NetLab.setTool('ping');1")
    pcs = ['PC1', 'PC3']
    js("NetLab.act(%s);NetLab.act(%s);1" % (j(pcs[0]), j(pcs[-1])))
    W = '#nlWin'
    # animations coupées dans Windows : rien ne bouge tout seul, l'étape s'affiche aussitôt
    p.theme(THEME or 'light', True)
    js("NetLab.act(%s);NetLab.act(%s);1" % (j(pcs[0]), j(pcs[-1])))
    ok('animations coupées dans Windows : pas de trajet animé, la première étape s’affiche', js("NetLab.INSP.joue") is False and visible(W + ' .in-e') is True and no(W).startswith('Étape 1 sur '), txt(W))
    p.theme(THEME or 'light')
    js("NetLab.act(%s);NetLab.act(%s);1" % (j(pcs[0]), j(pcs[-1])))
    ok('le paquet part tout seul, le bouton propose d’arrêter le temps', 'Arrêter le temps' in txt(W + ' [data-c=jeu]') and js("NetLab.INSP.joue") is True, txt(W))
    ok('pendant le trajet, le détail est caché', visible(W + ' .in-e') is False)
    ok('l’enveloppe est sur le schéma', visible('#nlSvg .env') is True or js("!!document.querySelector('#nlSvg .env')"))
    time.sleep(.5)
    clic(W + ' [data-c=jeu]')
    pos = js("NetLab.INSP.k+'/'+NetLab.INSP.u")
    time.sleep(.4)
    ok('le temps arrêté ne repart pas', js("NetLab.INSP.k+'/'+NetLab.INSP.u") == pos and js("NetLab.INSP.joue") is False, pos)
    ok('l’étape s’affiche à l’arrêt', visible(W + ' .in-e') is True and 'Ce qu\'il décide' in txt(W + ' .in-e'), txt(W))
    clic(W + ' [data-k="0"]')
    ok('première étape : le PC prépare le paquet', 'prépare le paquet' in txt(W + ' .in-e h3') and no(W).startswith('Étape 1 sur '), txt(W + ' .in-e'))
    ok('« Précédent » est grisé au début', js("document.querySelector('%s [data-c=av]').disabled" % W))
    n = int(no(W).split(' sur ')[1])
    photo('inspecteur-pc')
    vus = []
    for i in range(1, n):
        clic(W + ' [data-c=ap]')
        vus.append(txt(W + ' .in-e h3'))
        if 'commute' in vus[-1] and sum('commute' in v for v in vus) == 1:
            ok('switch : la table MAC montre la ligne utilisée', js("document.querySelectorAll('%s .in-t tr.ici').length" % W) == 1 and 'show mac address-table' in txt(W + ' .in-t caption'), txt(W + ' .in-e'))
            photo('inspecteur-switch')
        if 'route le paquet' in vus[-1] and sum('route le' in v for v in vus) == 1:
            ok('routeur : TTL et adresses MAC changent', all(x in txt(W + ' .in-c') for x in ('TTL', '128', '127', 'MAC source')), txt(W + ' .in-c'))
            photo('inspecteur-routeur')
        x = js(DEBORDE % j(W))
        if x:
            ok('rien ne dépasse, étape %d' % (i + 1), False, x)
    ok('on traverse un switch et un routeur, jusqu’à la réponse', any('commute' in v for v in vus) and any('route le' in v for v in vus) and 'reçoit la réponse' in vus[-1], vus)
    ok('« Suivant » est grisé à la fin', js("document.querySelector('%s [data-c=ap]').disabled" % W))
    for k, att in (('Home', 'Étape 1 '), ('ArrowRight', 'Étape 2 '), ('ArrowLeft', 'Étape 1 '), ('End', 'Étape %d ' % n)):
        touche(W + ' [data-c=jeu]', k)
        ok('clavier : ' + k, no(W).startswith(att), no(W))
    ok('la CLI reste à droite du schéma', js(COTE))
    clic(W + ' [data-k="0"]')
    clic(W + ' [data-c=jeu]')
    ok('« Lecture » avance toute seule', attend("NetLab.INSP.k>=1", 6))
    clic(W + ' [data-c=jeu]')
    # échec : la passerelle du premier PC disparaît
    js("NetLab.N.devs[%s].gw=null;NetLab.act(%s);NetLab.act(%s);1" % (j(pcs[0]), j(pcs[0]), j(pcs[-1])))
    ok('un échec s’arrête là où il se produit, avec son explication', attend("!NetLab.INSP.joue", 6) and js("document.querySelector('%s .in-e').classList.contains('ko')" % W) and 'passerelle' in txt(W + ' .in-pq'), txt(W))
    photo('inspecteur-echec')
    ok('le message dit l’échec', 'Échec' in txt('#nlMsg'), txt('#nlMsg'))
    js("document.querySelector('#nlSvg .dv').focus();NetLab.setTool('sel');NetLab.act(%s);1" % j(pcs[0]))
    ok('ouvrir un appareil enlève l’enveloppe', js("!document.querySelector('#nlSvg .env')"))
    clic('#nlTabs [data-o="*"]')
    ok('l’onglet « Trajet » la remet', js("!!document.querySelector('#nlSvg .env')") and visible(W + ' .in-e'))
    # dans une autre fenêtre, le panneau continue de piloter le schéma d'ici
    F = "NetLab.cols.ext.cli.document.querySelector('#nlWin %s')"
    js("NetLab.cols.detache('cli');1")
    ok('détaché : le trajet suit dans l’autre fenêtre', attend("!!(NetLab.cols.ext.cli&&%s)" % (F % '.in-e'), 5), js("String(NetLab.cols.ext.cli)"))
    js("NetLab.N.devs.PC1.gw=NetLab.N.devs.PC2.gw;NetLab.setTool('ping');NetLab.act('PC1');NetLab.act('PC3');1")
    attend("!NetLab.INSP.joue", 8)
    k = js("NetLab.INSP.k")
    js("(%s).click();1" % (F % '[data-c=ap]'))
    ok('détaché : « Suivant » avance, l’enveloppe bouge ici', js("NetLab.INSP.k") == k + 1 and js("!!document.querySelector('#nlSvg .env')"), [k, js("NetLab.INSP.k")])
    js("NetLab.cols.ramene('cli');NetLab.setTool('sel');1")
    attend("!NetLab.cols.ext.cli", 4)
    clic(W + ' [data-simule]')
    ok('le lien mène à « Ce qui est simulé »', attend("/simulé/.test((document.querySelector('.pane.act')||{}).innerText||'')", 4))

    # ---------- Labs Cisco ----------
    def lab(i):
        js("document.querySelector('#navPages [data-tab=cisco]').click();(b=>{b&&b.offsetParent&&b.click()})(document.querySelector('#ciBack'));1")
        js("document.querySelector('#ciLabs [data-v=%s]').click();1" % i)

    lab('ros')
    Z = '#ciTr'
    avant = txt('#ciProg')
    clic('#ciInsp')
    ok('lab Cisco : l’onglet Trajet remplace le terminal', visible(Z) is True and visible('#ciOut') is False and 'Trajet' in txt('#ciDevs'), txt('#ciDevs'))
    ok('le formulaire donne le départ, l’arrivée et l’envoi', js("document.querySelectorAll('%s .in-f select').length" % Z) == 3)
    attend("!CiscoUI.insp.joue", 8)
    ok('avant la configuration, le trajet échoue et dit où', js("document.querySelector('%s .in-e').classList.contains('ko')" % Z), txt(Z))
    ok('la CLI reste à droite du schéma (Cisco)', js(COTE))
    ok('rien ne dépasse (Cisco)', js(DEBORDE % j(Z)) == '', js(DEBORDE % j(Z)))
    photo('inspecteur-cisco')
    ok('suivre un paquet ne valide rien', txt('#ciProg') == avant, avant + ' / ' + txt('#ciProg'))
    # le réseau change, puis « Annuler » : l'avertissement apparaît, puis disparaît
    js("document.querySelector('#ciDevs [data-o=SW1]').click();1")
    for c in ('enable', 'conf t', 'vlan 77', 'exit'):
        js("(()=>{const i=document.querySelector('#ciIn');i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));return 1})()" % j(c))
    js("document.querySelector('#ciDevs [data-o=\"*\"]').click();1")
    ok('réseau modifié : le trajet est annoncé périmé', js("!document.querySelector('#ciTrV').hidden"))
    js("[...document.querySelectorAll('#ciView .ci-plan .bar button')].find(b=>/Annuler/.test(b.textContent)).click();1")
    ok('« Annuler » : le trajet est de nouveau à jour', attend("document.querySelector('#ciTrV').hidden", 3) and visible(Z) is True)
    clic('#ciDevs [data-o]')
    ok('retour au terminal', visible('#ciOut') is True and visible(Z) is False and visible('#ciClr') is True and js("!document.querySelector('#ciSch .env')"))
    # un test tapé est repris
    ID = js("[...document.querySelectorAll('#ciSch .dv.pc')].map(g=>g.dataset.v)[0]")
    js("document.querySelector('#ciSch .dv[data-v=%s]').dispatchEvent(new MouseEvent('click',{bubbles:true}));1" % ID)
    js("(i=>{i.value='ping 10.9.9.9';i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector('#ciIn'));1")
    clic('#ciInsp')
    ok('le dernier ping tapé est repris', js("(f=>f.querySelector('[data-f=de]').value+' '+f.querySelector('[data-f=dst]').selectedOptions[0].text)(document.querySelector('%s .in-f'))" % Z) == ID + ' 10.9.9.9 (aucun appareil)', txt(Z))
    clic('#ciDevs [data-x="*"]')
    ok('fermer l’onglet Trajet', 'Trajet' not in txt('#ciDevs') and visible('#ciOut') is True)
    # Un dépannage ne donne pas la cause sans le demander
    lab('dep1')
    clic('#ciInsp')
    attend("!CiscoUI.insp.joue", 8)
    if js("CiscoUI.insp.t.ok"):
        ok('dépannage : le trajet par défaut échoue', False)
    ok('dépannage : l’explication se demande', 'compte comme une aide' in txt(Z + ' .in-pq') and 'Pourquoi' not in txt(Z), txt(Z))
    h = "(JSON.parse(localStorage.getItem('tssr2-cisco')).labs.dep1||{}).h||0"
    ok('aucune aide comptée avant', js(h) == 0, js(h))
    clic(Z + ' [data-pq]')
    ok('demandée : elle s’affiche et compte comme une aide', 'Pourquoi ça échoue' in txt(Z + ' .in-pq') and js(h) == 1, str(js(h)) + txt(Z + ' .in-pq'))
    photo('inspecteur-panne')
    ok('aucune erreur de page', not p.errs(), p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
