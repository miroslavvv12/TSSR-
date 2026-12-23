from base import *
p=Page();p.size(1440,900);boot(p,seed=False)
print(p.js("JSON.stringify({ci:CiscoLabs.LABS.map(l=>[l.n,l.niv||0,l.tasks.length,l.titre,l.min||0,Object.keys(l).join()]).slice(0,60)})")[:6000])
print(p.js("JSON.stringify({lx:LinuxLabs.LABS.map(l=>[l.n,l.niv||0,l.tasks.length,l.titre])})")[:5000])
print(p.js("JSON.stringify(__T('Object.keys(CATS).map(k=>CATS[k].n)'))"))
