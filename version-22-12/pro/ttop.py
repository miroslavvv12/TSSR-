from base import *
p=Page(iso=True);p.size(1440,900);boot(p);p.js("document.querySelector('#parcBack').hidden=false")
for w in (1000,1024,1100,1180,1280,1366,1440):
    p.size(w,768);r=[]
    for v in ('netlab','cisco','home'):
        p.js("go('%s')"%v);time.sleep(.25)
        r.append(p.js("(()=>{const b=document.querySelector('#ecranBtn'),h=b.closest('header')||b.parentNode.parentNode,t=[...h.querySelectorAll('h1,h2,.ttl,b,strong')].filter(e=>e.offsetParent)[0];return t?[t.textContent.trim().slice(0,20),t.scrollWidth>t.clientWidth+1,h.scrollWidth>h.clientWidth+1]:h.className})()"))
    print(w,r)
p.fin()
