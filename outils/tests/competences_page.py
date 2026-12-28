"""Compétences : calcul des niveaux (chaque règle, et ce qui ne doit pas compter), puis la page « Mes compétences » à la souris et au clavier.

    python outils/tests/competences_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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


T = lambda c: p.js('__T(%s)' % j(c))
txt = lambda s: (p.js("(document.querySelector(%s)||{}).innerText||''" % j(s)) or '').replace('\u00a0', ' ').replace('\u202f', ' ')


def photo(n):
    if PHOTOS:
        time.sleep(.1)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


p = cdp.Page(new=True)
try:
    p.size(L, H)
    if THEME:
        p.c('Emulation.setEmulatedMedia', features=[{'name': 'prefers-color-scheme', 'value': THEME}])
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    # ---- 1. la règle, preuve par preuve
    niv = lambda P, st='{n:0,v:0,p:null}': T('mNiveau(%s,%s)' % (P, st))
    q = lambda n, v, pc: '{n:%d,v:%d,p:%s}' % (n, v, pc)
    A = lambda g, i, jour, h, v=0: "{g:'%s',id:'%s',d:%s,h:%s,v:%d}" % (g, i, jour, h, v)
    J = lambda *x: '[' + ','.join(x) + ']'
    for nom, vu_, attendu in (
        ('rien', niv('[]'), 0),
        ('4 questions justes sur 20 : pas assez', niv('[]', q(20, 4, 100)), 0),
        ('5 questions, 60 % : pas assez', niv('[]', q(20, 5, 60)), 0),
        ('5 questions, 80 % : Notions', niv('[]', q(20, 5, 80)), 1),
        ('toutes les questions, il y en a 3 : Notions', niv('[]', q(3, 3, 100)), 1),
        ('2 questions seulement dans l’appli : ne prouve rien', niv('[]', q(2, 2, 100)), 0),
        ('test de leçon : Notions, même sans aide', niv(J(A('parc', 'vlan', 100, 0))), 1),
        ('dépannage à choix, sans aide : Guidé au plus', niv(J(A('dep', 'dns', 100, 0))), 2),
        ('deux dépannages à choix à 30 jours : toujours Guidé', niv(J(A('dep', 'dns', 100, 0), A('dep', 'masque', 130, 0))), 2),
        ('lab avec la commande : Guidé', niv(J(A('cisco', 'vlan', 100, 2))), 2),
        ('lab, aide non notée : Guidé', niv(J(A('net', 'vlan', 'null', 'null'))), 2),
        ('lab sans aide : Autonome', niv(J(A('cisco', 'vlan', 100, 0))), 3),
        ('le même lab, 30 jours après : toujours Autonome', niv(J(A('cisco', 'vlan', 100, 0), A('cisco', 'vlan', 130, 0))), 3),
        ('deux labs le même jour : toujours Autonome', niv(J(A('cisco', 'vlan', 100, 0), A('net', 'vlan', 100, 0))), 3),
        ('deux labs à 6 jours : toujours Autonome', niv(J(A('cisco', 'vlan', 100, 0), A('net', 'vlan', 106, 0))), 3),
        ('deux labs à 7 jours : Confirmé', niv(J(A('cisco', 'vlan', 100, 0), A('net', 'vlan', 107, 0))), 4),
        ('une variante 7 jours après : Confirmé', niv(J(A('linux', 'web', 100, 0), A('linux', 'web', 107, 0, 1))), 4),
        ('second lab avec un indice : toujours Autonome', niv(J(A('cisco', 'vlan', 100, 0), A('net', 'vlan', 120, 1))), 3),
        ('un QCM parfait ne monte pas au-dessus de Notions', niv('[]', q(40, 40, 100)), 1),
    ):
        ok('niveau : ' + nom, vu_ == attendu, vu_)
    s3, s9 = ("[{g:'jeux',id:'sr',v:0,d:%s,h:0%s}]" % (x, m) for x, m in ((100, ''), (100, ',m:2')))
    ok('niveau : une série de calculs juste, Autonome', niv(s3) == 3)
    ok('niveau : série « Facile », Guidé au plus', niv(s9) == 2)
    ok('niveau : deux séries à 7 jours sont deux cas', niv(J(A('jeux', 'sr', 100, 0), A('jeux', 'sr', 107, 0))) == 4 and niv(J(A('jeux', 'sr', 100, 0), A('jeux', 'sr', 104, 0))) == 3)
    # ---- « à vérifier » : 30 jours, 90 pour « Confirmé »
    age = lambda n, *P: T("mAge(%s,%d)" % (J(*P).replace('J-', 'today()-'), n))
    for nom, vu_, attendu in (
        ('Autonome prouvé il y a 30 jours : rien', age(3, A('cisco', 'vlan', 'J-30', 0)), 0),
        ('Autonome prouvé il y a 31 jours : à vérifier', age(3, A('cisco', 'vlan', 'J-31', 0)), 31),
        ('refait hier avec un indice : ne vérifie pas « Autonome »', age(3, A('cisco', 'vlan', 'J-40', 0), A('cisco', 'vlan', 'J-1', 1)), 40),
        ('refait hier sans aide : vérifié', age(3, A('cisco', 'vlan', 'J-40', 0), A('cisco', 'vlan', 'J-1', 0)), 0),
        ('Guidé il y a 45 jours', age(2, A('dep', 'dns', 'J-45', 0)), 45),
        ('Confirmé il y a 90 jours : rien', age(4, A('cisco', 'vlan', 'J-120', 0), A('net', 'vlan', 'J-90', 0)), 0),
        ('Confirmé il y a 91 jours : à vérifier', age(4, A('cisco', 'vlan', 'J-120', 0), A('net', 'vlan', 'J-91', 0)), 91),
        ('réussite sans date : comptée à partir de la mise à jour', age(2, A('net', 'vlan', 'null', 'null')), 0),
        ('Notions : jamais à vérifier ici', age(1, A('parc', 'vlan', 'J-400', 0)), 0),
    ):
        ok('à vérifier : ' + nom, vu_ == attendu, vu_)
    # ---- 2. les preuves lues dans ce que chaque simulateur enregistre
    p.js("""(()=>{const t=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5),w=(k,v)=>localStorage.setItem('tssr2-'+k,JSON.stringify(v));
      w('cisco',{labs:{vlan:{done:true,pr:[{d:t-20,h:0}]},trunk:{done:true,pr:[{d:t-2,h:0}]},ros:{n:3}}});
      w('linux',{labs:{web:{done:true,pr:[{d:t-9,h:0},{d:t-1,h:0,v:1}]},arbo:{done:true}}});
      w('winsrv',{done:{wsdns:1,tour:1},pr:{wsdns:[{d:t-3,h:1}]}});w('netlab',{ex:{lan:{done:true},vlan:{n:2}}});w('drt-win',{ok:{m1:1}})})();1""")
    T("S.depBest.dns=90;S.vm.srv={ok:{},done:today()-5};casS().r.vlsm={n:[[today()-1,14]]};casS().r.english={n:[[today()-1,8]]};parcS().r.veil={ok:today()-1};save();1")
    N = json.loads(T("JSON.stringify(Object.fromEntries(savoirs().map(m=>[m.s.id,m.niv])))"))
    veut = dict(vlan=3, trunk=3, intervlan=0, lxweb=4, lxservices=4, lxfichiers=2, dns=2, serveur=2, annuaire=2, ip=2, comptes=2, sousreseaux=2, anglais=0, veille=1, diag=2, ospf=0)
    ok('chaque enregistrement donne le bon niveau', {k: N[k] for k in veut} == veut, {k: (N[k], v) for k, v in veut.items() if N[k] != v})
    ok('rien d’autre ne bouge', sorted(k for k in N if N[k] and k not in veut) == [], [k for k in N if N[k] and k not in veut])
    # ---- 3. l'accueil et la page
    T("go('home');1")
    ok('accueil : la compétence dit combien de savoir-faire', p.js("document.querySelector('#hoCmp [data-cp=\"3\"]').closest('tr').querySelector('.mrt').textContent").startswith('2 sur '))
    photo('accueil')
    p.js("document.querySelector('#hoCmp [data-cp=\"3\"]').click();1")
    ok('un clic ouvre « Mes compétences » sur le réseau', T('S.pref.tab') == 'comp' and txt('#cpBody .cp-nav [aria-current]').startswith('Réseau IP'), [T('S.pref.tab'), txt('#cpBody .cp-nav [aria-current]')])
    photo('reseau')
    ouvre = lambda k: p.js("(d=>{if(!d.open)d.querySelector('summary').click()})(document.querySelector('#cpBody [data-s=%s]'));new Promise(r=>setTimeout(()=>r(1),60))" % k)
    ouvre('vlan')
    t = txt('#cpBody [data-s=vlan]')
    ok('VLAN : preuve, date, aide, et ce qui manque', all(x in t for x in ('Pour « Confirmé »', 'dès maintenant', 'Lab Cisco : Switch et VLAN', 'sans aide', 'Prouve « Autonome »', 'Régler la base d')), t)
    photo('detail')
    ouvre('trunk')
    t = txt('#cpBody [data-s=trunk]')
    ok('un seul savoir-faire ouvert à la fois', p.js("[...document.querySelectorAll('#cpBody .cp-s[open]')].map(x=>x.dataset.s).join()") == 'trunk')
    ok('trunk : la date à partir de laquelle confirmer', 'Pour « Confirmé »' in t and 'à partir du' in t, t)
    ok('7 jours après : « dès maintenant »', 'dès maintenant' in T("(m=>{m.P=m.P.map(x=>Object.assign({},x,{d:today()-7}));return savManque(m)})(savoirs().find(m=>m.s.id==='trunk'))"))
    ouvre('dhcp')
    b = p.js("[...document.querySelectorAll('#cpBody [data-s=dhcp] [data-act]')].map(b=>b.dataset.act).join()")
    ok('DHCP : aucun exercice de DHCP sur un routeur n’est proposé', b != '' and not any(x in b.split(',') for x in ('cisco|dhcp', 'atelier|l13')), b)
    ok('DHCP : l’exercice avec un serveur est proposé', 'net|dhcp' in b.split(','), b)
    r = json.loads(T('''(()=>{const k=PROG.nom('cisco'),t=localStorage.getItem(k),o=JSON.parse(t||'{}');o.labs=Object.assign({},o.labs,{eigrp4:{done:1,pr:[{v:0,d:20000,h:0}]}});localStorage.setItem(k,JSON.stringify(o));
      const m=savoirs().find(m=>m.s.id==='eigrp'),r=[m.niv,actNom('cisco','eigrp4'),savSuite(m).some(a=>a.id==='eigrp4')];t==null?localStorage.removeItem(k):localStorage.setItem(k,t);return JSON.stringify(r)})()'''))
    ok('un exercice retiré : sa réussite compte toujours, il n’est plus proposé', r == [3, 'Lab Cisco : EIGRP : quatre routeurs en ligne (retiré)', False], r)
    r = json.loads(T("""JSON.stringify(savoirs().flatMap(m=>savSuite(m).slice(0,3)).filter(actJamais).map(a=>a.g+a.id))"""))
    ok('aucun savoir-faire ne propose une activité à éviter', r == [], r)
    r = json.loads(T("JSON.stringify(savoirs().filter(m=>m.s.id!=='diag').filter(m=>{const L=savSuite(m);return L.some(a=>actPanne(a))&&savPrat(m.s).some(a=>!actPanne(a)&&!actJamais(a)&&(m.niv<2||portee(a)>3)&&!m.P.some(p=>p.g===a.g&&p.id===a.id))}).map(m=>m.s.id))"))
    ok('une panne n’est pas proposée sous le nom de sa cause', r == [], r)
    r = json.loads(T("JSON.stringify(['cisco','linux','ws','net'].flatMap(g=>LABT[g].filter(l=>actPanne({g,id:l.id})&&savDe(g,l.id).some(s=>s.id!=='diag'&&SAVOIRS_TXT(g,l.id).includes(s.n.slice(1)))).map(l=>g+l.id)))"))
    ok('la fiche d’une panne ne nomme pas sa cause', r == [] and 'trouver une cause' in T("SAVOIRS_TXT('cisco','dep2')"), r)
    r = json.loads(T('''JSON.stringify(savoirs().flatMap(m=>[0,1,2,3].filter(n=>n<savHaut(m.s)).map(n=>{
      const P=n===2?[{g:'net',id:'zz',v:0,d:null,h:null}]:n===3?[Object.assign({v:0,d:today()-9,h:0},m.s.A.find(a=>portee(a)>3&&!actJamais(a)))]:[],k={s:m.s,st:m.st,P,niv:n},L=savSuite(k);
      return n<2&&savHaut(m.s)<2||(L.length&&L.every(a=>portee(a)>(n<2?1:3)))?0:m.s.id+n})).filter(Boolean))'''))
    ok('à chaque niveau, ce qui est proposé permet vraiment de monter', r == [], r)
    ouvre('trunk')
    b = p.js("[...document.querySelectorAll('#cpBody [data-s=trunk] [data-act]')].map(b=>b.dataset.act).join()")
    ok('trunk déjà « Autonome » : d’autres cas, capables de confirmer', b != '' and all(T("plafond('%s','%s')" % tuple(x.split('|'))) == 4 for x in b.split(',')) and 'cisco|trunk' not in b.split(','), b)
    ok('chaque savoir-faire a sa phrase « pour monter »', T("savoirs().every(m=>savManque(m).length>30&&!/undefined|NaN|null/.test(cpDetail(m,Object.fromEntries(savoirs().map(x=>[x.s.id,x])))))") is True)
    # prérequis cliquable, bouton des questions, ouverture d'un lab
    ouvre('trunk')
    p.js("document.querySelector('#cpBody [data-s=trunk] .cp-pre [data-sv=vlan]').click();new Promise(r=>setTimeout(()=>r(1),60))")
    ok('un prérequis s’ouvre d’un clic', p.js("document.querySelector('#cpBody .cp-s[open]').dataset.s") == 'vlan')
    p.js("document.querySelector('#cpBody [data-s=vlan] [data-qs]').click();1")
    ok('« questions » : seulement celles de ce savoir-faire', T("QUIZ.filter(tOk).every(x=>SAVI.vlan.Q.includes(x))&&QUIZ.filter(tOk).length>10&&qTheme==='sv:vlan'") is True and p.js("!document.querySelector('#quiz').hidden") is True, T('qTheme'))
    T("compVoir('intervlan');1")
    p.js("new Promise(r=>setTimeout(()=>{document.querySelector('#cpBody [data-s=intervlan] [data-act=\"cisco|ros\"]').click();r(1)},60))")
    p.js("Mod.charge(['labs']).then(()=>new Promise(r=>setTimeout(()=>r(1),300)))")
    ok('le lab proposé s’ouvre', 'Router-on-a-stick' in txt('#ciTitle'), txt('#ciTitle'))
    ok('la fiche du lab dit ce qu’il travaille', 'faire communiquer des VLAN' in txt('#ciSav'), txt('#ciSav'))
    for g, i, page, vu_ in (('net', 'vlan', '#netlab', 'séparer un réseau avec des VLAN'), ('linux', 'web', '#linux', 'publier un site web'), ('ws', 'wsgpo', '#winsrv', 'stratégie de groupe'), ('linux', 'arbo', '#linux', 'fichiers sous Linux')):
        T("actOuvre('%s','%s');1" % (g, i))
        p.js("Mod.charge(['labs','winsrv']).then(()=>new Promise(r=>setTimeout(()=>r(1),350)))")
        s = p.js("document.querySelector('%s').textContent" % page).replace('\u00a0', ' ')
        ok('fiche %s:%s : savoir-faire affiché' % (g, i), 'Savoir-faire travaillé' in s and vu_ in s, s[:300])
    # activités des autres pages
    for g, i, page in (('parc', 'vlan', 'parc'), ('cas', 'vlsm', 'cas'), ('dep', 'dns', 'dep'), ('vm', 'srv', 'vm'), ('fenetres', 'm3', 'drt'), ('atelier', 'l3', 'atelier'), ('soirs', '5', 'soirs'), ('jeux', 'sr', 'sr'), ('nat', 'pat', 'natg'), ('exb', 'e1:T1', 'exb'), ('droits', 'eff', 'drt'), ('cmd', 'pat', 'cmd')):
        T("actOuvre('%s','%s');1" % (g, i))
        ok('ouvre ' + g, T('S.pref.tab') == page and not p.errs(), [T('S.pref.tab'), p.errs()])
        p.js("new Promise(r=>setTimeout(()=>r(1),120))")
    # un niveau ancien : dit sur l'accueil et sur la page, avec de quoi le vérifier
    p.js("(()=>{const k='tssr2-cisco',o=JSON.parse(localStorage.getItem(k)),t=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);o.labs.vlan.pr=[{d:t-50,h:0}];localStorage.setItem(k,JSON.stringify(o))})();1")
    T("S.pr['vm:srv']=[{d:today()-40,h:1}];S.pr['dep:dns']=[{d:today()-40,h:0}];S.vm.srv.done=today()-40;go('home');1")
    ok('accueil : combien sont à vérifier', 'à vérifier' in txt('#hoCmp .ac-d'), txt('#hoCmp .ac-d'))
    photo('accueil-a-verifier')
    T("compVoir('vlan');1")
    att_ = p.js("new Promise(r=>setTimeout(()=>r(1),80))")
    t = txt('#cpBody [data-s=vlan]')
    ok('un niveau ancien est gardé, avec « à vérifier »', 'à vérifier' in t and 'Autonome' in t and 'a 50 jours' in t, t)
    b = p.js("[...document.querySelectorAll('#cpBody [data-s=vlan] [data-act]')].map(b=>b.dataset.act).join()")
    ok('et ce qui est proposé peut le vérifier', b != '' and all(T("plafond('%s','%s')" % tuple(x.split('|'))) >= 3 for x in b.split(',')), b)
    r = json.loads(T('''JSON.stringify(SAV.flatMap(s=>[2,3,4].filter(n=>n<=savHaut(s)).map(n=>{const A=s.A.filter(a=>!actJamais(a)&&portee(a)>=Math.min(n,3)).slice(0,1).map(a=>({g:a.g,id:a.id,v:0,d:today()-200,h:0})),L=savSuite({s,st:savQuest(s),P:A,niv:n,age:200});return L.length&&L.every(a=>portee(a)>=Math.min(n,3))?0:s.id+n})).filter(Boolean))'''))
    ok('tout niveau ancien a de quoi être vérifié', r == [], r)
    photo('a-verifier')
    # clavier, largeur, page vierge
    T("compOuvre(4);1")
    p.js("document.querySelector('#cpBody .cp-s summary').focus();1")
    p.key('Enter', txt='\r')
    time.sleep(.1)
    ok('Entrée ouvre un savoir-faire', p.js("document.querySelectorAll('#cpBody .cp-s[open] .cp-suite').length") == 1)
    ok('rien ne déborde', p.js("[...document.querySelectorAll('#cpBody *')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!=='inline').length") == 0)
    photo('serveurs')
    ok('aucune erreur de script', not (p.js('__er.join(" / ")') or p.errs()), [p.js('__er.join(" / ")'), p.errs()])
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
