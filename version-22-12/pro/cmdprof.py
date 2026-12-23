# coût d'une commande Cisco avec tous les labs ouverts
from base import *
p=Page(iso=True);p.size(1440,900);boot(p)
p.js("""(async()=>{go('cisco');for(const l of CiscoLabs.LABS){const b=$1(`#ciLabs .sc[data-v="${l.id}"]`);b&&b.click();$1('#ciBack').click()}$1('#ciLabs .sc[data-v="vlan"]').click()})()""")
X="""(async()=>{const inp=$1('#ciIn'),L=['enable','configure terminal','vlan 10','name X','exit','interface f0/1','switchport mode access','switchport access vlan 10','end','show vlan brief'];const R=[];for(let k=0;k<3;k++)for(const c of L){inp.value=c;const a=performance.now();inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));R.push(performance.now()-a);await new Promise(r=>setTimeout(r,8))}return R.map(x=>x.toFixed(1)).join(' ')})()"""
print(p.js(X))
p.c('Profiler.enable');p.c('Profiler.setSamplingInterval',interval=100);p.c('Profiler.start');print(p.js(X));P=p.c('Profiler.stop')['profile']
N={x['id']:x for x in P['nodes']};S={}
for i,x in enumerate(P['samples']): S[x]=S.get(x,0)+P['timeDeltas'][i]
par={c:x['id'] for x in P['nodes'] for c in x.get('children',[])};T={};SE={}
for i,v in S.items():
    seen=set();j=i;c=N[i]['callFrame'];q=(c['functionName'],c['lineNumber']);SE[q]=SE.get(q,0)+v
    while j is not None:
        c=N[j]['callFrame'];q=(c['functionName'],c['lineNumber'])
        if q not in seen: seen.add(q);T[q]=T.get(q,0)+v
        j=par.get(j)
print('total');[print(round(v/1000/30,2),q) for q,v in sorted(T.items(),key=lambda x:-x[1])[:24]]
print('propre');[print(round(v/1000/30,2),q) for q,v in sorted(SE.items(),key=lambda x:-x[1])[:10]]
p.fin()
