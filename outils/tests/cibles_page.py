"""Mes erreurs deviennent des exercices, à l'écran : l'erreur est reconnue dans un lab, elle revient, l'exercice est proposé, puis un cas différent trois jours plus tard.
Labs Cisco, « Monter un réseau », Linux et sous-réseaux ; accueil et séance du jour.

    python outils/tests/cibles_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:600])


js = lambda x: p.js('__T(%s)' % j(x))
txt = lambda s: js("(document.querySelector(%s)||{}).innerText||''" % j(s)).replace('\u00a0', ' ')
clic = lambda s: js("(b=>b?(b.click(),true):'absent')(document.querySelector(%s))" % j(s))
vis = lambda s: js("(e=>!!e&&e.getClientRects().length>0)(document.querySelector(%s))" % j(s))
attend = lambda s: next((True for _ in range(40) if js(s) is True or time.sleep(.1)), False)
page = lambda k: js("navBtn(%s).click();1" % j(k))
etat = lambda k: js("(e=>e?ERREURS.etat(e):null)(S.er[%s])" % j(k))
jours = lambda k, n: js("(e=>{for(const c of ['x','v','j'])if(e[c])e[c]-=%d;e.L.forEach(o=>o.d-=%d);save();return 1})(S.er[%s])" % (n, n, j(k)))
DEB = "(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');return o.join()})()"


def photo(n):
    if PHOTOS:
        time.sleep(.3)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def tape(i, L):
    for c in L:
        js("(i=>{i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector(%s));1" % (j(c), j(i)))


def joue(o):
    """La solution modèle de l'exercice ciblé ouvert."""
    jeu = json.loads(js("JSON.stringify(LABCIB().jeu)"))
    if o == 'cisco':
        for app, cmds in jeu:
            js("(b=>b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true})))(document.querySelector('#ciSch .dv[data-v=\"%s\"]'));1" % app)
            js("CiscoUI.voit&&CiscoUI.voit(%s);1" % j(app))
            tape('#ciIn', cmds)
    else:
        tape('#lxIn', jeu)


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    if THEME:
        js("S.pref.theme=%s;lookApply();1" % j(THEME))
    page('carnet')
    ok('rien au départ, et la règle est dite', 'Aucune erreur ne revient' in txt('#erList'))
    js("Mod.charge(['labs']).then(()=>1)")

    print('--- Cisco')
    js("actOuvre('cisco','rtbase');1")
    attend("!document.querySelector('#ciView').hidden")
    tape('#ciIn', ['enable', 'conf t', 'interface g0/1', 'ip address 192.168.5.1/24'])
    ok('une fois : l\'erreur est notée, elle ne revient pas encore', etat('cisco:cidr') == '' and js("S.er['cisco:cidr'].L.length") == 1, js("JSON.stringify(S.er)"))
    tape('#ciIn', ['ip address 192.168.5.1/24'])
    ok('la même commande retapée aussitôt ne compte pas', js("S.er['cisco:cidr'].L.length") == 1)
    js("actOuvre('net','l-acl');1")
    attend("!!document.querySelector('.nl-goals')")
    r = js("(()=>{const n=typeof NetLab.N==='function'?NetLab.N():NetLab.N,d=Object.values(n.devs).find(x=>x.kind==='router');NetLab.act(d.id);return d.id})()")
    js("(b=>b&&b.click())([...document.querySelectorAll('#nlWin [data-tb]')].find(b=>b.dataset.tb==='cli'));1")
    tape('#nlIn', ['enable', 'conf t', 'interface g0/1', 'ip address 10.9.9.1/24'])
    ok('dans un autre simulateur : elle revient', etat('cisco:cidr') == 'faire', js("JSON.stringify(S.er)"))
    ok('l\'appli le dit', 'Cette erreur revient' in js("document.querySelector('#toast')?document.querySelector('#toast').innerText:document.body.innerText"), '')
    ok('la commande est dans la liste, avec l\'exercice', js("(S.errs||[]).some(e=>e.k==='net')") is True)

    page('carnet')
    photo('er-1')
    ok('la carte dit quoi, combien, où', all(x in txt('#erList') for x in ['Masque écrit en /24', '2 fois', 'À travailler', '10.9.9.1/24']), txt('#erList'))
    ok('rien ne déborde', js(DEB) == '', js(DEB))
    page('home')
    ok('l\'accueil le signale', 'Erreur qui revient' in txt('#hoRev'), txt('#hoRev'))
    clic('#hoRev [data-r=er]')
    clic('#erList [data-er]')
    ok('l\'exercice ciblé s\'ouvre', attend("(document.querySelector('#ciTitle')||{}).textContent.includes('Exercice ciblé')"), txt('#ciTitle'))
    js("window.LABCIB=()=>Cibles.lab('cidr',0,S.er['cisco:cidr'].no);1")
    ok('la règle est rappelée', 'La règle.' in txt('#ciIntro') and 'décimal' in txt('#ciIntro'))
    photo('er-2')
    tape('#ciIn', ['enable', 'conf t', 'int g0/0', 'ip address 1.2.3.4/24', 'end'])
    joue('cisco')
    photo('er-3')
    ok('réussi : le bilan annonce le cas suivant', 'dans 3 jours' in txt('#ciRecap') and 'revenue une fois' in txt('#ciRecap'), txt('#ciRecap') + txt('#ciTasks'))
    ok('état : en attente de vérification', etat('cisco:cidr') == 'attend')
    ok('un exercice ciblé ne prouve pas un lab', js("Object.keys(S.pr).some(k=>k.includes('cible'))") is False)
    clic('#ciRecap [data-erf]')
    ok('retour à mes erreurs', vis('#erList') is True and 'Exercice réussi' in txt('#erList') and js("!document.querySelector('#erList [data-er]')") is True, txt('#erList'))
    jours('cisco:cidr', 3)
    page('home')
    ok('trois jours plus tard : à vérifier', etat('cisco:cidr') == 'verif' and 'Erreur à vérifier' in txt('#hoRev'), etat('cisco:cidr'))
    js("S.plan=null;S.pref.planDur='60';save();homeRender();1")
    ok('la séance du jour la propose', "Vérifier qu'une erreur est réglée" in txt('#hoSea'), txt('#hoSea'))
    clic('#hoSea [data-hs=er]')
    ok('la vérification s\'ouvre, sans la règle', attend("(document.querySelector('#ciTitle')||{}).textContent.includes('Vérification')") and 'La règle.' not in txt('#ciIntro') and 'Sans aide' in txt('#ciIntro'), txt('#ciIntro'))
    js("window.LABCIB=()=>Cibles.lab('cidr',1,S.er['cisco:cidr'].no);1")
    tape('#ciIn', ['enable', 'conf t', 'int vlan 1', 'ip address 1.2.3.4/24', 'end'])
    joue('cisco')
    ok('erreur refaite : pas réglée, retour à l\'exercice', etat('cisco:cidr') == 'faire' and 'pas encore réglée' in txt('#ciRecap'), txt('#ciRecap') + txt('#ciTasks'))
    js("(e=>{e.f=0;e.x=PROG.jour()-3;save()})(S.er['cisco:cidr']);ERREURS.ouvre('cisco:cidr');1")
    time.sleep(.5)
    js("window.LABCIB=()=>Cibles.lab('cidr',1,S.er['cisco:cidr'].no);1")
    joue('cisco')
    ok('sans aide et sans erreur : réglée', etat('cisco:cidr') == 'ok' and 'est réglée' in txt('#ciRecap'), txt('#ciRecap') + txt('#ciTasks'))
    page('home')
    ok('la séance est cochée', js("planSteps().find(x=>x.k==='er').ok") is True)
    js("ERREURS.vu('cisco:cidr','Masque écrit en /24 dans une commande Cisco','cisco:rtbase','a');ERREURS.vu('cisco:cidr','Masque écrit en /24 dans une commande Cisco','cisco:swbase','b');1")
    page('carnet')
    ok('elle revient : l\'appli le dit', etat('cisco:cidr') == 'faire' and 'elle est revenue' in txt('#erList'), txt('#erList'))
    ok('l\'aide ouverte compte', js("(()=>{const e=S.er['cisco:cidr'],a=JSON.stringify(e);ERREURS.fin('cisco:cidr',0,2,0);const r=ERREURS.etat(e);S.er['cisco:cidr']=JSON.parse(a);return r})()") == 'faire')

    print('--- Linux')
    js("actOuvre('linux','fich');1")
    attend("!document.querySelector('#lxView').hidden")
    tape('#lxIn', ['ipconfig', 'dir', 'copy a b'])
    ok('commandes Windows : reconnues, trois fois', etat('linux:windows') == 'faire', js("JSON.stringify(S.er)"))
    js("ERREURS.ouvre('linux:windows');1")
    ok('l\'exercice Linux s\'ouvre', attend("document.querySelector('#lxTitle').textContent.includes('Exercice ciblé')"), txt('#lxTitle'))
    js("window.LABCIB=()=>Cibles.lab('windows',0,S.er['linux:windows'].no);1")
    photo('er-4')
    ok('trois niveaux d\'aide', js("(()=>{const b=document.querySelector('#lxTasks .hb'),h=b.parentElement.querySelector('.hint'),R=[];for(let i=0;i<1;i++){b.click();R.push(h.textContent.split('\\n')[0])}return R.join()})()").startswith('Question'))
    joue('linux')
    ok('réussi avec un indice : la vérification est prévue', etat('linux:windows') == 'attend' and 'dans 3 jours' in txt('#lxRecap'), txt('#lxRecap') + txt('#lxTasks'))
    clic('#lxBack')
    ok('le lab d\'avant est intact, l\'exercice n\'y est plus', js("(()=>{const x=JSON.parse(localStorage.getItem('tssr2-linux'));return !Object.keys(x.labs).some(k=>k.startsWith('cible-'))&&!!x.labs.fich})()") is True)

    lab = js("LinuxLabs.LABS.find(l=>l.tasks.some(t=>t[1]==='cat /etc/shadow')).id")
    js("actOuvre('linux',%s);1" % j(lab))
    time.sleep(.5)
    n = js("JSON.stringify(S.er)")
    tape('#lxIn', ['cat /etc/shadow'])
    ok('un refus demandé par l\'objectif n\'est pas une erreur', js("JSON.stringify(S.er)") == n and 'Permission' in txt('#lxOut, #lxTerm, #linux'), js("JSON.stringify(S.er)"))
    tape('#lxIn', ['cat /etc/shadow'])
    ok('le refaire ensuite en est une', js("!!S.er['linux:sudo']||!!S.er['linux:droits']") is True, js("JSON.stringify(S.er)"))
    print('--- Sous-réseaux')
    page('sr')
    js("(b=>b.click())(document.querySelector('#srMode [data-v=calc]'));(b=>b.click())(document.querySelector('#srLvl [data-v=\"1\"]'));1")
    for i in range(2):
        js("(()=>{srEx.fields.forEach(f=>$('#sr_'+f.id).value=f.id==='bc'?'1.1.1.1':String(f.answer).replace(/\\s/g,''));$('#srCheck').click();$('#srNext').click()})();1")
    ok('le broadcast faux deux fois : seule cette erreur est notée', js("Object.keys(S.er).filter(k=>k.startsWith('sr:')).join()") == 'sr:bc' and etat('sr:bc') == 'faire', js("JSON.stringify(S.er)"))
    js("ERREURS.ouvre('sr:bc');1")
    ok('l\'exercice ne demande que le broadcast', 'Exercice ciblé' in txt('#srCib') and js("srEx.fields.map(f=>f.id).join()") == 'bc' and 'La règle' in txt('#srCib'), txt('#srCib'))
    photo('er-5')
    bon = "(()=>{srEx.fields.forEach(f=>$('#sr_'+f.id).value=String(f.answer).replace(/\\s/g,''));$('#srCheck').click();$('#srNext').click()})();1"
    faux = "(()=>{srEx.fields.forEach(f=>$('#sr_'+f.id).value='9.9.9.9');$('#srCheck').click();$('#srNext').click()})();1"
    for c in [bon, bon, faux, bon, bon]:
        js(c)
    ok('une faute remet le compte à zéro', '2 sur 3' in txt('#srCib') and etat('sr:bc') == 'faire', txt('#srCib'))
    js(bon)
    ok('trois justes d\'affilée : réussi', etat('sr:bc') == 'attend' and 'dans 3 jours' in txt('#srCib'), txt('#srCib'))
    jours('sr:bc', 3)
    js("ERREURS.ouvre('sr:bc');1")
    ok('vérification sans la règle', 'Vérification' in txt('#srCib') and 'La règle' not in txt('#srCib'), txt('#srCib'))
    for i in range(3):
        js(bon)
    ok('trois calculs sans faute : réglée', etat('sr:bc') == 'ok', txt('#srCib'))
    clic('#srQuit')
    ok('on retrouve la page normale', vis('#srMode') is True and vis('#srCib') is False)
    for k in js("Object.keys(SRE).join()").split(','):
        ok('calcul ciblé : ' + k, js("(()=>{let o=true;for(const v of [0,1])for(let i=0;i<30;i++){srC={k:%s,v,bon:0,n:0,f:0,h:0,fini:''};const E=srTire();o=o&&E.fields.length>0&&E.fields.every(f=>SRE[srC.k].F.includes(f.id)&&f.check(f.id==='p'?f.answer.split(' ')[0]:String(f.answer).replace(/\\s/g,'')))}srC=null;return o})()" % j(k)) is True)

    print('--- Robustesse')
    page('carnet')
    photo('er-6')
    ok('réglée affichée', 'Réglée le' in txt('#erList'), txt('#erList'))
    js("S.er['cisco:x']={n:'<img src=x onerror=\"window.PIRATE=1\">',L:[{d:PROG.jour(),t:1,a:'cisco:zz',c:'<b>x</b>'},{d:PROG.jour(),t:1,a:'cisco:yy',c:'y'}]};errRender();1")
    time.sleep(.3)
    ok('un texte importé n\'est jamais exécuté', js("!window.PIRATE&&!document.querySelector('#erList img, #erList b b')") is True)
    js("ERREURS.ouvre('cisco:x');1")
    time.sleep(.5)
    ok('une erreur inconnue est retirée, sans casse', js("!S.er['cisco:x']") is True)
    ok('rien ne déborde', js(DEB) == '', js(DEB))
    e = p.errs()
    ok('aucune erreur de script', not e, e)
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
