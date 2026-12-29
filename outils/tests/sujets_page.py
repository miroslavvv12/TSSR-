"""L'examen complet, à l'écran : choisir un sujet, le résoudre dans les machines, fermer et reprendre, rendre, questionnaire, entretien, correction ; puis la pratique seule, temps écoulé.

    python outils/tests/sujets_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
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
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:600], flush=True)


def T(c):
    return p.js('__T(%s)' % j(c))


def quand(c, s=4):
    """attend que l'expression soit vraie"""
    f = time.time() + s
    while time.time() < f:
        if T('!!(%s)' % c):
            return True
        time.sleep(.04)
    return False


txt = lambda s: T("(document.querySelector(%s)||{}).innerText||''" % j(s)).replace('\u2019', "'").replace('\u00a0', ' ')


def photo(n):
    if PHOTOS:
        time.sleep(.25)
        p.shot('%s/sujet-%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def clic(sel, texte=None):
    r = T("(b=>b?(b.disabled?'inactif':(b.click(),'')):'absent')([...document.querySelectorAll(%s)].filter(b=>b.getClientRects().length)%s)" % (j(sel), ".find(b=>b.textContent.trim().replace(/\\u2019/g,\"'\").replace(/\\u00a0/g,' ').startsWith(%s))" % j(texte) if texte else '[0]'))
    if r:
        ok('clic sur %s %s' % (sel, texte or ''), False, r)


def ecrit(sel, v):
    T("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}))})([...document.querySelectorAll(%s)].find(e=>e.getClientRects().length));1" % (j(v), j(sel)))


def tape(sel, *cmds):
    for c in cmds:
        T("(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))})(document.querySelector(%s));1" % (j(c), j(sel)))
        time.sleep(.03)


def va(k):
    clic('#sujets [data-va="%s"]' % k)
    quand("SujetUI.vue==='%s'" % k)


ios = lambda *c: tape('#nlWin .term-in input', *c)
linux = lambda *c: tape('#lxIn', *c)
ps = lambda *c: tape('#wsIn', *c)
clair = lambda: p.js("document.documentElement.dataset.theme=%s;1" % j(THEME)) if THEME else None
AUTRES = "JSON.stringify(['netlab','winsrv','winsrv-run','pme'].map(k=>localStorage.getItem(PROG.nom(k))))"

MODS = "Mod.charge(['labs','winsrv','pme','sujets']).then(()=>1)"
NO = T0 = None


def deplie(k):
    """ouvre une demande dans la colonne de la machine à l'écran"""
    T("(d=>{if(d)d.open=true})([...document.querySelectorAll('.labview [data-d=\"%s\"]')].find(e=>e.getClientRects().length));1" % k)


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    clair()
    T("navBtn('sujets').click();1")
    ok('la page attend ses modules, puis s\'affiche', quand("document.querySelector('#sjPick [data-go]')", 15), txt('#sujets'))
    p.js(MODS)
    avant = T(AUTRES)
    ok('accueil : règles, numéro, sans Active Directory', all(x in txt('#sjPick') for x in ('Aucune aide', '2 h 15', 'Numéro du sujet')) and T("+sjNo.value>0") and T("document.querySelector('[data-ad=\"0\"]').getAttribute('aria-pressed')") == 'true', txt('#sjPick'))
    photo('accueil')
    ecrit('#sjNo', 'abc')
    clic('[data-go]')
    ok('un numéro faux ne lance rien', T("!SujetUI.S.e"))
    # un sujet avec Active Directory, panne « port », dossier d'équipe et filtre
    NO = T("(()=>{for(let n=1;n<3000;n++){const v=Societe.tire(n,1);if(v.pan==='port'&&v.lin==='equipe'&&v.deux==='filtre')return n}})()")
    clic('[data-ad="1"]')
    ecrit('#sjNo', str(NO))
    clic('[data-go]')
    ok('l\'épreuve commence', T("SujetUI.S.e.no") == NO and T("document.querySelectorAll('.sj-dem>li').length") == 7 and '2 h 1' in txt('.sj-bar [data-sj]'), txt('#sjPick'))
    ok('le dossier ne donne ni la cause, ni le barème', not any(x in txt('.sj-dem') for x in ('points', 'éteint', 'shutdown')) and 'appelle' in txt('.sj-dem'), txt('.sj-dem'))
    ok('l\'Assistant est retiré', T("getComputedStyle(bipVBtn).display") == 'none')
    photo('dossier')
    v = json.loads(T("JSON.stringify(Object.assign({},SujetUI.v,{n:Societe.noms(SujetUI.v)}))"))
    n = v['n']

    # ---------- dans les machines ----------
    clic('#sjPick [data-va="net"]')
    ok('le plan s\'ouvre dans la page', quand("SujetUI.vue==='net'") and T("nlView.closest('section').id") == 'sujets' and v['soc'] in txt('#nlBrief'), txt('#nlBrief'))
    deplie('reseau')
    photo('plan')
    T("NetLab.setTool('ping');NetLab.act(%s);NetLab.act('SRV-DC1');1" % j(n['a']))
    ok('un test qui échoue ne dit pas pourquoi', quand("/Pas de réponse/.test(nlMsg.textContent)") and not T("!!NetLab.trace"), txt('#nlMsg'))
    T("NetLab.setTool('sel');1")
    # le corrigé, tapé à la main pour le réseau
    rep = json.loads(T("JSON.stringify(Demandes.liste(SujetUI.v).map(D=>[D.id,D.rep(SujetUI.v,SujetUI.P)]))"))
    for idd, R in rep:
        for m, cmds in R:
            if m[:2] in ('R-', 'SW'):
                va('net')
                T("NetLab.act(%s);1" % j(m))
                clic('#nlWin [data-tb="cli"]')
                ios('enable', 'configure terminal', *cmds, 'end', 'write memory')
                if '% ' in txt('#nlWin .term') and 'Invalid' in txt('#nlWin .term'):
                    ok('commandes de %s sur %s' % (idd, m), False, txt('#nlWin .term')[-400:])
            elif cmds[0].startswith('IP :'):
                va('net')
                T("(d=>{const f=CiscoSim.ip2n,x=%s.map(y=>f(y.split(' : ')[1]));Object.assign(d,{dhcp:false,ip:x[0],mask:x[1],gw:x[2],dns:x[3]});NetLab.maj()})(NetLab.N.devs[%s]);1" % (j(cmds), j(m)))
            elif m == 'SRV-DC1':
                va('srv')
                clic('#wsView [data-v="ps"]') if T("!!document.querySelector('#wsView [data-v=ps]')") else None
                ps(*cmds)
                quand("!document.querySelector('#wsIn')||!document.querySelector('#wsIn').disabled")
            elif m == 'SRV-WEB':
                va('lin')
                if 'root@' not in txt('#lxView .term-in'):
                    linux('sudo -i', 'tssr')
                linux(*cmds)
            else:
                va('net')
                T("NetLab.act(%s);1" % j(m))
                clic('#nlWin [data-tb="cli"]')
                ios(*cmds)
    va('lin')
    ok('SRV-WEB porte le nom de l\'entreprise', v['soc'] in txt('#lxOut') and 'Lorvanel' not in txt('#lxOut'), txt('#lxOut')[:200])
    ok('pas de bouton d\'aide', T("getComputedStyle(lxBudActs).display") == 'none')
    ok('Linux n\'explique pas les erreurs', 'Ni indice' in txt('#lxCoach') or 'Lis la réponse' in txt('#lxCoach'), txt('#lxCoach'))
    deplie('equipe')
    photo('linux')
    va('srv')
    deplie('partage')
    photo('serveur')
    deplie('panne')
    ecrit('.labview [data-cr]', 'Le port du switch était éteint. Je l\'ai rallumé, puis vérifié : la page s\'ouvre.')
    ok('le compte rendu s\'écrit dans la colonne', 'rallumé' in T("SujetUI.S.e.t"))

    # ---------- fermer l'appli, revenir ----------
    T("SujetUI.quitte();SujetUI.ecrit();1")
    t0 = T("SujetUI.S.e.t0")
    p.go('file:///' + d + '/essai.html?garde')
    p.js("Porte.ouvre();1")
    clair()
    T("navBtn('sujets').click();1")
    ok('l\'épreuve reprend, le temps a continué', quand("document.querySelector('.sj-bar')", 15) and T("SujetUI.S.e.t0") == t0 and 'rallumé' in T("document.querySelector('#sjPick [data-cr]').value"), txt('#sjPick')[:300])
    p.js(MODS)
    ok('une mise à jour attend la fin de l\'épreuve', 'examen complet' in str(T("typeof HL!=='undefined'&&HL.occupe?HL.occupe():'examen complet'")))
    clic('[data-rend]')
    ok('rendre demande une confirmation', T("!!SujetUI.S.e") and 'Confirmer' in txt('[data-rend]'))
    clic('[data-rend]')
    ok('la pratique rendue, la note reste cachée', quand("document.querySelector('[data-suite]')") and T("!SujetUI.S.r&&SujetUI.S.e.n.sur20===20") and 'sur 20' not in txt('#sjPick') and T("Object.keys(S.pr).filter(k=>k.startsWith('sujet:')).length") == 0, txt('#sjPick'))
    photo('pause')

    # ---------- le questionnaire ----------
    clic('[data-suite]')
    ok('douze questions, 45 minutes', T("document.querySelectorAll('.sj-q fieldset').length") == 12 and txt('.sj-bar [data-sj]').startswith('0 h 4') and '12 questions sans réponse' in txt('[data-nr]'), txt('.sj-bar'))
    ok('machines fermées, bonnes réponses absentes de la page', T("!document.querySelector('#sjPick [data-va]')") and 'Réponse :' not in txt('#sjPick'))
    photo('questionnaire')
    Q = json.loads(T("JSON.stringify(SujetUI.S.e.q)"))
    for i, q in enumerate(Q):
        if i == 1:
            continue
        if 'o' in q:
            T("document.querySelector('.sj-q [data-i=\"%d\"] input[value=\"%d\"]').click();1" % (i, q['r'] if i != 11 else (q['r'] + 1) % 4))
        else:
            ecrit('[data-rq="%d"]' % i, q['r'])
    ok('il en reste une', '1 question sans réponse' in txt('[data-nr]'), txt('[data-nr]'))
    T("SujetUI.ecrit();1")
    p.go('file:///' + d + '/essai.html?garde')
    p.js("Porte.ouvre();1")
    clair()
    T("navBtn('sujets').click();1")
    ok('les réponses sont gardées après fermeture', quand("document.querySelector('.sj-q')", 15) and T("SujetUI.S.e.rq.filter(x=>x!=='').length") == 11 and T("document.querySelectorAll('.sj-q input:checked').length") == sum('o' in q for q in Q) - ('o' in Q[1]))
    p.js(MODS)
    T("document.querySelectorAll('.sj-q .sj-out')[0].scrollIntoView({block:'center'});1")
    photo('questionnaire-sortie')
    clic('.sj-fin [data-rend]')
    clic('.sj-fin [data-rend]')

    # ---------- l'entretien ----------
    ok('l\'entretien attend', quand("document.querySelector('[data-suite]')") and T("SujetUI.S.e.ph") == 'o', txt('#sjPick'))
    clic('[data-suite]')
    O = json.loads(T("JSON.stringify(SujetUI.S.e.o.map(x=>{const E=Entretien.T[x.id],v=SujetUI.v,f=y=>typeof y==='function'?y(v):y;return{id:x.id,a:f(E.m),b:f(E.rel[x.i].m),c:E.pr.ex(v)}}))"))
    ok('cinq questions, une à la fois', len(O) == 5 and 'Question 1 sur 5' in txt('.sj-ent') and T("document.querySelectorAll('.sj-ent blockquote').length") == 1, txt('.sj-ent'))
    photo('entretien')
    for i, x in enumerate(O):
        ecrit('[data-ro="a"]', x['a'] if i else 'Je ne sais plus trop comment.')
        clic('[data-pas]')
        if i == 0:
            photo('relance')
        ecrit('[data-ro="b"]', x['b'])
        ecrit('[data-ro="c"]', x['c'] if i != 1 else 'show version')
        clic('[data-pas]')
    ok('l\'examen est corrigé', quand("SujetUI.S.r&&document.querySelector('.sj-note')"), txt('#sjPick')[:400])
    ok('trois notes, et la note globale', T("SujetUI.S.r.q.sur20<20&&SujetUI.S.r.q.sur20>15&&SujetUI.S.r.o.sur20<20&&SujetUI.S.r.o.sur20>14&&SujetUI.S.r.g===Entretien.global(SujetUI.S.r.n,SujetUI.S.r.q,SujetUI.S.r.o)") and T("document.querySelectorAll('.sj-vue button').length") == 3, T("JSON.stringify([SujetUI.S.r.q.sur20,SujetUI.S.r.o.sur20,SujetUI.S.r.g])"))
    clic('[data-vu="q"]')
    ok('le questionnaire corrigé dit la bonne réponse', 'Ta réponse : aucune' in txt('.sj-cor') and txt('.sj-cor').count('Réponse :') >= 12, txt('.sj-cor')[:600])
    photo('corr-questions')
    clic('[data-vu="o"]')
    ok('l\'entretien corrigé : preuve jouée, réponse type', 'La réponse le montre' in txt('#sjPick') and 'ne montre pas' in txt('#sjPick') and 'Ce qu\'un bon candidat' in txt('#sjPick'), txt('#sjPick')[:900])
    photo('corr-entretien')
    g0 = T("SujetUI.S.r.o.got")
    clic('[data-pt="0:P:0"]')
    ok('corriger une case change la note, et ça se voit', T("SujetUI.S.r.o.got") == g0 + 1 and 'changé 1 case' in txt('[data-os]') and T("SujetUI.S.h[0].g===SujetUI.S.r.g"), txt('.sj-cor'))
    clic('[data-vu="p"]')
    N = T("SujetUI.S.r&&SujetUI.S.r.n.sur20")
    ok('tout juste : 20 sur 20', N == 20, T("JSON.stringify(SujetUI.S.r&&SujetUI.S.r.n.L.flatMap(D=>D.Q.filter(q=>q.got<q.p).map(q=>[D.id,q.n,q.got,q.d])))"))
    ok('la correction s\'affiche', T("document.querySelectorAll('.sj-cor').length") == 7 and T("getComputedStyle(bipVBtn).display") != 'none', txt('.sj-note'))
    ok('chaque demande juste est une preuve, pour un seul cas', T("Object.keys(S.pr).filter(k=>k.startsWith('sujet:')).length") == 7 and T("new Set(Object.entries(S.pr).filter(([k])=>k.startsWith('sujet:')).flatMap(([k,L])=>L.map(x=>mCle({g:'sujet',id:k.slice(6),...x})))).size") == 1, T("JSON.stringify(Object.entries(S.pr).filter(([k])=>k.startsWith('sujet:')))"))
    ok('les savoir-faire montent', T("savoirs().find(m=>m.s.id==='trunk').niv") == 3, T("JSON.stringify(savoirs().filter(m=>m.niv).map(m=>[m.s.id,m.niv]))"))
    photo('note20')

    # ---------- une copie presque vide, corrigée à la fin du temps ----------
    clic('[data-nv]')
    ok('l\'historique garde la note', '20 sur 20' in txt('#sjPick') and 'n° %d' % NO in txt('#sjPick'), txt('#sjPick'))
    clic('[data-cp="0"]')
    clic('[data-ad="0"]')
    ecrit('#sjNo', '7')
    clic('[data-go]')
    ok('sans Active Directory : six demandes, sans annuaire', T("document.querySelectorAll('.sj-dem>li').length") == 6 and 'annuaire' not in txt('.sj-dem').lower(), txt('.sj-dem'))
    T("K7=Correction.joue(SujetUI.P,SujetUI.v,{rep:(v,P)=>Demandes.TOUT.reseau.rep(v,P).map(([m,L])=>[m,L.map(l=>/allowed vlan add/.test(l)?'description oubli':l)])});SujetUI.S.e.t0-=3*36e5;1")
    ok('le temps écoulé rend la copie tout seul', quand("SujetUI.S.r&&SujetUI.S.r.tout") and quand("document.querySelector('.sj-note')"), txt('#sjPick')[:300])
    ok('points partiels, raison, savoir-faire', 'ne passe pas' in txt('#sjPick') and 0 < T("SujetUI.S.r.n.sur20") < 12 and T("document.querySelectorAll('[data-sav]').length") >= 3 and 'le temps était écoulé' in txt('.sj-note'), txt('#sjPick')[:900])
    T("document.querySelector('.sj-cor details').open=true;1")
    photo('correction')
    T("document.querySelectorAll('.sj-cor').forEach((e,i)=>i&&i<5&&e.remove());document.querySelector('.sj-cor details').open=false;1")
    photo('correction-panne')
    clic('[data-sav]')
    ok('le lien ouvre le savoir-faire', quand("S.pref.tab==='comp'&&document.querySelector('#cpBody .cp-s[open]')"), T("S.pref.tab"))
    T("navBtn('sujets').click();1")
    clic('#sjPick [data-va="net"]')
    ok('les machines rendues se relisent', quand("SujetUI.vue==='net'") and 'Copie rendue' in txt('#nlBrief'), txt('#nlBrief'))
    clic('#nlBack')
    clic('[data-re]')
    ok('refaire le même sujet', T("+sjNo.value") == 7)
    clic('[data-go]')
    clic('[data-stop]')
    clic('[data-stop]')
    ok('abandonner ne note rien', T("!SujetUI.S.e&&!SujetUI.S.r&&SujetUI.S.h.length===2"))

    # ---------- rien d'autre n'a bougé ----------
    ok('les labs et l\'entreprise n\'ont pas bougé', T(AUTRES) == avant, T(AUTRES)[:300])
    # la page Linux enregistre son premier lab vide dès qu'elle s'ouvre, à un moment qui dépend de la vitesse du PC : on regarde ce qu'il contient
    lx = json.loads(T("localStorage.getItem(PROG.nom('linux'))") or '{"labs":{}}')
    ok('rien de l\'examen dans les labs Linux', all(not x.get('n') for x in lx['labs'].values()) and not any(m in json.dumps(lx) for m in ('srv-web', v['lg'], v['site'][0])), json.dumps(lx)[:300])
    T("navBtn('pme').click();1")
    ok('L\'entreprise s\'ouvre toujours', quand("document.querySelector('#pmPick .pm-tk')"))
    clic('#pmPick [data-va="net"]')
    ok('et montre ses propres machines', quand("NetLab.N&&NetLab.N.devs['R-SIEGE']") and T("Pont.P===PmeUI.P"))
    ok('pas de défilement de côté', T("document.documentElement.scrollWidth<=innerWidth"))
    ok('aucune erreur', not p.errs() and not p.js('__er.join(" / ")'), str(p.errs()) + str(p.js('__er.join(" / ")')))
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(bool(mal))
