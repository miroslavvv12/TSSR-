# démarrage avec des données lourdes : ancienne et nouvelle version. gros2.py fichier [ralentissement]
import sys,os
from base import *
f=os.path.abspath(sys.argv[1]).replace('\\','/');k=float(sys.argv[2]) if len(sys.argv)>2 else 1;prof=len(sys.argv)>3
p=Page(iso=True);p.size(1440,900);boot(p)
p.js("""(async()=>{go('cisco');for(const l of CiscoLabs.LABS){const b=$1(`#ciLabs .sc[data-v="${l.id}"]`);b&&b.click();$1('#ciBack').click()}
go('linux');for(const l of LinuxLabs.LABS){const b=$1(`#lxLabs .sc[data-v="${l.id}"]`);b&&b.click();$1('#lxBack').click()}})()""")
if k>1: p.c('Emulation.setCPUThrottlingRate',rate=k)
for i in range(4):
    p.go('file:///'+f)
    r=p.js("JSON.stringify((()=>{const n=performance.getEntriesByType('navigation')[0],f=performance.getEntriesByName('first-contentful-paint')[0];return[f&&f.startTime,n.domInteractive,n.domContentLoadedEventEnd,n.loadEventEnd].map(x=>Math.round(x||0))})())")
    print('affichage, analyse, prêt, chargé (ms) :',r,'| données',p.js("(localStorage.getItem('tssr-cisco')||'').length"),p.errs()[:2]);time.sleep(1.2)
if prof:
    p.c('Profiler.enable');p.c('Profiler.setSamplingInterval',interval=200);p.c('Profiler.start');p.go('file:///'+f);P=p.c('Profiler.stop')['profile']
    N={x['id']:x for x in P['nodes']};S={}
    for i,x in enumerate(P['samples']): S[x]=S.get(x,0)+P['timeDeltas'][i]
    par={c:x['id'] for x in P['nodes'] for c in x.get('children',[])};T={}
    for i,v in S.items():
        seen=set();j=i
        while j is not None:
            c=N[j]['callFrame'];q=(c['functionName'],c['lineNumber'])
            if q not in seen: seen.add(q);T[q]=T.get(q,0)+v
            j=par.get(j)
    [print(round(v/1000,1),q) for q,v in sorted(T.items(),key=lambda x:-x[1])[:34]]
p.fin()
