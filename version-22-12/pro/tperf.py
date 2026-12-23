from base import *
p=Page(iso=True);p.size(1440,900);boot(p);p.js("go('netlab');document.querySelector('#nlList [data-id=\"pme\"]').click()");time.sleep(.4)
print(p.js("(()=>{const t=performance.now();for(let i=0;i<40;i++)NetLab.setTool('sel');return ((performance.now()-t)/40).toFixed(1)+' ms par dessin'})()"));p.fin()
