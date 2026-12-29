"""Le journal de preuves : chaque activité est vraiment jouée, avec et sans aide, et on lit la preuve qu'elle laisse.

    python outils/tests/preuves_page.py DOSSIER
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import cdp
d = sys.argv[1].replace('\\', '/')
cdp.HERE = d
mal = 0
j = json.dumps


def ok(nom, vrai, detail=''):
    global mal
    mal += vrai is not True
    print('ok   ' if vrai is True else 'ÉCHEC', nom, '' if vrai is True else str(detail)[:600])


T = lambda c: p.js('__T(%s)' % j(c))
att = lambda ms: p.js("new Promise(r=>setTimeout(()=>r(1),%d))" % ms)
pr = lambda k: json.loads(T("JSON.stringify((S.pr[%s]||[]).map(p=>[p.d===today()?0:p.d,p.h,p.v||0,p.m||0]))" % j(k)))
niv = lambda k: T("savoirs().find(m=>m.s.id===%s).niv" % j(k))
garde = lambda k: json.loads(p.js("localStorage.getItem('tssr2-%s')||'{}'" % k))


def ouvre(prep='', garde_='?garde'):
    """Recharge l'appli après avoir préparé l'enregistrement."""
    if prep:
        p.js(prep + ';1')
    p.go('file:///' + d + '/essai.html' + garde_)
    p.js("Porte.ouvre();1")
    p.js("Mod.charge(['labs','winsrv','atelier','droits','nat','examens','pme','sujets']).then(()=>1)")


p = cdp.Page(new=True)
try:
    p.size(1366, 768)
    ouvre(garde_='')
    ok('au départ : aucune preuve', T("Object.keys(S.pr).length") == 0 and T("S.pr0===today()") is True)

    # ---- tri du journal
    r = json.loads(T("JSON.stringify(PREUVE.garde([1,5,9,12,30].map(d=>({d,h:0})).concat([{d:31,h:1},{d:32,h:1},{d:33,h:0,v:1}])).map(p=>p.d))"))
    ok('tri : la première et la dernière réussite de chaque sorte restent', r == [1, 30, 31, 32, 33], r)

    # ---- Monter un réseau : réseau fini posé dans l'enregistrement, puis ouvert
    fini = T("""(()=>{const X=NetExos,e=X.E.find(x=>x.id==='adr'),f=v=>{const N=X.start(e,v);X.apply(N,e.f(v).sol);return N};let w;do w=X.vals(e,true);while(JSON.stringify(w)===JSON.stringify(X.vals(e)));
      return JSON.stringify({a:f(X.vals(e)),b:f(w)})})()""")
    pose = lambda ex: "localStorage.setItem('tssr2-netlab',JSON.stringify({ex:%s,free:[]}))" % ex
    N = json.loads(fini)
    clic = lambda i: (p.js("document.querySelector('#navPages [data-tab=netlab]').click();1"), att(200), p.js("document.querySelector('#nlList .sc[data-id=\"%s\"]').click();1" % i), att(200))
    ouvre(pose(j({'adr': {'net': N['a'], 'h': 0, 'vu': 0}})))
    clic('adr')
    ok('réseau, sans aide : Autonome', pr('net:adr') == [[0, 0, 0, 0]] and 'Autonome' in p.js("document.querySelector('#nlPr').textContent"), [pr('net:adr'), p.js("(document.querySelector('#nlPr')||{}).textContent")])
    ouvre()
    clic('adr')
    ok('réseau : rouvrir un exercice réussi n’ajoute rien', len(pr('net:adr')) == 1 and garde('netlab')['ex']['adr']['vu'] == 1, pr('net:adr'))
    p.js("document.querySelector('#nlReset').click();1")
    x = garde('netlab')['ex']['adr']
    ok('réseau : recommencer remet l’aide à zéro', (x['h'], x['vu']) == (0, 0), x.get('h'))
    p.js("document.querySelector('.nl-goals details').open=true;1")
    att(80)
    ok('réseau : ouvrir un objectif compte comme un indice', garde('netlab')['ex']['adr']['h'] == 1)
    p.js("document.querySelector('.nl-goals .nl-sol').open=true;1")
    att(80)
    ok('réseau : ouvrir la réponse compte comme la solution', garde('netlab')['ex']['adr']['h'] == 2)
    ouvre(pose(j({'adr': {'net': N['b'], 'h': 1, 'vu': 0}})))
    clic('adr')
    ok('réseau : autres adresses = variante, avec un indice', pr('net:adr')[-1] == [0, 1, 1, 0], pr('net:adr'))
    ouvre(pose(j({'adr': {'net': N['a']}})) + ";(()=>{const k='tssr2-entrainement',s=JSON.parse(localStorage.getItem(k));s.pr={};localStorage.setItem(k,JSON.stringify(s))})()")
    clic('adr')
    ok('réseau commencé avant la mise à jour : aide inconnue, donc Guidé', pr('net:adr') == [[0, None, 0, 0]], pr('net:adr'))
    ouvre(pose(j({'adr': {'net': N['a'], 'done': True}})) + ";(()=>{const k='tssr2-entrainement',s=JSON.parse(localStorage.getItem(k));s.pr={};localStorage.setItem(k,JSON.stringify(s))})()")
    clic('adr')
    ok('réseau réussi avant la mise à jour : pas de preuve datée d’aujourd’hui, mais Guidé gardé', pr('net:adr') == [] and T("savDe('net','adr').every(s=>savoirs().find(m=>m.s===s).niv===2)") is True, pr('net:adr'))

    T("S.ai={};S.pr={};1")
    p.js("document.querySelector('.nl-goals details').open=true;1"); att(80)
    p.js("document.querySelector('#nlReset').click();1")
    ok('aide ouverte puis exercice recommencé : l’aide du jour est retenue', T("S.ai['net:adr#0']===today()") is True, T("JSON.stringify(S.ai)"))
    ok('réussi « sans aide » le même jour : Guidé, et l’appli dit pourquoi', 'une aide de cet exercice aujourd' in T("PREUVE('net','adr',0)") and pr('net:adr') == [[0, 0, 0, 2]], pr('net:adr'))
    T("S.ai['net:adr#0']=today()-1;1")
    ok('le lendemain, sans aide : Autonome', 'niveau Autonome' in T("PREUVE('net','adr',0)"), pr('net:adr'))
    ok('l’autre version, le jour même : Autonome', 'niveau Autonome' in T("AIDE('linux','web',0);PREUVE('linux','web',0,{v:1})"))
    # ---- Lab sur VM
    T("vmMark(VMLABS[0],0);1")
    ok('VM : rien tant que le lab n’est pas fini', T("Object.keys(S.pr).filter(k=>k.startsWith('vm:')).length") == 0)
    T("vmSt(VMLABS[0].id).h=1;VMLABS[0].etapes.forEach((e,i)=>vmMark(VMLABS[0],i));1")
    ok('VM : une preuve à la fin, avec l’aide', pr('vm:' + T('VMLABS[0].id')) == [[0, 1, 0, 0]])

    # ---- Dépannage
    dep = "(b=>{go('dep');depStart(DEP.findIndex(x=>x.id==='dns'));dep.pts=b;depEnd()})(%d);1"
    T(dep % 45)
    ok('dépannage à 45 points : pas une preuve', pr('dep:dns') == [])
    T(dep % 80)
    ok('dépannage à 80 points : une preuve', pr('dep:dns') == [[0, 0, 0, 0]])

    # ---- Commandes en situation
    joue = """(ind=>{go('cmd');cmdMode='niv';cmdModeApply();const x=CN_SC.find(x=>x.id!=='relais'&&x.st.every(s=>s[2][0]));cnLvl=[4,5].find(l=>cnScen(l).includes(x));cnSc={x,i:0,good:0,fail:false,log:[],hint:0};cnRender();
      if(ind)$('#cnHi').click();for(const s of x.st){$('#cnIn').value=s[2][0];$('#cnOkB').click()}return x.id})(%s)"""
    i = T(joue % 'false')
    ok('commandes : scénario sans faute ni indice', pr('cmd:' + i) == [[0, 0, 0, 0]], [i, pr('cmd:' + i)])
    T(joue % 'true')
    ok('commandes : avec un indice, c’est noté', pr('cmd:' + i)[-1] == [0, 1, 0, 0], pr('cmd:' + i))

    # ---- Séries tirées au hasard
    sr = "(()=>{srNew();srEx.fields.forEach(f=>$('#sr_'+f.id).value=%s);srCheck()})();1"
    T("go('sr');srMode='libre';srLvl='2';1")
    T(sr % 'f.answer'); T(sr % 'f.answer')
    T("srNew();document.querySelector('#srShow').click();1")
    T(sr % 'f.answer'); T(sr % 'f.answer')
    ok('sous-réseaux : voir une réponse remet la série à zéro', pr('jeux:sr') == [] and T("S.su['jeux:sr']") == 2, [pr('jeux:sr'), T("JSON.stringify(S.su)")])
    T(sr % 'f.answer')
    ok('sous-réseaux : 3 justes d’affilée font une preuve', pr('jeux:sr') == [[0, 0, 0, 0]] and niv('sousreseaux') == 3, [pr('jeux:sr'), niv('sousreseaux')])
    T("srLvl='1';1")
    for _ in range(3):
        T(sr % 'f.answer')
    ok('sous-réseaux faciles : preuve limitée à Guidé', pr('jeux:sr')[-1] == [0, 0, 0, 2], pr('jeux:sr'))
    for _ in range(10):
        T("go('ports');pNew();if(pCur.type==='num'){$('#pIn').value=pCur.e[1][0];pCheck()}else pCheck([...document.querySelectorAll('#pBody .opt')].find(b=>b.dataset.n===pCur.e[0]));1")
    ok('ports : 10 justes d’affilée', pr('jeux:ports') == [[0, 0, 0, 0]], [pr('jeux:ports'), T("JSON.stringify(S.su)")])
    T("actOuvre('droits');1"); att(200)
    p.js("document.querySelector('#drt [data-ty=eff]').click();1")
    for n in range(12):
        # on répond au hasard, puis on compare la série à ce que l'exercice affiche
        p.js("(()=>{const n=document.querySelectorAll('#drt .dr-qs>li').length;for(let i=0;i<n;i++)document.querySelector('#drt [data-q=\"'+i+'\"]').click();document.querySelector('#drt [data-ck]').click()})();1")
        juste = p.js("!document.querySelector('#drt .dr-qs>li.ko')")
        su = T("S.su['droits:eff']")
        if (su == 0) != (not juste) and not pr('droits:eff'):
            break
        p.js("document.querySelector('#drt [data-nx]').click();1")
    else:
        n = -1
    ok('droits : la série suit les réponses', n == -1, [n, su, juste])

    # ---- NAT pas à pas : une partie de questions à choix
    T("actOuvre('nat','base');1"); att(250)
    p.js("document.querySelector('#natg [data-ch=base]').click();1")
    for q in ('b1', 'b2', 'b3', 'b4', 'b5', 'b6'):
        ok('NAT : pas de preuve avant la dernière question (%s)' % q, pr('nat:base') == [])
        p.js("document.querySelector('#natg #ngq-%s [data-o=\"0\"]')&&1" % q)
        p.js("[...document.querySelectorAll('#natg .ng-q')].find(e=>e.id.slice(4)==='%s').querySelector('[data-o=\"0\"]').click();1" % q)
    reste = json.loads(p.js("JSON.stringify(NATG_DATA.chap[0].qs.map(q=>q.id))"))
    ok('NAT : partie juste du premier coup, sans indice', reste == ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'] and pr('nat:base') == [[0, 0, 0, 0]], [reste, pr('nat:base')])

    # ---- Fenêtres Windows, mission s1
    T("actOuvre('fenetres','s1');1"); att(300)
    ok('fenêtres : rien au départ', pr('fenetres:s1') == [])
    p.js("document.querySelector('#drt [data-hint]').click();1")
    p.js("SRVSIM.solS1(WINSIM.W);document.querySelector('#drt [data-arr]').click();1")
    ok('fenêtres : mission réussie avec un indice', pr('fenetres:s1') == [[0, 1, 0, 0]], [pr('fenetres:s1'), p.js("document.querySelector('#drt .wd-mis').innerText")])
    p.js("document.querySelector('#drt [data-reset]').click();1")
    p.js("SRVSIM.solS1(WINSIM.W);document.querySelector('#drt [data-arr]').click();1")
    ok('fenêtres : recommencée sans indice le même jour : Guidé', pr('fenetres:s1')[-1] == [0, 0, 0, 2], pr('fenetres:s1'))
    T("S.ai={};1")
    p.js("document.querySelector('#drt [data-reset]').click();SRVSIM.solS1(WINSIM.W);document.querySelector('#drt [data-arr]').click();1")
    ok('fenêtres : recommencée sans indice un autre jour', pr('fenetres:s1')[-1] == [0, 0, 0, 0] and 'niveau Autonome' in p.js("document.querySelector('#drt .wd-done').textContent"), pr('fenetres:s1'))
    p.js("document.querySelector('#drt [data-exgo]').click();document.querySelector('#drt [data-exgo]').click();SRVSIM.solS1(WINSIM.W);document.querySelector('#drt [data-exend]').click();1")
    ok('fenêtres : mode examen réussi', len(pr('fenetres:s1')) == 4 and pr('fenetres:s1')[-1][1] == 0, pr('fenetres:s1'))
    p.js("document.querySelector('#drt [data-reset]').click();document.querySelector('#drt [data-exgo]').click();document.querySelector('#drt [data-exgo]').click();document.querySelector('#drt [data-exend]').click();SRVSIM.solS1(WINSIM.W);document.querySelector('#drt [data-arr]').click();1")
    ok('fenêtres : corrigé vu après un examen raté = avec la solution', pr('fenetres:s1')[-1][1] == 2, pr('fenetres:s1'))

    # ---- Atelier : V.check remplacé, on teste ce que la page en fait
    T("actOuvre('atelier','l1');1"); att(300)
    p.js("window.__ch=ECF_VERIF.check;ECF_VERIF.check=()=>({ok:true});1")
    et = json.loads(p.js("JSON.stringify(ECF_DATA.find(s=>s.id==='l1').steps.filter(x=>!x.skip).map(x=>x.id))"))
    toutes = lambda: [p.js("document.querySelector('#atelier .ecf-step[data-id=\"%s\"] [data-a=vf]').click();1" % e) for e in et]
    toutes()
    ok('atelier : toutes les étapes vérifiées, sans indice', pr('atelier:l1') == [[0, 0, 0, 0]], pr('atelier:l1'))
    raz = "(()=>{const b=()=>document.querySelector('#atelier .ecf-end [data-a=reset]');b().click();b().click()})();1"
    p.js(raz)
    p.js("document.querySelector('#atelier .ecf-step[data-id=\"%s\"] [data-a=hint]').click();1" % et[0])
    toutes()
    ok('atelier : avec un indice', pr('atelier:l1')[-1] == [0, 1, 0, 0], pr('atelier:l1'))
    p.js(raz)
    p.js("[...Array(9)].forEach(()=>{const c=[...document.querySelectorAll('#atelier .ecf-step [data-a=ok]')].find(c=>!c.checked);if(c)c.click()});1")
    ok('atelier : étapes cochées à la main, aide inconnue', pr('atelier:l1')[-1][1] is None, pr('atelier:l1'))

    # ---- Examen blanc
    T("actOuvre('exb','e1:T1');1"); att(250)
    sujet = """(bons=>{const q=s=>document.querySelector('#exb '+s);if(q('[data-a=back]'))q('[data-a=back]').click();q('[data-a=open][data-id=e1]').click();if(q('[data-a=redo]')){q('[data-a=redo]').click();q('[data-a=redo]').click()}q('[data-a=start]').click();q('[data-a=start]').click();
      const s=EXB_DATA.find(x=>x.id==='e1'),G={fort:{haute:1,moyenne:2,basse:3},moyen:{haute:2,moyenne:3,basse:4},faible:{haute:3,moyenne:4,basse:5}};
      s.tickets.slice(0,bons).forEach(t=>{for(const f of ['q','esc']){const e=q('[data-t='+t.id+'][data-f='+f+'][value="'+t.ans[f]+'"]');e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))}
        for(const [f,v] of [['i',t.ans.i],['u',t.ans.u],['p',t.ans.p||window.EXB_K&&EXB_K.GRID&&EXB_K.GRID[t.ans.i][t.ans.u]||G[t.ans.i][t.ans.u]]]){const e=q('select[data-t='+t.id+'][data-f='+f+']');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}});
      q('[data-a=end]').click();q('[data-a=end]').click();return q('.exb-score').textContent})(%d)"""
    n = p.js("EXB_DATA.find(x=>x.id==='e1').tickets.length")
    s = p.js(sujet % 1)
    ok('examen blanc : un seul ticket juste ne prouve rien', T("Object.keys(S.pr).filter(k=>k.startsWith('exb')).length") == 0, s)
    s = p.js(sujet % n)
    ok('examen blanc : tous les tickets bien qualifiés', s == '%d / %d' % (4 * n, 4 * n) and T("Object.keys(S.pr).filter(k=>k.startsWith('exb')).length") == n and niv('tickets') == 3, [s, T("Object.keys(S.pr).join()")])
    ok('examen blanc : deux tickets du même sujet restent un seul cas', T("mNiveau([{g:'exb',id:'e1:T1',d:1,h:0},{g:'exb',id:'e1:T2',d:30,h:0}],{n:0,v:0})") == 3 and T("mNiveau([{g:'exb',id:'e1:T1',d:1,h:0},{g:'exb',id:'e2:T1',d:30,h:0}],{n:0,v:0})") == 4)

    # ---- Soirées : le seuil
    T("S.so.d[3]={a:{},w:{},c:{},done:today()-1,ok:60};S.so.d[4]={a:{},w:{},c:{},done:today()-1,ok:75};1")
    r = json.loads(T("JSON.stringify([3,4].map(n=>Object.values(preuves()).flat().filter(p=>p.g==='soirs'&&p.id==n).length>0))"))
    ok('soirée : 60 % ne prouve rien, 75 % prouve Notions', r == [False, True] and T("mPreuve({g:'soirs',id:'4',h:null})") == 1, r)

    # ---- Le journal survit à la fermeture, et à une sauvegarde
    av = T("JSON.stringify(S.pr)")
    ouvre()
    ok('le journal survit à une réouverture', T("JSON.stringify(S.pr)") == av)
    ok('aucune erreur de script', not (p.js('__er.join(" / ")') or p.errs()), [p.js('__er.join(" / ")'), p.errs()])
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
