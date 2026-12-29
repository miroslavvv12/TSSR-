"""L'entreprise simulée, à l'écran : visite, câble débranché vu depuis Windows et Linux, ticket traité de bout en bout, reprise après fermeture, labs ordinaires intacts.

    python outils/tests/entreprise_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:600], flush=True)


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
        p.shot('%s/pme-%s-%s-%d.png' % (PHOTOS, n, THEME, L))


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
AUTRES = "JSON.stringify(['netlab','linux','winsrv','winsrv-run'].map(k=>localStorage.getItem(PROG.nom(k))))"

p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    clair()
    T("navBtn('pme').click();1")
    ok('la page attend ses modules, puis s\'affiche', quand("document.querySelector('#pmPick .pm-tk')", 15), txt('#pme'))
    p.js("Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens','pme','sujets']).then(()=>1)")
    avant = T(AUTRES)
    ok('accueil', 'Menuiserie Lorvanel' in txt('#pmPick') and '0 sur 11' in txt('#pmPick') and T("document.querySelectorAll('.pm-tk').length") == 10 and T("document.querySelectorAll('.pm-mc button').length") == 4, txt('#pmPick'))
    photo('accueil')
    clic('#pmPick [data-pg="doc"]')
    ok('documentation', all(x in txt('#pmPick') for x in ('192.168.10.30', 'SW-SIEGE, Fa0/2', 'intranet.tssr.lan', 'visiteurs', 'DL_Compta_M', 'Bienvenue2026!')), txt('#pmPick'))
    photo('documentation')
    clic('#pmPick [data-pg="jour"]')

    # ---------- la promesse du lot : débrancher un câble ----------
    clic('.pm-mc [data-va="net"]')
    ok('le plan s\'ouvre dans la page', quand("PmeUI.vue==='net'") and T("nlView.closest('section').id") == 'pme' and 'Visite libre' in txt('#nlBrief'), txt('#nlBrief'))
    ok('18 appareils, aucun à poser', T("document.querySelectorAll('#nlSvg .dv').length") == 18 and T("getComputedStyle(nlAdd).display") == 'none', T("document.querySelectorAll('#nlSvg .dv').length"))
    photo('plan')
    T("NetLab.setTool('del');NetLab.act('IMP1');1")
    ok('une machine ne se supprime pas', T("!!NetLab.N.devs.IMP1") is True and 'restent en place' in txt('#nlMsg'), txt('#nlMsg'))
    T("NetLab.setTool('sel');1")
    T("NetLab.act('SRV-WEB');1")
    ok('machine du plan', 'voyant allumé' in txt('#nlWin') and '192.168.10.30' in txt('#nlWin'), txt('#nlWin'))
    T("(l=>{l[4]=1})(NetLab.N.links.find(l=>l.includes('SRV-WEB')));1")
    T("NetLab.act('PC-RH');NetLab.act('SRV-WEB');1")
    ok('câble débranché : voyant éteint', 'voyant éteint' in txt('#nlWin'), txt('#nlWin'))
    clic('#nlWin [data-o]')
    ok('ouvrir la machine : SRV-WEB', quand("PmeUI.vue==='lin'") and 'srv-web' in txt('#lxOut') and 'Visite libre' in txt('#lxPme') and T("lxBrief.hidden") is True, txt('#lxView'))
    linux('ip link', 'ping -c 1 192.168.10.10')
    ok('vu de Linux : injoignable', 'NO-CARRIER' in txt('#lxOut') and '100% packet loss' in txt('#lxOut'), txt('#lxOut'))
    photo('linux-coupe')
    va('cli')
    clic('.labtools .b-cli') if T("document.querySelector('#wsPs1').hidden") else None
    clic('#wsOng [role=tab]', 'CLI') if T("document.querySelectorAll('#wsOng [role=tab]').length") > 1 else None
    ps('ping 192.168.10.30')
    ok('vu de Windows : injoignable', quand("/Impossible de joindre l.h.te de destination[^]*Statistiques/.test(wsOut.textContent)", 15), txt('#wsOut'))
    photo('windows-coupe')
    va('net')
    T("(l=>{l.length=4})(NetLab.N.links.find(l=>l.includes('SRV-WEB')));NetLab.act('PC-RH');1")
    clic('#nlWin [data-tb="web"]')
    clic('#nlWin .pm-nav .btn')
    ok('navigateur de PC-RH : page ouverte', 'Planning des chantiers' in txt('#nlWin .pm-web'), txt('#nlWin'))
    clic('#nlBack')
    ok('retour à l\'accueil, écran rendu', T("[pmPick.hidden,nlView.hidden,nlView.closest('section').id,nlPick.hidden].join()") == 'false,true,netlab,false' and 'Tous les exercices' in T("nlBack.textContent"), T("[pmPick.hidden,nlView.hidden,nlView.closest('section').id].join()"))

    # ---------- un ticket sur une entreprise abîmée : refusé, puis remise en état ----------
    T("PmeUI.P.N.devs.IMP1.off=true;1")
    clic('#pmPick [data-prend]')
    ok('ticket refusé si l\'entreprise ne marche pas', 'Éteint : IMP1' in txt('#pmPick .pm-al') and T("PmeUI.S.t") is None, txt('#pmPick'))
    clic('#pmPick .pm-al [data-neuf]')
    clic('#pmPick [data-prend]')
    ok('ticket pris', quand("PmeUI.S.t") and 'Ça ne marche plus depuis ce matin' in txt('#pmFiche') and '0 étape sur 4' in txt('#pmFiche'), txt('#pmPick'))

    # ---------- le ticket, cause choisie : mauvais VLAN ----------
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    clair()
    p.js("Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens','pme','sujets']).then(()=>1)")
    T("navBtn('pme').click();1")
    quand("document.querySelector('#pmPick .pm-tk')")
    T("PmeUI.commence('intranet',0,{c:1,w:'nroux'});1")
    photo('ticket')
    ok('rien ne nomme la cause', not any(x in T("pmFiche.textContent") for x in ('au lieu du VLAN 10', 'était éteint', 'Port remis')), txt('#pmPick'))
    clic('#pmFiche [data-q="0"]')
    clic('#pmFiche [data-q="2"]')
    ok('réponses reçues, étape 1 validée', 'trop de temps à répondre' in txt('#pmFiche') and 'tout le monde' in txt('#pmFiche') and '1 étape sur 4' in txt('#pmFiche'), txt('#pmFiche'))
    ok('réponse et compte rendu attendent la réparation', T("document.querySelectorAll('#pmFiche textarea').length") == 0 and 'Après la réparation' in txt('#pmFiche'))
    clic('#pmFiche [data-a="1"]')
    ok('premier indice : une question', 'trois étapes' in txt('#pmFiche .hint') and T("PmeUI.S.t.am") == 1, txt('#pmFiche .hint'))
    T("window.AVANT=JSON.stringify([PmeUI.S.t,S.bl]);1")
    clic('#pmFiche [data-a="1"]')
    clic('#pmFiche [data-a="1"]')
    ok('troisième aide : la commande expliquée s\'affiche', 'Commande expliquée' in txt('#pmFiche .hint') and T("PmeUI.S.t.am") == 2, txt('#pmFiche .hint'))
    clic('#pmFiche [data-a="1"]')
    T("(()=>{const [t,b]=JSON.parse(AVANT);PmeUI.S.t.am=t.am;S.bl=b;PmeUI.ecrit()})();1")
    clic('#pmFiche [data-hp="chemin"]')
    clic('#pmFiche [data-hp="service"]')
    ok('deux hypothèses notées, aucun test encore', T("document.querySelectorAll('#pmFiche .pm-hy').length") == 2 and 'Aucun test à ce sujet' in txt('#pmFiche .pm-hy'), txt('#pmFiche'))
    va('net')
    ok('au clavier : la main reste sur la machine ouverte', T("document.activeElement.dataset.va||document.activeElement.tagName") == 'net', T("document.activeElement.outerHTML.slice(0,200)"))
    ok('le ticket suit dans la colonne', 'tout le monde' in txt('#nlBrief'), txt('#nlBrief'))
    T("NetLab.act('SW-SIEGE');1")
    ios('enable', 'show vlan brief')
    ok('la panne se voit sur le switch', T("/66\\s+VISITEURS\\s+active\\s+Fa0\\/2/.test(document.querySelector('#nlWin .term').textContent)") is True, txt('#nlWin'))
    ok('le test s\'écrit seul, et se range sous l\'hypothèse', 'show vlan brief sur SW-SIEGE' in txt('#nlBrief .pm-hy') and T("PmeUI.S.t.j.filter(e=>e.k==='t').length") == 1, txt('#nlBrief'))
    va('srv')
    clic('#wsTabs button', 'DNS')
    ps('Get-Service DNS')
    ok('fenêtre et commande Windows notées', quand("PmeUI.S.t.j.filter(e=>e.k==='t').length===3") and T("PmeUI.S.t.j.slice(-2).map(e=>e.o+' '+e.c).join()") == 'SRV-DC1 fenêtre DNS,SRV-DC1 Get-Service DNS', T('JSON.stringify(PmeUI.S.t.j)'))
    va('lin')
    linux('systemctl status nginx', 'sudo nft list ruleset', 'tssr')
    ok('Linux noté, jamais le mot de passe', T("PmeUI.S.t.j.slice(-2).map(e=>e.c).join()") == 'systemctl status nginx,sudo nft list ruleset' and T("JSON.stringify(PmeUI.S.t.j).includes('\"tssr\"')") is False, T('JSON.stringify(PmeUI.S.t.j)'))
    va('net')
    T("NetLab.act('PC-RH');NetLab.act('SW-SIEGE');1")
    clic('#nlBrief [data-hv="service:non"]')
    clic('#nlBrief [data-hv="chemin:oui"]')
    photo('ticket-plan')
    ok('la réponse tient dans la colonne', T("[...document.querySelectorAll('#nlBrief .pm-c,#nlBrief .pm-c *')].every(e=>e.getBoundingClientRect().right<=nlBrief.getBoundingClientRect().right)") is True)
    clic('#nlBrief [data-ess]')
    ok('réessayer trop tôt', 'J\'ai réessayé' in txt('#nlBrief') and T("PmeUI.S.t.vu") == 0, txt('#nlBrief'))
    ios('configure terminal', 'interface f0/2', 'switchport access vlan 10', 'end')
    clic('#nlBrief [data-ess]')
    ios('ping 192.168.10.30')
    ok('changement repéré tout seul', T("JSON.stringify(PmeUI.S.t.j.filter(e=>e.k==='m').map(e=>e.z))") == '[["SW-SIEGE : configuration"]]', T('JSON.stringify(PmeUI.S.t.j)'))
    ok('réparé : Nadia confirme', 'Merci !' in txt('#nlBrief') and T("PmeUI.S.t.vu") == 1, txt('#nlBrief'))
    clic('#nlBrief [data-env="fu"]')
    ok('réponse vide refusée', T("PmeUI.S.t.rep.fu") in (None, 0))
    ecrit('#nlBrief [data-r="u"]', "Bonjour, l'intranet marche de nouveau. Votre poste n'y est pour rien. Prévenez-moi si ça recommence.")
    clic('#nlBrief [data-env="fu"]')
    ok('réponse : trois points trouvés', T("document.querySelectorAll('#nlBrief .pm-pts .ok').length") == 3, txt('#nlBrief')[-700:])
    ecrit('#nlBrief [data-r="c"]', 'Le port Fa0/2 de SW-SIEGE était dans le VLAN des visiteurs.')
    ecrit('#nlBrief [data-r="a"]', 'Port remis dans le VLAN 10.')
    ecrit('#nlBrief [data-r="v"]', "L'intranet s'ouvre chez Nadia Roux et à l'agence. <img src=x onerror=alert(1)>")
    clic('#nlBrief [data-env="fc"]')
    ok('compte rendu enregistré, texte affiché sans être exécuté', '<img src=x' in txt('#nlBrief') and T("!nlBrief.querySelector('img')") is True and '4 étapes sur 4' in txt('#nlBrief'), txt('#nlBrief'))
    photo('ticket-fini')

    # ---------- fermer l'appli et la rouvrir ----------
    time.sleep(.6)
    p.go('file:///' + d + '/essai.html?garde')
    p.js("Porte.ouvre();1")
    clair()
    p.js("Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens','pme','sujets']).then(()=>1)")
    T("navBtn('pme').click();1")
    ok('tout est retrouvé après un redémarrage', quand("document.querySelector('#pmFiche')") and '4 étapes sur 4' in txt('#pmFiche') and T("Pont.web('PC-RH',Tickets.URL).k") == 'page', txt('#pmPick'))
    clic('#pmFiche [data-fin]')
    ok('ticket fermé : la cause est nommée', quand("document.querySelector('.pm-fin')") and 'VLAN 66 (visiteurs) au lieu du VLAN 10' in txt('.pm-fin') and '1 sur 11' in txt('#pmPick'), txt('#pmPick'))
    ok('preuve : guidé, bons savoir-faire', T("JSON.stringify(S.pr['pme:intranet'].map(x=>[x.h,x.v,x.k]))") == '[[1,1,["diag","vlan"]]]', T("JSON.stringify(S.pr['pme:intranet'])"))
    ok('la note, critère par critère', 'Ta note : 19 sur 20' in txt('.pm-fin') and 'pas enregistrée' in txt('.pm-note') and T("document.querySelectorAll('.pm-note li').length") == 9, txt('.pm-note'))
    photo('bilan')
    clic('#pmPick [data-pg="hist"]')
    ok('historique', 'Port remis dans le VLAN 10' in txt('.pm-h') and 'Alice Morel' in txt('.pm-h') and T("!document.querySelector('.pm-h img')") is True, txt('.pm-h'))
    ecrit('#pmNote', 'Essai : note du technicien sur la baie.')
    clic('#pmPick [data-note]')
    ok('note ajoutée', 'Essai : note du technicien' in txt('.pm-h li'), txt('.pm-h'))
    photo('historique')
    clic('#pmPick [data-pg="jour"]')

    # ---------- la même plainte, sans aide ; retour au début ----------
    clic('#pmPick [data-ok]')
    ok('dernière note sur la carte', 'dernière note : 19 sur 20' in txt('.pm-tk'), txt('.pm-tk'))
    clic('#pmPick [data-seul]')
    ok('sans aide : une autre famille de panne, aucun indice', quand("PmeUI.S.t&&PmeUI.S.t.seul") and T("PmeUI.S.t.c") > 1 and T("document.querySelectorAll('#pmFiche .hb').length") == 0 and 'Sans aide' in txt('#pmFiche'), T("PmeUI.S.t.c"))
    clic('#pmPick [data-pg="hist"]')
    clic('#pmPick .foot [data-neuf]')
    clic('#pmPick .foot [data-neuf]')
    T("PmeUI.commence('intranet',0,{c:3,w:'pgirard'});1")
    clic('#pmPick [data-pg="jour"]')
    clic('.pm-mc [data-va="lin"]')
    linux('sudo rm -rf /var/www/intranet', 'tssr', 'sudo systemctl enable --now nginx')
    clic('#lxPme [data-ess]')
    ok('réparation ratée : une page d\'erreur', '404' in txt('#lxPme') or '403' in txt('#lxPme'), txt('#lxPme'))
    clic('#lxPme [data-deb]')
    clic('#lxPme [data-deb]')
    ok('retour au début du ticket : le serveur est rouvert, le site est revenu', quand("PmeUI.vue==='lin'") and T("LinuxSim.lis(PmeUI.P.L,'/var/www/intranet/index.html')!=null&&!PmeUI.S.t.ess.length") is True, txt('#lxView'))
    linux('systemctl is-active nginx')
    ok('et la panne aussi', 'inactive' in txt('#lxOut'), txt('#lxOut'))

    # ---------- une session bloquée, à la souris ; un poste sans adresse, avec l'aide de la personne ----------
    def neuf(i, c, w):
        T("PmeUI.quitte();PmeUI.S.t=null;PmeUI.ecrit();PmeUI.accueil();1")
        clic('#pmPick [data-pg="hist"]')
        clic('#pmPick .foot [data-neuf]')
        clic('#pmPick .foot [data-neuf]')
        clic('#pmPick [data-pg="jour"]')
        T("PmeUI.commence('%s',0,{c:%d,w:'%s'});1" % (i, c, w))
    neuf('session', 0, 'pgirard')
    clic('#pmFiche [data-q="0"]')
    ok('Paul lit son écran', 'actuellement verrouillé' in txt('#pmFiche'), txt('#pmFiche'))
    va('srv')
    ps('Get-ADUser pgirard -Properties LockedOut')
    quand("PmeUI.S.t.j.some(e=>e.k==='t')")
    ps('Unlock-ADAccount pgirard')
    ok('compte déverrouillé : changement noté', quand("PmeUI.S.t.j.some(e=>e.k==='m'&&e.z[0]==='SRV-DC1 : comptes et groupes')"), T('JSON.stringify(PmeUI.S.t.j)'))
    va('cli')
    clic('#wsBrief [data-ess]')
    ok('Paul entre, et son poste le montre', 'je suis entré' in txt('#wsBrief') and quand("/Fermer la session/.test(wsCli.innerText)"), txt('#wsCli'))
    photo('session')
    neuf('poste', 3, 'nroux')
    va('net')
    T("NetLab.act('PC-RH');1")
    ok('adresse en 169.254 dans la fenêtre du poste', T("[...document.querySelectorAll('#nlWin input')].some(e=>/^169\\.254/.test(e.value))||/169\\.254/.test(nlWin.textContent)") is True, txt('#nlWin'))
    va('srv')
    ps('Set-Service DHCPServer -StartupType Automatic; Start-Service DHCPServer')
    quand("PmeUI.S.t.j.some(e=>e.k==='m')")
    va('net')
    T("NetLab.act('PC-RH');1")
    clic('#nlBrief [data-g="0"]')
    ok('redémarré à ta demande : la fenêtre du poste suit', T("[...document.querySelectorAll('#nlWin input')].some(e=>/^192\\.168\\.10\\.1/.test(e.value))||/192\\.168\\.10\\.1\\d\\d/.test(nlWin.textContent)") is True, txt('#nlWin'))
    clic('#nlBrief [data-ess]')
    ok('tout s\'ouvre', T("PmeUI.S.t.vu") == 1, txt('#nlBrief'))
    clic('#nlBack')

    # ---------- les labs ordinaires ----------
    T("navBtn('linux').click();1")
    ok('la page Linux reprend son écran', T("[lxPick.hidden,lxView.hidden,lxView.closest('section').id,PmeUI.vue].join()") == 'false,true,linux,', T("[lxPick.hidden,lxView.hidden,lxView.closest('section').id,PmeUI.vue].join()"))
    clic('#lxLabs .sc')
    linux('hostname')
    ok('lab Linux : sa machine, ses consignes', 'tssr-pc' in txt('#lxOut') and T("lxPme.hidden&&!lxBrief.hidden") is True and T("document.querySelectorAll('#lxTasks li').length") > 2, txt('#lxView'))
    T("navBtn('winsrv').click();1")
    clic('#wsList .sc[data-id="tour"]')
    ok('mission Windows : ses consignes', 'annuaire' in txt('#wsBrief').lower() and T("document.querySelectorAll('#wsTasks li').length") == 5, txt('#wsBrief'))
    T("navBtn('netlab').click();1")
    clic('#nlList .sc')
    ok('exercice réseau : les appareils à poser sont là', T("getComputedStyle(nlAdd).display") != 'none' and T("!NetLab.N.pont") is True and T("nlView.closest('section').id") == 'netlab')
    ok('l\'entreprise n\'a rien écrit chez eux', 'SRV-WEB' not in T(AUTRES) and 'Lorvanel' not in T(AUTRES))

    # ---------- deux pages côte à côte ----------
    if L > 1500:
        T("navBtn('pme').click();1")
        clic('.pm-mc [data-va="lin"]')
        T("Volet.ouvre('linux','b');1")
        time.sleep(.3)
        ok('côte à côte : la page Linux reprend l\'écran, l\'entreprise revient à l\'accueil', T("[pmPick.hidden,lxPick.hidden,lxView.closest('section').id].join()") == 'false,false,linux', T("[pmPick.hidden,lxPick.hidden,lxView.closest('section').id].join()"))
    ok('aucune erreur', not p.errs() and not p.js('__er.join(" / ")'), str(p.errs()) + str(p.js('__er.join(" / ")')))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(bool(mal))
