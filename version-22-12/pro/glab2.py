# de vrais labs, faits dans l'appli, pour les essais de synchro
from base import *
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html');time.sleep(2.2);p.js("Porte.ouvre()")
print(p.js("[...document.querySelectorAll('nav button, aside button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().width>0).slice(0,16).map(b=>b.id+'|'+[...b.attributes].filter(a=>a.name.startsWith('data-')).map(a=>a.name+'='+a.value).join(',')+'|'+b.textContent.trim().slice(0,20))"))
p.js("go('cisco');$1('#ciLabs .sc[data-v=\"vlan\"]').click()");time.sleep(.3)
p.js("(()=>{const i=$1('#ciIn');i.focus()})()");t=p.js("localStorage['tssr-cisco']");open('viergecisco.json','w',encoding='utf-8').write(json.loads(t)['labs']['vlan']['net']);print('vierge',json.loads(t)['labs']['vlan'].get('n'));p.fin()
