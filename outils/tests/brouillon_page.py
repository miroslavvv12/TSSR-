"""Le brouillon du dossier professionnel et les tickets qui changent : à l'écran, une réussite arrive dans le dossier, étiquetée « simulation », sans jamais se mêler aux vrais exemples.

    python outils/tests/brouillon_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[-900:], flush=True)


def T(c):
    return p.js('__T(%s)' % j(c))


def quand(c, s=4):
    """attend que l'expression soit vraie"""
    f = time.time() + s
    while time.time() < f:
        if T('!!(%s)' % c):
            return True
        time.sleep(.04)
    return False


txt = lambda s: T("(document.querySelector(%s)||{}).innerText||''" % j(s)).replace('\u2019', "'").replace('\u00a0', ' ')


def photo(n):
    if PHOTOS:
        time.sleep(.25)
        p.shot('%s/bro-%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def clic(sel, texte=None):
    r = T("(b=>b?(b.disabled?'inactif':(b.click(),'')):'absent')([...document.querySelectorAll(%s)].filter(b=>b.getClientRects().length)%s)" % (j(sel), ".find(b=>b.textContent.trim().replace(/\\u2019/g,\"'\").replace(/\\u00a0/g,' ').startsWith(%s))" % j(texte) if texte else '[0]'))
    if r:
        ok('clic sur %s %s' % (sel, texte or ''), False, r)


def ecrit(sel, v):
    T("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}))})([...document.querySelectorAll(%s)].find(e=>e.getClientRects().length));1" % (j(v), j(sel)))


def tape(sel, *cmds):
    for c in cmds:
        T("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector(%s));1" % (j(c), j(sel)))
        time.sleep(.03)


def va(k):
    clic('#pme [data-va="%s"]' % k)
    quand("PmeUI.vue==='%s'" % k)


ios = lambda *c: tape('#nlWin .term-in input', *c)
linux = lambda *c: tape('#lxIn', *c)
ps = lambda *c: tape('#wsIn', *c)
clair = lambda: p.js("document.documentElement.dataset.theme=%s;1" % j(THEME)) if THEME else None
MODS = "Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens','pme','sujets']).then(()=>1)"


def ouvre(suite=''):
    p.go('file:///' + d + '/essai.html' + suite)
    p.js("Porte.ouvre();1")
    clair()
    p.js(MODS)
    T("navBtn('pme').click();1")
    return quand("document.querySelector('#pmPick .pm-tk')", 15)


debord = lambda b: T("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('%s *')].filter(e=>e.getClientRects().length&&!e.closest('table,pre')).every(e=>e.getBoundingClientRect().right<=innerWidth+1)" % b)
# Mène un ticket jusqu'au bout par le moteur, comme un élève appliqué, puis ferme par le bouton
MENE = """(()=>{const p=PmeUI.P,t=PmeUI.S.t,K=Tickets,T=K.get(t.id),c=K.cause(t);%sT.cles.forEach(q=>K.demande(p,t,q));[].concat(c.h).forEach(h=>K.suppose(t,h,'oui'));K.suppose(t,T.hyp.find(h=>![].concat(c.h).includes(h.id)).id,'non');for(const [o,x] of [['PC-RH','ping 192.168.10.30'],['PC-RH','nslookup intranet.tssr.lan'],['SRV-DC1','Get-DnsServerResourceRecord -ZoneName tssr.lan']])Journal.fait(p,t,o,x);Journal.suit(p,t);c.sol(p,t.w);WsNet.net(p.A).cli.cache=[];Journal.suit(p,t);K.reessaie(p,t);Object.assign(t.rep,{u:'Bonjour, tout fonctionne de nouveau. Si cela recommence, prévenez-moi.',c:c.cause,a:c.fait,v:T.verifie,fu:1,fc:1});PmeUI.accueil();return c.cause})()"""


def ticket(i, seul, force, avant=''):
    T("PmeUI.commence('%s',%d,%s);1" % (i, seul, force))
    c = T(MENE % avant)
    clic('#pmFiche [data-fin]')
    quand("document.querySelector('.pm-fin')")
    return c


p = cdp.Page(new=True)
try:
    p.size(L, H)
    ok('la page s\'ouvre', ouvre())
    ok('sans filet : pas mis en avant avant deux réussites', T("!document.querySelector('.primary[data-hasard]')") and 'À faire après deux tickets' in txt('#pmPick'))
    T("navBtn('dp').click();1")
    ok('dossier : section vide, avec le chemin', 'Aucun pour l' in txt('#dpSims') and T("!!document.querySelector('#dpPme')"), txt('#dpSims'))
    clic('#dpPme')
    ok('le bouton mène à L\'entreprise', quand("document.querySelector('#pme').getClientRects().length"))
    # ---------- un autre message, une autre valeur ----------
    T("PmeUI.commence('intranet',0,{c:4,w:'nroux',vi:1,mi:1});1")
    F = txt('#pmFiche')
    ok('autre message, signé', 'Message de Nadia Roux' in F and "plus moyen d'avancer" in F and 'Nadia Roux, responsable RH' in F, F)
    photo('message')
    c = T(MENE % '')
    ok('autre valeur dans la cause', '192.168.10.13' in c, c)
    clic('#pmFiche [data-fin]')
    B = txt('.pm-fin') if quand("document.querySelector('.pm-fin')") else txt('#pmFiche')
    ok('bilan : la bonne valeur, et le brouillon annoncé', '192.168.10.13' in B and '192.168.10.31' not in B and 'étiqueté « simulation »' in B, B)
    # ---------- le brouillon ----------
    clic('[data-dp]')
    ok('le brouillon s\'ouvre', quand("document.querySelector('.dpsim')") and 'Simulation' in txt('.dpsim') and 'Simulation · Bloc 1' in txt('.dpform .eyebrow'), txt('#dpBody'))
    V = lambda k: T("document.querySelector('#dpBody [data-k=%s]').value" % k)
    ok('il raconte ce qui a été fait', 'nslookup intranet.tssr.lan, sur PC-RH' in V('taches') and '192.168.10.13' in V('taches') and 'inventée' in V('contexte') and 'Aucune vraie personne' in V('avec'), V('taches'))
    photo('brouillon')
    ok('rien ne dépasse, brouillon', debord('#dpBody'))
    ok('le texte copié commence par l\'étiquette', T("dpText(S.dp.find(e=>e.id===dpCur))").startswith('SIMULATION'))
    ecrit('#dpBody [data-k="contexte"]', 'Entreprise Dupont')
    ok('changer le contexte ne retire pas l\'étiquette', T("dpText(S.dp.find(e=>e.id===dpCur))").startswith('SIMULATION') and T("!!document.querySelector('.dpsim')"))
    # ---------- un vrai exemple, à part ----------
    clic('#dpReel')
    ok('l\'exemple réel part vide', V('titre') != '' and V('taches') == '' and V('contexte') == '' and T("!document.querySelector('.dpsim')"), txt('#dpBody'))
    clic('#dpBack')
    D = txt('#dpBody')
    ok('deux listes séparées', T("document.querySelectorAll('.tib .dpl button').length") == 1 and T("document.querySelectorAll('#dpSims .dpl button').length") == 1 and 'retouché par toi' in txt('#dpSims'), D)
    photo('dossier')
    ok('rien ne dépasse, dossier', debord('#dpBody'))
    # ---------- refaire la même panne ne remplace pas un texte retouché, une autre panne s'ajoute ----------
    T("navBtn('pme').click();1")
    ticket('intranet', 1, "{c:4,w:'pgirard'}")
    ok('texte retouché gardé', T("S.dp.filter(e=>e.sim).length") == 1 and T("S.dp.find(e=>e.sim).contexte") == 'Entreprise Dupont')
    ticket('session', 1, "{c:0,w:'pgirard',mi:2}")
    ok('une autre panne : un autre brouillon', T("S.dp.filter(e=>e.sim).map(e=>e.sim).join()") == 'intranet:adresse,session:verrou', T("S.dp.filter(e=>e.sim).map(e=>e.sim).join()"))
    clic('[data-ok]')
    ok('la carte compte les pannes trouvées', '1 panne trouvée sur 6' in txt('#pmPick') and '1 panne trouvée sur 4' in txt('#pmPick'), txt('#pmPick'))
    ok('le mode sans filet passe devant', T("!!document.querySelector('.primary[data-hasard]')"))
    photo('accueil')
    clic('[data-hasard]')
    ok('il est tiré parmi les moins faits, sans aide', T("PmeUI.S.t.seul") == 1 and T("['intranet','session'].includes(PmeUI.S.t.id)") is False, T("PmeUI.S.t.id"))
    ok('aucune erreur jusqu\'ici', not p.errs() and not p.js('__er.join(" / ")'), str(p.errs()) + str(p.js('__er.join(" / ")')))
    # ---------- tout est gardé après fermeture ----------
    T("save(),PmeUI.ecrit(),1")
    ouvre('?garde')
    ok('brouillons et ticket gardés', T("S.dp.length") == 3 and T("!!PmeUI.S.t"))
    # ---------- une idée tirée d'un lab est aussi une simulation ----------
    T("S.depBest={[DEP[0].id]:80};save();navBtn('dp').click();dpCur=null;dpRender();1")
    clic('#dpBody [data-idea]')
    ok('une idée de lab est étiquetée aussi', T("!!document.querySelector('.dpsim')") and T("dpText(S.dp.find(e=>e.id===dpCur))").startswith('SIMULATION'))
    ok('aucune erreur', not p.errs() and not p.js('__er.join(" / ")'), str(p.errs()) + str(p.js('__er.join(" / ")')))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(bool(mal))
