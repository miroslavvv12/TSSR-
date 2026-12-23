import sys,time,json
from cdp import Page
W=__import__('os').path.dirname(__import__('os').path.abspath(__file__)).replace('\\','/')+'/../essai/'
SEED="""(()=>{window.Porte&&Porte.ouvre();const r=eval('('+__sim.toString().replace('day<120','day<9')+')()');
__T("S.plan=null;S.score.quiz={ok:212,n:268};S.score.ouv={ok:21,n:30};S.score.sr={ok:64,n:82};S.score.cmd={ok:88,n:120};save()");
return JSON.stringify({s:r.soirs,l:r.lvl,b:r.bad,er:__er})})()"""
def boot(p,f='boot_test.html',seed=True):
    p.go('file:///'+W+f)
    if seed: print('seed',p.js(SEED))
def sheet(p,files,out,cols=2,w=930,vw=1440,vh=900):
    h=round(w*vh/vw);n=len(files);rows=-(-n//cols)
    b='file:///'+__import__('os').getcwd().replace('\\','/')+'/'
    html='<body style="margin:0;background:#888;display:grid;grid-template-columns:repeat(%d,%dpx);gap:8px">'%(cols,w)+''.join('<img src="%s" style="width:%dpx;height:%dpx;display:block">'%(b+f,w,h) for f in files)
    open(SH:='sheet_%d.html'%__import__('os').getpid(),'w',encoding='utf-8').write('<!doctype html><meta charset=utf-8>'+html)
    q=Page(new=True);q.size(cols*w+(cols-1)*8,rows*h+(rows-1)*8);q.go(b+SH);q.js("Promise.all([...document.images].map(i=>i.decode()))");q.shot(out);q.c('Page.close')
