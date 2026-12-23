# questions : mêmes textes et mêmes clés entre la version en ligne et la nouvelle ; liste courte des labs = vrais labs
from base import *
import labt
J="""__T("JSON.stringify({q:QUIZ.map(x=>x.q),k:QUIZ.map(qKey),t:QUIZ.map(x=>x.t),oq:OUV.map(x=>x.q),ok:OUV.map(qKey),o:QUIZ.map(x=>x.o),e:QUIZ.map(x=>x.e),r:OUV.map(x=>x.r)})")"""
def lit(f):
    p=Page(iso=True);p.go('file:///'+W+f);r=p.js(J);p.fin();return json.loads(r)
a=lit('boot_live.html');b=lit('boot_test.html')
for k in a: print(k,len(a[k]),len(b[k]),'identiques' if a[k]==b[k] else ('DIFFÉRENTS : '+str([(x,y) for x,y in zip(a[k],b[k]) if x!=y][:2])[:300]))
print('liste courte :','à jour' if labt.d==json.load(open('src/labt.json',encoding='utf-8')) else 'PÉRIMÉE')
