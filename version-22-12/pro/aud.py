import sys
from base import *
p=Page();p.size(1440,900);p.theme('light')
t=time.time();boot(p);print('t',round(time.time()-t,1))
print(p.js("JSON.stringify(performance.getEntriesByType('navigation').map(n=>[n.domInteractive|0,n.domContentLoadedEventEnd|0,n.loadEventEnd|0]))"))
print(p.js("[...document.fonts].filter(f=>f.status=='loaded').map(f=>f.family+' '+f.weight).join(', ')"))
print(p.js("JSON.stringify($2('#navPages button,#navPages [data-tab]').map(b=>[b.dataset.tab,b.dataset.qm||'',b.textContent.trim()]))"))
time.sleep(4)
for t in ['home','parc','plan','cas','soirs','atelier']:
    p.js("go('%s')"%t);time.sleep(.5);p.shot('a_%s.png'%t)
print(p.errs())
