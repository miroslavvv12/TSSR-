from base import *
p=Page(iso=True);p.go('file:///'+W+'boot_test.html');r=p.js(open('trep.js',encoding='utf-8').read())
if isinstance(r,dict):
    for k,v in r.items(): print(k,'OK' if not v['rate'] and not v['out'] else v)
else: print(r)
p.fin()
