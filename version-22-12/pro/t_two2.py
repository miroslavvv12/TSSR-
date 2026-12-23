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
A.js("go('quiz','qcm')")
for _ in range(4): A.js("$1('#qcmCard .opt:not([disabled])').click();$1('#qNext').click()");time.sleep(.1)
A.js("go('cisco');$1('#ciLabs .sc[data-v=\"vlan\"]').click()")
cmd="(()=>{const i=$1('#ciIn');for(const c of %s){i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}})()"
A.js(cmd%json.dumps(['enable','configure terminal','vlan 10','name COMPTA','end']));time.sleep(.3)
B.js("go('cisco');$1('#ciLabs .sc[data-v=\"vlan\"]').click()");time.sleep(.3);B.js(cmd%json.dumps(['enable','show vlan brief']));time.sleep(.3)
print('B voit le VLAN créé dans A :',B.js("/COMPTA/.test($1('#ciOut').textContent)"))
time.sleep(5);a=(A.js('__n'),B.js('__n'));time.sleep(9);b=(A.js('__n'),B.js('__n'));print('envois au repos',a,'→',b,'questions',A.js("!!$1('#syncBan')"),B.js("!!$1('#syncBan')"));print(A.errs(),B.errs());A.fin()
