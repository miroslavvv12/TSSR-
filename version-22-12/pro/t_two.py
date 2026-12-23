# deux fenêtres ouvertes en même temps, avec un faux cloud partagé
from base import *
FAUX="""<x>"""
CLOUD=r"""(()=>{const C='FAUX-CLOUD',subs=[];const lit=()=>JSON.parse(localStorage.getItem(C)||'{}');window.__n=0;
const snap=()=>({metadata:{fromCache:false},docs:Object.entries(lit()).map(([id,d])=>({id,data:()=>d}))});const dit=()=>subs.forEach(f=>f(snap()));
addEventListener('storage',e=>{if(e.key===C)setTimeout(dit,60)});
window.claude={use:async n=>n==='db'?{doc:p=>({set:async d=>{await new Promise(r=>setTimeout(r,40));const o=lit();o[p.split('/').pop()]=d;localStorage.setItem(C,JSON.stringify(o));__n++;setTimeout(dit,60)}}),collection:()=>({onSnapshot:f=>{subs.push(f);setTimeout(()=>f(snap()),30)}})}:n==='user'?{id:async()=>'u1'}:null}})()"""
def fen(ctx=None):
    p=Page(iso=True) if ctx is None else Page.__new__(Page)
    if ctx is not None:
        p.b=ctx.b;p.ctx=ctx.ctx;p.id=p.b.c('Target.createTarget',url='about:blank',browserContextId=p.ctx)['targetId'];p._open('/devtools/page/'+p.id);p.n=0;p.ev=[]
        for d in('Page','Runtime','Log'): p.c(d+'.enable')
    p.size(1440,900);p.c('Page.addScriptToEvaluateOnNewDocument',source=CLOUD);return p
A=fen();A.go('file:///'+W+'boot_test.html');A.js(SEED);A.js("go('home')")
B=fen(A);B.go('file:///'+W+'boot_test.html?garde=1')
print('départ',A.js("[__T('S.score.quiz.n'),__T('dayN()')].join()"),B.js("[__T('S.score.quiz.n'),__T('dayN()')].join()"))
# A répond à 6 questions, B en même temps à 4 cartes
QA="go('quiz','qcm');$1('#qcmCard .opt').click();document.querySelector('#qNext').click()"
A.js("go('quiz','qcm')");B.js("go('quiz','cartes')")
for i in range(6):
    A.js("$1('#qcmCard .opt:not([disabled])').click();$1('#qNext').click()")
    if i<4: B.js("$1('#fcFlip').click();$1('#fcYes').click()")
    time.sleep(.08)
time.sleep(.6)
g="JSON.stringify([__T('S.score.quiz.n'),__T('(S.score.cartes||{}).n'),__T('dayN()'),JSON.parse(localStorage['tssr-entrainement']).score.quiz.n])"
print('après réponses A',A.js(g),'B',B.js(g))
print('page de chacun',A.js("__T('S.pref.tab+qMode')"),B.js("__T('S.pref.tab+qMode')"))
# labs : A fait le lab vlan, B le lab base
for P,l in((A,'vlan'),(B,'base')): P.js("go('cisco');$1('#ciLabs .sc[data-v=\"%s\"]').click()"%l)
cmd="(()=>{const i=$1('#ciIn');for(const c of %s){i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}})()"
A.js(cmd%json.dumps(['enable','configure terminal','vlan 10','name COMPTA','exit']));B.js(cmd%json.dumps(['enable','configure terminal','hostname R1','exit']));A.js(cmd%json.dumps(['vlan 20','name RH','end']));B.js(cmd%json.dumps(['configure terminal','no ip domain-lookup','end']))
j="(()=>{const L=JSON.parse(localStorage['tssr-cisco']).labs;return JSON.stringify({vlan:/COMPTA/.test(L.vlan.net)&&/RH/.test(L.vlan.net),base:/R1/.test(L.base.net),n:[L.vlan.n,L.base.n]})})()"
print('labs',A.js(j));B.js("$1('#ciBack').click();$1('#ciLabs .sc[data-v=\"vlan\"]').click()");print('B ouvre le lab de A :',B.js("/COMPTA/.test(JSON.stringify(CiscoUI.ctx()))+' '+$1('#ciProg').textContent"))
# réseau simulé
A.js("go('netlab');$1('#nlList .sc[data-id=lan]').click()");B.js("go('netlab');$1('#nlList .sc[data-id=vlan]').click()");A.js("NetLab.act&&0;$1('#nlBack').click()")
# synchro : attendre deux passages
t=time.time();time.sleep(9)
for n,P in(('A',A),('B',B)): print(n,P.js("[$1('#syncBan')?$1('#syncBan').textContent.slice(0,120):'pas de question',__n+' envois',$1('#autoSyncSt').textContent.slice(0,90)].join(' | ')"),P.errs())
# encore des réponses pendant la synchro
A.js("go('quiz','qcm')")
for i in range(8):
    A.js("$1('#qcmCard .opt:not([disabled])').click();$1('#qNext').click()");time.sleep(.7)
print('après 8 réponses étalées',A.js("$1('#syncBan')?$1('#syncBan').textContent.slice(0,120):'pas de question'"),B.js("$1('#syncBan')?$1('#syncBan').textContent.slice(0,120):'pas de question'"),A.js(g),B.js(g),A.js('__n'),B.js('__n'))
# remise à zéro depuis A : B repart aussi de zéro
B.ev=[];A.js("localStorage.removeItem('tssr-entrainement')");time.sleep(1.6);print('remise à zéro, B :',B.js("(__T('S.score.quiz')||{}).n"),any(e['method']=='Page.loadEventFired' for e in B.ev))
print(A.errs(),B.errs());A.fin()
