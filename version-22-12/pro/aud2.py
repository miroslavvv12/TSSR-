from base import *
p=Page();p.size(1440,900)
P=[('quiz','cartes'),('quiz','rev'),('quiz','ouv'),('quiz','exam'),('quiz','oral'),('netlab',''),('cisco',''),('cmd',''),('winsrv',''),('linux',''),('sr',''),('vm',''),('quiz','fiche'),('glo',''),('ports',''),('ordre',''),('reseau',''),('dep',''),('verif',''),('clib',''),('dec',''),('quiz','bilan'),('carnet',''),('titre',''),('dp',''),('search','')]
for t,q in P:
    p.js("go('%s','%s')"%(t,q));time.sleep(.35);n='a_%s%s'%(t,q);p.shot(n+'.png')
    print(n,p.js("document.documentElement.scrollHeight"))
L=['a_%s%s.png'%x for x in P]
for i in range(0,len(L),4): sheet(p,L[i:i+4],'s_%d.png'%(i//4))
print(p.errs())
