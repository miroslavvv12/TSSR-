from base import *
p=Page();p.size(1440,900);p.theme('light');boot(p,seed=True)
# historique d'exemple pour le calendrier et les examens
print(p.js("""__T("(()=>{const t=today();S.act={};let r=7;for(let d=1;d<92;d++){r=(r*37+11)%101;if(r>38)S.act[t-d]=Math.round(r/1.8)}S.act[t]=dayN();S.goal=20;S.dstreak={last:t-1,n:3};S.exams=[13.5,12,9.5,11,8].map((n,i)=>({note:n,d:Date.now()-(i*9+2)*864e5,rows:[]}));S.pref.lastTab='cisco';save();homeRender();return Object.keys(S.act).length})()")"""))
print('errs',p.errs())
p.shot('n_home.png')
for t,m,f in (('parc','','n_parc'),('plan','','n_plan'),('quiz','bilan','n_bilan')):
    p.js("go('%s'%s)"%(t,",'%s'"%m if m else ''));time.sleep(.15);p.shot(f+'.png')
    print(t,m,p.js("(()=>{const w=document.querySelector('#paneA .pbody');return [w.scrollHeight,w.clientHeight,w.scrollWidth>w.clientWidth]})()"),p.errs()[:4])
