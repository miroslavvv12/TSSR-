"""Pare-feu Windows à la souris : profils, règles, propriétés, puis le lab « Fermer les portes d'un serveur Windows » en entier sans une commande.
Après chaque geste, la commande équivalente est rejouée sur une copie de l'état d'avant : le résultat doit être le même.

    python outils/tests/parefeu_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
Z = '#wsPfw'
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:700])


txt = lambda s: p.js("(document.querySelector(%s)||{}).innerText||''" % j(s))
dlg = lambda: txt(Z + ' .ws-dlg').replace('\u2019', "'").replace('\u00a0', ' ')


def photo(n):
    if PHOTOS:
        time.sleep(.08)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def clic(sel, texte=None):
    r = p.js("(b=>b?(b.disabled?'inactif':(b.click(),'')):'absent')([...document.querySelectorAll(%s)].filter(b=>b.getClientRects().length)%s)" % (j(sel), ".find(b=>b.textContent.trim().startsWith(%s))" % j(texte) if texte else '[0]'))
    if r:
        ok('clic sur %s %s' % (sel, texte or ''), False, r + ' : ' + dlg())


def vue(k):
    global Z
    Z = {'pfw': '#wsPfw', 'svc': '#wsSvc', 'cli': '#wsCli'}[k]
    p.js("document.querySelector('#wsTabs [data-v=%s]').click();1" % k)


def champ(n, v):
    p.js("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('%s .ws-dlg [name=%s]'));1" % (j(v), Z, n))


def coche(n, v=True):
    p.js("(L=>{const e=L.find(x=>x.type==='checkbox'||x.value===%s);if(e.type==='checkbox'?e.checked!==%s:!e.checked)e.click()})([...document.querySelectorAll('%s .ws-dlg [name=%s]')]);1" % (j(str(v)), j(bool(v)), Z, n))


def valide():
    p.js("(b=>b&&b.click())(document.querySelector('%s .ws-dlg [type=submit]'));1" % Z)
    return dlg()


def ligne(t, ev='dblclick'):
    r = p.js("(e=>e?(e.dispatchEvent(new MouseEvent(%s,{bubbles:true})),''):'absente')([...document.querySelectorAll('%s .ws-list tr[data-i]')].find(e=>e.textContent.includes(%s)))" % (j(ev), Z, j(t)))
    if r:
        ok('ligne ' + t, False, txt(Z + ' .ws-list'))


arbre = lambda t: clic(Z + ' .ws-tree .ws-nn', t)
avant = lambda: p.js("window.__av=JSON.stringify(WinSrv._t.A);1")


def pareil(nom):
    """la commande affichée donne le même état que le geste"""
    c = p.js("(e=>e?e.textContent:'')(document.querySelector('%s .ws-eq code'))" % Z)
    r = p.js("""(()=>{const E=A=>JSON.stringify([WsPf.regles(A).map(r=>[r.n,r.pr,r.lp,r.ra,r.pf,r.a,r.on]).sort(),WsPf.PROFILS.map(k=>{const x=WsPf.profil(A,k);return[x.on,x.in==='Allow',x.tout]}),['Spooler','NoctaAgent'].map(k=>WsEx.services.lu(A,k))]),B=JSON.parse(window.__av),e=[],s=new WsSh.Shell((WsAD.cale(B),()=>B),{vite:1,out:(t,c)=>{if(c==='er')e.push(t)},clear(){},gui(){},bug:x=>e.push('PANNE '+x.stack)});s.joue(%s);WsAD.cale(WinSrv._t.A);
      const a=E(WinSrv._t.A),b=E(B);let i=0;while(i<a.length&&a[i]===b[i])i++;return e.concat(a===b?[]:['souris '+a.slice(Math.max(0,i-60),i+120)+' // commande '+b.slice(Math.max(0,i-60),i+120)]).slice(0,3).join('\\n')})()""" % j(c))
    ok(nom + ' : la commande affichée fait la même chose', bool(c) and r == '', c + '\n' + r)
    return c


def lab(i):
    p.js("document.querySelector('#wsBack').click();1")
    p.js("document.querySelector('#wsList .sc[data-id=%s]').click();1" % i)
    time.sleep(.2)


faits = lambda: p.js("WsMis.get('wspare').T.map(t=>!!t.ck(WinSrv._t.A))")
regle = lambda n: p.js("(r=>r&&{on:r.on,a:r.a,lp:r.lp,ra:r.ra,pf:r.pf,pr:r.pr})(WsPf.regles(WinSrv._t.A).find(r=>r.n===%s))" % j(n))
passe = lambda ip, port: p.js("WsPf.vers(WinSrv._t.A,%s,%d).ok" % (j(ip), port))

p = cdp.Page(new=True)
try:
    if THEME:
        p.theme(THEME)
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();Mod.charge(['winsrv']).then(()=>1)")
    p.js("go('winsrv');1")
    time.sleep(.2)
    lab('wspare')
    ok('fenêtres du lab', p.js("[...document.querySelectorAll('#wsTabs [data-v]')].filter(b=>b.getClientRects().length).map(b=>b.dataset.v).join(' ')") == 'pfw svc cli', txt('#wsTabs'))
    ok('la fenêtre s\'ouvre sur les règles', 'Règles de trafic entrant' in txt(Z), txt(Z))
    ok('avertissement : pare-feu désactivé', 'désactivé pour : domaine' in txt(Z), txt(Z)[:300])
    ok('la règle ajoutée est en haut', 'Maintenance prestataire' in p.js("document.querySelector('#wsPfw .ws-list tbody tr').textContent"))
    ok('port et adresse visibles sans défiler', p.js("(l=>[...l.querySelectorAll('th')][5].getBoundingClientRect().right<=l.getBoundingClientRect().right)(document.querySelector('#wsPfw .ws-list'))") is True, p.js("[...document.querySelectorAll('#wsPfw .ws-list th')].map(e=>Math.round(e.getBoundingClientRect().right))"))
    photo('1-regles')
    # erreurs de saisie
    clic(Z + ' .ws-tb', 'Nouvelle règle')
    photo('2-nouvelle')
    champ('n', 'Essai')
    ok('port manquant refusé', 'Aucun port' in valide(), dlg())
    clic(Z + ' .ws-dlg button', 'OK')
    champ('lp', '99999')
    ok('port impossible refusé', "n'est pas valide" in valide(), dlg())
    clic(Z + ' .ws-dlg button', 'OK')
    champ('lp', '8000-8100, 9000')
    coche('a', 'Block')
    coche('pr', 'UDP')
    p.js("document.querySelector('#wsPfw .ws-dlg [name=pPublic]').click();1")
    avant(); valide()
    ok('règle créée', regle('Essai') == {'on': 1, 'a': 'Block', 'lp': ['8000-8100', '9000'], 'ra': ['Any'], 'pf': ['Domain', 'Private'], 'pr': 'UDP'}, regle('Essai'))
    pareil('nouvelle règle')
    avant(); ligne('Essai', 'click'); clic(Z + ' .ws-tb', 'Désactiver')
    ok('règle désactivée', regle('Essai')['on'] == 0); pareil('désactiver')
    avant(); ligne('Essai')
    champ('n', 'Essai 2'); champ('lp', 'Tout'); coche('e', 'L'); champ('ra', '192.168.10.20\n192.168.10.0/33')
    ok('réseau impossible refusé', "n'est pas valide" in valide(), dlg())
    clic(Z + ' .ws-dlg button', 'OK')
    champ('ra', '192.168.10.20\n192.168.20.0/24'); coche('on'); coche('a', 'Allow'); valide()
    ok('propriétés changées', regle('Essai 2') == {'on': 1, 'a': 'Allow', 'lp': ['Any'], 'ra': ['192.168.10.20', '192.168.20.0/255.255.255.0'], 'pf': ['Domain', 'Private'], 'pr': 'UDP'}, regle('Essai 2'))
    pareil('propriétés')
    ligne('Essai 2'); avant(); valide(); ok('rien changé : pas de commande', not p.js("(e=>e?e.textContent:'')(document.querySelector('#wsPfw .ws-eq code'))"))
    avant(); ligne('Essai 2', 'click'); clic(Z + ' .ws-tb', 'Supprimer'); clic(Z + ' .ws-dlg button', 'Oui')
    ok('règle supprimée', regle('Essai 2') is None); pareil('supprimer')
    # le lab, à la souris
    arbre('Pare-feu sur SRV-DC1')
    photo('3-profils')
    avant(); ligne('Domaine'); photo('4-profil'); coche('on', '1'); valide()
    ok('objectif 1', faits()[0] is True, faits()); pareil('profil')
    avant(); ligne('Public'); coche('in', 'tout'); valide(); pareil('tout bloquer'); avant(); ligne('Public'); coche('in', 'Allow'); valide(); pareil('autoriser par défaut'); ok('objectif 1 défait', faits()[0] is False); avant(); ligne('Public'); coche('in', 'Block'); valide(); pareil('bloquer par défaut')
    arbre('Règles de trafic entrant')
    avant(); ligne('Maintenance prestataire', 'click'); clic(Z + ' .ws-tb', 'Supprimer'); clic(Z + ' .ws-dlg button', 'Oui'); pareil('supprimer la règle large')
    ok('objectif 2', faits()[1] is True, faits())
    clic(Z + ' .ws-tb', 'Nouvelle règle'); champ('lp', '8080'); champ('n', 'Application du stock'); avant(); valide(); pareil('application')
    ok('ouverte à tous : pas encore validé', faits()[2] is False and passe('192.168.20.15', 8080))
    avant(); ligne('Application du stock'); coche('e', 'L'); champ('ra', '192.168.10.0/24'); photo('5-etendue'); valide(); pareil('étendue')
    ok('objectif 3', faits()[2] is True, faits())
    for q in ('TCP', 'UDP'):
        avant(); ligne('Bureau à distance - Mode utilisateur (%s entrant)' % q); ok('nom et port d\'origine fixes', p.js("!document.querySelector('#wsPfw .ws-dlg [name=lp]')") is True); coche('e', 'L'); champ('ra', '192.168.10.20'); valide(); pareil('Bureau à distance ' + q)
    ok('objectif 4', faits()[3] is True, faits())
    photo('6-regles-fin')
    vue('svc')
    for s in ("Spouleur d", 'Nocta Sauvegarde'):
        ligne(s, 'click'); clic(Z + ' .ws-tb', 'Propriétés'); p.js("(e=>{e.value='Disabled';e.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('#wsSvc .ws-dlg select'));1"); valide(); ligne(s, 'click'); clic(Z + ' .ws-tb', 'Arrêter')
        if dlg():
            clic(Z + ' .ws-dlg button', 'Oui') if 'Oui' in dlg() else None
    photo('7-services')
    ok('objectif 5', faits()[4] is True, [faits(), txt(Z)[-400:]])
    ligne('Pare-feu Windows', 'click'); clic(Z + ' .ws-tb', 'Arrêter'); ok('le service du pare-feu ne s\'arrête pas', 'Impossible' in dlg() or 'protège' in dlg(), dlg()); clic(Z + ' .ws-dlg button')
    vue('cli')
    r = p.js("(()=>{const f=[...document.querySelectorAll('#wsCli input')].filter(e=>e.getClientRects().length);if(f.length<2)return 'champs '+f.length;f[0].value='spetit';f[1].value='Bienvenue2026!';f[1].closest('form').requestSubmit();return ''})()")
    ok('ouverture de session', r == '', r)
    time.sleep(.2)
    ok('le lab est fini', faits() == [True] * 6, [faits(), txt(Z)[:300]])
    photo('8-fin')
    ok('écran dans la page', p.js("document.documentElement.scrollWidth<=innerWidth") is True)
    # bac à sable : tous les onglets tiennent
    lab('libre')
    ok('les onglets du bac à sable tiennent', p.js("(t=>t.scrollWidth<=t.clientWidth+1||getComputedStyle(t).overflowX==='auto')(document.querySelector('#wsTabs'))") is True, p.js("[document.querySelector('#wsTabs').scrollWidth,document.querySelector('#wsTabs').clientWidth]"))
    photo('9-libre')
    ok('aucune erreur de script', p.js("window.__wsbug?String(window.__wsbug.stack):''") == '', p.js("window.__wsbug?String(window.__wsbug.stack):''"))
finally:
    cdp.ferme()
print('%d ÉCHEC(S)' % mal if mal else 'TOUT EST BON')
sys.exit(bool(mal))
