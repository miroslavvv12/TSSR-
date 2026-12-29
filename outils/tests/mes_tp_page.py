"""« Mes TP » à l'écran : coller un TP inventé, terminer le réseau, choisir les objectifs, faire le lab, le refaire avec d'autres valeurs, le modifier, le supprimer.
Le TP reste sur le PC : rien n'en sort dans les clés synchronisées.

    python outils/tests/mes_tp_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
txt = lambda s: js("(document.querySelector(%s)||{}).innerText||''" % j(s)).replace('\u00a0', ' ')
clic = lambda s: js("(b=>b?(b.click(),true):'absent')(document.querySelector(%s))" % j(s))
ecris = lambda s, t: js("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));return 1})(document.querySelector(%s))" % (j(t), j(s)))
vis = lambda s: js("(e=>!!e&&e.getClientRects().length>0)(document.querySelector(%s))" % j(s))
attend = lambda s: next((True for _ in range(40) if js(s) is True or time.sleep(.1)), False)
DEB = "(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');const z=document.querySelector('#nlTp'),r=z.getBoundingClientRect().right;for(const e of z.querySelectorAll('*'))if(e.getClientRects().length&&!e.closest('pre')&&e.getBoundingClientRect().right>r+1)o.push(e.className||e.tagName);return o.slice(0,5).join()})()"
etat = lambda x: json.loads(js("JSON.stringify(%s)" % x) or 'null')


def photo(n):
    if PHOTOS:
        time.sleep(.3)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def tape(app, lignes):
    js("NetLab.act(%s);1" % j(app))
    js("(b=>b&&b.click())([...document.querySelectorAll('#nlWin [data-tb]')].find(b=>b.dataset.tb==='cli'));1")
    for c in lignes.split(';'):
        js("(i=>{i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector('#nlIn'));1" % j(c.strip()))


def resous():
    """Les postes par leur fenêtre, les routeurs par leur corrigé, tapé dans la CLI"""
    for i in ('PC1', 'PC2'):
        a = etat("(d=>[d.ip,d.mask,d.gw].map(CiscoSim.n2ip))(MesTP.modele(MesTp.D.L[0],NetLab.N.v).devs[%s])" % j(i))
        js("NetLab.act(%s);1" % j(i))
        clic('input[name=nlDh][value="0"]')
        for c, x in zip(('nlIp', 'nlMk', 'nlGw'), a):
            ecris('#' + c, x)
        clic('#nlOk')
    for i, r in etat("MesTP.lab(MesTp.D.L[0]).f(NetLab.N.v).goals.map((g,k)=>[MesTP.choisis(MesTp.D.L[0])[k],g[3]]).filter(x=>/host|ifip|route/.test(x[0].k)).map(x=>[x[0].id,x[1]])"):
        tape(i, 'enable;conf t;' + r.replace('\n', ';') + ';end;copy run start;;')


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.theme(THEME or 'light')
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("navBtn('netlab').click();1")
    n0 = js("LABT.net.length")
    ok('la page propose de refaire un TP', vis('#nlPick .phd [data-tp]'))
    clic('#nlList .nl-fam [data-fam=tp]')
    ok('le filtre « Mes TP » ne montre qu’eux', js("[...document.querySelectorAll('#nlList .sc')].filter(e=>e.getClientRects().length).length") == 1)

    # ---------- 1. Le texte ----------
    clic('#nlPick .phd [data-tp]')
    ok('étape 1 ouverte', vis('#tpX') and not vis('#nlPick'))
    ok('le bouton principal est visible sans défiler', js("document.querySelector('#tpLire').getBoundingClientRect().bottom<innerHeight") is True)
    clic('#tpLire')
    ok('texte vide : dit', 'vide' in txt('#tpMsg'), txt('#tpMsg'))
    ecris('#tpX', 'Bonjour, voici mon TP.')
    clic('#tpLire')
    ok('aucun appareil : dit quoi faire', 'Aucun appareil' in txt('#tpMsg'), txt('#tpMsg'))
    clic('#tpEx')
    ok('un texte déjà tapé n’est pas remplacé au premier clic', 'Bonjour' in js("document.querySelector('#tpX').value"))
    clic('#tpEx')
    ecris('#tpT', 'Agences <img src=x onerror="window.PIRATE=1"> & Cie')
    clic('#tpLire')
    ok('lecture', '6 appareils, 5 câbles' in txt('#tpLu'), txt('#tpLu'))
    ok('étape 1 : rien ne dépasse', js(DEB) == '', js(DEB))
    photo('tp-1')

    # ---------- 2. Le réseau fini ----------
    clic('#tpSuite')
    ok('le modèle est dans le simulateur', vis('#nlView') and 'étape 2' in txt('#nlBrief').lower(), txt('#nlBrief')[:200])
    ok('le modèle marche', js("CiscoSim.ping(NetLab.N,'PC1',CiscoSim.ip2n('192.168.20.10')).ok"))
    photo('tp-2')
    tape('R1', 'enable;conf t;hostname PARIS;end')
    ok('une modification est gardée', js("MesTp.D.L[0].net.devs.R1.hostname") == 'PARIS', js("JSON.stringify(MesTp.D.L[0].net.devs.R1).slice(0,300)"))
    clic('#nlBack')
    ok('un TP inachevé est dans la liste, à terminer', 'À terminer' in txt('#nlList [data-tp^="tp-"]') and vis('#nlPick'), txt('#nlList [data-tp^="tp-"]'))
    ok('il ne prouve encore rien', js("LABT.net.length") == n0)
    clic('#nlList [data-tp^="tp-"]')
    ok('il reprend où il en était', vis('#nlView') and vis('#tpM3'))
    clic('#tpM3')

    # ---------- 3. Les objectifs ----------
    ok('étape 3 ouverte', vis('#tpObj') and not vis('#nlView'))
    n = js("document.querySelectorAll('#tpObj [data-i]:checked:not(:disabled)').length")
    ok('des objectifs sont proposés', n >= 9, n)
    ok('le contrôle le dit', ('%d objectifs' % n) in txt('#tpCt') and 'autres valeurs' in txt('#tpCt'), txt('#tpCt'))
    clic('[name=tpDep][value=adr]')
    time.sleep(.3)
    ok('postes réglés : leurs adresses ne comptent plus', txt('#tpObj').count('déjà vrai au départ') == 2, txt('#tpObj'))
    clic('[name=tpDep][value=pose]')
    ecris('#tpC', 'Deux agences <b>à relier</b>.')
    ecris('#tpN', 'La route se met des deux côtés.')
    ok('étape 3 : rien ne dépasse', js(DEB) == '', js(DEB))
    photo('tp-3')
    clic('#tpOk')
    ok('le lab est prêt', 'prêt' in txt('#nlTp h2'), txt('#nlTp'))
    photo('tp-4')
    tp = js("MesTp.D.L[0].id")
    ok('il est au référentiel, avec un savoir-faire par objectif', js("REF.activites.net[%s].length>=3&&REF.objectifs['net:'+%s].split(' ').length===MesTP.choisis(MesTp.D.L[0]).length" % (j(tp), j(tp))))
    clic('#tpGo')

    # ---------- Le lab ----------
    ok('le lab s’ouvre vide', js("NetLab.stat.length") == n and js("NetLab.stat.some(Boolean)") is False, js("NetLab.stat.join()"))
    ok('texte du TP et corrigé à portée', js("document.querySelectorAll('#nlBrief .tp-lab details').length") == 2)
    ok('un texte tapé reste un texte', js("window.PIRATE===undefined&&!document.querySelector('#nlBrief img,#nlBrief h3+p b')") is True and '<b>à relier</b>' in txt('#nlBrief'), txt('#nlBrief')[:300])
    photo('tp-5')
    resous()
    ok('résolu : tous les objectifs', js("NetLab.stat.every(Boolean)"), txt('#nlBrief'))
    ok('la note de l’élève est dans le bilan', 'des deux côtés' in txt('#nlDone') and 'Autonome' in txt('#nlPr'), txt('#nlDone'))
    ok('pas d’exercice suivant', vis('#nlNext') is False)
    photo('tp-6')
    clic('#nlVar')
    ok('variante : autres valeurs, sans aide', js("NetLab.N.v.sans===1&&!NetLab.stat.some(Boolean)&&!document.querySelector('#nlBrief .nl-goals details')") is True and '192.168.10.10/24' not in txt('#nlBrief'), js("JSON.stringify(NetLab.N.v)"))
    resous()
    ok('variante résolue', js("NetLab.stat.every(Boolean)"), txt('#nlBrief'))
    ok('deux cas différents prouvés', js("S.pr['net:'+%s].filter(x=>x.h===0).length" % j(tp)) == 2, js("JSON.stringify(S.pr)"))
    clic('#nlReset')
    js("(e=>{e.open=true})(document.querySelector('#nlBrief .tp-lab [data-c]'));1")
    time.sleep(.2)
    ok('ouvrir le corrigé compte comme une réponse', js("MesTp.D.ex[%s].h" % j(tp)) == 2)
    ok('le corrigé est complet', 'ip route' in txt('#nlBrief .tp-lab [data-c]') and 'PARIS' in txt('#nlBrief .tp-lab [data-c]'))

    # ---------- Il reste sur le PC ----------
    fuite = js("Object.keys(localStorage).filter(k=>/192\\.168\\.10|PARIS|Agences/.test(localStorage.getItem(k))).join()")
    ok('le TP n’est que dans sa clé', fuite == 'tssr2-mestp', fuite)
    ok('sa clé est sauvegardée, jamais synchronisée', js("!PROG.cles.includes('tssr2-mestp')&&'tssr2-mestp' in PROG.photo()") is True)

    # ---------- Modifier, retrouver, supprimer ----------
    clic('#nlBrief .tp-lab .actions .btn')
    ok('modifier : les choix sont gardés', vis('#tpObj') and js("document.querySelector('#tpC').value") == 'Deux agences <b>à relier</b>.')
    js("[...document.querySelectorAll('#tpObj label')].find(l=>/Sauvegarde/.test(l.innerText)).querySelector('input').click();1")
    time.sleep(.2)
    clic('#tpOk')
    ok('un objectif de moins', js("MesTP.choisis(MesTp.D.L[0]).length") == n - 1)
    clic('#nlTp [data-a=et][data-n="2"]')
    tape('R2', 'enable;conf t;hostname LYON;end')
    clic('#nlBack')
    ok('réseau retouché : le lab est à terminer, ses preuves restent', 'À terminer' in txt('#nlList [data-tp^="tp-"]') and js("preuves().routage.length") == 2, txt('#nlList [data-tp^="tp-"]'))
    clic('#nlList [data-tp^="tp-"]')
    clic('#tpM3')
    clic('#tpOk')
    ok('le nouveau réglage est proposé', js("MesTP.choisis(MesTp.D.L[0]).some(o=>o.k==='host'&&o.h==='LYON')"))
    clic('#nlTp [data-a=liste]')
    ok('le lab reste réussi dans la liste', js("document.querySelector('#nlList [data-tp^=\"tp-\"]').dataset.st") == 'ok')
    p.go('file:///' + d + '/essai.html?garde')
    js("Porte.ouvre();1")
    ok('après un redémarrage, ses preuves comptent sans charger les labs', js("LABT.net.some(x=>x.id===%s)&&preuves().routage.length===2" % j(tp)) is True)
    ok('« Mes compétences » sait le nommer', 'Agences' in js("actNom('net',%s)" % j(tp)))
    p.js("Mod.charge(['labs']).then(()=>1)")
    js("navBtn('netlab').click();1")
    clic('#nlList [data-tp^="tp-"]')
    ok('le lab se rouvre', vis('#nlView') and js("document.querySelector('#nlView').dataset.lab") == tp)
    clic('#nlBrief .tp-lab .actions .btn')
    clic('[data-a=sup]')
    ok('supprimer demande une confirmation', js("MesTp.D.L.length") == 1 and 'Confirmer' in txt('[data-a=sup]'))
    clic('[data-a=sup]')
    ok('supprimé', js("MesTp.D.L.length") == 0 and vis('#nlPick'))
    ok('ce qu’il a prouvé reste', js("preuves().routage.length") == 2)

    # ---------- Sans texte : plan vide, puis un réseau libre ----------
    clic('#nlPick .phd [data-tp]')
    clic('#tpVide')
    ok('plan vide : le simulateur', vis('#nlView') and js("Object.keys(NetLab.N.devs).length") == 0)
    clic('#tpM3')
    ok('plan vide : l’appli demande un appareil', 'vide' in txt('#tpMm'), txt('#tpMm'))
    js("NetLab.setTool('sel');document.querySelectorAll('#nlAdd .add')[1].click();1")
    clic('#tpM3')
    ok('rien de réglé : pas de lab possible', js("document.querySelector('#tpOk').disabled") is True and 'Aucun objectif' in txt('#tpCt'), txt('#tpCt'))
    clic('[name=tpDep][value=vide]')
    time.sleep(.3)
    ok('en partant de rien, poser compte', js("document.querySelector('#tpOk').disabled") is False)
    e = p.errs()
    ok('aucune erreur dans la page', not e, e)
finally:
    cdp.ferme()
print('%d ÉCHEC(S)' % mal if mal else 'TOUT EST BON')
sys.exit(1 if mal else 0)
