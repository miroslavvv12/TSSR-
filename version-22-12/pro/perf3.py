import sys,time,json
from base import *
k=float(sys.argv[1]) if len(sys.argv)>1 else 1
p=Page(new=True);p.size(1440,900);boot(p,sys.argv[2] if len(sys.argv)>2 else 'boot_test.html',seed=False);time.sleep(.5)
p.c('Emulation.setCPUThrottlingRate',rate=k)
print('labs',p.js("""(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));go('cisco');await w(300);const R=[];
 const ids=CiscoLabs.LABS.map(l=>l.id);for(const id of ids){const a=performance.now();$1('#ciLabs .sc[data-v="'+id+'"]').click();R.push(performance.now()-a);await w(0);$1('#ciBack').click()}
 const o={ouvrirMax:Math.max(...R).toFixed(1),ouvrirMoy:(R.reduce((a,b)=>a+b)/R.length).toFixed(1),taille:localStorage.getItem('tssr-cisco').length};
 for(const id of ['vlan','eigrptp','glbp','dep4']){$1('#ciLabs .sc[data-v="'+id+'"]').click();await w(0);const T=[];for(const c of ['enable','show ip interface brief','show running-config','configure terminal','hostname ZZ']){$1('#ciIn').value=c;const a=performance.now();$1('#ciIn').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));document.body.offsetHeight;T.push((performance.now()-a).toFixed(1))}o[id]=T.join(' ');$1('#ciBack').click()}
 return JSON.stringify(o)})()"""))
print('netlab',p.js("""(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));go('netlab');await w(200);const o={};for(const e of NetExos.E){const a=performance.now();$1('#nlList .sc[data-id="'+e.id+'"]').click();o[e.id]=(performance.now()-a).toFixed(1);await w(0);$1('#nlBack').click()}return JSON.stringify(o)})()"""))
print('ws',p.js("""(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));go('winsrv');await w(200);const o={};for(const m of WsMis.L){const a=performance.now();$1('#wsList .sc[data-id="'+m.id+'"]').click();document.body.offsetHeight;o[m.id]=(performance.now()-a).toFixed(1);await w(0);$1('#wsBack').click()}return JSON.stringify(o)})()"""))
print('stock',p.js("JSON.stringify(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k).length]))"))
print('sync?',p.js("typeof watch"),p.errs()[:3]);p.c('Page.close')
