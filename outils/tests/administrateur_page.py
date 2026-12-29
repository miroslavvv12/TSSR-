"""Le niveau administrateur, à l'écran : préparer un changement et le faire relire, intervenir dans une fenêtre, revenir en arrière, clore ; conduire un incident grave.

    python outils/tests/administrateur_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
        p.shot('%s/adm-%s-%s-%d.png' % (PHOTOS, n, THEME, L))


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


debord = lambda: T("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#pmPick .pm-main *')].filter(e=>e.getClientRects().length&&!e.closest('.pm-plan,table,pre')).every(e=>e.getBoundingClientRect().right<=innerWidth+1)")
p = cdp.Page(new=True)
try:
    p.size(L, H)
    ok('la page s\'ouvre', ouvre())
    G = T("[...document.querySelectorAll('.pm-tete h3')].map(e=>e.textContent).join()")
    ok('le groupe Administrateur est là', 'Administrateur' in G, G)
    photo('accueil')
    # ---------- préparer ----------
    T("PmeUI.admin('changement',0,{s:0,v:0,r:.3}),1")
    ok('la demande est affichée', 'SRV-WEB en 192.168.10.35' in txt('#pmPick .pm-msg'), txt('#pmPick .pm-msg'))
    ok('un seul choix de créneau, plusieurs services', T("document.querySelectorAll('[data-cr]').length") == 5 and T("document.querySelectorAll('[data-im]').length") == 6)
    photo('preparer')
    ok('rien ne dépasse, préparer', debord())
    clic('[data-im="0"]')
    clic('[data-cr="4"]')
    ok('le créneau choisi est marqué', T("document.querySelector('[data-cr=\"4\"]').getAttribute('aria-pressed')") == 'true')
    ecrit('[data-t="an"]', 'L\'intranet sera coupé, désolé.')
    ecrit('[data-t="ra"]', 'Si ça ne marche pas après une heure, je remets les copies et je préviens Alice.')
    clic('[data-asou]')
    A = txt('#pmPick .pm-qr')
    ok('Alice refuse et dit quoi revoir', all(x in A for x in ("Je ne peux pas encore accepter", 'Qui sera coupé', 'Le créneau', "L'annonce")), A)
    ok('elle ne donne pas la réponse', 'Jeudi' not in A and "à l'agence" not in A, A)
    ok('le texte tapé est gardé', T("document.querySelector('[data-t=an]').value").startswith("L'intranet"))
    photo('alice')
    # ranger les étapes avec les boutons
    for cible in range(6):
        for _ in range(8):
            o = T("[...document.querySelectorAll('.pm-or li span')].map(e=>Admin.CH[0].E.findIndex(x=>typo(x)===e.textContent||x===e.textContent))")
            if o.index(cible) == cible:
                break
            clic('[data-mv="%d:-1"]' % o.index(cible))
    ok('les étapes se rangent', o == [0, 1, 2, 3, 4, 5], o)
    clic('[data-im="1"]')
    clic('[data-cr="3"]')
    ecrit('[data-t="an"]', 'Jeudi à 18 h 15, l\'intranet sera coupé pendant une heure environ.')
    clic('[data-asou]')
    ok('Alice accepte : la fenêtre commence', quand("document.querySelector('[data-afin]')") and '18 h 15' in txt('#pmPick .pm-hor'), txt('#pmPick'))
    photo('intervenir')
    ok('rien ne dépasse, intervenir', debord())
    # ---------- intervenir ----------
    clic('[data-acop="SRV-WEB"]')
    clic('[data-acop="SRV-DC1"]')
    ok('deux copies, l\'heure avance', T("document.querySelectorAll('[data-arem]').length") == 2 and '18 h 15' not in txt('#pmPick .pm-hor'), txt('#pmPick .pm-cop'))
    va('net')
    T("NetLab.act('PC-ADMIN');1")
    ok('la demande reste lisible près de la machine', '192.168.10.35' in T("document.querySelector('#nlBrief [data-dem]').textContent"))
    ok('le plan suit dans la colonne', T("document.querySelectorAll('#pme [data-ab] .pm-or li').length") >= 6)
    va('lin')
    linux("sudo sed -i 's/192.168.10.30/192.168.10.35/' /etc/network/interfaces", 'tssr', 'sudo systemctl restart networking', 'ip a')
    ok('SRV-WEB a sa nouvelle adresse', T("PmeUI.P.L.net.ifs.enp0s3.ad[0][0]") == '192.168.10.35')
    photo('machine')
    clic('#pme [data-ab] [data-ctl]')
    ok('l\'essai montre ce qui manque', T("document.querySelectorAll('#pme [data-ab] .pm-ctl li:not(.ok)').length") >= 2, txt('#pme [data-ab]'))
    clic('#pme [data-af]')
    ok('retour au plan', quand('!PmeUI.vue') and T("!!document.querySelector('[data-afin]')"))
    clic('[data-afin]')
    ok('on ne part pas à moitié changé', 'ni le nouveau réglage ni' in txt('#pmPick .pm-al'), txt('#pmPick .pm-al'))
    photo('moitie')
    # ---------- reprendre après fermeture ----------
    ouvre('?garde')
    ok('l\'intervention est retrouvée', T("!!document.querySelector('[data-afin]')") and T("PmeUI.P.L.net.ifs.enp0s3.ad[0][0]") == '192.168.10.35')
    # le DNS
    va('srv')
    ps('Remove-DnsServerResourceRecord -ZoneName tssr.lan -Name srv-web -RRType A -Force', 'Add-DnsServerResourceRecordA -ZoneName tssr.lan -Name srv-web -IPv4Address 192.168.10.35')
    clic('#pme [data-ab] [data-af]')
    quand('!PmeUI.vue')
    T("(W=>{W.net(PmeUI.P.A).cli.cache=[]})(WsNet),1")
    clic('[data-ctl]')
    ok('l\'essai est tout bon', T("document.querySelectorAll('#pmPick .pm-ctl li.ok').length") == 4, txt('#pmPick .pm-ctl'))
    clic('[data-afin]')
    ok('le changement est en place', 'Le changement est en place' in txt('#pmPick .ci-done'), txt('#pmPick'))
    # ---------- clore ----------
    clic('[data-dl="0"]')
    clic('[data-dl="3"]')
    ecrit('[data-t="fi"]', 'C\'est terminé, tout fonctionne. Prévenez-moi en cas de problème.')
    ecrit('[data-t="c"]', 'SRV-WEB est en 192.168.10.35 et le DNS est corrigé.')
    clic('[data-aclos]')
    ok('la relecture dit ce qui manque', 'pas trouvé' in txt('#pmPick .pm-pts'), txt('#pmPick .pm-pts'))
    photo('clore')
    ecrit('[data-t="c"]', 'SRV-WEB est en 192.168.10.35 et le DNS est corrigé. Vérifié : la page s\'ouvre partout. Retour en arrière : remettre les copies.')
    clic('[data-aclos]')
    ok('le bilan s\'affiche', quand("document.querySelector('.pm-fin')") and 'sur 20' in txt('.pm-fin'), txt('#pmPick'))
    ok('l\'entreprise retrouve ses réglages', T("PmeUI.P.L.net.ifs.enp0s3.ad[0][0]") == '192.168.10.30')
    B = txt('.pm-fin .pm-note')
    ok('la première demande refusée compte', 'Alice a trouvé à redire' in B, B)
    ok('ouvrir une fenêtre n\'est pas un test', 'pas regardé l\'état de départ' in B, B)
    photo('bilan')
    ok('rien ne dépasse, bilan', debord())
    ok('enregistré comme réussi', T("PROG.fait('pme','changement')!==false") and T("document.querySelectorAll('.pm-tk').length") >= 0)
    # ---------- retour en arrière ----------
    T("PmeUI.admin('changement',1,{s:1,v:0,r:.3}),1")
    ok('sans aide : pas d\'indice', T("!document.querySelector('[data-aa]')"))
    T("(a=>{a.im=[1,2];a.cr=0;a.or=[0,1,2,3,4,5,6];a.rep.an='Lundi à 18 h 15, la liaison de l\\'agence sera coupée une heure.';a.rep.ra='Je remets les copies après une heure et je préviens Alice.'})(PmeUI.S.a),PmeUI.accueil(),1")
    clic('[data-asou]')
    clic('[data-acop="R-AGENCE"]')
    va('net')
    T("NetLab.act('R-AGENCE');1")
    ios('enable', 'configure terminal', 'interface s0/0/0', 'ip address 10.0.1.2 255.255.255.252', 'end')
    clic('#pme [data-ab] [data-af]')
    quand('!PmeUI.vue')
    clic('[data-arem="R-AGENCE"]')
    clic('[data-arem="R-AGENCE"]', 'Confirmer')
    clic('[data-afin]')
    ok('retour en arrière reconnu', 'Le changement est reporté' in txt('#pmPick .ci-done'), txt('#pmPick'))
    photo('retour')
    clic('[data-astop]') if T("!!document.querySelector('[data-astop]')") else None
    # ---------- incident grave ----------
    T("PmeUI.admin('incident',0,{s:0}),1")
    ok('tout le monde appelle', 'plus rien' in txt('#pmPick [data-afile]'), txt('#pmPick [data-afile]'))
    photo('incident')
    ok('rien ne dépasse, incident', debord())
    clic('[data-gr="I:2"]')
    clic('[data-gr="U:2"]')
    ok('priorité P1', 'Priorité P1' in txt('#pmPick [data-afile]'))
    ecrit('[data-t="ms"]', 'L\'intranet et Internet sont coupés. Je m\'en occupe. Prochain message à 9 h 40.')
    clic('[data-ams]')
    ok('message noté, échéance repoussée', '9 h 05' in txt('#pmPick .pm-ev') and 'Prochain message attendu avant' in txt('#pmPick [data-afile]'), txt('#pmPick .pm-ev'))
    va('net')
    T("NetLab.act('SW-SIEGE');1")
    ios('enable', 'show spanning-tree vlan 10', 'configure terminal', 'interface f0/20', 'shutdown', 'exit', 'spanning-tree vlan 10', 'end', 'copy running-config startup-config', '')
    ok('tout remarche', quand("PmeUI.S.a.re!=null"), txt('#pme [data-ab]'))
    photo('retabli')
    va('net')
    T("NetLab.act('SW-ETAGE');1")
    ios('enable', 'configure terminal', 'spanning-tree vlan 10', 'end', 'copy running-config startup-config', '')
    clic('#pme [data-ab] [data-af]')
    quand('!PmeUI.vue')
    clic('[data-aclot]')
    ok('pas de fin sans message', 'dit aux gens' in txt('#pmPick .pm-al'), txt('#pmPick'))
    ecrit('[data-t="ms"]', 'Tout fonctionne de nouveau. Prévenez-moi en cas de problème.')
    clic('[data-ams]')
    clic('[data-aclot]')
    ok('incident terminé, reste le bilan', 'Reste à en tirer une leçon' in txt('#pmPick .ci-done'), txt('#pmPick'))
    ecrit('[data-t="c"]', 'Une boucle entre les deux switchs. Second câble coupé, spanning-tree remis.')
    ecrit('[data-t="a"]', 'Tester et faire relire chaque changement avant de partir.')
    clic('[data-aclos]')
    ok('bilan de l\'incident', quand("document.querySelector('.pm-fin')") and 'spanning-tree' in txt('.pm-fin') and 'sur 20' in txt('.pm-fin'), txt('#pmPick'))
    photo('incident-bilan')
    ok('rien ne dépasse, bilan de l\'incident', debord())
    clic('[data-ok]')
    ok('retour à l\'accueil', quand("document.querySelectorAll('.pm-tk').length==10"))
    ok('aucune erreur', not p.errs() and not p.js('__er.join(" / ")'), str(p.errs()) + str(p.js('__er.join(" / ")')))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(bool(mal))
