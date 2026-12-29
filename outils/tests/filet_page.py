"""Le mode sans filet à l'écran : rien n'aide pendant le ticket, la personne rappelle si ce n'est pas réparé, puis la comparaison avec un professionnel.

    python outils/tests/filet_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
clic = lambda s: js("(b=>b?(b.click(),true):'absent')([...document.querySelectorAll(%s)].find(b=>b.getClientRects().length))" % j(s))
ecris = lambda s, t: js("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));return 1})([...document.querySelectorAll(%s)].find(b=>b.getClientRects().length))" % (j(t), j(s)))
attend = lambda s: next((True for _ in range(60) if js(s) is True or time.sleep(.1)), False)
DEB = "(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');for(const e of document.querySelectorAll('#pm *, #pme *'))if(e.getClientRects().length&&!e.closest('pre')&&e.getBoundingClientRect().right>innerWidth+1)o.push(e.className||e.tagName);return o.slice(0,5).join()})()"


def photo(n):
    if PHOTOS:
        time.sleep(.3)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def cr(F):
    for k, t in (('u', "Bonjour, l'intranet marche de nouveau. Si cela recommence, prévenez-moi tout de suite."), ('c', 'Le port Fa0/2 de SW-SIEGE, celui de SRV-WEB, était éteint (shutdown).'), ('a', 'Port rallumé avec no shutdown, configuration enregistrée.'), ('v', "La page de l'intranet s'ouvre, testé depuis un poste.")):
        ecris(F + ' [data-r="%s"]' % k, t)


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    if THEME:
        js("S.pref.theme=%s;lookApply();1" % j(THEME))
    js("navBtn('pme').click();1")
    ok('la page s\'ouvre', attend("!!document.querySelector('[data-hasard]')"))
    clic('[data-hasard]')
    ok('un ticket au hasard, sans filet', js("PmeUI.S.t.filet") == 1 and js("PmeUI.S.t.seul") == 1)
    js("PmeUI.S.t=null;PmeUI.S.p=null;PmeUI.ecrit();1")
    js("localStorage.removeItem(PROG.nom('pme'));1")
    p.go('file:///' + d + '/essai.html?garde')
    js("Porte.ouvre();navBtn('pme').click();1")
    attend("!!document.querySelector('[data-hasard]')")
    js("PmeUI.commence('intranet',1,{c:Tickets.get('intranet').C.findIndex(c=>c.id==='port'),w:'nroux'},1);1")
    F = '#pmFiche'
    t = txt(F)
    ok('le message, sans étape, sans notion, sans hypothèse', 'Message de Nadia Roux' in t and not any(x in t for x in ['étape', 'notion', 'Ce que tu supposes', 'Indice', 'Tâche', 'Environ']), t)
    ok('le titre ne donne pas la panne', 'intranet' not in t.split('Appeler')[0].lower() and 'panne' not in t.lower(), t[:500])
    photo('fi-1')
    clic(F + ' [data-ffin]')
    ok('fini sans compte rendu : refusé, avec la raison', "Réponds d'abord" in js("document.body.innerText"))
    clic(F + ' [data-q="1"]')
    clic(F + ' [data-q="2"]')
    cr(F)
    clic(F + ' [data-ffin]')
    ok('rien de réparé : Nadia rappelle, le ticket est rouvert', attend("document.querySelector('#pmFiche').innerText.includes('rouvert')") and 'Nadia Roux rappelle' in txt(F) and js("!!PmeUI.S.t"), txt(F))
    ok('le rappel ne dit pas la cause', 'SW-SIEGE' not in txt(F + ' .pm-al') and 'port' not in txt(F + ' .pm-al').lower(), txt(F + ' .pm-al'))
    photo('fi-2')
    js("PmeUI.va('net','SW-SIEGE');1")
    ok('la fiche suit dans la colonne', attend("[...document.querySelectorAll('[data-ffin]')].some(b=>b.id!=='x'&&b.getClientRects().length)"))
    js("(b=>b&&b.click())([...document.querySelectorAll('#nlWin [data-tb]')].find(b=>b.dataset.tb==='cli'));1")
    for c in ['enable', 'show interfaces status', 'conf t', 'interface f0/2', 'no shutdown', 'end', 'copy running-config startup-config', '']:
        js("(i=>{i.value=%s;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector('#nlIn'));1" % j(c))
    ok('le texte tapé est gardé d\'un écran à l\'autre', js("[...document.querySelectorAll('[data-r=c]')].find(b=>b.getClientRects().length).value").startswith('Le port Fa0/2'))
    ok('rien ne dit que c\'est réparé', "s'ouvre de nouveau" not in js("document.querySelector('#nlView')?document.querySelector('#nlView').innerText:''"))
    photo('fi-3')
    clic('[data-ess]')
    clic('[data-ffin]')
    ok('réparé : le bilan compare', attend("!!document.querySelector('.pm-pt, .pm-tps')") and 'min pour un professionnel' in txt('.pm-fin'), txt('.pm-fin') or txt(F))
    b = txt('.pm-fin')
    ok('le temps perdu est montré', 'Où tu as perdu du temps' in b and 'rappel' in b and 'min' in b, b)
    ok('la preuve décisive', 'show interfaces status' in b and 'à la minute' in b, b)
    ok('la note garde vingt points', 'sur 20' in b and 'Aller droit à la panne' in b and 'Supposer' not in b, b)
    ok('preuve de maîtrise, sans aide', js("Object.keys(S.pr||{}).length>0||JSON.stringify(S).includes('pme:intranet')||JSON.stringify(S).includes('\"intranet\"')") is True)
    ok('rien ne déborde', js(DEB) == '', js(DEB))
    photo('fi-4')
    js("document.querySelectorAll('.pm-fin details').forEach(d=>d.open=true);document.querySelector('.pm-tps').scrollIntoView();1")
    ok('les deux déroulés', js("document.querySelectorAll('.pm-tps').length") == 2 and 'Un professionnel' in txt('.pm-fin') and js(DEB) == '', js(DEB))
    photo('fi-5')
    clic('.pm-fin [data-nt]')
    ok('la procédure se note dans le carnet, sans autre savoir-faire que la méthode', '`show interfaces status`' in js("document.querySelector('.nt-dl [data-c=x]').value") and js("document.querySelectorAll('.nt-dl [data-r]').length") == 1 and "s'ouvre" in js("document.querySelector('.nt-dl [data-c=q]').value"), js("document.querySelector('.nt-dl [data-c=x]').value"))
    clic('.nt-dl [data-non]')
    clic('[data-ok]')
    ok('la carte garde la dernière comparaison', 'la dernière fois' in txt('#pmPick').lower(), txt('#pmPick')[:600])

    print('--- Abandonner')
    js("PmeUI.commence('coupure',1,{c:0,w:'nroux'},1);1")
    ok('un message piégé n\'est pas exécuté', js("(()=>{const b=document.querySelector('#pmFiche [data-ex]');b.value='<img src=x onerror=\"window.PIRATE=1\"> Bonjour';b.oninput();document.querySelector('#pmFiche [data-ee]').click();return !window.PIRATE&&!document.querySelector('#pmFiche .pm-cite img')})()") is True)
    clic(F + ' [data-fab]')
    ok('une confirmation est demandée', 'Confirmer' in txt(F + ' [data-fab]') and js("!!PmeUI.S.t"))
    clic(F + ' [data-fab]')
    b = txt('.pm-fin')
    ok('la démarche du professionnel est montrée', "La démarche d'un professionnel" in b and 'show interfaces trunk' in b and 'sur 20' not in b, b)
    ok('rien n\'est prouvé', js("(PmeUI.S.f.coupure||[]).length") == 0)
    ok('l\'entreprise marche de nouveau', js("Tickets.sante(PmeUI.P).grave.length") == 0, js("JSON.stringify(Tickets.sante(PmeUI.P))"))
    photo('fi-6')
    js("PmeUI.ecrit();1")
    p.go('file:///' + d + '/essai.html?garde')
    js("Porte.ouvre();navBtn('pme').click();1")
    ok('le bilan est encore là après fermeture', attend("!!document.querySelector('.pm-fin .pm-tps')"))
    e = p.errs()
    ok('aucune erreur de script', not e, e)
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
