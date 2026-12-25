"""La séance du jour : ce qu'elle choisit, dans quel ordre, et la phrase qui l'explique.

    python outils/tests/seance_page.py DOSSIER [LARGEUR HAUTEUR THEME PHOTOS]

Trois parties : des situations précises ; un lab fait pour de vrai à partir de la séance ; un élève simulé jour après jour,
qui réussit tout ou qui bloque souvent, pour vérifier que le parcours avance toujours jusqu'au bout.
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
        p.shot('%s/seance-%s-%s-%d.png' % (PHOTOS, n, THEME, L))


def etat(prep, dur=120):
    """Repart d'une progression vide, la règle, puis calcule la séance."""
    T("S.bl=[];S.blp={};S.pr={};S.ai={};S.srs={};S.miss={};S.parc={r:{},v:2};S.planN=0;S.planLog=[];S.orals=[];S.exams=[];['cisco','linux','winsrv','netlab'].forEach(k=>localStorage.removeItem(PROG.nom(k)));"
      "globalThis.t0=today();globalThis.lu=n=>parcAll().slice(0,n).forEach(o=>{S.parc.r[o.id]={l:t0,ok:t0-20,f:1}});globalThis.rep=(k,n,justes)=>SAVI[k].Q.slice(0,n).forEach((x,i)=>{S.srs[qKey(x)]=[i<justes?1:0,DAY()+9];if(i>=justes)S.miss[qKey(x)]=1});1")
    T("%s;S.pref.planDur='%d';delete S.plan;planCheck();1" % (prep or '1', dur))
    return lis()


def lis():
    r = json.loads(T("(()=>{const L=planSteps();return JSON.stringify({L:L.map(x=>({p:x.part,k:x.k,t:x.t,s:x.sub,m:x.min,ok:!!x.ok})),ti:L.ti,pq:L.pq,att:L.att,cp:S.plan.cp.map(x=>x.r+' '+x.k+' '+x.a)})})()"))
    r['pq'] = propre(r['pq'])
    r['k'] = [x['k'] for x in r['L']]
    return r


p = cdp.Page(new=True)
try:
    p.size(L, H)
    p.c('Emulation.setEmulatedMedia', features=[{'name': 'prefers-color-scheme', 'value': THEME}])
    p.go('file:///' + d + '/essai.html')
    p.js("Porte.ouvre();1")
    p.js("Mod.charge(['labs']).then(()=>1)")

    # ---- 1. Des situations précises
    r = etat('')
    ok('premier jour : la première leçon, et la phrase le dit', r['k'][0] == 'les@pc' and r['cp'] == [] and 'rien prouvé' in r['pq'], r)
    T("go('home');homeRender();1")
    ok('accueil : la phrase est affichée', 'Tu n\'as encore rien prouvé' in txt('#hoSea .ac-pq'), txt('#hoSea'))
    photo('premier-jour')

    BL = "S.bl=[{d:t0,s:'trunk',g:'cisco',id:'ros'}]"
    r = etat("lu(20);" + BL)
    ok('trunk bloqué, leçon du jour « routage inter-VLAN » : le trunk passe avant la leçon', r['cp'][0].startswith('bl trunk ') and r['k'][0] == 'cp:0' and 'les@ros' in r['k'], r)
    ok('la phrase nomme le trunk, dit où il a bloqué, et que la leçon en dépend', all(x in r['pq'] for x in ('Avant la leçon', '(trunk)', "bloqué dessus aujourd'hui", 'Router-on-a-stick', 'en dépend')), r['pq'])
    ok('une seule phrase', r['pq'].count('. ') == 0 and r['pq'].endswith('.'), r['pq'])
    ok('jamais le même exercice que celui où l\'on a bloqué', 'cisco|ros' not in r['cp'][0], r['cp'])
    T("go('home');homeRender();1")
    photo('trunk')
    T("go('plan');planRender();1")
    ok('page de la séance : la phrase et la partie « Reprendre »', '(trunk)' in txt('#plBody .ac-pq') and 'Reprendre' in txt('#plBody .plsteps'), txt('#plBody')[:400])
    ok('rien ne déborde en largeur', p.js("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#plBody .plstep,#plBody .ac-pq')].every(e=>e.scrollWidth<=e.clientWidth+1)"))
    photo('trunk-plan')

    r = etat("lu(18);" + BL)
    ok('trunk bloqué et leçon du jour sur le trunk : la leçon suffit, pas de reprise en double', r['cp'] == [] and r['k'][0] == 'les@trunk' and 'porte sur' in r['pq'] and '(trunk)' in r['pq'], r)
    r = etat("lu(20);S.bl=[{d:t0-1,s:'nat',g:'cisco',id:'nat'},{d:t0-1,s:'trunk',g:'cisco',id:'ros'}]")
    ok('deux blocages : celui dont dépend la leçon passe avant', [x.split()[1] for x in r['cp']] == ['trunk', 'nat'], r['cp'])
    r = etat("lu(20);S.bl=[{d:t0-1,s:'trunk',g:'cisco',id:'ros'}];rep('vlan',6,2)")
    ok('le prérequis non su passe devant : questions sur les VLAN, avec le pourcentage', r['cp'][0] == 'qu vlan null' and '33 %' in r['pq'] and '(trunk)' in r['pq'], [r['cp'], r['pq']])
    T("for(let i=0;i<10;i++){S.plan.c.sq.vlan=(S.plan.c.sq.vlan||0)+1}planCheck();1")
    ok('ces questions faites, la ligne est faite', lis()['L'][0]['ok'])
    r = etat("lu(20);S.pr['net:vlan']=[{d:t0-45,h:1}]")
    ok('niveau ancien : à vérifier, avec le nombre de jours', r['cp'][0].startswith('vf vlan') and '45 jours' in r['pq'], [r['cp'], r['pq']])
    r = etat("lu(20);S.pr['net:vlan']=[{d:t0-7,h:0}]")
    ok('réussi seul il y a 7 jours : un autre cas pour « Confirmé »', r['cp'][0].startswith('cf vlan') and 'net|vlan' not in r['cp'][0] and 'Confirmé' in r['pq'], [r['cp'], r['pq']])
    ok('… mais pas à 6 jours', etat("lu(20);S.pr['net:vlan']=[{d:t0-6,h:0}]")['cp'] == [])
    r = etat("lu(20);S.pr['net:vlan']=[{d:t0-3,h:1}]")
    ok('réussi avec de l\'aide il y a 3 jours : à refaire seul', r['cp'][0].startswith('mo vlan') and "N'ouvre aucune aide" in propre(r['L'][0]['s']), r)
    ok('… mais pas le lendemain', etat("lu(20);S.pr['net:vlan']=[{d:t0-1,h:1}]")['cp'] == [])
    r = etat("lu(20);S.bl=[{d:t0-1,s:'trunk',g:'cisco',id:'ros'}];S.pr['net:trunk']=[{d:t0,h:1}]")
    ok('déjà pratiqué aujourd\'hui : pas proposé une deuxième fois', not any(' trunk ' in x for x in r['cp']), r['cp'])
    r = etat("lu(20);S.bl=[{d:t0-1,s:'nat',g:'cisco',id:'nat'}];S.pr['net:vlan']=[{d:t0-45,h:1}];S.pr['net:stat']=[{d:t0-9,h:0}]")
    ok('ordre : ce qui bloque, puis à vérifier, puis à confirmer', [x.split()[0] for x in r['cp']] == ['bl', 'vf', 'cf'], r['cp'])
    ok('en 2 h : deux reprises au plus, et la leçon garde sa place', len([k for k in r['k'] if k.startswith('cp:')]) == 2 and 'les@ros' in r['k'], r['k'])

    # 30 minutes : une reprise, puis une séance de parcours
    r = etat("lu(20);" + BL, 30)
    ok('30 min : la reprise seule, la leçon attend, et le titre est celui de la reprise', r['k'] == ['cp:0'] and 'VLAN' in propre(r['att']) and '(trunk)' in r['ti'], r)
    T("go('plan');planRender();1")
    ok('la page dit que la leçon attend', 'attend la prochaine séance' in txt('#plBody'), txt('#plBody')[-500:])
    T("S.plan.d--;S.plan.done=true;S.pr={};planCheck();1")
    r = lis()
    ok('le lendemain en 30 min : le parcours avance d\'abord, et la phrase dit pourquoi', r['k'][0] == 'les@ros' and 'était une reprise' in r['pq'], r)
    ok('l\'historique garde le vrai titre de la veille', '(trunk)' in T("S.planLog[0].theme"), T("JSON.stringify(S.planLog)"))
    r = etat("lu(99)", 60)
    ok('parcours fini, rien de pratiqué : des savoir-faire jamais pratiqués, prérequis compris', r['cp'] and all(x.startswith('nv ') for x in r['cp']) and 'Tu apprends à' in r['pq'], r)
    ok('leçon DHCP : l\'exercice sur un routeur n\'est ni proposé ni exigé', 'net:dhcp' not in T("etatDhcp=(()=>{S.parc.r={};lu(12);delete S.plan;planCheck();return JSON.stringify(S.plan.B)})()") and T("parcAll().find(o=>o.id==='dhcp')&&!parcPr(parcGet('dhcp')).includes('net:dhcp')"))

    # ---- 2. Un lab fait pour de vrai, depuis la séance
    etat("lu(20);" + BL)
    T("go('home');homeRender();1")
    a = T("S.plan.cp[0].a").split('|')
    p.js("document.querySelector('#hoSea [data-h=go]').click();1")
    att(400)
    ok('« Commencer » ouvre l\'exercice de la reprise', T("S.pref.tab") == {'net': 'netlab'}.get(a[0], a[0]), [a, T("S.pref.tab")])
    T("PREUVE(%s,%s,0);planCheck();1" % (j(a[0]), j(a[1]))) if a[0] == 'net' else T("(()=>{const c=PROG.nom(%s),x=parcJson(c);x.labs=x.labs||{};x.labs[%s]={done:1,pr:[{d:today(),h:0}]};localStorage.setItem(c,JSON.stringify(x));planCheck()})();1" % (j(a[0]), j(a[1])))
    r = lis()
    ok('réussi sans aide : la ligne est faite, le blocage est levé', r['L'][0]['ok'] and T("Object.keys(bloqActifs()).length") == 0, r['L'][0])
    ok('la séance ne change pas en cours de route', r['k'][0] == 'cp:0' and 'les@ros' in r['k'], r['k'])

    # ---- 3. Un élève simulé, jour après jour
    SIM = r"""(async(dur,bloque)=>{
      let g=7;const al=()=>(g=(g*48271)%2147483647)/2147483647,vieux=Date.now,jour=today();let off=0;
      const R=globalThis.Date;class D2 extends R{constructor(...a){a.length?super(...a):super(R.now()+off*864e5)}static now(){return R.now()+off*864e5}}globalThis.Date=D2;
      const pb=[],vu={};let n=0,suite=0,avance=-1,pire=0,long=0,rep=0,lec=0;
      try{for(;n<900;n++){off++;planCheck();const L=planSteps(),P=S.plan;
        if(!L.length)pb.push('jour '+n+' : séance vide');
        if(!L.pq||!L.pq.endsWith('.')||/undefined|null|NaN/.test(L.pq+L.ti+L.map(x=>x.t+x.sub).join()))pb.push('jour '+n+' : '+L.pq);
        const min=L.reduce((a,x)=>a+x.min,0);if(min>dur+8&&min-Math.max(...L.map(x=>x.min))>{30:10,60:20,120:90}[dur])pb.push('jour '+n+' : '+min+' min : '+L.map(x=>x.k+' '+x.min));long=Math.max(long,min);
        for(const x of L){const pr=x.k.startsWith('p:')?x.k.slice(2).split('@')[0]:x.k.startsWith('cp:')?(P.cp[+x.k.slice(3)].a||'').replace('|',':'):'';if(REF.jamais.includes(pr))pb.push('jamais : '+pr)}
        const f=parcAll().filter(o=>!parcSt(o).go).length;if(f===avance)suite++;else{avance=f;suite=0}pire=Math.max(pire,P.les?suite:0);
        for(const x of L){const [kk,id]=x.k.split('@');
          if(x.k.startsWith('cp:')){rep++;const c=P.cp[+x.k.slice(3)];if(!c.a){SAVI[c.k].Q.slice(0,10).forEach(q=>{S.srs[qKey(q)]=[1,DAY()+90];delete S.miss[qKey(q)]});continue}const [g1,i1]=c.a.split('|');fait(g1,i1)}
          else if(kk==='les'){lec++;const r=parcRow(id);r.l=today();r.e=1}else if(kk==='ver')parcRow(id).qk=1;else if(kk==='tes'){const r=parcRow(id);if(al()>.25)r.ok=today()}
          else if(kk.startsWith('p:')){const [g1,i1]=kk.slice(2).split(':');if(kk==='p:w')parcRow(id).lv={v:1};else if(/^(sr|cartes|cmd|ouv|ordre|ports|oral|exam)$/.test(g1)){const r=parcRow(id);r.base=r.base||{};S.score[g1]=S.score[g1]||{n:0,ok:0};S.score[g1].n+=20;if(g1==='oral')S.orals.push({});if(g1==='exam')S.exams.push({})}else fait(g1,i1)}}
        S.plan.done=true;if(!parcNext()&&n>30)break}
      }finally{globalThis.Date=R}
      function fait(g1,i1){const rate=al()<bloque,h=rate?1:0;if(rate){const k=savDe(g1,i1)[0];if(k)S.bl.push({d:today(),s:k.id,g:g1,id:i1})}
        if(g1==='cisco'||g1==='linux'){const c=PROG.nom(g1),x=parcJson(c);x.labs=x.labs||{};const y=x.labs[i1]=x.labs[i1]||{};y.done=1;y.pr=PREUVE.ajoute(g1,i1,y.pr,{d:today(),h});localStorage.setItem(c,JSON.stringify(x))}
        else if(g1==='ws'){const c=PROG.nom('winsrv'),x=parcJson(c);x.done=x.done||{};x.pr=x.pr||{};x.done[i1]=1;x.pr[i1]=PREUVE.ajoute(g1,i1,x.pr[i1],{d:today(),h});localStorage.setItem(c,JSON.stringify(x))}
        else{PREUVE(g1,i1,h);if(g1==='net'){const c=PROG.nom('netlab'),x=parcJson(c);x.ex=x.ex||{};x.ex[i1]={done:1};localStorage.setItem(c,JSON.stringify(x))}if(g1==='vm')(S.vm=S.vm||{})[i1]={done:today()};if(g1==='dep')S.depBest[i1]=100;if(g1==='cas')(casS().r[i1]=casS().r[i1]||{}).n=[[today(),15]]}}
      return JSON.stringify({n,fini:!parcNext(),pb:pb.slice(0,5),npb:pb.length,pire,long,rep,lec,aut:savoirs().filter(m=>m.niv>2).length})})(DUR,BLOQUE)"""
    for dur, b, po in ((120, .3, 0), (60, .3, 0), (30, .3, 0), (30, .7, 0), (60, .3, 1)):
        etat("parcAll().filter(o=>o.E.n<5).forEach(o=>{const r=parcRow(o.id);r.ok=r.po=t0})" if po else '', dur)
        T("S.vm={};S.depBest={};casS().r={};S.score={};1")
        r = json.loads(T(SIM.replace('DUR', str(dur)).replace('BLOQUE)', '%s)' % b)))
        ok(('étapes 1 à 4 validées au positionnement : ' if po else '') + 'élève simulé, %d min, bloque %d %% du temps : le parcours va au bout en %s jours, %s reprises, jamais plus de %s jours sans avancer' % (dur, b * 100, r['n'], r['rep'], r['pire']), r['fini'] and r['npb'] == 0 and r['pire'] <= (8 if dur > 30 else 15), r)

    ok('aucune erreur de script', not (p.js('__er.join(" / ")') or p.errs()), [p.js('__er.join(" / ")'), p.errs()])
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
