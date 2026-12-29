"""Accessibilité : chaque page, puis un lab de chaque simulateur, en clair et en sombre ; et l'appli au clavier.

    python outils/tests/accessibilite.py DOSSIER     (DOSSIER contient essai.html, voir page_de_test.py)
"""
import collections, json, os, sys
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
import cdp

d = os.path.abspath(sys.argv[1]).replace('\\', '/')
cdp.HERE = d
JS = open(os.path.join(ICI, 'accessibilite.js'), encoding='utf-8').read()
total, pb = 0, collections.OrderedDict()
p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();Mod.charge(['labs','clib','winsrv','soirs','atelier','droits','nat','examens','pme','sujets']).then(()=>1)")
    p.js("document.head.insertAdjacentHTML('beforeend','<style>*{transition:none!important;animation:none!important}</style>');1")
    N = p.js("document.querySelectorAll('#navPages [data-tab]').length")
    # l'entreprise : ticket ouvert, ticket réparé dans la colonne d'une machine, ticket fermé
    PME = {'ticket': "PmeUI.S.t=null;PmeUI.S.fin=null;Tickets.T[0].C.forEach(c=>c.sol(PmeUI.P));PmeUI.commence('intranet',0,{c:0,w:'nroux'});document.querySelector('#pmFiche [data-q]').click();document.querySelectorAll('#pmFiche details').forEach(d=>d.open=true);1",
           'réparé': "Tickets.T[0].C[0].sol(PmeUI.P);PmeUI.va('net');nlBrief.querySelector('[data-ess]').click();1",
           'bilan': "Object.assign(PmeUI.S.t,{q:{0:'a',1:'b',2:'c'},vu:1,rep:{u:'Bonjour, tout marche.',c:'Le port était éteint.',a:'Port rallumé.',v:'Page ouverte.',fu:1,fc:1}});PmeUI.accueil();document.querySelector('#pmFiche [data-fin]').click();1"}
    # l'examen complet : l'épreuve, puis la correction d'une copie presque vide
    SUJ = {'épreuve': 'SujetUI.commence(12,1,1);1', 'colonne': "SujetUI.va('net');nlBrief.querySelectorAll('details').forEach(d=>d.open=true);1", 'pause': "SujetUI.rendre(0);1", 'questionnaire': "SujetUI.suite();1", 'entretien': "SujetUI.rendre(0);SujetUI.suite();1", 'relance': "document.querySelector('[data-pas]').click();1", 'correction': "SujetUI.rendre(0);document.querySelectorAll('.sj-cor details').forEach(d=>d.open=true);1", 'questionnaire corrigé': "document.querySelector('[data-vu=q]').click();document.querySelectorAll('.sj-cor details').forEach(d=>d.open=true);1", 'entretien corrigé': "document.querySelector('[data-vu=o]').click();document.querySelectorAll('.sj-cor details').forEach(d=>d.open=true);1", 'épreuve du bloc 1': 'SujetUI.commence(3,1,0,1);1', 'bloc 1 corrigé': "SujetUI.rendre(0);document.querySelectorAll('.sj-cor details').forEach(d=>d.open=true);1", 'épreuve du bloc 3': 'SujetUI.commence(5,1,0,3);1', 'bloc 3 corrigé': "SujetUI.rendre(0);document.querySelectorAll('.sj-cor details').forEach(d=>d.open=true);1", 'choix du sujet': "document.querySelector('[data-nv]').click();1"}
    for theme in ('light', 'dark'):
        p.theme(theme)
        p.js("document.documentElement.dataset.theme=%s;1" % json.dumps(theme))
        for i in list(range(N)) + ['cisco', 'linux', 'netlab', 'winsrv', *PME, *SUJ]:
            if isinstance(i, int):
                nom = p.js("(async()=>{const b=document.querySelectorAll('#navPages [data-tab]')[%d];b.click();await new Promise(r=>setTimeout(r,60));return b.dataset.tab+(b.dataset.qm?':'+b.dataset.qm:'')})()" % i)
            elif i in SUJ:
                nom = 'examen complet, ' + i
                p.js("(async()=>{const b=document.querySelector('#navPages [data-tab=sujets]');if(S.pref.tab!=='sujets')b.click();__T(%s);await new Promise(r=>setTimeout(r,250))})()" % json.dumps(SUJ[i]))
            elif i in PME:
                nom = 'entreprise, ' + i
                p.js("(async()=>{document.querySelector('#navPages [data-tab=pme]').click();__T(%s);await new Promise(r=>setTimeout(r,250))})()" % json.dumps(PME[i]))
            else:
                nom = 'lab ' + i
                p.js("(async()=>{document.querySelector('#navPages [data-tab=%s]').click();await new Promise(r=>setTimeout(r,60));document.querySelector('#%s .sc').click();await new Promise(r=>setTimeout(r,250))})()" % (i, i))
            total += 1
            y = p.js("(()=>{const r=document.activeElement.getBoundingClientRect();return r.top>=innerHeight||r.bottom<=0?Math.round(r.top):-1})()")
            if y != -1:
                pb.setdefault("le clavier est dans un champ hors de l'écran", []).append(nom + ' (y=%d)' % y)
            r = p.js(JS)
            if not r.startswith('['):
                pb[r] = [nom]
                continue
            n, mal = json.loads(r)
            total += n
            for m in mal:
                pb.setdefault(m, []).append(nom + ('' if theme == 'light' else ' (sombre)'))
    # Clavier : Tab avance, l'élément actif se voit, Échap ferme le lab ou la fenêtre ouverte
    p.js("document.querySelector('#navPages [data-tab=home]').click();document.activeElement.blur();1")
    vus = set()
    for _ in range(25):
        p.key('Tab')
        r = json.loads(p.js("(()=>{const e=document.activeElement,s=getComputedStyle(e);return JSON.stringify([e.id||e.className||e.tagName,(e.textContent||'').trim().slice(0,30),s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0||s.boxShadow!=='none',e.tagName])})()"))
        vus.add((r[0], r[1]))
        # après le dernier élément, le clavier repasse par la page elle-même (body) avant de revenir au menu
        if not r[2] and r[3] != 'BODY':
            pb.setdefault('élément actif au clavier sans contour : %s « %s »' % (r[0], r[1]), []).append('home')
    if len(vus) < 20:
        pb['la touche Tab reste bloquée (%d éléments en 25 appuis)' % len(vus)] = ['home']
finally:
    cdp.ferme()
print('%d contrôles, %d problèmes' % (total, len(pb)))
for m, ou in list(pb.items())[:60]:
    print('-', m, '[%s%s]' % (', '.join(ou[:4]), '…' if len(ou) > 4 else ''))
print('TOUT EST BON' if not pb else '%d ÉCHEC(S)' % len(pb))
sys.exit(1 if pb else 0)
