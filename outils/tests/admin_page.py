"""Les quatre labs « administrer le réseau » joués à l'écran dans « Monter un réseau » : services du serveur, journal reçu, supervision, alertes, fichiers, retour précis, variante, preuves.

    python outils/tests/admin_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
visible = lambda s: js("(e=>!!(e&&e.getClientRects().length))(document.querySelector(%s))" % j(s))
buts = lambda: js("[...document.querySelectorAll('#nlBrief .nl-goals>li')].map(l=>l.classList.contains('ok')?'x':'-').join('')")
retour = lambda: js("[...document.querySelectorAll('#nlBrief .nl-ret')].filter(e=>e.getClientRects().length).map(e=>e.innerText).join(' / ')")
etat = lambda i: js("JSON.stringify((JSON.parse(localStorage.getItem('tssr2-netlab')).ex||{})[%s]||{})" % j(i))
DEBORDE = """(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');for(const s of ['#nlBrief','#nlWin']){const z=document.querySelector(s);if(!z||!z.offsetParent)continue;const r=z.getBoundingClientRect().right;
  for(const e of z.querySelectorAll('*'))if(e.getClientRects().length&&!e.closest('.nl-tw')&&!e.closest('.sr-only')&&!e.closest('pre')&&e.getBoundingClientRect().right>r+1)o.push(s+' '+(e.className||e.tagName))}return o.slice(0,5).join()})()"""


def photo(n):
    if PHOTOS:
        time.sleep(.2)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def tape(app, lignes):
    """tape des commandes dans le terminal de l'appareil, comme au clavier"""
    js("NetLab.act(%s);1" % j(app))
    js("(b=>b&&b.click())([...document.querySelectorAll('#nlWin [data-tb]')].find(b=>b.dataset.tb==='cli'));1")
    for c in lignes.split(';'):
        js("(i=>{i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector('#nlIn'));1" % j(c.strip()))


def onglet(app, tb):
    js("NetLab.act(%s);1" % j(app))
    return js("(b=>b?(b.click(),true):'absent')([...document.querySelectorAll('#nlWin [data-tb]')].find(b=>b.dataset.tb===%s))" % j(tb))


def ecrit(s, v):
    js("(i=>{i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector(%s));1" % (j(v), j(s)))


def coupe(a, b, x):
    """coupe (1) ou rétablit (0) le câble, comme le bouton du plan"""
    js("(()=>{const l=NetLab.N.links.find(l=>(l[0]===%s&&l[2]===%s)||(l[0]===%s&&l[2]===%s));l[4]=%d;return 1})()" % (j(a), j(b), j(b), j(a), x))
    js("NetLab.act('PC1');NetLab.act('R1');1")
    tape('PC1', 'ipconfig')


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.theme(THEME or 'light')
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("document.querySelector('#navPages [data-tab=netlab]').click();1")
    ok('les quatre labs sont dans la liste', js("['l-ntp','l-syslog','l-snmp','l-tftp'].every(i=>!!document.querySelector('#nlList [data-id=\"'+i+'\"]'))"))

    # ---------- NTP ----------
    js("NetLab.openEx('l-ntp');1")
    ok('la notion est ouverte, avec sa source', js("document.querySelector('#nlNot').open") is True and 'Strate' in txt('#nlNot') and '116161' in js("document.querySelector('#nlNot a').href"), txt('#nlNot'))
    ok('rien ne dépasse', js(DEBORDE) == '', js(DEBORDE))
    photo('ntp-depart')
    ok('au départ, rien n’est validé et aucun retour', buts() == '-------' and retour() == '', buts() + retour())
    tape('R1', 'enable;show clock')
    ok('l’heure de départ est fausse et marquée', js("(t=>{const m=t.match(/\\*(\\d\\d):(\\d\\d):/g);return !!m})(document.querySelector('#nlWin .term').innerText)"), txt('#nlWin .term')[-200:])
    tape('R1', 'conf t;ntp server 192.168.10.5;end')
    tape('SW1', 'enable;conf t;ntp server 192.168.10.5;end')
    tape('R2', 'enable;conf t;ntp server 192.168.10.5;end;show ntp associations')
    ok('le filtre bloque l’heure : le retour le dit', buts() == 'xxx----' and 'R1 jette les paquets NTP' in retour(), buts() + retour())
    photo('ntp-filtre')
    tape('R1', 'conf t;ip access-list extended AGENCE;permit udp any any eq ntp;end')
    ok('le filtre ouvert juste ce qu’il faut', buts() == 'xxxx---', buts() + retour())
    H = 'conf t;clock timezone CET 1;clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00;end;copy run start;'
    for a in ('R1', 'R2', 'SW1'):
        tape(a, H)
    tape('R2', 'show ntp status')
    ok('lab NTP réussi', buts() == 'xxxxxxx' and visible('#nlDone') is True, buts() + retour())
    photo('ntp-fini')

    # ---------- Syslog ----------
    js("NetLab.openEx('l-syslog');1")
    onglet('SRV1', 'srv')
    ok('les quatre services sont proposés', js("[...document.querySelectorAll('#nlWin [data-adm]')].map(b=>+b.checked).join('')") == '1100', txt('#nlWin'))
    ok('rien ne dépasse, services', js(DEBORDE) == '', js(DEBORDE))
    photo('srv-services')
    clic('#nlWin [data-adm="tftpOn"]')
    ok('activer un service ajoute son onglet', onglet('SRV1', 'fich') is True and 'Aucun fichier' in txt('#nlWin'), txt('#nlWin'))
    ok('onglet Journal vide', onglet('SRV1', 'jour') is True and 'Aucun message reçu' in txt('#nlWin'), txt('#nlWin'))
    tape('R1', 'enable;show logging;conf t;logging host 192.168.10.5;end')
    ok('retour : il en manque deux', 'Il manque R2 et SW1' in retour(), retour())
    onglet('SRV1', 'jour')
    ok('le message de R1 est dans le journal du serveur', '%SYS-5-CONFIG_I' in txt('#nlWin') and '192.168.10.254' in txt('#nlWin') and '5 notification' in txt('#nlWin'), txt('#nlWin'))
    J = 'conf t;logging host 192.168.10.5;service timestamps log datetime msec localtime show-timezone;logging trap notifications;logging buffered 16384;end;copy run start;'
    tape('R1', J)
    tape('R2', 'enable;' + J)
    tape('SW1', 'enable;conf t;no logging host 192.168.10.200;' + J)
    ok('il reste la coupure et la sauvegarde', buts() == 'xxxxxx--', buts() + retour())
    coupe('R1', 'R2', 1)
    ok('câble coupé : le retour demande de rétablir', 'Rétablis le lien' in retour(), buts() + retour())
    ok('R1 a écrit dans son terminal tout seul', 'LINK-3-UPDOWN' in (js("NetLab.act('R1');1") and txt('#nlWin .term') or ''), txt('#nlWin .term')[-300:])
    coupe('R1', 'R2', 0)
    ok('lab Syslog réussi', buts() == 'xxxxxxxx', buts() + retour())
    onglet('SRV1', 'jour')
    ok('rien ne dépasse, journal', js(DEBORDE) == '', js(DEBORDE))
    photo('syslog-journal')
    clic('#nlJv')
    ok('« Vider la liste » vide le journal', 'Aucun message reçu' in txt('#nlWin'), txt('#nlWin'))

    # ---------- SNMP ----------
    js("NetLab.openEx('l-snmp');1")
    onglet('SRV1', 'sup')
    ok('deux appareils suivis au départ', 'pas encore interrogé' in txt('#nlWin') and '192.168.10.254' in txt('#nlWin'), txt('#nlWin'))
    clic('#nlSt')
    ok('interroger : le serveur lit en clair', 'Échange en clair' in txt('#nlWin') and 'Gi0/0' in txt('#nlWin'), txt('#nlWin'))
    ok('rien ne dépasse, supervision', js(DEBORDE) == '', js(DEBORDE))
    photo('snmp-clair')
    tape('R1', 'enable;show snmp community;conf t;no snmp-server community public;no snmp-server community private')
    tape('SW1', 'enable;conf t;no snmp-server community public;no snmp-server community private')
    onglet('SRV1', 'sup')
    clic('#nlSt')
    ok('plus de communauté : plus de réponse', 'Pas de réponse' in txt('#nlWin'), txt('#nlWin'))
    ok('le champ Communauté est caché en version 3', js("document.querySelector('#nlSf [data-pour=c]').hidden&&!document.querySelector('#nlSf [data-pour=u]').hidden"))
    U = 'snmp-server group SUP v3 priv;snmp-server user sonde SUP v3 auth sha Mesure-2026 priv aes 128 Secret-2026'
    tape('R1', U)
    tape('SW1', U)

    def suit(ip, cle='Secret-2026'):
        onglet('SRV1', 'sup')
        for s, v in (('#nlSi', ip), ('#nlSu', 'sonde'), ('#nlSa', 'Mesure-2026'), ('#nlSp', cle)):
            ecrit(s, v)
        js("document.querySelector('#nlSf').requestSubmit();1")
    suit('192.168.10.254', 'Autre-2026')
    ok('mauvaise clé : refusé, et le retour dit pourquoi', 'Erreur de déchiffrement' in txt('#nlWin') and 'clé de chiffrement' in retour(), txt('#nlWin')[:400] + retour())
    photo('snmp-mauvaise-cle')
    suit('192.168.10.254')
    suit('192.168.10.2')
    ok('les deux appareils répondent, chiffré', txt('#nlWin').count('Échange chiffré') == 2 and buts() == 'xxx----', buts() + txt('#nlWin') + retour())
    A = 'access-list 10 permit host 192.168.10.5;snmp-server group SUP v3 priv access 10'
    tape('SW1', A + ';end;show snmp user;copy run start;')
    tape('R1', A + ';snmp-server enable traps snmp linkdown linkup;snmp-server host 192.168.10.5 public')
    ok('alerte en clair refusée', 'version 1' in retour(), retour())
    tape('R1', 'no snmp-server host 192.168.10.5;snmp-server host 192.168.10.5 version 3 priv sonde;end;copy run start;')
    ok('lab SNMP réussi', buts() == 'xxxxxxx', buts() + retour())
    coupe('R1', 'R2', 1)
    onglet('SRV1', 'sup')
    ok('câble resté coupé : rien n’est annulé', buts() == 'xxxxxxx', buts() + retour())
    ok('l’alerte arrive', 'linkDown' in txt('#nlWin') and 'Gi0/1' in txt('#nlWin') and 'v3 priv' in txt('#nlWin'), txt('#nlWin'))
    photo('snmp-alerte')
    ok('rien ne dépasse, alertes', js(DEBORDE) == '', js(DEBORDE))
    ok('le mot de passe n’est pas affiché', 'Mesure-2026' not in txt('#nlWin'))

    # ---------- TFTP ----------
    js("NetLab.openEx('l-tftp');1")
    onglet('SRV1', 'fich')
    ok('la sauvegarde de l’ancien R2 est là', 'r2-confg' in txt('#nlWin'), txt('#nlWin'))
    clic('#nlWin [data-fv]')
    ok('le fichier se lit', 'hostname R2' in txt('#nlWin .nl-fich') and 'ntp server 192.168.10.5' in txt('#nlWin .nl-fich'), txt('#nlWin'))
    ok('rien ne dépasse, fichiers', js(DEBORDE) == '', js(DEBORDE))
    photo('tftp-fichier')
    tape('R1', 'enable;copy running-config tftp:;192.168.10.5;')
    ok('copie envoyée', 'bytes copied' in txt('#nlWin .term'), txt('#nlWin .term')[-300:])
    ok('retour : il manque SW1', 'SW1' in retour(), retour())
    tape('SW1', 'enable;copy run tftp://192.168.10.5/;;')
    tape('R2', 'enable;conf t;int g0/0;ip address 10.0.10.2 255.255.255.252;no shutdown;exit;ip route 0.0.0.0 0.0.0.0 10.0.10.1;end')
    ok('les sauvegardes et le lien', buts() == 'xx----', buts() + retour())
    tape('R2', 'copy tftp://192.168.10.5/r2-confg running-config;')
    ok('fusion : l’interface reste éteinte, le retour le dit', 'Gi0/1 reste éteinte' in retour(), buts() + retour())
    photo('tftp-fusion')
    tape('R2', 'copy tftp://192.168.10.5/r2-confg startup-config;;reload;no;;enable;show running-config;copy run start;')
    for a in ('R1', 'SW1'):
        tape(a, 'copy run start;')
    ok('lab TFTP réussi', buts() == 'xxxxxx', buts() + retour() + txt('#nlWin .term')[-300:])
    # quitter et revenir : les fichiers et les réglages sont gardés
    js("NetLab.back();NetLab.openEx('l-tftp');1")
    onglet('SRV1', 'fich')
    ok('après avoir quitté : trois fichiers', all(f in txt('#nlWin') for f in ('r1-confg', 'r2-confg', 'sw1-confg')) and buts() == 'xxxxxx', txt('#nlWin') + buts())
    clic('#nlWin [data-fx]')
    ok('supprimer un fichier, puis annuler', 'r1-confg' not in txt('#nlWin') and (js("NetLab.annule();1") and 'r1-confg' in txt('#nlWin')), txt('#nlWin'))
    photo('tftp-fini')

    # variante sans aide
    ok('lab réussi sans aide : Autonome', 'Autonome' in txt('#nlPr'), txt('#nlPr'))
    js("NetLab.openEx('l-snmp');1")
    clic('#nlVar')
    ok('variante : autres valeurs, aucun indice', buts() == '-------' and js("document.querySelectorAll('#nlBrief .nl-goals details').length") == 0 and js("document.querySelectorAll('#nlBrief .nl-goals .nl-nu').length") == 7, txt('#nlBrief')[:300])
    onglet('SRV1', 'sup')
    ok('variante : le serveur suit les bonnes adresses', js("(t=>NetLab.N.devs.SRV1.sup.every(x=>t.includes(x.ip))&&!t.includes('192.168.10.254'))(document.querySelector('#nlWin').innerText)"), txt('#nlWin')[:400])
    photo('snmp-variante')
    clic('#nlAide')
    ok('variante : afficher les aides, et elles comptent', js("document.querySelectorAll('#nlBrief .nl-goals details').length") > 0 and '"h":1' in etat('l-snmp'), etat('l-snmp')[:200])
    ok('aucune erreur de page', not p.errs(), p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
