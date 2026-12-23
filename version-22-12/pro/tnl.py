# simulateur de réseau : solutions des 14 exercices (6 tirages), puis un exercice terminé par l'interface
from base import *
import os
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html')
r=p.js(open('../net/t1.js',encoding='utf-8').read())
print(len(r) if isinstance(r,dict) else r);print({k:v for k,v in r.items() if v['start'] or v['fail'] or v['pack'] or v['errs'] or v['bad']} if isinstance(r,dict) else '')
print(p.js(r"""(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),o=[];for(const id of ['lan','trunk','pme']){go('netlab');document.querySelector('#nlList .sc[data-id="'+id+'"]').click();const N=NetLab.N,e=NetExos.E.find(x=>x.id===id);NetExos.apply(N,e.f(N.v).sol);
const d=Object.keys(N.devs)[0];NetLab.act(d);await w(60);NetLab.setTool('ping');NetLab.act('PC1');NetLab.act('PC2');await w(400);o.push(id+' '+document.querySelector('#nlProg').textContent+' '+!!(JSON.parse(localStorage['tssr-netlab']).ex[id]||{}).done);document.querySelector('#nlBack').click()}
o.push(document.querySelector('#nlCount').textContent);return o.join(' | ')})()"""))
print('erreurs',p.errs());p.fin()
