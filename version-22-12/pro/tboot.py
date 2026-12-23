# démarrage avec d'anciennes données, sans données, sur bilan, sur l'entretien ; à l'heure du PC et du téléphone
from base import *
for f in ('boot_old','boot_new','boot_bilan','boot_oral'):
    for w,h in ((1440,900),(390,800)):
        p=Page(iso=True);p.size(w,h);p.go('file:///'+W+f+'.html');time.sleep(.4)
        print(f,w,p.js("JSON.stringify({er:window.__er,pages:[...document.querySelectorAll('.pbody section:not([hidden])')].map(s=>s.id).join(),texte:[...document.querySelectorAll('.pbody section:not([hidden])')].map(s=>s.textContent.trim().length).join(),large:document.documentElement.scrollWidth,garde:Object.keys(JSON.parse(localStorage['tssr-entrainement']||'{}')).length})"),p.errs()[:2])
        if w==1440: p.shot('t_%s.png'%f)
        p.fin()
