# perf.py fichier.html [ralentissement] : temps de démarrage et fonctions les plus lentes
import sys,time,json,os
from cdp import Page
f=os.path.abspath(sys.argv[1]).replace('\\','/');k=float(sys.argv[2]) if len(sys.argv)>2 else 1;prof=len(sys.argv)>3
p=Page(new=True);p.size(1440,900)
p.c('Performance.enable');p.c('Network.enable');p.c('Emulation.setCPUThrottlingRate',rate=k)
R=[]
for t in range(4):
    if prof and t==3: p.c('Profiler.enable');p.c('Profiler.setSamplingInterval',interval=200);p.c('Profiler.start')
    p.c('Page.navigate',url='about:blank');time.sleep(.2)
    p.go('file:///'+f);time.sleep(1.2)
    if prof and t==3: P=p.c('Profiler.stop')['profile']
    n=json.loads(p.js("JSON.stringify((()=>{const n=performance.getEntriesByType('navigation')[0],f=performance.getEntriesByName('first-contentful-paint')[0];return{dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd,fcp:f&&f.startTime,inter:n.domInteractive}})())"))
    m={x['name']:x['value'] for x in p.c('Performance.getMetrics')['metrics']}
    R.append((round(n['fcp'] or 0),round(n['inter']),round(n['load']),round(m['ScriptDuration']*1000),round(m['LayoutDuration']*1000),round(m['RecalcStyleDuration']*1000),round(m['TaskDuration']*1000),m['Nodes'],round(m['JSHeapUsedSize']/1e6,1)))
print('fcp inter load script layout style task noeuds tasMo');[print(r) for r in R]
if prof:
    N={x['id']:x for x in P['nodes']};S={};dt=P['timeDeltas'];
    for i,x in enumerate(P['samples']): S[x]=S.get(x,0)+dt[i]
    # temps total par fonction (avec les enfants)
    par={};
    for x in P['nodes']:
        for c in x.get('children',[]): par[c]=x['id']
    T={};SE={}
    for i,v in S.items():
        seen=set();j=i;c=N[i]['callFrame'];SE[(c['functionName'],c['lineNumber'])]=SE.get((c['functionName'],c['lineNumber']),0)+v
        while j is not None:
            c=N[j]['callFrame'];q=(c['functionName'],c['lineNumber'])
            if q not in seen: seen.add(q);T[q]=T.get(q,0)+v
            j=par.get(j)
    print('--- total');[print(round(v/1000,1),q) for q,v in sorted(T.items(),key=lambda x:-x[1])[:45]]
    print('--- propre');[print(round(v/1000,1),q) for q,v in sorted(SE.items(),key=lambda x:-x[1])[:22]]
p.c('Page.close')
