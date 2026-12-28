"""Messagerie simulée à la souris : lire un message, l'adresse d'un lien, les en-têtes, classer, fermer une session, supprimer une règle, mettre en quarantaine, prévenir ; lab « Un message piégé, et quelqu'un a cliqué ».

    python outils/tests/messagerie_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
Z = '#wsMel'
LAB = 'wsmail'
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:700])


txt = lambda s: p.js("(document.querySelector(%s)||{}).innerText||''" % j(s)).replace('\u2019', "'").replace('\u00a0', ' ')
dlg = lambda: txt(Z + ' .ws-dlg')


def photo(n):
    if PHOTOS:
        time.sleep(.08)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def clic(sel, texte=None):
    r = p.js("(b=>b?(b.disabled?'inactif':(b.click(),'')):'absent')([...document.querySelectorAll(%s)].filter(b=>b.getClientRects().length)%s)" % (j(sel), ".find(b=>b.textContent.trim().replace(/\\u2019/g,\"'\").startsWith(%s))" % j(texte) if texte else '[0]'))
    if r:
        ok('clic sur %s %s' % (sel, texte or ''), False, r + ' : ' + dlg())


b = lambda t: clic(Z + ' .ws-dlg button', t)


def vue(k):
    global Z
    Z = {'gui': '#wsGui', 'mel': '#wsMel'}[k]
    p.js("document.querySelector('#wsTabs [data-v=%s]').click();1" % k)


def champ(n, v):
    r = p.js("(e=>{if(!e)return 'absent';if(e.type==='checkbox'){if(e.checked!==%s)e.click()}else{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}return ''})(document.querySelector('%s .ws-dlg [name=\"%s\"]'))" % (j(bool(v)), j(v), Z, n))
    if r:
        ok('champ ' + n, False, dlg() + p.js("[...document.querySelectorAll('%s .ws-dlg [name]')].map(e=>e.name).join()" % Z))


def valide():
    p.js("(b=>b&&b.click())(document.querySelector('%s .ws-dlg [type=submit]'));1" % Z)
    return dlg()


def geste(t):
    r = p.js("(b=>b?(b.click(),''):'absent : '+[...document.querySelectorAll('.ws-menu button')].map(x=>x.textContent).join(' | '))([...document.querySelectorAll('.ws-menu button')].find(b=>b.textContent.replace(/\\u2019/g,\"'\").includes(%s)))" % j(t))
    if r:
        ok('menu > ' + t, False, r)


def menuA(t, g):
    """clic droit dans l'arbre"""
    p.js("(b=>b&&b.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:300,clientY:300})))([...document.querySelectorAll('%s .ws-tree .ws-nn')].find(b=>b.textContent.trim().startsWith(%s)));1" % (Z, j(t)))
    geste(g)


def ligne(t, ev='dblclick'):
    r = p.js("(e=>e?(e.dispatchEvent(new MouseEvent(%s,{bubbles:true,cancelable:true,clientX:300,clientY:300})),''):'absente')([...document.querySelectorAll('%s .ws-list tr[data-i]')].find(e=>[...e.children].some(c=>c.textContent.trim().replace(/^\\(désactivé\\)\\s*/,'').replace(/\\u2019/g,\"'\")===%s)))" % (j(ev), Z, j(t)))
    if r:
        ok('ligne ' + t, False, txt(Z + ' .ws-list'))


def menuL(t, g):
    ligne(t, 'click')
    ligne(t, 'contextmenu')
    geste(g)


def deplie(t):
    p.js("(b=>{const l=b&&b.closest('li');if(l&&l.getAttribute('aria-expanded')==='false')b.parentNode.querySelector('.ws-x').click()})([...document.querySelectorAll('%s .ws-tree .ws-nn')].find(b=>b.textContent.trim().startsWith(%s)));1" % (Z, j(t)))


arbre = lambda t: clic(Z + ' .ws-tree .ws-nn', t)


def lab(i):
    global LAB
    LAB = i
    p.js("document.querySelector('#wsBack').click();1")
    p.js("document.querySelector('#wsList .sc[data-id=%s]').click();1" % i)
    time.sleep(.2)


faits = lambda: p.js("WsMis.get(%s).T.map(t=>!!t.ck(WinSrv._t.A))" % j(LAB))
obj = lambda n: ok('%s : objectif %d' % (LAB, n), faits()[n - 1] is True, [faits(), p.js("WsMis.get(%s).T[%d].d(WinSrv._t.A)" % (j(LAB), n - 1)), dlg()])

etat = lambda: txt(Z + ' .ws-eq')
corps = lambda: txt(Z + ' .ws-list')
onglet = lambda t: clic(Z + ' .ws-pt [data-t]', t)


def dossier(t):
    """clic sur un dossier ou un message de l'arbre"""
    arbre(t)


def classe(objet, v, i=''):
    dossier(objet); onglet('Message')
    p.js("(f=>{f.querySelector('[name=v][value=%s]').click();if(%s){f.elements.i.value=%s}f.querySelector('.btn.primary').click()})(document.querySelector('#wsMel .mel-tri'));1" % (v, j(i), j(i)))


def ecrit(bouton, a, phrases):
    clic(Z + ' .ws-tb', bouton)
    for x in a:
        champ('a' + x, True)
    for x in phrases:
        champ('p' + x, True)
    photo('8-' + bouton.split()[0].lower())
    return valide()


p = cdp.Page(new=True)
try:
    if THEME:
        p.theme(THEME)
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();Mod.charge(['winsrv']).then(()=>1)")
    p.js("go('winsrv');1")
    time.sleep(.2)
    lab('wsmail')
    ok('fenêtres du lab', p.js("[...document.querySelectorAll('#wsTabs [data-v]')].filter(b=>b.getClientRects().length).map(b=>b.dataset.v).join(' ')") == 'mel gui', txt('#wsTabs'))
    vue('mel'); photo('1-signalements')
    ok('sept signalements à trier', corps().count('à trier') == 7, corps())
    ligne('Je crois que j\'ai fait une bêtise') if 'bêtise' in corps() else dossier('Je crois')
    ok('le message de la victime se lit', 'tapé mon mot de passe' in corps(), corps()); photo('2-appel')

    # ---- 1. lire : lien, clic, en-têtes
    dossier('Votre mot de passe expire aujourd')
    p.js("document.querySelector('#wsMel .mel-lien').dispatchEvent(new MouseEvent('mouseenter'));1")
    ok('le survol montre la vraie adresse', 'session-verif.example' in txt('#wsMel .mel-etat'), txt('#wsMel .mel-etat')); photo('3-lien')
    u = p.js('location.href'); clic('#wsMel .mel-lien')
    ok('un clic n\'ouvre rien', "n'a pas été ouvert" in dlg() and p.js('location.href') == u, dlg()); b('OK')
    ok('pas de vrai lien dans la fenêtre', p.js("document.querySelectorAll('#wsMel a').length") == 0)
    dossier('Demande confidentielle'); onglet('En-têtes')
    ok('en-têtes du faux directeur', 'Reply-To: direction.tssr@courriel-personnel.example' in corps() and 'spf=pass smtp.mailfrom=serveur-envoi.example' in corps() and 'dmarc=fail header.from=tssr.example' in corps(), corps()); photo('4-entetes')
    onglet('Message'); clic('#wsMel .mel-tri .btn'); ok('classer sans choisir est refusé', 'Aucun classement' in dlg(), dlg()); b('OK')
    p.js("document.querySelector('#wsMel .mel-tri [name=v][value=ko]').click();1"); clic('#wsMel .mel-tri .btn'); ok('classer sans indice est refusé', 'Aucun indice' in dlg(), dlg()); b('OK')

    # ---- 2. couper l'accès
    dossier('Boîtes des salariés'); photo('5-boites'); ligne('Karim Benali'); photo('6-boite')
    ok('la session du voleur est visible', '203.0.113.47' in corps() and 'transférés à' in corps(), corps())
    clic('#wsMel [data-se=v]'); ok('la session se rouvre tant que le mot de passe sert', 'nouvelle session' in etat() and '203.0.113.47' in corps(), etat())
    vue('gui'); arbre('Compta'); menuL('Karim Benali', 'Réinitialiser le mot de passe'); champ('p', 'Marron-Velo-74-Quai'); champ('p2', 'Marron-Velo-74-Quai'); champ('must', True); valide(); b('OK') if dlg() else None
    vue('mel'); clic('#wsMel [data-se=""]'); ok('toutes les sessions fermées', 'Aucune session' in corps(), corps()); obj(1)
    clic('#wsMel [data-rg=vol]'); ok('la suppression se confirme', 'Voulez-vous' in dlg(), dlg()); b('Oui'); obj(2); photo('7-regle')
    ok('la règle reste au journal', 'journal' in corps() and '14 messages' in corps(), corps())

    # ---- 3. trier, retirer, prévenir
    for o, v, i in (('Votre mot de passe expire aujourd', 'ko', 'lien'), ('Votre mot de passe expire dans', 'ok', ''), ('Changement de', 'ko', 'exp'), ('Facture', 'ok', ''), ('Votre colis', 'ko', 'pj'), ('Demande conf', 'ko', 'ton'), ('Inscription', 'ok', '')):
        classe(o, v, i)
    ok('indice faible refusé', faits()[2] is False and 'ne prouve rien' in p.js("WsMis.get('wsmail').T[2].d(WinSrv._t.A)"))
    classe('Demande conf', 'ko', 'ctrl'); obj(3); dossier('Signalements'); photo('9-tries')
    dossier('Votre mot de passe expire aujourd'); onglet('Suivi'); photo('10-suivi'); ok('deux personnes ont ouvert le lien', corps().count('oui, à') == 2, corps())
    clic('#wsMel [data-qu]'); vue('gui'); arbre('Commercial'); menuL('Thomas Leroy', 'Réinitialiser le mot de passe'); champ('p', 'Verger-Lune-31-Sapin'); champ('p2', 'Verger-Lune-31-Sapin'); valide(); b('OK') if dlg() else None; obj(4)
    vue('mel'); clic(Z + ' .ws-tb', 'Alerter'); valide(); ok('envoyer sans destinataire est refusé', 'Aucun destinataire' in dlg(), dlg()); b('OK'); ok('la boîte est toujours là', 'À qui' in dlg(), dlg()); b('Annuler')
    ecrit('Alerter les salariés', ['tous'], ['reco', 'non', 'appel']); obj(5)
    ecrit('Rendre compte', ['chef', 'dpo'], ['fait', 'agi', 'don']); obj(6)
    dossier('Envoyés'); ok('les deux envois se relisent', corps().count('À :') == 2, corps()); photo('11-envoyes')
    ok('le lab est fini', faits() == [True] * 6, faits())
    lab('libre'); ok('pas de messagerie dans le bac à sable', 'Messagerie' not in txt('#wsTabs') and p.js("WinSrv._t.A.mel===undefined") is True, txt('#wsTabs'))
    lab('wsdns'); vue2 = p.js("document.querySelector('#wsTabs [data-v=dns]').click();document.querySelector('#wsDns .ws-ttl').innerText"); ok('les autres consoles gardent leur titre', 'SRV-DC1.tssr.lan' in vue2, vue2)
    ok('aucune erreur de script', p.js("window.__wsbug?String(window.__wsbug.stack):''") == '', p.js("window.__wsbug?String(window.__wsbug.stack):''"))
    ok('écran dans la page', p.js("document.documentElement.scrollWidth<=innerWidth") is True)
finally:
    cdp.ferme()
print('%d ÉCHEC(S)' % mal if mal else 'TOUT EST BON')
sys.exit(bool(mal))
