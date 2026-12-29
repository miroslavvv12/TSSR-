"""Mon niveau réel : chaque savoir-faire dans le bon groupe, avec sa preuve ; rien n'est dit « seul » sans preuve sans aide.

    python outils/tests/niveau_page.py DOSSIER [largeur hauteur [light|dark dossier_des_captures]]
"""
import base64, json, os, re, sys, time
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
brut = lambda s: js("(document.querySelector(%s)||{}).textContent||''" % j(s)).replace('\u00a0', ' ')
clic = lambda s: js("(b=>b?(b.click(),true):'absent')([...document.querySelectorAll(%s)].find(b=>b.getClientRects().length))" % j(s))
attend = lambda s: next((True for _ in range(60) if js(s) is True or time.sleep(.1)), False)
DEB = "(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');for(const e of document.querySelectorAll('#reel *'))if(e.getClientRects().length&&e.getBoundingClientRect().right>innerWidth+1)o.push(e.className||e.tagName);return o.slice(0,5).join()})()"
NB = "['seul','aide','pas'].map(g=>+document.querySelector('.re-g[data-g='+g+'] h3 b').textContent)"
DANS = "(k=>['seul','aide','pas'].filter(g=>document.querySelector('.re-g[data-g='+g+'] [data-sv=\"'+k+'\"]')).join())('%s')"


def photo(n):
    if PHOTOS:
        time.sleep(.3)
        p.shot('%s/%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def va():
    js("navBtn('reel').click();1")
    time.sleep(.2)


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.go('file:///' + d + '/essai.html')
    js("Porte.ouvre();1")
    if THEME:
        js("S.pref.theme=%s;lookApply();1" % j(THEME))
    va()
    n = js("SAV.length")
    ok('au départ : rien de prouvé, et c\'est dit sans détour', 'Rien n\'est encore prouvé' in txt('.re-p') and js(NB) == [0, 0, n], txt('.re-p'))
    ok('chaque savoir-faire est rangé une seule fois', js("document.querySelectorAll('.re-g [data-sv]').length===SAV.length&&new Set([...document.querySelectorAll('.re-g [data-sv]')].map(b=>b.dataset.sv)).size===SAV.length") is True)
    photo('re-1')
    clic('#reT [data-v=stage]')
    ok('stage : rien ne se dit « seul »', js("document.querySelectorAll('.re-t [data-g=seul]').length") == 0 and 'Je sais faire seul' not in brut('#reTx'), brut('#reTx'))
    clic('#reT [data-v=emb]')
    ok('CV vide : c\'est dit', 'Rien encore' in txt('#reU'), txt('#reU'))

    print('--- Avec des preuves')
    js("""(()=>{const d=PROG.jour();S.pr={
      'pme:intranet':[{d:d-2,h:0,v:0,k:['diag']}],
      'net:vlan':[{d:d-3,h:0}],
      'net:trunk':[{d:d-3,h:2}],
      [(a=>a.g+':'+a.id)(SAVI.acl.A.find(a=>portee(a)>3&&a.g!=='sujet'))]:[{d:d-60,h:0,k:['acl']}]};
      const pq=(k,ok,n)=>SAVI[k].Q.slice(0,n).forEach(x=>{S.srs[qKey(x)]=[ok?1:0,d+1]});pq('osi',1,6);pq('dns',0,6);save();return 1})()""")
    va()
    js("reelRender();1")
    N = js(NB)
    ok('les trois groupes font le compte', sum(N) == n and N[0] >= 1 and N[1] >= 1, N)
    ok('réussi seul : « Seul », avec l\'exercice et la date', js(DANS % 'diag') == 'seul' and "Ça ne marche plus depuis ce matin" in js("document.querySelector('.re-g[data-g=seul] [data-sv=diag]').closest('li').textContent"), js(DANS % 'diag') + ' ' + txt('.re-g[data-g=seul]'))
    ok('réussi seul il y a 60 jours : plus « Seul »', js(DANS % 'acl') == 'aide' and '60 jours' in js("document.querySelector('.re-g[data-g=aide] [data-sv=%s]').closest('li').textContent" % 'acl'), js(DANS % 'acl'))
    ok('théorie sans pratique : « Pas encore »', js(DANS % 'dns') == 'pas' and 'pas encore su' in js("document.querySelector('[data-g=pas] [data-sv=dns]').closest('li').textContent") and js(DANS % 'osi') == 'pas', js("document.querySelector('[data-g=pas] [data-sv=dns]').closest('li').textContent"))
    # la règle, recalculée à part : une ligne « Seul » a toujours une réussite sans aide de moins de 30 jours (90 si confirmé)
    ok('aucun « Seul » sans preuve sans aide récente', js("""(()=>{const T=preuves(),d=PROG.jour();return [...document.querySelectorAll('.re-g[data-g=seul] [data-sv]')].every(b=>T[b.dataset.sv].some(x=>x.h===0&&x.d>=d-90&&(REF.plafonds[x.g+':'+x.id]||REF.genres[x.g][0])>2))})()""") is True)
    ok('rien ne déborde', js(DEB) == '', js(DEB))
    photo('re-2')
    clic('#reB [data-v="1"]')
    ok('par bloc : moins de lignes, et seulement les siennes', js("[...document.querySelectorAll('.re-g [data-sv]')].every(b=>SAVI[b.dataset.sv].c.some(c=>TCOMP[c].b===0))") is True and sum(js(NB)) < n, js(NB))
    clic('#reB [data-v="0"]')

    print('--- Se préparer')
    clic('#reT [data-v=exam]')
    t = txt('#reU')
    ok('examen : les trois blocs, les trous nommés, jamais passé', 'Bloc 3' in t and 'sans preuve sur' in t and 'jamais passé' in t and 'ne prédit pas' in t, t)
    js("localStorage.setItem(PROG.nom('sujet'),JSON.stringify({h:[{bl:2,no:1,ad:0,s:7.5,g:8.5,d:PROG.jour(),min:100}]}));reelRender();1")
    ok('une mauvaise note est dite', '8,5 sur 20' in txt('#reU') and "insuffisant" in txt('#reU'), txt('#reU'))
    js("document.querySelector('.re-u').scrollIntoView();1")
    photo('re-3')
    clic('#reT [data-v=stage]')
    ok('stage : chaque tâche a son état', js("document.querySelectorAll('.re-t li').length===REST.length") is True and 'À travailler' in txt('#reU'), txt('#reU'))
    ok('une tâche n\'est « Seul » que si tous ses savoir-faire prouvables le sont', js("""(()=>{const R=reCalc();return REST.every(t=>{const x=reTache(t,R.par);return x.g!=='seul'||t[1].every(k=>reGr(R.par[k])==='seul'||savHaut(SAVI[k])<3)})})()""") is True)
    ok('tous les savoir-faire cités existent', js("[...REST.flatMap(t=>t[1]),...RECV].every(k=>!!SAVI[k])") is True)
    js("document.querySelector('.re-u').scrollIntoView();1")
    photo('re-4')
    clic('#reT [data-v=emb]')
    cv = [x[2:] for x in brut('#reTx').split('\n') if x]
    seuls = js("[...document.querySelectorAll('.re-g[data-g=seul] [data-sv]')].map(b=>SAVI[b.dataset.sv].n)")
    ok('le CV ne contient que ce qui est réussi seul', cv == seuls and len(cv) == N[0], cv)
    t = txt('#reU')
    ok('les exemples sont annoncés comme des simulations', "c'est une simulation" in t and "Ça ne marche plus" in t and 'Aucun exemple réel' in t, t)
    js("S.dp.push({id:'x1',b:0,titre:'<img src=x onerror=\"window.PIRATE=1\"> Stage',taches:'fait',d:'2026-12-01'});reelRender();1")
    time.sleep(.2)
    ok('un vrai exemple passe devant, un titre piégé reste du texte', 'Commence par le vrai' in txt('#reU') and js("!window.PIRATE&&!document.querySelector('#reel img')") is True)
    ok('rien ne déborde, entretien', js(DEB) == '', js(DEB))
    js("document.querySelector('.re-u').scrollIntoView();1")
    photo('re-5')
    js("document.querySelector('#duoBtn').click();1")
    time.sleep(.3)
    js("[...document.querySelectorAll('button')].find(b=>b.getClientRects().length&&b.textContent.trim()==='Ouvrir à côté').click();1")
    time.sleep(.5)
    ok('deux pages côte à côte : rien ne déborde du panneau', js("(()=>{const s=document.querySelector('#reel'),R=s.parentElement.getBoundingClientRect().right;return s.getClientRects().length>0&&document.body.classList.contains('duo')&&[...s.querySelectorAll('*')].every(e=>!e.getClientRects().length||e.getBoundingClientRect().right<=R+1)})()") is True)
    photo('re-6')
    ok('« Mes compétences », à côté, ne déborde pas non plus', js("[...document.querySelectorAll('#comp *')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>innerWidth+1).length") == 0)
    js("document.querySelector('#duoBtn').click();1")
    time.sleep(.3)
    va()
    js("S.pref.reT='stage';fenSuit();1")
    ok('la page suit ce que l\'autre fenêtre enregistre', js("document.querySelectorAll('.re-t li').length>0") is True)
    clic('.re-g[data-g=seul] [data-sv=diag]')
    ok('un savoir-faire mène à sa fiche', attend("!document.querySelector('#comp').hidden&&!!document.querySelector('#cpBody .cp-s[open]')"))

    print('--- Tout réussi, puis PDF')
    js("(()=>{const d=PROG.jour();for(const g in REF.activites)for(const id in REF.activites[g])if(g!=='parc'&&g!=='soirs'&&g!=='cas'&&!REF.jamais.includes(g+':'+id)){S.pr[g+':'+id]=[{d:d-9,h:0,v:0},{d:d,h:0,v:1}]}save();return 1})()")
    va()
    ok('même avec tout réussi, l\'appli dit ce qu\'elle ne peut pas prouver', js("(()=>{const m=savoirs().filter(m=>savHaut(m.s)<3);return m.length>0&&m.every(x=>reGr(x)!=='seul')})()") is True and 'à montrer en vrai' in brut('.re-gs').lower(), txt('.re-p'))
    ok('la phrase s\'accorde', js("!/\\b1 des 10/.test(document.querySelector('.re-p').textContent)") is True, txt('.re-p'))
    clic('#reT [data-v=stage]')
    ok('des tâches deviennent « Seul »', js("document.querySelectorAll('.re-t [data-g=seul]').length") >= 6, js("document.querySelectorAll('.re-t [data-g=seul]').length"))
    js("window.print=()=>{window.IMP=1};1")
    clic('#rePdf')
    ok('l\'impression s\'ouvre, avec un nom utile', attend("window.IMP===1") and js("document.title").startswith('Mon niveau réel 20'), js("document.title"))
    r = p.c('Page.printToPDF', printBackground=False, preferCSSPageSize=True)
    pdf = base64.b64decode(r['data'])
    np = len(re.findall(rb'/Type\s*/Page\b', pdf))
    ok('un PDF de quelques pages', pdf[:5] == b'%PDF-' and 1 <= np <= 8, np)
    if PHOTOS:
        with open('%s/niveau-%s.pdf' % (PHOTOS, THEME), 'wb') as h:
            h.write(pdf)
    js("save();1")
    p.go('file:///' + d + '/essai.html?garde')
    js("Porte.ouvre();1")
    va()
    ok('après un redémarrage, la page s\'affiche sans erreur', not p.errs() and js("!document.querySelector('#reel').hidden&&document.querySelectorAll('.re-g').length===3") is True, [p.errs(), js("[S.pref.tab,document.querySelector('#reel').hidden,document.querySelectorAll('.re-g').length].join()")])
    e = p.errs()
    ok('aucune erreur de script', not e, e)
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
