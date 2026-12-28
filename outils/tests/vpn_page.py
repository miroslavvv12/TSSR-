"""VPN joué à l'écran dans « Monter un réseau » : site à site (crypto map), interface Tunnel (IKEv2), télétravail (WireGuard, à la souris), outil Ping, inspecteur, retour précis, sauvegarde.

    python outils/tests/vpn_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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


def tunnel(app, **k):
    """« Adresse dans le tunnel », port et transmission, puis Enregistrer"""
    onglet(app, 'vpn')
    if 'fwd' in k:
        js("document.querySelector('#nlWgR').checked=%s;1" % j(bool(k.pop('fwd'))))
    for c, v in k.items():
        ecrit('#nlWg' + c, v)
    js("document.querySelector('#nlWgF').requestSubmit();1")


def voisin(app, ips, ep=''):
    """coller la clé copiée, puis ajouter le voisin"""
    onglet(app, 'vpn')
    clic('#nlWgK')
    ecrit('#nlWvI', ips)
    ecrit('#nlWvE', ep)
    js("document.querySelector('#nlWgV').requestSubmit();1")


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
    ok('les trois labs sont dans la liste', js("['l-vpn','l-vpntun','l-vpnpc'].every(i=>!!document.querySelector('#nlList [data-id=\"'+i+'\"]'))"))

    # ---------- Site à site ----------
    js("NetLab.openEx('l-vpn');1")
    ok('la notion est ouverte, avec sa source', js("document.querySelector('#nlNot').open") is True and 'Transform-set' in txt('#nlNot') and 'cisco.com' in js("document.querySelector('#nlNot a').href"), txt('#nlNot'))
    ok('au départ, rien n’est validé et aucun retour', buts() == '--------' and retour() == '', buts() + retour())
    ok('rien ne dépasse', js(DEBORDE) == '', js(DEBORDE))
    photo('vpn-depart')
    K, LAN = 'Quai-4817-Phare-26', {'R1': ('192.168.10.0', '192.168.110.0', '203.0.113.6'), 'R2': ('192.168.110.0', '192.168.10.0', '203.0.113.2')}
    tape('PC1', 'ping 192.168.110.21')
    ok('FAI refuse le paquet', buts() == 'x-------' and '203.0.113.1' in txt('#nlWin .term'), buts() + txt('#nlWin .term')[-400:])
    for r, (a, b, w) in LAN.items():
        tape(r, 'enable;conf t;crypto isakmp policy 10;encryption aes 256;hash sha256;authentication pre-share;group 14;exit;crypto isakmp key %s address %s;crypto ipsec transform-set TS esp-aes 256 esp-sha256-hmac;exit;ip access-list extended TUNNEL;permit ip %s 0.0.0.255 %s 0.0.0.255;exit;crypto map VPN 10 ipsec-isakmp;set peer %s;set transform-set TS;match address TUNNEL;exit;int g0/1;crypto map VPN;end' % (K, w, a, b, w))
    ok('sans exclusion du NAT : le retour le dit', buts() == 'xxxxx---' and 'Sur R1, le NAT traduit aussi' in retour(), buts() + retour())
    photo('vpn-nat')
    tape('PC1', 'ping 192.168.110.21')
    pingue('PC1', 'PC2')
    ok('l’outil Ping montre où le paquet s’arrête', 'FAI' in txt('#nlMsg') or 'FAI' in txt('#nlWin'), txt('#nlMsg'))
    js("NetLab.setTool('sel');1")
    for r, (a, b, w) in LAN.items():
        tape(r, 'conf t;ip access-list extended NAT;5 deny ip %s 0.0.0.255 %s 0.0.0.255;end' % (a, b))
    tape('PC1', 'ping 192.168.110.21')
    tape('R1', 'show crypto isakmp sa;show crypto ipsec sa')
    ok('les compteurs montent', buts() == 'xxxxxxx-' and 'QM_IDLE' in txt('#nlWin .term') and '#pkts encaps: 0' not in txt('#nlWin .term'), buts() + txt('#nlWin .term')[-900:])
    photo('vpn-compteurs')
    pingue('PC1', 'PC2')
    ok('le ping passe par le tunnel', 'Réussi' in txt('#nlMsg'), txt('#nlMsg'))
    vus = js("[...document.querySelectorAll('#nlWin [data-k]')].map(b=>{b.click();return document.querySelector('#nlWin .in-e').innerText})")
    ok('l’inspecteur : R1 enveloppe, FAI ne voit que l’enveloppe, R2 ouvre', len(vus) == 10 and 'ESP' in vus[1] and '203.0.113.6' in vus[2] and '192.168.110.21' not in vus[2] and '192.168.110.21' in vus[3], vus)
    js("document.querySelectorAll('#nlWin [data-k]')[2].click();1")
    ok('rien ne dépasse, inspecteur', js(DEBORDE) == '', js(DEBORDE))
    photo('vpn-inspecteur')
    js("NetLab.setTool('sel');1")
    for r in LAN:
        tape(r, 'copy run start;')
    ok('lab site à site réussi', buts() == 'xxxxxxxx' and js("!!document.querySelector('#nlDone').getClientRects().length") is True, buts() + retour())
    photo('vpn-fini')

    # ---------- IKEv2 et interface Tunnel ----------
    js("NetLab.openEx('l-vpntun');1")
    ok('rien ne dépasse, IKEv2', js(DEBORDE) == '', js(DEBORDE))
    tape('R1', 'enable;show running-config')
    tape('R2', 'enable;conf t;crypto ikev2 proposal P;encryption aes-cbc-256;integrity sha256;group 14;exit;crypto ikev2 policy P;proposal P;exit;crypto ikev2 keyring K;peer SIEGE;address 203.0.113.2;pre-shared-key %s;exit;exit;crypto ikev2 profile SIEGE;match identity remote address 203.0.113.2 255.255.255.255;authentication local pre-share;authentication remote pre-share;keyring local K;exit;crypto ipsec transform-set AES esp-aes 256 esp-sha256-hmac;exit;crypto ipsec profile VPN;set transform-set AES;set ikev2-profile SIEGE;exit;int tunnel 0;ip address 10.0.0.2 255.255.255.252;tunnel source g0/1;tunnel destination 203.0.113.2;tunnel protection ipsec profile VPN;end' % K)
    ok('mode GRE oublié : le retour le dit', buts() == 'xxx-----' and 'mode GRE' in retour(), buts() + retour())
    photo('vpn-tunnel-gre')
    onglet('R2', 'if')
    ok('le tunnel est dans « Interfaces »', 'Tu0' in txt('#nlWin') or 'Tunnel0' in txt('#nlWin'), txt('#nlWin')[:600])
    tape('R2', 'conf t;int tunnel 0;tunnel mode ipsec ipv4;exit;router ospf 1;network 10.0.0.0 0.0.0.3 area 0;network 192.168.110.0 0.0.0.255 area 0;network 192.168.111.0 0.0.0.255 area 0;end;show crypto ikev2 sa;show ip ospf neighbor;copy run start;')
    ok('lab IKEv2 réussi', buts() == 'xxxxxxxx' and 'READY' in txt('#nlWin .term'), buts() + retour() + txt('#nlWin .term')[-500:])
    photo('vpn-tunnel')

    # ---------- Télétravail ----------
    js("NetLab.openEx('l-vpnpc');1")
    ok('rien ne dépasse, télétravail', js(DEBORDE) == '', js(DEBORDE))
    tape('PC2', 'curl http://192.168.10.20/')
    photo('vpn-wg-depart')
    ok('PC2 et SRV1 ont l’onglet VPN', onglet('PC2', 'vpn') is True and onglet('SRV1', 'vpn') is True)
    ok('la clé privée n’est jamais montrée', js("(k=>!document.querySelector('#nlWin').innerHTML.includes(k))(NetLab.N.devs.SRV1.wg.k)") is True)
    clic('#nlWgA')
    ok('activer sans adresse : refusé, avec la raison', js("NetLab.N.devs.SRV1.wg.on") != 1 and 'adresse' in txt('#nlMsg'), txt('#nlMsg'))
    tunnel('SRV1', Ad='192.168.10.50/24', P='51820')
    ok('une adresse du réseau local est refusée', 'réseau local' in txt('#nlWgE'), txt('#nlWgE'))
    tunnel('SRV1', Ad='10.8.0.1/24', P='51820')
    ok('l’adresse est gardée', js("CiscoSim.n2ip(NetLab.N.devs.SRV1.wg.a)") == '10.8.0.1', txt('#nlMsg') + txt('#nlWgE'))
    onglet('PC2', 'vpn')
    clic('#nlWgC')
    ok('la clé publique est copiée', 'copiée' in txt('#nlMsg'), txt('#nlMsg'))
    voisin('SRV1', '10.8.0.0/24')
    ok('trop large et portable perdu : le retour le dit', 'trop large' in retour(), retour())
    js("[...document.querySelectorAll('[data-wm]')].pop().click();1")
    ecrit('#nlWvI', '10.8.0.2/32')
    js("document.querySelector('#nlWgV').requestSubmit();1")
    ok('le portable perdu peut encore entrer', 'Portable perdu' in retour(), retour())
    photo('vpn-wg-serveur')
    clic('[data-wr="0"]')
    clic('#nlWgA')
    ok('le serveur est prêt', buts() == 'xx-----', buts() + retour())
    ok('rien ne dépasse, fenêtre du VPN', js(DEBORDE) == '', js(DEBORDE))
    clic('#nlWgC')
    tunnel('PC2', Ad='10.8.0.2/24')
    voisin('PC2', '192.168.10.0/24, 10.8.0.0/24', '203.0.113.2')
    ok('un point d’accès sans port est refusé', 'adresse:port' in txt('#nlWgE'), txt('#nlWgE'))
    ecrit('#nlWvE', '203.0.113.2:51820')
    js("document.querySelector('#nlWgV').requestSubmit();1")
    clic('#nlWgA')
    ok('le poste est prêt', buts() == 'xxx----', buts() + retour())
    ok('sans réponse, la fenêtre ne prétend pas que ça marche', 'aucun échange de clés' in txt('.nl-pair'), txt('.nl-pair'))
    photo('vpn-wg-poste')
    pingue('PC2', 'SRV1')
    ok('l’outil Ping propose l’adresse du tunnel', '10.8.0.1' in txt('#nlPop'), txt('#nlPop'))
    js("[...document.querySelectorAll('#nlPop [data-a]')].find(b=>b.innerText.includes('10.8.0.1')).click();1")
    ok('et explique l’échec', 'Réussi' not in txt('#nlMsg') and len(txt('#nlMsg')) > 40, txt('#nlMsg'))
    js("NetLab.setTool('sel');1")
    tape('R1', 'enable;conf t;ip nat inside source static udp 192.168.10.10 51820 interface g0/1 51820;end')
    ok('le tunnel s’ouvre, SRV1 ne transmet pas', buts() == 'xxxx---' and 'transmettre' in retour(), buts() + retour())
    tunnel('SRV1', fwd=1)
    ok('puis la route de retour manque', 'réponse ne revient pas' in retour(), retour())
    tape('R1', 'conf t;ip route 10.8.0.0 255.255.255.0 192.168.10.10;end;copy run start;')
    tape('PC2', 'curl http://192.168.10.20/;wg show')
    ok('lab télétravail réussi', buts() == 'xxxxxxx' and 'latest handshake' in txt('#nlWin .term'), buts() + retour() + txt('#nlWin .term')[-500:])
    onglet('PC2', 'vpn')
    ok('la fenêtre montre le dernier échange', 'dernier échange de clés' in txt('.nl-pair'), txt('.nl-pair'))
    photo('vpn-wg-fini')
    js("NetLab.annule();1")
    ok('annuler puis rétablir garde le VPN', js("NetLab.refait();NetLab.N.devs.SRV1.wg.fwd") == 1)

    # ---------- La sauvegarde ----------
    p.go('file:///' + d + '/essai.html?garde')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();NetLab.openEx('l-vpnpc');1")
    ok('après rechargement, le VPN est retrouvé', js("NetLab.N.devs.PC2.wg.on") == 1 and buts() == 'xxxxxxx', buts() + retour())
    ok('aucune erreur de page', not p.errs(), p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
