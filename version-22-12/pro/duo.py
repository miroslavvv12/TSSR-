# duo.py sortie vw vh theme : deux pages cote a cote avec labs ouverts, plein ecran
from base import *
import sys,io,contextlib
out,vw,vh,th=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
A=[("lecon + simulateur","go('parc');__T('parcOpen(\"vlan\")');Volet.ouvre('netlab','b');await W(300);C('#netlab .sc:nth-child(3)');await W(500)"),
("WS + fiche","Volet.ouvre('winsrv','a');await W(200);Volet.ouvre('quiz:fiche','b');await W(300);C('#winsrv .sc');await W(400)"),
("glossaire + cisco","Volet.ouvre('cisco','b');await W(200);Volet.ouvre('glo','a');await W(300);C('#cisco .sc');await W(400)"),
("plein ecran : linux + QCM","Volet.ouvre('linux','a');await W(200);Volet.ouvre('quiz:qcm','b');await W(300);C('#linux .sc');await W(200);C('#fullBtn');await W(400)"),
("plein ecran : soiree + sous-reseaux","Volet.ouvre('soirs','a');await W(200);Volet.ouvre('sr','b');await W(300);C('#soirs .sc');await W(400)"),
("atelier + commandes","C('#fullOut');await W(200);Volet.ouvre('atelier','a');await W(200);Volet.ouvre('cmd','b');await W(400)"),
("simulateur seul plein ecran","Volet.ouvre('netlab','a');await W(200);Volet.ouvre('parc','b');await W(300);C('#paneA [data-o=grand]');await W(500)"),
("mise en situation + decodeur","document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await W(200);Volet.ouvre('cas','a');await W(200);Volet.ouvre('dec','b');await W(300);C('#cas .sc');await W(300)")]
p=Page(iso=True);p.size(vw,vh)
p.theme({'l':'light','d':'dark'}[th])
with contextlib.redirect_stdout(io.StringIO()): boot(p)
F=[]
for i,(n,js) in enumerate(A):
    r=p.js("(async()=>{const C=s=>{const e=document.querySelector(s);if(!e)throw Error('absent '+s);e.click()},W=t=>new Promise(r=>setTimeout(r,t));try{%s}catch(e){return 'ERR '+e.message}const d=x=>{const w=document.querySelector(x+' .pbody');return w.scrollWidth-w.clientWidth};return [Volet.cle('a'),Volet.on?Volet.cle('b'):null,Volet.full,'debord',d('#paneA'),Volet.on?d('#paneB'):0].join(' ')})()"%js)
    print(n,'->',r);f='pl_%s_%d.png'%(out,i);p.shot(f);F.append(f)
print('erreurs',p.errs()[:4]);p.fin();sheet(None,F,out+'.png',2,960,vw,vh)
