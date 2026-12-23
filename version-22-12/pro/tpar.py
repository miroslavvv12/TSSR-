# parcours complet simulé + étapes déjà maîtrisées avant la mise à jour
from base import *
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html')
r=json.loads(p.js("JSON.stringify(__sim())"));print({k:v for k,v in r.items() if k not in('days','apres','home','parc')});print(r['days'][:60]);print(r['apres'][:200]);print(p.errs())
# étape « ad » maîtrisée avec les anciennes pratiques : elle le reste
print(p.js("""__T("(()=>{S.parc.v=0;S.parc.r={};localStorage.setItem('tssr-winsrv','{}');parcAll().slice(0,28).forEach(o=>{S.parc.r[o.id]={l:1,e:1,qk:1,ok:20000}});const a=parcSt(parcGet('ad'));S.vm={ad:{done:1},ou:{done:1},client:{done:1}};parcAll().forEach(o=>{const r=S.parc.r[o.id];if(r&&r.ok&&(o.x.p||[]).every(k=>k.startsWith('ws:')||pracInfo(o,k).ok))r.f=1});S.parc.v=2;const b=parcSt(parcGet('ad'));return JSON.stringify([a.full,a.go,b.full,b.go,parcMin(parcGet('ad'))])})()")"""))
p.fin()
