# planches : planche.py sortie colonnes largeur vw vh theme page[=js] …  (page seule ou page=js à exécuter ensuite)
from base import *
import sys,io,contextlib
out,cols,cw,vw,vh,th=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),sys.argv[6]
p=Page(iso=True);p.size(vw,vh)
if th!='n': p.theme({'l':'light','d':'dark'}[th])
with contextlib.redirect_stdout(io.StringIO()): boot(p)
if th=='n': p.js("__T('S.pref.look=\"nb\";S.pref.theme=\""+('dark' if out.endswith('k') else 'light')+"\";save();lookApply()')")
F=[]
for i,a in enumerate(sys.argv[7:]):
    pg,_,js=a.partition('=');t,_,q=pg.partition(':')
    p.js("go('%s'%s)"%(t,",'%s'"%q if q else ''));time.sleep(.25)
    if js: p.js("(async()=>{const C=s=>document.querySelector(s).click(),W=t=>new Promise(r=>setTimeout(r,t));%s})()"%js);time.sleep(.3)
    f='pl_%s_%d.png'%(out,i);p.shot(f);F.append(f)
e=p.errs();p.fin();sheet(None,F,out+'.png',cols,cw,vw,vh);print(out,'erreurs',e[:2])
