"""L'Assistant et la fiche « Méthode » : la bonne réponse, ou « je ne trouve pas » ; aucune voix, aucun site extérieur.

    python outils/tests/assistant_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
"""
import base64, json, os, re, sys, time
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
txt = lambda s: js("(document.querySelector(%s)||{}).innerText||''" % j(s)).replace('\u00a0', ' ')
brut = lambda s: js("(document.querySelector(%s)||{}).textContent||''" % j(s)).replace('\u00a0', ' ')
clic = lambda s: js("(b=>b?(b.click(),true):'absent')([...document.querySelectorAll(%s)].find(b=>b.getClientRects().length))" % j(s))
attend = lambda s: next((True for _ in range(60) if js(s) is True or time.sleep(.1)), False)


def photo(n):
    if PHOTOS:
        time.sleep(.3)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def demande(q):
    """Comme l'élève : on écrit, on envoie, on lit la dernière réponse."""
    js("(()=>{const n=bvLog.lastElementChild;window.__N=n;bvQ.value=%s;bvF.requestSubmit();return 1})()" % j(q))
    attend("bvLog.lastElementChild.className==='bv-bip'&&bvLog.lastElementChild!==window.__N")
    return js("bvLog.lastElementChild.innerText").replace('\u00a0', ' ')


# question, ce que la réponse doit contenir, ce qu'elle ne doit jamais contenir
Q = [("c'est quoi une GPO", 'liste de réglages', 'ASA'), ("c'est quoi WSUS", 'mises à jour', 'ASA'), ('comment créer un utilisateur AD', 'new-aduser', 'SSH'),
     ('comment créer un utilisateur linux', 'adduser', 'new-aduser'), ("c'est quoi un contrôleur de domaine", 'identité', 'Wi-Fi'), ("c'est quoi une OU", 'ranger', None),
     ("c'est quoi DNS", 'adresse IP', 'Délégation'), ("c'est quoi une adresse MAC", 'carte réseau', 'Port-security'), ('comment changer un mot de passe linux', 'passwd', 'Cisco :'),
     ('comment joindre un domaine', 'add-computer', 'option 43'), ("c'est quoi un trunk", 'plusieurs VLAN', None), ('comment configurer OSPF', 'router ospf', None),
     ('comment configurer un VLAN', 'vlan 10', None), ('comment configurer SSH', 'crypto key', None), ('pourquoi un relais DHCP', 'Hors cours', None), ('pourquoi preempt', 'preempt', None),
     ('comment voir la table de routage', 'show ip route', None), ('show ip route', 'table de routage', None), ('quelle commande pour voir les VLAN', 'show vlan', None),
     ('vlan', 'réseau local', None), ("Comment changer les droits d'un fichier Linux ?", 'chmod', None), ("c'est quoi un switch", 'relie les postes', 'VTP : propager les VLAN entre switchs.'), ("c'est quoi une VM stp", 'PC complet', None)]
# aucune réponse n'est inventée : on le dit
RIEN = ['quelle est la capitale de la France', 'recette de crêpes', "c'est quoi kubernetes", 'bonjour', 'comment faire un pont wifi', '???']
# des pages, sans fausse réponse
PAGES = ['comment créer une GPO', 'comment supprimer un utilisateur AD', "c'est quoi un pare-feu"]

p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    if THEME:
        js("S.pref.theme=%s;lookApply();1" % j(THEME))
    js("localStorage.setItem('tssr2-bip-voix','{}');1")
    clic('#bipVBtn')
    ok('le panneau s\'ouvre, sans micro ni voix', js("!bipV.hidden&&!document.querySelector('#bvMic,#bvSpk,#bipV audio,#bipV select,#bipV progress')") is True)
    js("window.__f=0;const F0=window.fetch;window.fetch=function(){window.__f++;return F0.apply(this,arguments)};window.__s=0;if(window.speechSynthesis)speechSynthesis.speak=()=>{window.__s++};1")
    for q, oui, non in Q:
        a = demande(q)
        ok(q, oui.lower() in a.lower() and not (non and non.lower() in a.split('\n')[0].lower()), a)
        if q in ("c'est quoi une GPO", 'comment configurer OSPF'):
            photo('as-' + ('gpo' if 'GPO' in q else 'ospf'))
    for q in RIEN:
        a = demande(q)
        ok('ne sait pas : ' + q, 'Essaie avec le mot important' in a and js("bvLog.lastElementChild.querySelectorAll('button').length") == 0, a)
    for q in PAGES:
        a = demande(q)
        ok('des pages, sans inventer : ' + q, 'Ces pages en parlent' in a and js("bvLog.lastElementChild.querySelectorAll('button').length") > 0, a)
    time.sleep(.2)
    ok('la question et toute sa réponse sont visibles, boutons compris', js("(()=>{const g=bvLog.getBoundingClientRect(),D=bvLog.lastElementChild,q=D.previousElementSibling.getBoundingClientRect(),r=D.getBoundingClientRect();return q.top>=g.top-1&&r.bottom<=g.bottom+1})()") is True)
    photo('as-pages')
    a = demande('<img src=x onerror=window.__x=1>')
    ok('un texte piégé reste du texte', js("window.__x===undefined&&!document.querySelector('#bvLog img')") is True and 'img' in a, a)
    ok('rien n\'a été envoyé ni dit à voix haute', js("window.__f+window.__s") == 0, js("[__f,__s].join()"))
    demande("c'est quoi une GPO")
    clic('#bvLog .bv-bip:last-child .bv-links button')
    ok('le bouton ouvre la leçon, et l\'Assistant se ferme', attend("bipV.hidden&&!document.getElementById('parc').hidden") and 'GPO' in txt('#parc'), txt('#parc')[:200])
    csp = js("document.querySelector('meta[http-equiv=Content-Security-Policy]')?.content||''") or open(d + '/entrainement.html', encoding='utf-8').read().split('Content-Security-Policy" content="')[1].split('"')[0]
    ok('aucun site extérieur autorisé, ni code venu d\'ailleurs', not re.search(r'https?:|blob:|wasm|\*', csp) and "connect-src 'self'" in csp, re.sub(r"'sha256-[^']+' ?", '', csp))

    # la fiche « Méthode »
    js("navBtn('quiz:fiche').click();1")
    js("[...document.querySelectorAll('#fiTheme button')].find(b=>b.dataset.v.startsWith('Méthode')).click();1")
    t = txt('#fiBody')
    ok('la méthode est entière', js("[document.querySelectorAll('#fiBody .fib').length,document.querySelectorAll('#fiBody .note li').length].join()") == '10,10' and 'show ip interface brief' in t, t[:300])
    ok('commandes mises en forme, sans accent grave qui traîne', js("document.querySelectorAll('#fiBody code').length") > 25 and '`' not in t)
    ok('elle dit qu\'elle n\'est pas officielle', 'pas un document officiel' in t, t[-200:])
    ok('règle DHCP : le DHCP est sur un serveur', 'ip dhcp pool' not in t and 'helper' not in t)
    ok('rien ne dépasse', js("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#fiBody *')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)") is True)
    photo('as-methode')
    js("fiGo.click();1")
    ok('« Monter un réseau » ouvre le simulateur', attend("!document.getElementById('netlab').hidden"))
    time.sleep(.6)
    p.go('file:///' + d + '/essai.html?garde')
    js("Porte.ouvre();1")
    ok('la fiche ouverte est retenue, l\'ancien réglage de voix est effacé', js("fiTheme.startsWith('Méthode')&&localStorage.getItem('tssr2-bip-voix')===null") is True, js("fiTheme"))
    ok('aucune erreur dans la page', not p.errs(), p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(mal > 0)
