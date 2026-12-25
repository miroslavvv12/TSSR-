"""Fenêtre « Comparer une vraie configuration » : on colle un texte, on lit le rapport, et l'aide est comptée.

    python outils/tests/comparer_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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


txt = lambda s: p.js("(document.querySelector(%s)||{}).innerText||''" % j(s))


def photo(n):
    if PHOTOS:
        time.sleep(.15)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def cisco(lab):
    p.js("document.querySelector('#navPages [data-tab=cisco]').click();(b=>{b&&b.offsetParent&&b.click()})(document.querySelector('#ciBack'));1")
    p.js("document.querySelector('#ciLabs [data-v=%s]').click();1" % lab)


def net(ex):
    p.js("document.querySelector('#navPages [data-tab=netlab]').click();(b=>{b&&b.offsetParent&&b.click()})(document.querySelector('#nlBack'));1")
    p.js("document.querySelector('#nlList [data-id=%s]').click();1" % j(ex))


def colle(t, appareil=None):
    p.js("(()=>{const i=document.querySelector('#cmpI');i.value=%s;i.dispatchEvent(new Event('input'))})();1" % j(t))
    if appareil:
        p.js("document.querySelector('#cmpD').value=%s;1" % j(appareil))
    p.js("document.querySelector('#cmpGo').click();1")


modele = lambda lab, app: p.js("(()=>{const L=CiscoLabs.LABS.find(l=>l.id==='%s'),R=CompareIOS.cisco(L,L.make());return CiscoSim._.runCfg(R.N,R.N.devs['%s'])})()" % (lab, app))
aide = lambda lab: p.js("((JSON.parse(localStorage.getItem('tssr2-cisco')||'{}').labs||{})['%s']||{}).h||0" % lab)
aideNet = lambda ex: p.js("((JSON.parse(localStorage.getItem('tssr2-netlab')||'{}').ex||{})['%s']||{}).h||0" % ex)

p = cdp.Page(new=True)
try:
    p.size(L, H)
    if THEME:
        p.theme(THEME)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")

    cisco('ospf')
    ok('Labs Cisco : le bouton est dans les consignes', p.js("!!document.querySelector('#ciCmp').offsetParent"))
    p.js("document.querySelector('#ciCmp').focus();document.querySelector('#ciCmp').click();1")
    ok('la fenêtre s\'ouvre, le curseur dans la zone de texte', p.js("document.querySelector('dialog.cmp').open&&document.activeElement.id==='cmpI'"))
    photo('cmp-vide')
    p.js("document.querySelector('#cmpGo').click();1")
    ok('sans texte : on dit quoi faire', 'Rien à comparer' in txt('#cmpR'), txt('#cmpR'))

    bon = modele('ospf', 'R2')
    colle(bon)
    ok('appareil reconnu à son nom', p.js("document.querySelector('#cmpD').value") == 'R2' and 'R2' in txt('#cmpS'), txt('#cmpS'))
    ok('configuration juste : aucun écart', 'Aucun écart à corriger' in txt('#cmpR'), txt('#cmpR'))
    ok('aucune aide comptée', aide('ospf') == 0, aide('ospf'))
    ok('on dit ce qui n\'est pas prouvé', 'supposés bien réglés' in txt('#cmpR') and 'startup-config' in txt('#cmpR'), txt('#cmpR'))
    ok('la sauvegarde n\'est pas donnée comme atteinte', 'Sauvegarde à vérifier' in txt('#cmpR'), txt('#cmpR'))
    photo('cmp-juste')

    faux = bon.replace('network 10.0.0.4 0.0.0.3 area 0', 'network 10.0.0.4 0.0.0.3 area 1').replace(' ip address 192.168.2.254 255.255.255.0', ' description Bureau\n ip address 192.168.2.254 255.255.0.0')
    colle(faux)
    t = txt('#cmpR')
    ok('une erreur qui bloque, une différence sans conséquence', '1 écart à corriger sur R2' in t and '1 différence sans conséquence' in t, t)
    ok('la zone est expliquée', 'en zone 1 au lieu de 0' in t and 'même zone' in t, t)
    ok('masque faux que le lab ne teste pas : signalé à part', 'masque faux, /16 au lieu de /24' in t and 'Différent du plan' in t, t)
    ok('la réponse n\'est pas montrée d\'emblée', p.js("[...document.querySelectorAll('.cmp-e details')].every(d=>!d.open)"))
    ok('voir les écarts compte comme un indice', aide('ospf') == 1, aide('ospf'))
    photo('cmp-ecarts')
    p.js("document.querySelector('.cmp-e [data-n]').click();1")
    n = p.js("(()=>{const i=document.querySelector('#cmpI');return i.value.slice(i.selectionStart,i.selectionEnd)})()")
    ok('« Ta ligne » la montre dans le texte', 'area 1' in n or '255.255.0.0' in n, n)
    p.js("document.querySelector('.cmp-e details').open=true;1")
    time.sleep(.2)
    ok('ouvrir une correction compte comme la réponse', aide('ospf') == 2, aide('ospf'))
    ok('la correction donne les commandes', p.js("/configure terminal[\\s\\S]*end/.test(document.querySelector('.cmp-e details').textContent)"))
    photo('cmp-correction')

    colle(bon + '\nhostname <img src=x onerror="window.pirate=1">\n<b>gras</b>')
    ok('un texte piégé reste du texte', p.js("!window.pirate&&!document.querySelector('#cmpR img')"), txt('#cmpR'))
    colle('Bonjour\nceci est une phrase')
    ok('texte sans configuration : message clair', 'Aucune ligne de configuration' in txt('#cmpR'), txt('#cmpR'))
    colle(modele('vlan', 'SW1') if p.js("!!CiscoLabs.LABS.find(l=>l.id==='vlan')") else '', 'R1')
    ok('un switch à la place d\'un routeur : signalé', 'vient d\'un switch' in txt('#cmpR'), txt('#cmpR'))

    p.js("document.querySelector('dialog.cmp').close();1")
    time.sleep(.1)
    ok('fermer rend le focus au bouton', p.js("!document.querySelector('dialog.cmp')&&document.activeElement.id==='ciCmp'"))
    ok('le texte collé n\'est enregistré nulle part', p.js("!Object.keys(localStorage).some(k=>/Bonjour|ceci est une phrase|description Bureau/.test(localStorage.getItem(k)))"))
    p.js("document.querySelector('#ciCmp').click();1")
    ok('rouvrir rend le dernier texte', p.js("/ceci est une phrase|switchport/.test(document.querySelector('#cmpI').value)"))
    p.js("document.querySelector('dialog.cmp').close();1")

    # un appareil aux ports nommés autrement
    p.js("document.querySelector('#ciCmp').click();1")
    colle(modele('ospf', 'R1').replace('GigabitEthernet0/', 'FastEthernet0/').replace(' ip address 192.168.1.254 255.255.255.0', ' ip address 192.168.1.253 255.255.255.0'))
    t = txt('#cmpR')
    ok('autres noms de ports : lus, et repris dans les explications', 'FastEthernet0/…' in t and 'Fa0/0 : 192.168.1.253 au lieu de 192.168.1.254' in t, t)
    p.js("document.querySelector('dialog.cmp').close();1")

    # dépannage : voir l'écart, c'est voir la cause
    cisco('dep1')
    p.js("document.querySelector('#ciCmp').click();1")
    ok('dépannage : on prévient avant', 'donne la cause' in txt('dialog.cmp'), txt('dialog.cmp'))
    app = p.js("document.querySelector('#cmpD').value")
    colle(p.js("(()=>{const L=CiscoLabs.LABS.find(l=>l.id==='dep1');return CiscoSim._.runCfg(L.make(),L.make().devs[%s])})()" % j(app)))
    ok('dépannage : la panne est nommée et compte comme la réponse', 'à corriger' in txt('#cmpR') and aide('dep1') == 2, (txt('#cmpR'), aide('dep1')))
    p.js("document.querySelector('dialog.cmp').close();1")
    p.js("document.querySelector('#ciBack').click();1")

    # Monter un réseau
    net('l-nat')
    time.sleep(.3)
    ok('Monter un réseau : le bouton est dans les consignes', p.js("!!document.querySelector('#nlCmp').offsetParent"), p.js("(e=>{while(e&&getComputedStyle(e).display!=='none')e=e.parentElement;return e&&e.outerHTML.slice(0,200)})(document.querySelector('#nlCmp'))"))
    p.js("document.querySelector('#nlCmp').click();1")
    cfg = p.js("(()=>{const e=NetExos.E.find(e=>e.id==='l-nat'),R=CompareIOS.reseau(e,NetExos.vals(e));return CiscoSim._.runCfg(R.N,R.N.devs.R1)})()")
    colle(cfg)
    ok('Monter un réseau : configuration juste', 'Aucun écart' in txt('#cmpR') and aideNet('l-nat') == 0, txt('#cmpR'))
    colle(cfg.replace(' ip nat inside', ' ip nat TMP').replace(' ip nat outside', ' ip nat inside').replace(' ip nat TMP', ' ip nat outside'))
    t = txt('#cmpR')
    ok('NAT inversé : expliqué', 'inside' in t and 'à corriger' in t and aideNet('l-nat') == 1, t)
    photo('cmp-nat')
    p.js("document.querySelector('dialog.cmp').close();1")
    net('serv')
    ok('exercice sans routeur ni switch à régler : pas de bouton', p.js("!document.querySelector('#nlCmp')"))
    p.js("document.querySelector('#nlBack').click();1")

    # bouton et moteur d'accord, pour tous les labs
    t = p.js("(()=>{const o=[];for(const e of NetExos.E){const v=NetExos.vals(e),R=CompareIOS.reseau(e,v);if(!!e.f(v).sol.cli!==R.appareils.some(a=>a.regle))o.push(e.id)}for(const L of CiscoLabs.LABS)if(L.tasks.length){const R=CompareIOS.cisco(L,L.make());if(!R||!R.appareils.length)o.push(L.id)}return o.join()})()")
    ok('le bouton est là quand il y a un appareil à comparer, et seulement là', t == '', t)

    # rien ne déborde
    cisco('ospf')
    p.js("document.querySelector('#ciCmp').click();1")
    colle(faux)
    t = p.js("(()=>{const d=document.querySelector('dialog.cmp'),r=d.getBoundingClientRect(),z=document.querySelector('#cmpR');return [r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,z.scrollWidth<=z.clientWidth+1,document.querySelector('#cmpGo').getBoundingClientRect().right<z.getBoundingClientRect().left].join()})()")
    ok('la fenêtre tient dans l\'écran', t == 'true,true,true', t)
    p.js("document.querySelector('dialog.cmp').close();1")
    ok('aucune erreur dans la page', not p.errs(), p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
