"""Le test de positionnement : joué à la souris, puis ce qu'il change au parcours et à la séance du jour.

    python outils/tests/positionnement_page.py DOSSIER [LARGEUR HAUTEUR THEME PHOTOS]
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
L, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1366, 768)
THEME, PHOTOS = (sys.argv[4], sys.argv[5]) if len(sys.argv) > 5 else ('light', '')
cdp.HERE = d
mal = 0
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:900])


T = lambda c: p.js('__T(%s)' % j(c))
att = lambda ms: p.js("new Promise(r=>setTimeout(()=>r(1),%d))" % ms)
propre = lambda s: (s or '').replace('\u00a0', ' ').replace('\u202f', ' ').replace('\u2019', "'")
txt = lambda s: propre(p.js("(document.querySelector(%s)||{}).textContent||''" % j(s)))


def photo(n):
    if PHOTOS:
        time.sleep(.15)
        p.shot('%s/position-%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def clic(s):
    p.js("document.querySelector(%s).click();1" % j(s))


def repond(juste):
    """Clique la bonne réponse, une fausse, ou « Je ne sais pas » (None)."""
    clic('#parcBody [data-z="%d"]' % (-1 if juste is None else 0 if juste else 1))


def commence(*etapes):
    T("S.po={t:{}};S.parc={r:{},v:2};S.pr={};S.miss={};S.srs={};S.bl=[];delete S.plan;planCheck();poOuvre();1")
    for n in etapes:
        p.js("(e=>{e.click()})(document.querySelector('.po-e input[value=\"%d\"]'));1" % n)
    clic('#poGo')


L_ = lambda: T("S.po.L.join()").split(',')
ligne = lambda i: json.loads(T("JSON.stringify((({ok,po,full,go})=>({ok,po:!!po,full,go}))(parcSt(parcGet(%s))))" % j(i)))
serre = "document.documentElement.scrollWidth<=innerWidth"

p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.c('Emulation.setEmulatedMedia', features=[{'name': 'prefers-color-scheme', 'value': THEME}])
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")

    # ---- Facultatif, et facile à trouver
    T("go('home');homeRender();1")
    ok('accueil du premier jour : la séance d\'abord, le test en simple lien', p.js("!!document.querySelector('#hoSea button.link[data-po]')&&!!document.querySelector('#hoSea .btn.primary[data-h=go]')"))
    photo('accueil')
    clic('#hoSea [data-po]')
    ok('le lien ouvre le choix des étapes', T("S.pref.tab") == 'parc' and p.js("document.querySelectorAll('.po-e input').length") == 8, txt('#parcBody')[:300])
    ok('rien n\'est coché, et « Commencer » attend un choix', p.js("document.querySelector('#poGo').disabled&&!document.querySelector('.po-e :checked')"))
    clic('.po-e input[value="4"]')
    ok('le nombre de leçons et la durée sont annoncés', '9 leçons, environ 16 min' in txt('#poN') and p.js("!document.querySelector('#poGo').disabled"), txt('#poN'))
    ok('rien ne déborde', p.js(serre))
    photo('choix')
    clic('#poBack')
    ok('on peut renoncer : retour au parcours, rien de changé', p.js("!!document.querySelector('.ptime')") and T("parcAll().every(o=>!parcSt(o).ok)"))

    # ---- Le déroulé
    commence(4)
    ids = L_()
    ok('les 9 leçons de l\'étape, dans l\'ordre', ids == ['ios', 'vlan', 'trunk', 'rout', 'ros', 'nat', 'dyn', 'acl', 'hsrp'], ids)
    ok('aucune correction pendant le test', 'Les corrections sont à la fin' in txt('#parcBody') and p.js("!document.querySelector('#parcBody .ok,#parcBody .ko')"))
    ok('les réponses sont mélangées', T("new Set([...Array(30)].map((_,i)=>pOrd(i*31+7,4)[0])).size") == 4)
    photo('question')
    for _ in range(4):
        repond(True)
    ok('4 justes : leçon validée, on passe à la suivante', ligne('ios')['ok'] and ligne('ios')['po'] and T("S.po.i") == 1, T("JSON.stringify(S.po)"))
    ok('niveau « Notions », pas plus', T("savoirs().find(m=>m.s.id==='ios').niv") == 1)
    for x in (True, False, True, True, True):
        repond(x)
    ok('une erreur permise : 4 sur 5 valident', ligne('vlan')['ok'], T("JSON.stringify(S.po.R)"))
    repond(None)
    repond(None)
    ok('deux « Je ne sais pas » : leçon à apprendre, sans attendre', not ligne('trunk')['ok'] and T("S.po.i") == 3)
    for x in (True, True, True, False, False):
        repond(x)
    ok('3 sur 5 ne valident pas', not ligne('rout')['ok'] and T("S.po.i") == 4)
    p.js("document.querySelector('#parcBody [data-z=\"0\"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:2}));1")
    ok('un double-clic ne répond pas à la question suivante', T("S.po.a.length") == 0)
    ok('une erreur ici ne note rien : ni carnet, ni révision, ni blocage', T("[Object.keys(S.miss).length,Object.keys(S.srs).length,S.bl.length].join()") == '0,0,0')

    # ---- Fermer, revenir
    repond(True)
    q = txt('#parcBody .casqt')
    p.go('file:///' + d + '/essai.html?garde')
    p.js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    T("go('home');homeRender();go('parc');parcRender();1")
    ok('appli fermée puis rouverte : la même question, au même endroit', txt('#parcBody .casqt') == q and T("S.po.i+' '+S.po.a.length") == '4 1', [q, txt('#parcBody .casqt')])
    clic('#poBack')
    ok('le parcours propose de reprendre', 'Reprendre le test' in txt('#parcBody .po-l'), txt('#parcBody .po-l'))
    ok('chaque leçon dit où elle en est', 'Validée au positionnement, à prouver en pratique' in txt('#parcBody [data-pc=vlan]'), txt('#parcBody [data-pc=vlan]'))
    ok('le parcours ne déborde pas', p.js(serre))
    photo('parcours')
    clic('#parcBody [data-po]')
    clic('#poStop')

    # ---- Le résultat
    t = txt('#parcBody')
    ok('arrêté avant la fin : les leçons finies comptent, celle en cours non', '2 leçons validées sur 4' in t and not ligne('ros')['ok'], t[:300])
    ok('corrections : question, réponse donnée, bonne réponse', all(x in t for x in ('Corrections', 'Ta réponse :', 'Bonne réponse :', 'Je ne sais pas')) and p.js("document.querySelectorAll('.po-c .pq').length") == 5, p.js("document.querySelectorAll('.po-c .pq').length"))
    ok('le résultat ne déborde pas', p.js(serre))
    photo('resultat')
    clic('.po-r [data-non=ios]')
    ok('« La refaire quand même » : la leçon redevient à faire', not ligne('ios')['ok'] and 'À refaire, comme demandé' in txt('#parcBody') and '1 leçon validée sur 4' in txt('#parcBody'))
    clic('#poRet')
    clic('#parcBody [data-po]')
    ok('une leçon testée aujourd\'hui n\'est pas retestée avant 7 jours', T("poLibre(PARC[3]).map(o=>o.id).join()") == ','.join(x for x in ids if x not in ('ios', 'vlan', 'trunk', 'rout')), T("poLibre(PARC[3]).map(o=>o.id).join()"))
    T("for(const k in S.po.t)S.po.t[k]-=7;1")
    ok('… et l\'est au bout de 7 jours, sauf si elle est validée', 'trunk' in T("poLibre(PARC[3]).map(o=>o.id).join()") and 'vlan' not in T("poLibre(PARC[3]).map(o=>o.id).join()").split(','))

    # ---- Ce que cela change
    commence(1, 2, 3, 4)
    n = 0
    while T("poCours()") and n < 400:
        repond(True)
        n += 1
    ok('quatre étapes sues : 4 questions par leçon', n == 4 * len(L_()), n)
    ok('le test de fin d\'étape est validé aussi, sa mission reste à faire', ligne('p1') == {'ok': True, 'po': False, 'full': False, 'go': True}, ligne('p1'))
    s = json.loads(T("JSON.stringify(planSteps().map(x=>x.k))"))
    ok('séance refaite tout de suite : ni leçon, ni test, ni cartes', not any(k.startswith(('les@', 'ver@', 'tes@', 'p:cartes', 'p:ouv', 'p:ordre')) for k in s) and any(k.startswith('p:') for k in s), s)
    clic('#poPlan')
    ok('la phrase dit pourquoi', 'validé cette leçon au test de positionnement' in txt('#plBody .ac-pq'), txt('#plBody .ac-pq'))
    photo('seance')
    ok('trunk : deux pratiques prévues, une seule demandée', T("poReste(parcGet('trunk')).join()") == 'net:trunk')
    T("PREUVE('net','trunk',1);(()=>{const c=PROG.nom('netlab'),x=parcJson(c);x.ex={...x.ex,trunk:{done:1}};localStorage.setItem(c,JSON.stringify(x))})();1")
    ok('réussie avec de l\'aide : l\'autre reste à faire', T("poReste(parcGet('trunk')).join()") == 'cisco:trunk' and ligne('trunk')['go'])
    T("PREUVE('net','trunk',0);1")
    ok('le jour même où l\'aide a été notée sans être ouverte ici, une réussite sans aide suffit', ligne('trunk')['full'], ligne('trunk'))
    T("S.pr={};AIDE('net','vlan',0);PREUVE('net','vlan',0);1")
    ok('une aide ouverte le même jour ne compte pas comme « sans aide »', 'cisco:vlan' in T("poReste(parcGet('vlan')).concat(parcPr(parcGet('vlan'))).join()") and not ligne('vlan')['full'], T("JSON.stringify(S.pr)"))
    ok('leçon à plusieurs savoir-faire (RIP, OSPF, EIGRP) : une pratique pour chacun', T("poReste(parcGet('dyn')).join()") == 'cisco:ospf,cisco:eigrp1', T("poReste(parcGet('dyn')).join()"))
    ok('une leçon apprise normalement garde toutes ses pratiques', T("(()=>{const r=parcRow('trunk');delete r.po;const n=parcReste(parcGet('trunk')).length;r.po=today();return n})()") == 1)

    # ---- Deviner ne sert à rien
    h = T("""(()=>{let v=0;const N=20000;for(let i=0;i<N;i++){let j=0,f=0;while(j<POJ&&f<POF)Math.random()<.25?j++:f++;if(j>=POJ)v++}return v/N})()""")
    ok('au hasard, une leçon passe moins de 3 fois sur 100 (%.1f)' % (h * 100), h < .03, h)
    ok('chaque leçon a assez de questions', T("parcAll().filter(o=>!o.proj).every(o=>new Set(parcPool(o)).size>=POJ+POF-1&&parcPool(o).every(x=>parcQ(o,x)&&parcQ(o,x).o.length>3))"), T("JSON.stringify(parcAll().filter(o=>!o.proj).map(o=>[o.id,parcPool(o).filter(x=>!parcQ(o,x)||parcQ(o,x).o.length<4).length]).filter(x=>x[1]))"))
    T("S.po={v:1,L:['disparue','vlan'],i:0,q:['z:perdue'],a:[],s:1,R:{},t:{},fin:0};S.parc.r={};go('parc');parcRender();1")
    ok('leçon retirée par une mise à jour : le test continue avec la suivante', T("S.po.L.join()") == 'vlan' and txt('#parcBody .casqt') != '')
    ok('aucune erreur de script', not (p.js('__er.join(" / ")') or p.errs()), [p.js('__er.join(" / ")'), p.errs()])
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
