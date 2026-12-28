"""Pannes réseau combinées jouées à l'écran dans « Monter un réseau » : départ sans rien dire de la cause, plage DHCP et adresses données, boucle, inspecteur, retour précis, bilan, variante sans aide, sauvegarde.

    python outils/tests/pannes_reseau_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
retour = lambda: js("[...document.querySelectorAll('#nlBrief .nl-ret')].filter(e=>e.getClientRects().length).map(e=>e.innerText).join(' / ')")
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


def onglet(app, tb):
    js("NetLab.act(%s);1" % j(app))
    return js("(b=>b?(b.click(),true):'absent')([...document.querySelectorAll('#nlWin [data-tb]')].find(b=>b.dataset.tb===%s))" % j(tb))


def ecrit(s, v):
    js("(i=>{i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector(%s));1" % (j(v), j(s)))


def pingue(a, b):
    js("NetLab.setTool('ping');NetLab.act(%s);NetLab.act(%s);1" % (j(a), j(b)))
    for _ in range(60):
        if js('!NetLab.INSP.joue') is True:
            break
        time.sleep(.2)


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.theme(THEME or 'light')
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();1")
    ok('les quatre labs sont dans la liste', js("['p-adr','p-etage','p-sites','p-tout'].every(i=>!!document.querySelector('#nlList [data-id=\"'+i+'\"]'))"))

    # ---------- Trois tickets d'adresses ----------
    js("NetLab.openEx('p-adr');1")
    ok('la notion est ouverte, avec sa source', js("document.querySelector('#nlNot').open") is True and 'Source' in txt('#nlNot'), txt('#nlNot')[-300:])
    ok('au départ, rien n’est validé et aucun retour', buts() == '----' and retour() == '', buts() + retour())
    ok('rien ne dépasse', js(DEBORDE) == '', js(DEBORDE))
    photo('adr-depart')
    onglet('SRV1', 'srv')
    ok('le serveur montre sa plage et ses adresses données', 'Aucune adresse libre' in txt('#nlWin') and js("document.querySelectorAll('[data-bail]').length") > 5, txt('#nlWin')[:900])
    ok('rien ne dépasse, services', js(DEBORDE) == '', js(DEBORDE))
    photo('adr-bails')
    ecrit('#nlDl', '192.168.99.1')
    js("document.querySelector('#nlDhF').requestSubmit();1")
    ok('une dernière adresse hors du réseau est refusée', 'dernière adresse doit être dans ce réseau' in txt('#nlMsg'), txt('#nlMsg'))
    photo('adr-refus')
    n = js("document.querySelectorAll('[data-bail]').length")
    onglet('SRV1', 'srv')
    clic('[data-bail]')
    ok('l’adresse d’un poste allumé reste prise', "PC1 s'en sert encore" in txt('#nlMsg') and 'Aucune adresse libre' in txt('#nlWin') and retour() == '', txt('#nlMsg') + retour())
    clic('[data-bail]')
    ok('libérer l’adresse d’un appareil parti', js("document.querySelectorAll('[data-bail]').length") == n - 2 and 'de nouveau libre' in txt('#nlMsg'), txt('#nlMsg'))
    ok('une seule adresse libre : le retour le dit sans donner la commande', len(retour()) > 20 and 'Dernière adresse' not in retour(), retour())
    photo('adr-retour')
    onglet('SRV1', 'srv')
    ecrit('#nlDl', '192.168.10.227')
    js("document.querySelector('#nlDhF').requestSubmit();1")
    ok('la plage est agrandie', 'Encore' in txt('#nlWin'), txt('#nlMsg') + txt('#nlWin')[:600])
    tape('PC3', 'ipconfig /renew')
    ok('ticket 1 réglé', buts()[0] == 'x', buts() + retour())
    js("NetLab.setTool('sel');1")
    js("(d=>{const N=NetLab.N;N.devs.IMP1.ip=CiscoSim.ip2n('192.168.10.20');CiscoSim.init(N)})();1")
    tape('R1', 'enable;conf t;interface g0/0;ip address 192.168.10.254 255.255.255.0;end;copy run start;')
    ok('lab d’adresses réussi', buts() == 'xxxx' and js("!!document.querySelector('#nlDone').getClientRects().length") is True, buts() + retour())
    ok('le bilan donne les causes, ticket par ticket', all('Ticket %d' % k in txt('#nlDone') for k in (1, 2, 3)), txt('#nlDone')[:900])
    ok('rien ne dépasse, bilan', js(DEBORDE) == '', js(DEBORDE))
    photo('adr-bilan')

    # ---------- Les switchs ----------
    js("NetLab.openEx('p-etage');1")
    ok('rien ne dépasse, switchs', js(DEBORDE) == '', js(DEBORDE))
    tape('SW1', 'enable;show logging')
    ok('le switch signale les adresses MAC qui bougent', txt('#nlWin .term').count('MACFLAP') == 2 and '0 messages logged, xml disabled,\n                     filtering disabled\n    Logging' not in txt('#nlWin .term'), txt('#nlWin .term')[-700:])
    photo('etage-boucle')
    pingue('PC1', 'PC2')
    ok('l’outil Ping décrit la boucle sans donner la commande', 'spanning' not in txt('#nlMsg').lower() and len(txt('#nlMsg')) > 40, txt('#nlMsg'))
    photo('etage-ping')
    js("NetLab.setTool('sel');1")
    tape('SW1', 'conf t;interface g0/2;shutdown;end')
    ok('couper un lien ne suffit pas : le retour le dit', buts() == '----' and "plus qu'un lien" in retour(), buts() + retour())
    tape('SW1', 'conf t;interface g0/2;no shutdown;exit;spanning-tree vlan 10;interface f0/23;switchport trunk allowed vlan add 10;end;copy run start;')
    tape('SW2', 'enable;conf t;spanning-tree vlan 10;end;copy run start;')
    for q in ('PC1', 'PC2'):
        tape(q, 'ipconfig /renew')
    tape('SW3', 'enable;show spanning-tree inconsistentports;conf t;interface g0/1;switchport trunk native vlan 99;end;copy run start;')
    ok('lab des switchs réussi', buts() == 'xxxx', buts() + retour() + txt('#nlWin .term')[-500:])
    photo('etage-bilan')

    # ---------- Trois sites ----------
    js("NetLab.openEx('p-sites');1")
    ok('rien ne dépasse, sites', js(DEBORDE) == '', js(DEBORDE))
    photo('sites-depart')
    pingue('PC2', 'SRV1')
    photo('sites-ping')
    js("NetLab.setTool('sel');1")
    tape('R1', 'enable;conf t;ip route 192.168.30.0 255.255.255.0 10.0.0.2;end')
    ok('la route de retour ne suffit pas : le retour dit ce qui a avancé', buts() == '----' and 'PC2 joint maintenant R1, mais pas encore' in retour(), buts() + retour())
    tape('R1', 'conf t;no ip access-list extended FILTRE;ip access-list extended FILTRE;permit ip any any;end')
    ok('tout ouvrir ne passe pas', buts()[2] == '-', buts() + retour())
    tape('R1', 'conf t;no ip access-list extended FILTRE;ip access-list extended FILTRE;deny ip 192.168.70.0 0.0.0.255 192.168.10.0 0.0.0.255;permit ip any any;exit;access-list 1 permit 192.168.70.0 0.0.0.255;end;copy run start;')
    for r in ('R2', 'R3'):
        tape(r, 'enable;copy run start;')
    ok('lab des trois sites réussi', buts() == 'xxxx', buts() + retour())

    # ---------- Quatre pannes ----------
    js("NetLab.openEx('p-tout');1")
    ok('rien ne dépasse, quatre pannes', js(DEBORDE) == '', js(DEBORDE))
    photo('tout-depart')
    ok('au départ, aucun ticket réglé', buts() == '-----', buts())
    js("(e=>{const r=NetExos.E.find(x=>x.id==='p-tout');NetExos.apply(NetLab.N,r.f(NetLab.N.v).sol);NetLab.act('R1')})();1")
    tape('R1', 'enable;copy run start;')
    for r in ('R2', 'SW1', 'SW2'):
        tape(r, 'enable;copy run start;')
    ok('lab des quatre pannes réussi', buts() == 'xxxxx', buts() + retour())
    photo('tout-bilan')
    ok('la variante est proposée', js("!![...document.querySelectorAll('#nlDone button,#nlBrief button')].find(b=>/variante|valeurs/i.test(b.innerText)&&b.getClientRects().length)"), txt('#nlDone')[-400:])
    js("[...document.querySelectorAll('#nlDone button,#nlBrief button')].find(b=>/variante|valeurs/i.test(b.innerText)&&b.getClientRects().length).click();1")
    ok('variante : autre version, sans aide', js("NetLab.N.v.sans") == 1 and js("NetLab.N.v.c") != 0 and buts() == '-----' and js("[...document.querySelectorAll('#nlBrief [data-h]')].filter(b=>b.getClientRects().length).length") == 0, js("JSON.stringify(NetLab.N.v)") + buts())
    photo('tout-variante')
    v = js("JSON.stringify(NetLab.N.v)")

    # ---------- La sauvegarde ----------
    p.go('file:///' + d + '/essai.html?garde')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();NetLab.openEx('p-tout');1")
    ok('après rechargement, la même variante est retrouvée', js("JSON.stringify(NetLab.N.v)") == v, js("JSON.stringify(NetLab.N.v)"))
    js("NetLab.openEx('p-adr');1")
    ok('la plage du serveur est gardée', js("CiscoSim.n2ip(CiscoSim.plageDhcp(NetLab.N,NetLab.N.devs.SRV1).a)") == '192.168.10.227' and buts() == 'xxxx', buts())
    ok('aucune erreur de page', not p.errs(), p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
