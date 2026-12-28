"""Routes statiques au hasard jouées à l'écran dans « Monter un réseau » : liste, correction ligne par ligne, ce que chaque aide coûte, autre réseau, version sans aide, sauvegarde.

    python outils/tests/routes_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
buts = lambda: js("[...document.querySelectorAll('#nlBrief .nl-goals>li')].map(l=>l.classList.contains('ok')?'x':'-').join('')")
retour = lambda: js("[...document.querySelectorAll('#nlBrief .nl-ret')].filter(e=>e.getClientRects().length).map(e=>e.innerText).join(' / ')").replace('\u00a0', ' ').replace('\u202f', ' ')
DEBORDE = """(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');for(const s of ['#nlBrief','#nlWin']){const z=document.querySelector(s);if(!z||!z.offsetParent)continue;const r=z.getBoundingClientRect().right;
  for(const e of z.querySelectorAll('*'))if(e.getClientRects().length&&!e.closest('.nl-tw')&&!e.closest('.sr-only')&&!e.closest('pre')&&e.getBoundingClientRect().right>r+1)o.push(s+' '+(e.className||e.tagName))}return o.slice(0,5).join()})()"""


def photo(n):
    if PHOTOS:
        time.sleep(.2)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def tape(app, lignes):
    js("NetLab.act(%s);1" % j(app))
    js("(b=>b&&b.click())([...document.querySelectorAll('#nlWin [data-tb]')].find(b=>b.dataset.tb==='cli'));1")
    for c in lignes.split(';'):
        js("(i=>{i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector('#nlIn'));1" % j(c.strip()))


cor = lambda: txt('#nlCorB')
aide = lambda i: js("((JSON.parse(localStorage.getItem(PROG.nom('netlab'))||'{}').ex||{})[%s]||{}).h" % j(i))
graine = lambda: js("NetLab.N.v.c")


def resous(sauf=''):
    """Les routes de la solution, sur chaque routeur sauf un"""
    for r, L in json.loads(js("JSON.stringify(Object.entries(NetExos.E.find(e=>e.id===document.querySelector('#nlView').dataset.lab).f(NetLab.N.v).sol.cli))")):
        if r != sauf:
            tape(r, 'enable;conf t;' + ';'.join(L) + ';end')


def fini():
    a, z = json.loads(js("(X=>JSON.stringify([X[0].nm,CiscoSim.n2ip(X[X.length-1].pc)]))(NetExos.ROUTES.tire(NetExos.ROUTES.NIV.findIndex(n=>n.id===document.querySelector('#nlView').dataset.lab),NetLab.N.v.c).lans)"))
    tape(a, 'tracert ' + z)


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.theme(THEME or 'light')
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();1")
    clic('#nlList [data-fam=has]')
    ok('le filtre montre les cinq niveaux, et rien d’autre', js("[...document.querySelectorAll('#nlList .sc')].filter(e=>e.getClientRects().length).map(e=>e.dataset.id).join()") == 'r-2,r-3,r-masq,r-def,r-4', js("[...document.querySelectorAll('#nlList .sc')].filter(e=>e.getClientRects().length).map(e=>e.dataset.id).join()"))
    ok('la liste ne dépasse pas', js("document.documentElement.scrollWidth<=innerWidth") is True)
    photo('r-liste')

    # ---------- Sans ouvrir d'aide ----------
    js("NetLab.openEx('r-2');1")
    ok('la notion est ouverte, avec le cours et la source', js("document.querySelector('#nlNot').open") is True and 'Cours « Les routeurs »' in txt('#nlNot').replace('\u00a0', ' ').replace('\u202f', ' ') and 'Hors cours' not in txt('#nlNot'), txt('#nlNot')[-300:])
    ok('au départ : rien de validé, aucun retour, correction fermée', buts() == '---' and retour() == '' and cor() == '', buts() + retour())
    photo('r-depart')
    resous('R2')
    ok('R1 est validé, R2 non', buts() == 'x--', buts())
    resous('R1')
    fini()
    ok('tout est validé', buts() == 'xxx', buts())
    ok('réussi sans aide : « Autonome »', 'Autonome' in txt('#nlPr'), txt('#nlPr'))
    clic('#nlCor')
    ok('une fois réussi, la correction est gratuite et montre l’autre réponse', aide('r-2') == 0 and cor().count('✓ Juste') == 2 and cor().count('Aussi juste') == 2, [aide('r-2'), cor()])
    ok('rien ne dépasse, bilan', js(DEBORDE) == '', js(DEBORDE))
    photo('r-bilan')

    # ---------- Autre réseau ----------
    clic('#nlAutre')
    ok('« Autre réseau » : d’autres adresses, avec les aides', graine() != 1 and js("!NetLab.N.v.sans") is True and buts() == '---' and js("!!document.querySelector('.nl-goals details')") is True, graine())
    ok('la correction s’est refermée', cor() == '', cor())
    clic('#nlNew')
    ok('« Variante sans aide » : aucun indice', js("NetLab.N.v.sans") == 1 and js("!document.querySelector('.nl-goals details')") is True)
    g = graine()
    clic('#nlAutre')
    ok('« Autre réseau » reste sans aide', graine() != g and js("NetLab.N.v.sans") == 1)
    clic('#nlCor')
    ok('sans aide, corriger compte : les aides reviennent', aide('r-2') == 1 and js("!!document.querySelector('.nl-goals details')") is True and "R1 : rien d'écrit" in cor().replace('\u00a0', ' ') and cor().count('✗ Manque') == 2, [aide('r-2'), cor()])
    resous()
    fini()
    ok('réussi après une correction : « Guidé »', 'Guidé' in txt('#nlPr'), txt('#nlPr'))

    # ---------- Une correction, ligne par ligne ----------
    js("NetLab.openEx('r-masq');1")
    P = json.loads(js("JSON.stringify((X=>({fin:NetExos.ROUTES.precises(X.R[0]),milieu:X.R[1].but.map(b=>[CiscoSim.n2ip(b.l.n),CiscoSim.n2ip(CiscoSim.pmask(b.l.p)),CiscoSim.n2ip(b.v.nh)])}))(NetExos.ROUTES.tire(2,1)))"))
    m = P['milieu']
    tape('R1', 'enable;conf t;%s;end' % P['fin'][0])
    ok('une route sur deux : le retour les compte, sans dire laquelle', retour() == 'Sur R1 : 1 route juste et 1 route manquante.', retour())
    tape('R2', 'enable;conf t;ip route %s %s %s;ip route %s %s %s;end' % (m[0][0], m[0][1], m[1][2], m[1][0], m[1][1], m[1][2]))
    clic('#nlCor')
    t = cor().replace('\u00a0', ' ').replace('\u202f', ' ')
    ok('le mauvais côté est expliqué, la ligne juste aussi', '✗ Faux ip route ' + m[0][0] in t.replace('\n', ' ') and 'Mauvais côté' in t and t.count('✓ Juste') == 2 and 'TTL' in t, t)
    ok('la commande qui corrige est repliée', js("[...document.querySelectorAll('#nlCorB details')].every(x=>!x.open)") is True and aide('r-masq') == 1, aide('r-masq'))
    ok('rien ne dépasse, correction ouverte', js(DEBORDE) == '', js(DEBORDE))
    photo('r-correction')
    js("(e=>{e.open=true})(document.querySelector('#nlCorB details[data-g=\"1\"]'));1")
    time.sleep(.2)
    ok('l’ouvrir compte comme une réponse', aide('r-masq') == 2, aide('r-masq'))
    F = txt('#nlCorB details[data-g="1"] pre')
    tape('R2', 'conf t;%s;end' % ';'.join(F.split('\n')))
    ok('la commande proposée répare, la correction suit', 'R2 : tout est juste' in cor().replace('\u00a0', ' ') and buts() == '-x--', [buts(), cor()])

    # ---------- Les deux derniers niveaux ----------
    js("NetLab.openEx('r-def');1")
    resous()
    fini()
    ok('une seule route aux deux bouts', buts() == 'xxxx', buts() + retour())
    js("NetLab.openEx('r-4');1")
    ok('quatre routeurs : rien ne dépasse', js(DEBORDE) == '', js(DEBORDE))
    photo('r-quatre')
    resous()
    fini()
    ok('quatre routeurs : tout est validé', buts() == 'xxxxx', buts() + retour())
    clic('#nlNew')
    g = graine()
    tape('R1', 'enable;conf t;ip route 192.0.2.0 255.255.255.0 192.0.2.1;end')
    p.go('file:///' + d + '/essai.html?garde')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();NetLab.openEx('r-4');1")
    ok('après un rechargement : le même réseau, la même ligne', graine() == g and js("NetLab.N.devs.R1.routes.length") == 1 and '1 route fausse' in retour(), [g, graine(), retour()])
    ok('aucune erreur dans la page', not p.errs(), p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
