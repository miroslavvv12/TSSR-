# labt.py : liste courte des labs (id, numéro, titre, nombre de tâches) lue dans les vrais modules, pour que l'accueil n'ait pas besoin de les charger
from base import *
p=Page(iso=True);p.go('file:///'+W+'boot_test.html')
p.js("window.Mod?Mod.charge(['labs','winsrv','soirs']):1")
J=r"""JSON.stringify({cisco:CiscoLabs.LABS.map(l=>({id:l.id,n:l.n,titre:l.titre,T:l.tasks.length})),linux:LinuxLabs.LABS.map(l=>({id:l.id,n:l.n,titre:l.titre,T:l.tasks.length})),
 net:NetExos.E.map(e=>({id:e.id,t:e.t,min:e.min})),ws:WsMis.L.map(m=>({id:m.id,t:m.t,T:m.T.length,min:m.min,n:m.n})),so:(window.SOIRS||__T('SOIRS')).map(s=>s.n)})"""
t=p.js(J);p.fin()
d=json.loads(t)
if __name__=='__main__':
    open('src/labt.json','w',encoding='utf-8').write(json.dumps(d,ensure_ascii=False,separators=(',',':')));print({k:len(v) for k,v in d.items()});print(json.dumps(d,ensure_ascii=False)[:1500]);print([x for x in d['ws']])
