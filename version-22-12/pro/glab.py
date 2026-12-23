# de vrais labs, faits dans l'appli, pour les essais de synchro
from base import *
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html');time.sleep(2.2);p.js("Porte.ouvre()")
print(p.js("[...document.querySelectorAll('nav button, aside button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().width>0).slice(0,16).map(b=>b.id+'|'+[...b.attributes].filter(a=>a.name.startsWith('data-')).map(a=>a.name+'='+a.value).join(',')+'|'+b.textContent.trim().slice(0,20))"))
p.js("go('cisco');$1('#ciLabs .sc[data-v=\"vlan\"]').click()");time.sleep(.3)
cmd="(()=>{const i=$1('#ciIn');for(const c of %s){i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}})()"
p.js(cmd%json.dumps(['enable','configure terminal','vlan 10','name COMPTA','exit','vlan 20','name RH','end']));time.sleep(.3)
t=p.js("localStorage['tssr-cisco']");o=json.loads(t);print({k:dict(n=v.get('n'),done=v.get('done'),taille=len(v['net'])) for k,v in o['labs'].items()});open('vraicisco.json','w',encoding='utf-8').write(t);print(p.errs()[:2]);p.fin()
