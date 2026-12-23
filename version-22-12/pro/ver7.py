# contrôle des pages après la découpe : chaque page s'ouvre, même avant l'arrivée de son fichier
from base import *
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html')
print('erreurs au démarrage',p.errs(),p.js('JSON.stringify(__er)'))
P=['home','parc','plan','search','cas','soirs','atelier','netlab','reseau','cisco','dep','sr','ports','ordre','winsrv','linux','vm','cmd','verif','glo','clib','dec','titre','dp','carnet']
for t in P:
    r=p.js("(()=>{go('%s');const s=[...document.querySelectorAll('.pbody section')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height>40)[0];return s?[s.id,s.innerText.length,!!s.querySelector('.modw')].join(' '):'RIEN'})()"%t);print(t,'→',r)
print('erreurs',p.errs());p.fin()
# avant l'arrivée des fichiers
p=Page(iso=True);p.size(1440,900)
p.c('Network.enable');p.c('Network.setBlockedURLs',urls=['*/js/*'])
p.go('file:///'+W+'boot_test.html?attend=0');p.ev=[]
print('sans fichier :',p.js("(()=>{go('cisco');return $1('#cisco').innerText})()"));time.sleep(.6)
print('échec :',p.js("$1('#cisco').innerText"));p.shot('mod_echec.png')
p.c('Network.setBlockedURLs',urls=[]);print('réessai :',p.js("(async()=>{$1('#cisco .modw button').click();await new Promise(r=>setTimeout(r,900));return $1('#cisco').innerText.slice(0,120)+' | attente encore là : '+!!$1('.modw')})()"))
print(p.js("(async()=>{const o=[];__T('decOpen(\"conf t\",\"cisco\")');await new Promise(r=>setTimeout(r,700));o.push('dec '+$1('#decOut').innerText.slice(0,80));__T('planGo(\"mix\")');await new Promise(r=>setTimeout(r,200));o.push('mix '+!$1('#clMix').hidden);return o.join(' | ')})()"))
p.fin()
