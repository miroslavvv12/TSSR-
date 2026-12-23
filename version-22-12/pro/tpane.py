# à quoi ressemble l'accueil avec la progression en ligne (celle de 11:29) ?
import sys;sys.argv=['x','1']
src=open('tsync2.py',encoding='utf-8').read();src=src[:src.index("{'1':g1")]
exec(src)
for nom,loc,cl,sy in (("progression en ligne, telle quelle",V,V,list(V)),("appareil neuf qui la reçoit",{},V,None)):
    f=Fen(loc,cl,sy);f.p.size(1024,768);f.p.theme('dark');time.sleep(.4)
    print(nom,'|',f.js("[document.querySelector('.hosteps li').textContent.trim(),[...document.querySelectorAll('[data-du]')].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent).join(),document.querySelector('.hosub').textContent,document.querySelector('[data-grp=quest]').textContent.trim(),document.querySelector('[data-grp=plan]').textContent.trim()]"),f.etat()['q'])
    f.p.shot('pane_%d.png'%(1 if loc else 2));f.fin()
