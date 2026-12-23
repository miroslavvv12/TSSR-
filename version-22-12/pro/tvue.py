# captures : labs par thème, appareil ouvert, demi-écran et téléphone
from base import *
F=[]
def pg(w,h,th,L,mob=False):
    p=Page(iso=True);p.size(w,h,mob=mob);p.theme(th);boot(p);p.js("document.querySelector('#parcBack').hidden=true");p.js("go('netlab')");time.sleep(.6)
    for e,d in L:
        if e: p.js("document.querySelector('#nlList .sc[data-id=\"%s\"]').click()"%e);time.sleep(.3)
        if d: p.js("NetLab.act('%s')"%d);time.sleep(.4)
        f='w_%d_%s.png'%(w,(e or 'liste')+(d or ''));p.shot(f);F.append(f)
        o=p.js("(()=>{const v=document.querySelector('#nlView'),r=document.querySelector('.pbody')||document.body;return [document.documentElement.scrollWidth<=innerWidth+1,v.hidden||v.scrollWidth<=v.clientWidth+1]})()")
        if o!=[True,True]: print('DÉBORDE',w,e,o)
        if e: p.js("NetLab.back()")
    print(w,p.errs());return p
p=pg(1920,1080,'light',[('l-eth','SW1'),('l-multi',None)]);p.fin()
p=pg(1440,900,'light',[('l-stp',None),('l-nat','R1')]);sheet(p,F,'pv_pc.png',vw=1920,vh=1080);p.fin();F.clear()
p=pg(390,844,'light',[(None,None),('l-dhcp',None),('dmz',None)],True);sheet(p,F[:],'pv_tel.png',vw=390,vh=844);p.fin()
