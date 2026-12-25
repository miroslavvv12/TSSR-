"""IPv6 joué à l'écran dans « Monter un réseau » : adresse reçue dans la fenêtre du PC, adresse fixe d'un serveur, service DHCPv6, interfaces du routeur, outil Ping, retour précis, variante, sauvegarde.

    python outils/tests/ipv6_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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


def fixe(**k):
    """la partie IPv6 de « Configuration IP », comme à la main"""
    js("(r=>{r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('input[name=nl6][value=\"0\"]'));1")
    for c, v in k.items():
        ecrit('#nl6' + c, v)
    js("document.querySelector('#nl6F').requestSubmit();1")


def pingue(a, b):
    js("NetLab.setTool('ping');NetLab.act(%s);NetLab.act(%s);1" % (j(a), j(b)))


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.theme(THEME or 'light')
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();1")
    ok('les quatre labs sont dans la liste', js("['l-v6','l-v6dhcp','l-v6rt','l-ospf6'].every(i=>!!document.querySelector('#nlList [data-id=\"'+i+'\"]'))"))

    # ---------- Adresses ----------
    js("NetLab.openEx('l-v6');1")
    ok('la notion est ouverte, avec sa source', js("document.querySelector('#nlNot').open") is True and 'Lien-local' in txt('#nlNot') and 'cisco.com' in js("document.querySelector('#nlNot a').href"), txt('#nlNot'))
    ok('au départ, rien n’est validé et aucun retour', buts() == '-------' and retour() == '', buts() + retour())
    ok('rien ne dépasse', js(DEBORDE) == '', js(DEBORDE))
    photo('v6-depart')
    onglet('PC1', 'ip')
    ok('sans routeur IPv6 : la partie IPv6 est repliée', js("document.querySelector('.nl-v6').open") is False)
    tape('PC1', 'ipconfig')
    ok('ipconfig valide le premier objectif', buts() == 'x------', buts())
    tape('R1', 'enable;conf t;int g0/0;ipv6 address 2001:db8:10:1::1/64;int g0/1;ipv6 address 2001:db8:10:2::1/64;end')
    ok('sans routage : le retour le dit', buts() == 'xx-----' and 'simple poste' in retour(), buts() + retour())
    onglet('PC1', 'ip')
    ok('la fenêtre du PC explique pourquoi il n’a pas d’adresse', js("document.querySelector('.nl-v6').open") is True and "Aucun routeur ne s'annonce" in txt('.nl-v6'), txt('.nl-v6'))
    photo('v6-sans-annonce')
    tape('R1', 'conf t;ipv6 unicast-routing;int g0/0;ipv6 address fe80::1 link-local;int g0/1;ipv6 address fe80::1 link-local;end')
    ok('les postes ont leur adresse et leur passerelle', buts() == 'xxxx---', buts() + retour())
    onglet('PC1', 'ip')
    ok('l’adresse, son origine et la passerelle sont affichées', 'SLAAC' in txt('.nl-v6') and 'fe80::1' in txt('.nl-v6') and 'annoncée par R1' in txt('.nl-v6'), txt('.nl-v6'))
    ok('rien ne dépasse, fenêtre du PC', js(DEBORDE) == '', js(DEBORDE))
    photo('v6-pc')
    onglet('SRV1', 'ip')
    fixe(A='2001:db8:10:1::zz')
    ok('une adresse fausse est refusée, avec la règle', "n'est pas valide" in txt('#nl6E'), txt('#nl6E'))
    fixe(A='fe80::5')
    ok('une adresse lien-local est refusée', 'lien-local' in txt('#nl6E'), txt('#nl6E'))
    fixe(A='2001:db8:10:1::1')
    ok('un doublon est signalé', 'un autre appareil a déjà' in txt('#nlMsg'), txt('#nlMsg'))
    ok('et la fenêtre montre l’adresse refusée', 'déjà utilisée par un autre appareil' in txt('.nl-v6'), txt('.nl-v6'))
    fixe(A='2001:db8:10:1::10', L='64')
    ok('SRV1 a son adresse fixe', buts() == 'xxxxx--', buts() + retour())
    photo('v6-srv-fixe')
    onglet('R1', 'if')
    ok('les adresses IPv6 du routeur sont dans « Interfaces »', '2001:db8:10:1::1' in txt('#nlWin') and '192.168.10.254' in txt('#nlWin'), txt('#nlWin'))
    ok('rien ne dépasse, interfaces', js(DEBORDE) == '', js(DEBORDE))
    photo('v6-interfaces')
    pingue('PC3', 'SRV1')
    ok('l’outil Ping propose l’IPv4 et l’IPv6', js("document.querySelectorAll('#nlPop [data-a]').length") == 2 and '2001:db8:10:1::10' in txt('#nlPop'), txt('#nlPop'))
    photo('v6-choix-ping')
    js("[...document.querySelectorAll('#nlPop [data-a]')].pop().click();1")
    ok('le ping IPv6 réussit', 'Réussi : PC3 et SRV1 communiquent en IPv6' in txt('#nlMsg'), txt('#nlMsg'))
    js("NetLab.setTool('sel');1")
    tape('PC3', 'curl http://[2001:db8:10:1::10]/')
    tape('R1', 'copy run start;')
    ok('lab réussi', buts() == 'xxxxxxx' and js("!!document.querySelector('#nlDone').getClientRects().length") is True, buts() + retour())
    photo('v6-fini')
    js("NetLab.annule();1")
    ok('annuler puis rétablir garde l’IPv6', js("NetLab.refait();NetLab.N.devs.SRV1.v6.a") == '20010db8001000010000000000000010', js("JSON.stringify(NetLab.N.devs.SRV1.v6)"))

    # ---------- DHCPv6 ----------
    js("NetLab.openEx('l-v6dhcp');1")
    onglet('SRV1', 'srv')
    ok('le service DHCPv6 est proposé, sans champ passerelle', js("!!document.querySelector('#nlD6P')&&!document.querySelector('#nlD6 [id*=G]')") is True and "c'est toujours le routeur" in txt('#nlD6'), txt('#nlD6'))
    clic('#nlD6On')
    ok('activer sans réglage : refusé, avec la raison', js("document.querySelector('#nlD6On').checked") is False and 'préfixe' in txt('#nlMsg'), txt('#nlMsg'))
    ecrit('#nlD6P', '2001:db8:10:1::/48')
    js("document.querySelector('#nlD6').requestSubmit();1")
    ok('un préfixe /48 est refusé', 'réseau /64' in txt('#nlMsg'), txt('#nlMsg'))
    ecrit('#nlD6P', '2001:db8:10:1::/64')
    ecrit('#nlD6D', '2001:db8:10:1::10')
    js("document.querySelector('#nlD6').requestSubmit();1")
    ok('SRV1 distribue', buts() == '-x----', buts() + txt('#nlMsg'))
    js("document.querySelector('#nlD6').scrollIntoView();1")
    photo('v6-dhcp-service')
    tape('R1', 'enable;show ipv6 interface;conf t;int g0/0;ipv6 nd managed-config-flag;end')
    ok('deux adresses : le retour le dit', buts() == 'xxx---' and 'deux adresses' in retour(), buts() + retour())
    onglet('PC1', 'ip')
    ok('la fenêtre montre les deux adresses et leur origine', 'SLAAC' in txt('.nl-v6') and 'serveur DHCPv6' in txt('.nl-v6'), txt('.nl-v6'))
    photo('v6-deux-adresses')
    tape('R1', 'conf t;int g0/0;ipv6 nd prefix 2001:db8:10:1::/64 2592000 604800 no-autoconfig;end;copy run start;')
    tape('PC1', 'ipconfig /all')
    ok('lab DHCPv6 réussi', buts() == 'xxxxxx', buts() + retour())
    ok('ipconfig /all : DNS et passerelle', '2001:db8:10:1::10' in txt('#nlWin .term') and 'fe80::1%11' in txt('#nlWin .term'), txt('#nlWin .term')[-900:])
    photo('v6-ipconfig')

    # ---------- Routes ----------
    js("NetLab.openEx('l-v6rt');1")
    tape('R1', 'enable;show ipv6 route;conf t;ipv6 route 2001:db8:10:2::/64 2001:db8:10:12::2;end')
    ok('l’aller passe, pas le retour', buts() == 'xx-----' and 'réponse ne revient pas' in retour(), buts() + retour())
    pingue('PC1', 'PC2')
    ok('l’outil Ping explique l’échec', 'la réponse ne revient pas' in txt('#nlMsg'), txt('#nlMsg'))
    photo('v6-retour-absent')
    js("NetLab.setTool('sel');1")
    tape('R2', 'enable;conf t;ipv6 route ::/0 2001:db8:10:12::1;end;copy run start;')
    tape('R1', 'conf t;ipv6 route ::/0 g0/2 fe80::1;end;copy run start;')
    tape('PC2', 'tracert 2001:db8:ffff:1::80')
    ok('lab Routes réussi', buts() == 'xxxxxxx', buts() + retour())
    ok('tracert : quatre lignes', js("(document.querySelector('#nlWin .term').innerText.match(/2001:db8|fe80/g)||[]).length") >= 4, txt('#nlWin .term')[-600:])
    photo('v6-tracert')

    # ---------- OSPFv3 ----------
    js("NetLab.openEx('l-ospf6');1")
    for k in (1, 2, 3):
        tape('R%d' % k, 'enable;show ipv6 interface brief;conf t;ipv6 router ospf 1;router-id %d.%d.%d.%d;exit;int g0/1;ipv6 ospf 1 area 0;int g0/2;ipv6 ospf 1 area 0;int g0/0;ipv6 ospf 1 area 0;end' % (k, k, k, k))
    ok('délais différents : le retour nomme les deux routeurs', buts() == 'xx-x---' and "R1 et R3 n'ont pas les mêmes délais" in retour(), buts() + retour())
    photo('v6-ospf-delai')
    tape('R3', 'conf t;int g0/1;no ipv6 ospf hello-interval;end')
    for k in (1, 2, 3):
        tape('R%d' % k, 'conf t;ipv6 router ospf 1;passive-interface g0/0;end;show ipv6 ospf neighbor;show ipv6 route;copy run start;')
    ok('lab OSPFv3 réussi', buts() == 'xxxxxxx', buts() + retour())
    ok('rien ne dépasse, OSPFv3', js(DEBORDE) == '', js(DEBORDE))
    photo('v6-ospf')

    # ---------- La variante, la sauvegarde ----------
    js("document.querySelector('#nlVar')&&document.querySelector('#nlVar').click();1")
    p.go('file:///' + d + '/essai.html?garde')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();NetLab.openEx('l-v6dhcp');1")
    ok('après rechargement, le réseau IPv6 est retrouvé', js("NetLab.N.devs.SRV1.d6.on") == 1 and buts() == 'xxxxxx', buts() + js("JSON.stringify(NetLab.N.devs.SRV1.d6)"))
    ok('aucune erreur de page', not p.errs(), p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
