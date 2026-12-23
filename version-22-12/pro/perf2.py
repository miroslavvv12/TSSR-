# perf2.py : temps d'ouverture de chaque page (clic -> affichage), avec des données réalistes
import sys,time,json
from base import *
k=float(sys.argv[1]) if len(sys.argv)>1 else 1
p=Page(new=True);p.size(1440,900);boot(p,seed=True)
# gros historique : toutes les questions déjà vues
print('S',p.js("""__T("(()=>{QUIZ.forEach((x,i)=>{const k=qKey(x);S.qlast[k]=today()-(i%40);if(i%3==0)S.srs[k]=[1+i%5,today()+(i%9)-4]});S.orals=S.orals||[];save();return JSON.stringify(S).length})()")"""))
p.c('Emulation.setCPUThrottlingRate',rate=k)
P=['home','parc','plan','quiz:qcm','quiz:cartes','quiz:ouv','quiz:rev','quiz:exam','quiz:oral','quiz:fiche','quiz:bilan','cisco','linux','netlab','winsrv','vm','dep','cas','soirs','atelier','reseau','sr','cmd','ports','ordre','glo','verif','dec','clib','search','carnet','titre','dp']
js="""(async()=>{const R=[];const raf=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));for(const x of %s){const [t,m]=x.split(':');await raf();const a=performance.now();go(t,m);const b=performance.now();document.body.offsetHeight;const c=performance.now();await raf();R.push([x,Math.round(b-a),Math.round(c-b),Math.round(performance.now()-a)])}return JSON.stringify(R)})()"""%json.dumps(P)
for t in range(2):
    r=json.loads(p.js(js));print('tour',t+1);print(' '.join('%s=%d+%d/%d'%tuple(x) for x in sorted(r,key=lambda x:-x[3])[:16]))
def T(n,c): print(n,p.js("__T(%s)"%json.dumps("(()=>{const a=performance.now();%s;return (performance.now()-a).toFixed(1)})()"%c)),'ms')
T('save x20','for(let i=0;i<20;i++)save()');T('planCheck x10','for(let i=0;i<10;i++)planCheck()');T('homeRender','homeRender()');T('revCount x10','for(let i=0;i<10;i++)revCount()');T('seIndex 1re fois','seIndex()');T('seIndex 2e','seIndex()');T('bilan','bilan()');T('parcRender','parcRender()')
print(p.errs()[:3]);p.c('Page.close')
