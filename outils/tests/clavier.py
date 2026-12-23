"""Clavier et souris : recherche dans l'historique, copier-coller, Ctrl+C, annuler et rétablir, clic droit, sélection, raccourcis.

    python outils/tests/clavier.py DOSSIER

Le presse-papiers du PC n'est jamais lu ni modifié : le collage est un événement envoyé à la page, la copie passe par un faux presse-papiers.
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
cdp.HERE = d
mal = 0
CTRL, MAJ = 2, 8


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:500])


T = lambda x: p.js('__T(%s)' % json.dumps(x))
val = lambda s: p.js("document.querySelector('%s').value" % s)
vu = lambda s: p.js("(e=>!!e&&e.getClientRects().length>0)(document.querySelector('%s'))" % s)
txt = lambda s: p.js("(document.querySelector('%s')||{}).textContent||''" % s)
fin = lambda s, n=200: txt(s)[-n:]


def tape(*L):
    for c in L:
        p.type(c)
        p.key('Enter', txt='\r')
    time.sleep(.05)


def colle(sel, t):
    p.js("(()=>{const e=document.querySelector('%s'),c=new DataTransfer();e.focus();c.setData('text/plain',%s);e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:c,bubbles:true,cancelable:true}));return 1})()" % (sel, json.dumps(t)))
    time.sleep(.2)


def droit(sel, dx=0, dy=0):
    x, y, _, _ = p.pos(sel)
    p.m('mousePressed', x + dx, y + dy, 'right', btns=2)
    p.m('mouseReleased', x + dx, y + dy, 'right', btns=0)
    time.sleep(.1)


def choix(t):
    r = p.js("(b=>b?(b.click(),true):[...document.querySelectorAll('.ctx button,.nl-mi')].map(x=>x.textContent).join('|'))([...document.querySelectorAll('.ctx button,.nl-mi')].find(x=>x.textContent.startsWith(%s)&&!x.disabled))" % json.dumps(t))
    time.sleep(.15)
    return r


def cherche(nom, inp, mot, attendu, avant=''):
    """Ctrl+R, un morceau de commande : la bonne est proposée ; Tab la pose sur la ligne sans la lancer."""
    p.js("window.__ici=1")
    p.key('r', 'KeyR', CTRL)
    p.type(mot)
    c = txt('%s .term-r code' % avant)
    p.key('Tab')
    ok(nom + ' : Ctrl+R retrouve une commande, Tab la pose sur la ligne', c == attendu and val(inp) == attendu and vu(avant + ' .term-r') is False, [c, val(inp)])
    ok(nom + ' : la page ne se recharge pas', p.js('window.__ici') == 1)
    p.js("(e=>{e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('%s'));1" % inp)


p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();Mod.charge(['labs']).then(()=>Mod.charge(['winsrv'])).then(()=>1)")
    p.js("window.__cp='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__cp=t},readText:async()=>window.__cp}});1")

    # ---------- Cisco
    p.js("go('cisco');document.querySelector('#ciLabs .sc[data-v=libre]').click();1")
    I, O = '#ciIn', '#ciOut'
    nom = lambda: T('CiscoUI.ctx().dev') and txt('#ciPs')
    tape('enable', 'configure terminal', 'hostname Alpha', 'interface g0/0')
    ok('Cisco : « Annuler » dit quelle commande il retire', 'hostname Alpha' in (p.js("document.querySelector('#ciView [data-r=a]').title") or ''), p.js("document.querySelector('#ciView [data-r=a]').title"))
    p.type('ip add')
    p.key('c', 'KeyC', CTRL)
    ok('Cisco : Ctrl+C abandonne la ligne et ramène en mode privilégié', txt('#ciPs').strip() == 'Alpha#' and val(I) == '' and '^C' in fin(O), txt('#ciPs'))
    cherche('Cisco', I, 'host', 'hostname Alpha', '#ciView')
    p.key('r', 'KeyR', CTRL)
    p.type('conf')
    p.key('Enter', txt='\r')
    ok('Cisco : Entrée lance la commande trouvée', '(config)#' in txt('#ciPs'), txt('#ciPs'))
    p.key('r', 'KeyR', CTRL)
    p.type('introuvable')
    p.key('Escape')
    ok('Cisco : Échap quitte la recherche, sans rien lancer', val(I) == '' and vu('#ciView .term-r') is False)
    colle(I, '! commentaire copié\ninterface g0/1\nip address 10.9.9.1 255.255.255.0\nno shutdown\ndescription en atte')
    r = json.loads(T("JSON.stringify((d=>[d.ifs['GigabitEthernet0/1'].ip!=null,d.ifs['GigabitEthernet0/1'].shut])(JSON.parse(JSON.parse(localStorage.getItem('tssr2-cisco')).labs.libre.net).devs[CiscoUI.ctx().dev]))"))
    ok('Cisco : une configuration collée est exécutée ligne par ligne', r[0] is True and not r[1], r)
    ok('Cisco : la dernière ligne collée attend Entrée', val(I) == 'description en atte', val(I))
    ok('Cisco : une ligne qui commence par ! ne provoque pas d’erreur', 'Invalid input' not in fin(O, 900), fin(O, 900))
    p.key('a', 'KeyA', CTRL)
    deb = p.js("document.querySelector('#ciIn').selectionStart===0&&document.querySelector('#ciIn').selectionEnd===0")
    p.key('e', 'KeyE', CTRL)
    p.key('u', 'KeyU', CTRL)
    ok('Cisco : Ctrl+A, Ctrl+E et Ctrl+U comme sur IOS', deb is True and val(I) == '', [deb, val(I)])
    etat = lambda: T("(d=>d.hostname+' '+d.ifs['GigabitEthernet0/1'].shut)(JSON.parse(JSON.parse(localStorage.getItem('tssr2-cisco')).labs.libre.net).devs[CiscoUI.ctx().dev])")
    tape('do show ip interface brief')
    av = etat()
    p.tap('#ciView [data-r=a]')
    ok('Cisco : « Annuler » retire le dernier changement, pas l’affichage', etat() != av and etat().startswith('Alpha '), [av, etat()])
    p.tap('#ciView [data-r=r]')
    ok('Cisco : « Rétablir » le remet', etat() == av, [av, etat()])
    p.js("document.querySelector('#ciSch .dv').focus();1")
    p.key('z', 'KeyZ', CTRL)
    a = etat()
    p.key('y', 'KeyY', CTRL)
    ok('Cisco : Ctrl+Z et Ctrl+Y font pareil depuis le schéma', a != av and etat() == av, [av, a, etat()])
    p.js("document.querySelector('#ciIn').focus();1")
    droit(O)
    ok('Cisco : clic droit dans le terminal, menu au clavier', vu('.ctx') and p.js("document.activeElement.getAttribute('role')") == 'menuitem')
    p.key('Escape')
    ok('Cisco : Échap ferme le menu et rend le curseur au terminal', vu('.ctx') is False and p.js("document.activeElement.id") == 'ciIn', p.js("document.activeElement.id"))
    droit(O)
    choix('Tout sélectionner')
    droit(O)
    choix('Copier')
    ok('Cisco : copier tout l’écran depuis le menu', 'hostname Alpha' in p.js('window.__cp'), p.js('window.__cp')[:80])
    p.js("window.__cp='hostname Beta\\n';1")
    tape('end', 'conf t')
    droit(O)
    choix('Coller')
    time.sleep(.2)
    ok('Cisco : coller depuis le menu', etat().startswith('Beta '), etat())
    droit('#ciSch .dv')
    ok('Cisco : clic droit sur un appareil du schéma', choix('Ouvrir ') is True)
    # la réussite n'est comptée qu'une fois, même si on annule puis rétablit la dernière commande
    r = json.loads(T("""(()=>{const L=CiscoLabs.LABS.find(l=>l.tasks.length&&!l.chrono&&!l.stale&&l.tasks.every(t=>t[4]));document.querySelector('#ciBack').click();document.querySelector(`#ciLabs .sc[data-v="${L.id}"]`).click();const v=document.querySelector('#ciView'),a=v.querySelector('[data-r=a]'),vide=a.disabled;
      const i=document.querySelector('#ciIn'),E=x=>{i.value=x;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))},pr=()=>(JSON.parse(localStorage.getItem('tssr2-cisco')).labs[L.id].pr||[]).length;
      for(const [d,cs] of L.tasks.flatMap(t=>t[4])){document.querySelector(`#ciSch .dv[data-v="${d}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true}));cs.forEach(E)}const n1=pr(),t=document.querySelector('#ciProg').textContent;a.click();a.click();v.querySelector('[data-r=r]').click();v.querySelector('[data-r=r]').click();return JSON.stringify([vide,n1,pr(),t,document.querySelector('#ciProg').textContent])})()"""))
    ok('Cisco : le lab suivant repart sans historique d’annulation', r[0] is True, r)
    ok('Cisco : annuler puis rétablir ne compte pas une deuxième réussite', r[1] == 1 and r[2] == 1 and r[3] == r[4], r)

    # une question de mot de passe à la connexion ne se contourne pas avec Ctrl+C
    r = T("""(()=>{const S=CiscoSim,N=CiscoLabs.LABS.find(l=>l.id==='libre').make(),id=Object.keys(N.devs).find(k=>N.devs[k].kind==='router');for(const c of ['enable','conf t','line console 0','password cisco','login','end','exit',''])S.exec(N,id,c);const a=S.prompt(N.devs[id],N);S.ctrlC(N,id);const b=S.prompt(N.devs[id],N);S.ctrlC(N,id);S.ctrlC(N,id);const c=S.prompt(N.devs[id],N);S.exec(N,id,'cisco');return [a,b,c].join('|')+'|'+S.prompt(N.devs[id],N)})()""")
    ok('Cisco : Ctrl+C ne contourne pas un mot de passe', 'Password' in r.split('|')[0] and not any(x.strip().endswith(('>', '#')) for x in r.split('|')[:3]), r)

    # ---------- Linux
    p.js("go('linux');document.querySelector('#lxLabs .sc[data-v=libre]')?.click();document.querySelector('#lxView').hidden&&[...document.querySelectorAll('#lxLabs .sc')].pop().click();1")
    I, O = '#lxIn', '#lxOut'
    fichiers = lambda: T("(s=>Object.keys(LinuxSim.node(s,'/home/dimitri').k).filter(x=>/essai|colle/.test(x)).sort().join(' '))(LinuxSim.charge(JSON.parse(localStorage.getItem('tssr2-linux')).labs[document.querySelector('#lxView').dataset.lab].st))")
    tape('cd', 'mkdir essai1', 'ls')
    ok('Linux : ls ne compte pas comme un changement', 'mkdir essai1' in p.js("document.querySelector('#lxView [data-r=a]').title"), p.js("document.querySelector('#lxView [data-r=a]').title"))
    colle(I, 'mkdir colle1\r\nmkdir colle2\r\nmkdir co')
    ok('Linux : lignes copiées de Windows, collées et exécutées', fichiers() == 'colle1 colle2 essai1' and val(I) == 'mkdir co', [fichiers(), val(I)])
    p.key('c', 'KeyC', CTRL)
    ok('Linux : Ctrl+C abandonne la ligne', val(I) == '' and 'mkdir co^C' in fin(O), fin(O))
    p.type('sélection')
    p.js("document.querySelector('#lxIn').select();1")
    p.key('c', 'KeyC', CTRL)
    ok('Linux : avec du texte sélectionné, Ctrl+C copie au lieu d’abandonner', val(I) == 'sélection', val(I))
    p.key('u', 'KeyU', CTRL)
    p.js("(e=>e.value='')(document.querySelector('#lxIn'));1")
    cherche('Linux', I, 'essai', 'mkdir essai1', '#lxView')
    p.tap('#lxView [data-r=a]')
    p.tap('#lxView [data-r=a]')
    ok('Linux : deux fois « Annuler »', fichiers() == 'essai1', fichiers())
    p.tap('#lxView [data-r=r]')
    ok('Linux : « Rétablir »', fichiers() == 'colle1 essai1', fichiers())
    p.js("document.querySelector('#lxCons .ci-brief').focus();window.__ici=2")
    p.key('r', 'KeyR', CTRL)
    ok('Linux : Ctrl+R depuis les consignes ouvre la recherche au lieu de recharger', p.js('window.__ici') == 2 and vu('#lxView .term-r'))
    p.key('Escape')
    p.key('l', 'KeyL', CTRL)
    ok('Linux : Ctrl+L efface l’écran', txt(O).strip() == '', txt(O))

    # ---------- PowerShell
    p.js("go('winsrv');document.querySelector('#wsList .sc[data-id=libre]').click();1")
    if vu('#wsIn') is not True:
        p.tap('#wsView .b-cli')
    p.js("document.querySelector('#wsIn').focus();1")
    ou = lambda: T("Object.values(WinSrv._t.A.o).filter(o=>/^Essai/.test(o.n)).map(o=>o.n).sort().join(' ')")
    tape('New-ADOrganizationalUnit -Name "Essai1" -Path "DC=tssr,DC=lan"')
    time.sleep(.4)
    tape('Get-ADUser pgirard')
    time.sleep(.4)
    cherche('PowerShell', '#wsIn', 'essai', 'New-ADOrganizationalUnit -Name "Essai1" -Path "DC=tssr,DC=lan"', '#wsView')
    ok('PowerShell : l’unité d’organisation est créée', ou() == 'Essai1', ou())
    p.tap('#wsView [data-r=a]')
    ok('Windows Server : « Annuler » retire l’unité, dans la fenêtre aussi', ou() == '' and 'Essai1' not in txt('.ws-list'), ou())
    p.tap('#wsView [data-r=r]')
    ok('Windows Server : « Rétablir » la remet', ou() == 'Essai1' and 'Essai1' in txt('.ws-list'), ou())
    p.js("document.querySelector('#wsIn').focus();1")
    tape('(Get-ADOrganizationalUnit -Filter "Name -like \'Essai*\'").Name')
    time.sleep(.4)
    ok('PowerShell lit bien l’annuaire rétabli', 'Essai1' in fin('#wsOut', 60), fin('#wsOut', 120))

    # ---------- Monter un réseau
    p.js("go('netlab');document.querySelector('#nlFree .sc[data-new]').click();1")
    N = lambda: json.loads(T("JSON.stringify({d:Object.keys(NetLab.N.devs),l:NetLab.N.links.map(l=>l[0]+'-'+l[2]),p:NetLab.N.pos,g:[...NetLab.gr]})"))
    for k in ('switch', 'pc', 'pc'):
        p.tap('#nlAdd [data-k=%s]' % k)
    n = N()
    sw, a, b = n['d']
    T("NetLab.relie('%s','%s')" % (sw, a))
    dv = lambda i: '#nlSvg .dv[data-id="%s"] .ic' % i
    p.tap(dv(sw), mod=CTRL)
    p.tap(dv(a), mod=CTRL)
    ok('Réseau : Ctrl+clic choisit plusieurs appareils', sorted(N()['g']) == sorted([sw, a]), N()['g'])
    x, y, _, _ = p.pos(dv(sw))
    av = N()['p']
    p.drag(x, y, x + 40, y + 20)
    ap = N()['p']
    ok('Réseau : glisser un appareil déplace toute la sélection', ap[sw] != av[sw] and ap[a]['x'] - av[a]['x'] == ap[sw]['x'] - av[sw]['x'] and ap[b] == av[b], [av, ap])
    p.key('c', 'KeyC', CTRL)
    p.key('v', 'KeyV', CTRL)
    n = N()
    ok('Réseau : Ctrl+C, Ctrl+V copient les appareils et leur câble', len(n['d']) == 5 and len(n['l']) == 2 and len(n['g']) == 2, n)
    p.key('Delete')
    ok('Réseau : Suppr retire la sélection d’un coup', len(N()['d']) == 3 and len(N()['l']) == 1, N())
    p.key('z', 'KeyZ', CTRL)
    ok('Réseau : un seul Ctrl+Z la fait revenir', len(N()['d']) == 5, N()['d'])
    p.js("document.querySelector('#nlSvg .dv').focus();1")
    p.key('a', 'KeyA', CTRL)
    ok('Réseau : Ctrl+A choisit tout', len(N()['g']) == 5, N()['g'])
    p.key('Escape')
    ok('Réseau : Échap vide la sélection', N()['g'] == [], N()['g'])
    r = p.js("(r=>[r.left,r.top,r.right,r.bottom])(document.querySelector('#nlCv').getBoundingClientRect())")
    p.m('mousePressed', r[0] + 4, r[1] + 4, mod=MAJ)
    for f in (.5, 1):
        p.m('mouseMoved', r[0] + 4 + (r[2] - r[0] - 8) * f, r[1] + 4 + (r[3] - r[1] - 8) * f, 'left', 0, MAJ)
    p.m('mouseReleased', r[2] - 4, r[3] - 4, 'left', 1, MAJ, 0)
    time.sleep(.1)
    ok('Réseau : Maj+glisser choisit ce qui est dans le cadre', len(N()['g']) == 5, N()['g'])
    droit(dv(b))
    ok('Réseau : clic droit sur la sélection', choix('Ne plus') is True and N()['g'] == [])
    x, y = r[0] + 25, r[3] - 25
    p.m('mousePressed', x, y, 'right', btns=2)
    p.m('mouseReleased', x, y, 'right', btns=0)
    ok('Réseau : clic droit sur le fond, « Poser un PC ici »', choix('Poser un PC') is True and len(N()['d']) == 6, N()['d'])
    p.js("document.querySelector('%s').parentNode.focus();1" % dv(sw))
    p.key(' ', 'Space', CTRL)
    ok('Réseau : Ctrl+Espace choisit au clavier', N()['g'] == [sw], N()['g'])
    r = T("""(()=>{const f=(d,k,v)=>{const a={devs:{S1:{kind:'switch',mode:'priv',ifs:{f1:{mode:'access'}},rip:{v:1}}}};const s=Retour.signe(JSON.stringify(a),Retour.reseau);const o=k(a.devs.S1);o[d]=v;return s!==Retour.signe(JSON.stringify(a),Retour.reseau)};return [f('mode',x=>x.ifs.f1,'trunk'),f('v',x=>x.rip,2),f('mode',x=>x,'conf')].join()})()""")
    ok('Annuler : passer un port en trunk ou RIP en version 2 compte, changer de mode ne compte pas', r == 'true,true,false', r)

    # ---------- Partout
    p.js("document.activeElement.blur();1")
    p.key('F1')
    ok('F1 ouvre la liste des raccourcis', vu('.rac') and p.js("document.querySelectorAll('.rac section').length") == 10)
    m = p.js("(d=>[d.getBoundingClientRect().bottom<=innerHeight,d.querySelector('.rac-c').scrollWidth<=d.querySelector('.rac-c').clientWidth])(document.querySelector('.rac'))")
    ok('La liste tient dans la fenêtre', m == [True, True], m)
    p.key('F1')
    ok('F1 la referme', vu('.rac') is False)
    p.js("go('home');1")
    time.sleep(.2)
    droit('#sideNav [data-grp=memo]')
    ok('Menu de gauche : clic droit, ouvrir à côté', choix('Ouvrir à côté') is True and p.js("document.body.classList.contains('duo')") is True)
    ok('Aucune erreur dans la page', (p.js('__er.join(" / ")') or p.errs() or '') == '', p.js('__er.join(" / ")') or p.errs())
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d échec(s)' % mal)
sys.exit(1 if mal else 0)
