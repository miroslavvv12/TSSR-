"""Page « Ce qui est simulé » : la réponse donnée pour une commande est la même que celle du terminal des labs.

    python outils/tests/simule_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
        time.sleep(.1)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def demande(appareil, c):
    p.js("(()=>{document.querySelector('#smK [data-v=%s]').click();const i=document.querySelector('#smIn');i.value=%s;i.dispatchEvent(new Event('input'))})();1" % (appareil, j(c)))
    return txt('#smRep')


# (appareil, mode où la taper, commande, réponse attendue)
CAS = [('router', 'priv', 'sh ip ospf int br', 'Simulée.'), ('router', 'conf', 'ip cef', 'Sans effet.'), ('router', 'conf', 'ntp server 10.0.0.1', 'Simulée.'), ('router', 'conf', 'ntp peer 10.0.0.1', 'Pas simulée.'), ('router', 'conf', 'aaa new-model', 'Pas simulée.'),
       ('router', 'conf', 'ipv6 unicast-routing', 'Simulée.'), ('router', 'conf', 'ipv6 dhcp pool X', 'Pas simulée.'), ('switch', 'conf', 'ipv6 unicast-routing', 'Pas simulée.'), ('router', 'conf', 'crypto isakmp policy 10', 'Simulée.'), ('router', 'conf', 'crypto pki trustpoint X', 'Pas simulée.'), ('pc', '', 'wg show', 'Simulée.'), ('router', 'conf', 'zorglub', 'Inconnue.'), ('router', 'conf', 'vlan 10', 'Inconnue.'), ('switch', 'conf', 'vlan 10', 'Simulée.'), ('switch', 'priv', 'show vtp status', 'Pas simulée.'),
       ('switch', 'swport', 'switchport mode dynamic auto', 'Pas simulée.'), ('pc', '', 'ping -n 2 192.168.1.1', 'Simulée.'), ('pc', '', 'route print', 'Simulée.'), ('pc', '', 'pathping 192.168.1.1', 'Pas simulée.'), ('pc', '', 'pign 192.168.1.1', 'Inconnue.')]
p = cdp.Page(new=True)
try:
    p.size(L, H)
    if THEME:
        p.theme(THEME)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    p.js("document.querySelector('#navPages [data-tab=cisco]').click();1")
    ok('le lien des labs Cisco ouvre la page', p.js("(()=>{document.querySelector('#cisco [data-simule]').click();return !document.querySelector('#simule').hidden})()"))
    time.sleep(.2)
    photo('simule-1')
    ok('sans rien taper : une consigne, pas une réponse', 'Tape une commande' in txt('#smRep'), txt('#smRep'))
    for a, m, c, attendu in CAS:
        r = demande(a, c)
        ok('%s : « %s » → %s' % (a, c, attendu), r.strip().startswith(attendu), r)
        # le terminal dit la même chose
        o = p.js("""(()=>{const S=CiscoSim,N=S.mkNet([S.R('R1'),S.SW('SW1'),S.newPC('PC1','192.168.1.10','255.255.255.0','192.168.1.1')],[['R1','g0/0','SW1','g0/1'],['SW1','f0/1','PC1','nic']]),id=%s,d=N.devs[id];
          if(d.kind==='pc')d.wg={on:0,k:S.VPN.cle('x'),peers:[]};if(d.kind!=='pc'){d.mode=%s;d.cur=d.mode==='swport'?'FastEthernet0/1':null}return String((S.exec(N,id,%s)||{}).out||'')})()""" % (j({'router': 'R1', 'switch': 'SW1', 'pc': 'PC1'}[a]), j(m), j(c)))
        refus, connue = "% Invalid" in o or "n'est pas reconnu" in o, 'existe sur un vrai' in o
        ok('   le terminal est d\'accord', {'Simulée.': not refus and not connue, 'Sans effet.': not refus, 'Pas simulée.': connue, 'Inconnue.': refus and not connue}[attendu], o)
    photo('simule-2')
    p.js("document.querySelector('#smK [data-v=router]').click();document.querySelectorAll('#smBody details').forEach(x=>x.open=true);1")
    n = p.js("document.querySelectorAll('#smBody .smc li').length")
    ok('les listes sont remplies depuis le simulateur (%s commandes)' % n, n > 300, n)
    ok('rien ne dépasse en largeur', p.js("(e=>e.scrollWidth-e.clientWidth)(document.querySelector('#simule'))") <= 0)
    ok('les sources sont des pages officielles (Cisco, IETF, WireGuard)', p.js("[...document.querySelectorAll('#simule .smo a')].every(a=>/^https:\\/\\/(www\\.(cisco\\.com|rfc-editor\\.org|wireguard\\.com)|man7\\.org)\\//.test(a.href)&&a.rel.includes('noopener'))"))
    p.js("document.querySelectorAll('#smBody .card')[1].scrollIntoView();1")
    photo('simule-3')
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
