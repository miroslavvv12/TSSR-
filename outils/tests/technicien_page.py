"""Les tickets de niveau technicien, à l'écran : groupe à part, panne chez le fournisseur prouvée puis transmise, piste d'Alice, deux pannes à la fois, note sur six critères.

    python outils/tests/technicien_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
        p.shot('%s/tec-%s-%s-%d.png' % (PHOTOS, n, THEME, L))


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


def neuf(i, c, w, seul=0):
    T("PmeUI.quitte();PmeUI.S.t=null;PmeUI.ecrit();PmeUI.accueil();1")
    if T("!document.querySelector('#pmPick .foot [data-neuf]')"):
        clic('#pmPick [data-pg="hist"]')
    clic('#pmPick .foot [data-neuf]')
    clic('#pmPick .foot [data-neuf]')
    clic('#pmPick [data-pg="jour"]')
    T("PmeUI.commence('%s',%d,{c:%d,w:'%s'});1" % (i, seul, c, w))


def large(b):
    """rien ne dépasse du bloc"""
    return T("[...document.querySelectorAll('%s .pm-esc,%s .pm-esc *')].filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().right<=document.querySelector('%s').getBoundingClientRect().right+1)" % (b, b, b))


p = cdp.Page(new=True)
try:
    p.size(L, H)
    ok('la page s\'ouvre', ouvre())
    G = T("[...document.querySelectorAll('#pmPick .pm-tks')].map(g=>g.previousElementSibling.querySelector('h3').textContent+':'+g.querySelectorAll('.pm-tk').length).join()")
    ok('trois groupes, du support à l\'administrateur', G == 'Support:5,Technicien:3,Administrateur:2', G)
    T("document.querySelectorAll('#pmPick .pm-tks')[1].previousElementSibling.scrollIntoView();1")
    photo('accueil')
    clic('#pmPick [data-pg="doc"]')
    ok('la documentation dit qui appeler', all(x in txt('#pmPick') for x in ('LRV-2291', 'Fournisseur d\'accès', '8.8.8.8')), txt('#pmPick'))
    photo('documentation')
    clic('#pmPick [data-pg="jour"]')

    # ---------- un ticket de support ne propose pas de passer la main ----------
    T("PmeUI.commence('intranet',0,{c:1,w:'nroux'});1")
    ok('support : pas de « Passer la main »', T("!document.querySelector('.pm-esc')") is True)

    # ---------- la panne est chez le fournisseur ----------
    neuf('internet', 0, 'nroux')
    clic('#pmFiche [data-q="0"]')
    clic('#pmFiche [data-q="1"]')
    clic('#pmFiche [data-hp="fai"]')
    clic('#pmFiche [data-hp="sortie"]')
    va('net')
    T("NetLab.act('R-SIEGE');1")
    ios('enable', 'show ip interface brief')
    ok('la prise du fournisseur est muette', T("/0\\/1\\s+203[^\\n]*down\\s+down/.test(document.querySelector('#nlWin .term').textContent)") is True, txt('#nlWin'))
    T("document.querySelector('#nlBrief .pm-esc').open=true;1")
    clic('#nlBrief [data-ea="fai"]')
    ok('le bloc reste ouvert, la main est dans le message', T("document.activeElement.matches('[data-ex]')&&document.querySelector('#nlBrief .pm-esc').open") is True, T("document.activeElement.outerHTML.slice(0,160)"))
    clic('#nlBrief [data-ee]')
    ok('message vide : rien ne part', T("(PmeUI.S.t.es.L||[]).length") == 0)
    ecrit('#nlBrief [data-ex]', 'Bonjour, Internet ne marche plus. <img src=x onerror=alert(1)>')
    clic('#nlBrief [data-ee]')
    ok('message incomplet : renvoyé, texte affiché sans être exécuté', 'il nous manque' in txt('#nlBrief .pm-ech') and '<img src=x' in txt('#nlBrief .pm-ech') and T("!nlBrief.querySelector('img')") is True, txt('#nlBrief .pm-esc'))
    ecrit('#nlBrief [data-ex]', 'Bonjour, contrat LRV-2291. Internet est coupé depuis ce matin 8 h. Sur notre routeur, Gi0/1 est down/down, câble branché. Pouvez-vous vérifier la ligne ?')
    T("document.querySelector('#nlBrief [data-ee]').scrollIntoView({block:'end'});1")
    photo('escalade')
    ok('le bloc tient dans la colonne', large('#nlBrief') is True)
    clic('#nlBrief [data-ee]')
    ok('dossier complet : réparé chez eux', T("PmeUI.S.t.es.L.map(e=>e.k).join()") == 'manque,ok' and T("PmeUI.S.t.j.some(e=>e.k==='m')") is False, T("JSON.stringify(PmeUI.S.t.es)"))
    ios('show ip interface brief', 'ping 8.8.8.8')
    ok('et la prise se rallume sur le routeur', T("/0\\/1\\s+203[^\\n]*up\\s+up/.test(document.querySelector('#nlWin .term').textContent)") is True and '80 percent (4/5)' in txt('#nlWin'), txt('#nlWin'))
    clic('#nlBrief [data-ess]')
    ok('Nadia confirme', T("PmeUI.S.t.vu") == 1 and 'Merci' in txt('#nlBrief'), txt('#nlBrief'))
    clic('#nlBrief [data-hv="fai:oui"]')
    clic('#nlBrief [data-hv="sortie:non"]')
    time.sleep(.6)

    # ---------- fermer et rouvrir : le message envoyé est toujours là ----------
    ouvre('?garde')
    ok('après un redémarrage : les échanges sont gardés', quand("document.querySelector('#pmFiche')") and T("document.querySelectorAll('#pmFiche .pm-ech').length") == 2 and T("Pont.web('PC-RH','http://www.exemple.fr').k") == 'page', txt('#pmFiche'))
    ecrit('#pmFiche [data-r="u"]', "Bonjour, Internet fonctionne de nouveau. La panne était chez notre fournisseur, votre poste n'y est pour rien. Prévenez-moi si cela recommence.")
    clic('#pmFiche [data-env="fu"]')
    ecrit('#pmFiche [data-r="c"]', "Panne chez le fournisseur d'accès : la ligne était éteinte, Gi0/1 de R-SIEGE down/down.")
    ecrit('#pmFiche [data-r="a"]', 'Ticket ouvert chez le fournisseur avec nos tests. Rien changé chez nous.')
    ecrit('#pmFiche [data-r="v"]', "Les sites Internet s'ouvrent au siège et à l'agence.")
    clic('#pmFiche [data-env="fc"]')
    ok('quatre étapes', '4 étapes sur 4' in txt('#pmFiche'), txt('#pmFiche'))
    clic('#pmFiche [data-fin]')
    ok('bilan : la cause est nommée, six critères', quand("document.querySelector('.pm-fin')") and 'Panne chez le fournisseur' in txt('.pm-fin') and 'Passer la main, ou non' in txt('.pm-note') and T("PmeUI.S.fin.nt?PmeUI.S.fin.nt.dem.length:6") == 6, txt('.pm-fin'))
    ok('message incomplet : un point sur deux, pas zéro', T("/Passer la main, ou non[^]*?1 sur 2/.test(document.querySelector('.pm-note').textContent.replace(/\\u00a0/g,' '))||/Passer la main, ou non[^]*?1 ?\\/ ?2/.test(document.querySelector('.pm-note').textContent.replace(/\\u00a0/g,' '))") is True, txt('.pm-note'))
    ok('NET1 n\'est pas reproché', 'NET1' not in txt('.pm-note'), txt('.pm-note'))
    ok('rien changé chez nous : c\'est dit', 'Tu n\'as rien changé chez nous' in txt('.pm-note'), txt('.pm-note'))
    photo('bilan')
    clic('#pmPick [data-ok]')

    # ---------- la même plainte, mais c'est chez nous : le fournisseur refuse, Alice oriente ----------
    neuf('internet', 3, 'spetit')
    clic('#pmFiche [data-q="0"]')
    va('net')
    T("NetLab.act('R-SIEGE');1")
    ios('enable', 'ping 203.0.113.1', 'ping 8.8.8.8')
    T("document.querySelector('#nlBrief .pm-esc').open=true;1")
    clic('#nlBrief [data-ea="fai"]')
    ecrit('#nlBrief [data-ex]', 'Bonjour, contrat LRV-2291. Internet coupé depuis 8 h. Ping 8.8.8.8 depuis le routeur testé.')
    clic('#nlBrief [data-ee]')
    ok('le fournisseur renvoie', 'de votre côté' in txt('#nlBrief .pm-ech'), txt('#nlBrief .pm-esc'))
    clic('#nlBrief [data-ea="alice"]')
    ecrit('#nlBrief [data-ex]', "Bonjour Alice, Internet ne marche plus. Le ping vers 8.8.8.8 passe depuis R-SIEGE. Tu peux m'aider ?")
    clic('#nlBrief [data-ee]')
    ok('Alice oriente, et c\'est compté comme un indice', T("PmeUI.S.t.es.L[1].k") == 'aide' and T("PmeUI.S.t.am") == 1 and 'NAT' not in txt('#nlBrief .pm-esc'), txt('#nlBrief .pm-esc'))
    T("[...document.querySelectorAll('#nlBrief .pm-ech')].pop().scrollIntoView({block:'center'});1")
    photo('alice')
    ios('configure terminal', 'interface g0/1', 'ip nat outside', 'end', 'write memory')
    clic('#nlBrief [data-ess]')
    ok('réparé par le NAT', T("PmeUI.S.t.vu") == 1, txt('#nlBrief'))

    # ---------- deux pannes à la fois, sur deux systèmes ----------
    neuf('coupure', 1, 'nroux')
    clic('#pmFiche [data-q="0"]')
    clic('#pmFiche [data-q="1"]')
    ok('qui voit quoi : deux plaintes différentes', 'Julie' in txt('#pmFiche') and 'ni l\'intranet ni Internet' in txt('#pmFiche'), txt('#pmFiche'))
    clic('#pmFiche [data-ess]')
    photo('coupure')
    va('srv')
    ps('Get-Service DHCPServer', 'Set-Service DHCPServer -StartupType Automatic; Start-Service DHCPServer')
    quand("PmeUI.S.t.j.some(e=>e.k==='m')")
    clic('#wsBrief [data-g="0"]')
    clic('#wsBrief [data-ess]')
    ok('la plainte a changé', "Ce n'est plus la même chose" in txt('#wsBrief'), txt('#wsBrief'))
    va('lin')
    linux('sudo systemctl enable --now nginx', 'tssr')
    clic('#lxPme [data-ess]')
    ok('les deux réparées', T("PmeUI.S.t.vu") == 1, txt('#lxPme'))
    ok('le bloc tient aussi dans la colonne de Linux', large('#lxPme') is True)
    T("document.querySelector('#lxPme .pm-esc').scrollIntoView({block:'center'});1")
    photo('coupure-linux')

    # ---------- l'agence : pare-feu Linux ----------
    neuf('agence', 3, 'tleroy')
    va('net')
    T("NetLab.act('PC-AG1');1")
    clic('#nlWin [data-tb="web"]')
    clic('#nlWin .pm-nav .btn')
    ok('PC-AG1 : l\'intranet ne vient pas', 'Planning' not in txt('#nlWin .pm-web'), txt('#nlWin'))
    va('lin')
    linux('sudo nft list ruleset', 'tssr')
    ok('la règle se lit sur SRV-WEB', 'dport 80 drop' in txt('#lxOut'), txt('#lxOut'))
    linux("sudo sed -i '/dport 80 drop/d' /etc/nftables.conf", 'sudo systemctl restart nftables')
    clic('#lxPme [data-ess]')
    ok('l\'agence travaille', T("PmeUI.S.t.vu") == 1, txt('#lxPme'))
    ok('aucune erreur', not p.errs() and not p.js('__er.join(" / ")'), str(p.errs()) + str(p.js('__er.join(" / ")')))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(bool(mal))
