# exercices réseau : départ, solution, sauvegarde ; erreurs de la page
from base import *
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html')
r=p.js(open('t1b.js',encoding='utf-8').read())
if isinstance(r,dict):
    print(len(r));
    for k,v in r.items():
        if v['start'] or v['fail'] or v['pack'] or v['errs'] or v['bad']: print(k,v)
else: print(r)
print('erreurs',p.errs());p.fin()
