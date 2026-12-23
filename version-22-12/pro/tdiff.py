# ce que l'appli modifie toute seule : au démarrage, puis en se promenant dans les pages sans rien faire
from tsync import *
K="['tssr-entrainement','tssr-cisco','tssr-netlab','tssr-linux','tssr-winsrv','tssr-ciscolib-fav','tssr-ciscolib-cartes','tssr-ciscolib-quiz','tssr-ciscolib-erreurs','tssr-ecf','tssr-ecf-drill']"
DIFF=r"""window.__dif=(a,b)=>{const O=[];const f=(x,y,p)=>{if(JSON.stringify(x)===JSON.stringify(y))return;if(x&&y&&typeof x==='object'&&typeof y==='object'){new Set([...Object.keys(x),...Object.keys(y)]).forEach(k=>f(x[k],y[k],p+'.'+k));return}O.push(p+' : '+(JSON.stringify(x)||'-').slice(0,50)+' → '+(JSON.stringify(y)||'-').slice(0,70))};f(a,b,'');return O};
window.__pho=()=>{const o={};for(const k of %s){const v=localStorage.getItem(k);try{o[k]=v==null?null:JSON.parse(v)}catch(e){o[k]=v}}return o};"""%K
def un(nom,loc):
    D={}
    if loc: D['tssr-entrainement']=json.dumps(loc,ensure_ascii=False,separators=(',',':'))
    p=Page(iso=True);p.size(1440,900);p.c('Page.addScriptToEvaluateOnNewDocument',source=PRE%json.dumps(D)+DIFF+"if(location.protocol==='file:')window.__p0=__pho();")
    p.go('file:///'+W+'boot_test.html?garde=1');time.sleep(2.6)
    print('==',nom,': démarrage');print('\n'.join('   '+x for x in p.js("__dif(__p0,__pho())")))
    p.js("window.__p1=__pho()")
    T=p.js("[...document.querySelectorAll('#navPages button[data-tab]')].map(b=>b.dataset.tab+(b.dataset.qm?':'+b.dataset.qm:''))") or []
    p.js("(async()=>{for(const b of [...document.querySelectorAll('#navPages button[data-tab]')]){b.click();await new Promise(r=>setTimeout(r,90))}})()");time.sleep(1.2)
    print('==',nom,': promenade dans',len(T),'pages');L=p.js("__dif(__p1,__pho())");print('\n'.join('   '+x for x in L[:70]));print('  ',len(L),'changements',p.errs()[:2]);p.fin()
if __name__=='__main__':
    un('progression du jour',NEW);un('appareil neuf',None);q.fin()
