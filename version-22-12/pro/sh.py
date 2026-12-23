# sh.py theme largeur hauteur page[:mode] ... : une capture par page (données d'exemple)
from base import *
th,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
EX="""__T("(()=>{const t=today();S.act={};let r=7;for(let d=1;d<92;d++){r=(r*37+11)%101;if(r>38)S.act[t-d]=Math.round(r/1.8)}S.day={d:t,n:13};S.act[t]=13;S.goal=20;S.dstreak={last:t-1,n:3};S.exams=[13.5,12,9.5,11,8].map((n,i)=>({note:n,d:Date.now()-(i*9+2)*864e5,rows:[]}));S.pref.lastTab='cisco';S.parc.back=null;save();const e=$('#toast');if(e)e.remove();return 1})()")"""
p=Page(iso=True);p.size(w,h,mob=w<700);p.theme('dark' if th=='d' else 'light');boot(p,seed=True);p.js(EX)
for a in sys.argv[4:]:
    a,_,code=a.partition('=');t,_,m=a.partition(':')
    p.js("go('%s'%s)"%(t,",'%s'"%m if m else ''));time.sleep(.15)
    if code: print(' code',p.js(code));time.sleep(.2)
    f='s_%s_%s%s.png'%(th,a.replace(':',''),'' if w==1440 else w);p.shot(f)
    i=p.js("(()=>{const w=document.querySelector('#paneA .pbody'),d=document.documentElement;return innerWidth<1000?[d.scrollHeight,d.clientHeight,d.scrollWidth>d.clientWidth]:[w.scrollHeight,w.clientHeight,w.scrollWidth>w.clientWidth]})()")
    print(f,i,p.errs()[:4]);p.ev=[]
p.fin()
