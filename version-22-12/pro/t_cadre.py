# cadre des labs, à la vraie souris et au vrai clavier : séparations, consignes, tâche en cours, lab suivant, plan
from base import *
w,h=int(sys.argv[1]),int(sys.argv[2]);ok=ko=0
def vu(n,c,d=''):
    global ok,ko
    if c: ok+=1
    else: ko+=1
    print('OK   ' if c else 'ÉCHEC',n,'' if c else d)
p=Page(iso=True);p.size(w,h);p.theme('light');boot(p)
def pos(s): return p.js("(()=>{const e0=[...document.querySelectorAll(%s)].find(e=>e.getClientRects().length);if(!e0)return null;const r=e0.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]})()"%json.dumps(s))
def ms(t,x,y,b='left',n=1): p.c('Input.dispatchMouseEvent',type=t,x=x,y=y,button=b,clickCount=n,buttons=1 if t!='mouseReleased' else 0)
def clic(s,n=1):
    x,y=pos(s)[:2]
    for i in range(1,n+1): ms('mousePressed',x,y,n=i);ms('mouseReleased',x,y,n=i)
    time.sleep(.2)
def tire(s,dx,dy):
    x,y=pos(s)[:2];ms('mousePressed',x,y)
    for i in range(1,6): ms('mouseMoved',x+dx*i/5,y+dy*i/5)
    ms('mouseReleased',x+dx,y+dy);time.sleep(.2)
def tape(t):
    for c in t: p.c('Input.dispatchKeyEvent',type='keyDown',key=c,text=c);p.c('Input.dispatchKeyEvent',type='keyUp',key=c)
def ent(): p.c('Input.dispatchKeyEvent',type='keyDown',key='Enter',code='Enter',windowsVirtualKeyCode=13,text='\r');p.c('Input.dispatchKeyEvent',type='keyUp',key='Enter');time.sleep(.12)
p.js("go('cisco')");time.sleep(.6);clic('#ciLabs [data-v="base"]')
a=pos('#ciView .ci-brief')[2];tire('#ciView .lsep',120,0);b=pos('#ciView .ci-brief')[2];vu('la souris élargit les consignes',abs(b-a-120)<8,(a,b))
vu('réglage gardé','"b"' in (p.js("localStorage['tssr-lab-vue']") or ''))
clic('#ciView .lsep',2);vu('double-clic : largeur de départ',abs(pos('#ciView .ci-brief')[2]-a)<3)
clic('#ciTitle');vu('un clic dans les consignes quitte le terminal',p.js("document.activeElement.id")!='ciIn')
tape('enable');vu('taper écrit quand même dans le terminal',p.js("document.querySelector('#ciIn').value")=='enable',p.js("document.querySelector('#ciIn').value"));ent()
vu('première commande : la notion se referme',not p.js("document.querySelector('#ciNot').open"));t0=p.js("document.querySelector('#ciView .ltask').textContent");vu('tâche suivante affichée',t0.startswith('Tâche 2'),t0)
vis="(()=>{const l=document.querySelector('#ciTasks li:not(.ok)').getBoundingClientRect(),b=document.querySelector('#ciView .ci-brief').getBoundingClientRect();return l.top>=b.top-1&&l.bottom<=b.bottom+1})()"
vu('la tâche en cours est visible dans les consignes',p.js(vis))
y=p.js("(()=>{const t=document.querySelector('#ciOut'),i=document.querySelector('#ciView .term-in');return i.getBoundingClientRect().top-t.getBoundingClientRect().bottom})()");c=p.js("document.querySelector('#ciView .termw').getBoundingClientRect().bottom-document.querySelector('#ciView .term-in').getBoundingClientRect().bottom");vu('la saisie suit le texte',abs(y)<2 and c>60,(y,c))
for i in range(30): tape('?');ent()
q=p.js("(()=>{const w=document.querySelector('#ciView .termw').getBoundingClientRect(),i=document.querySelector('#ciIn').getBoundingClientRect(),t=document.querySelector('#ciOut');return [i.bottom<=w.bottom+1,t.scrollTop+t.clientHeight>=t.scrollHeight-2]})()");vu('terminal plein : saisie toujours visible',q==[True,True],q)
clic('#ciView .ci-notion summary');tape('?');ent();vu('notion rouverte à la main : elle reste ouverte',p.js("document.querySelector('#ciNot').open"))
clic('#ciView .lcons');vu('consignes masquées, tâche toujours affichée',not p.js("!!document.querySelector('#ciView .ci-brief').offsetParent") and p.js("!!document.querySelector('#ciView .ltask').offsetParent"))
clic('#ciView .ltask');vu('un clic sur la tâche les ramène',p.js("!!document.querySelector('#ciView .ci-brief').offsetParent") and p.js(vis))
# finir un lab Linux puis passer au suivant
p.js("go('linux')");time.sleep(.5);clic('#lxLabs [data-v="arbo"]')
p.js("(()=>{document.querySelectorAll('#lxTasks li').forEach(l=>l.classList.add('ok'))})()");time.sleep(.2);p.shot('cad_fin_%d.png'%w);vu('lab fini : « Réussi » et bouton Suivant',p.js("document.querySelector('#lxView .ltask b').textContent")=='Réussi' and p.js("!document.querySelector('#lxView .lnext').hidden"))
clic('#lxView .lnext');vu('Suivant ouvre le lab d’après',p.js("document.querySelector('#lxView').dataset.lab")=='fich',p.js("document.querySelector('#lxView').dataset.lab"))
# réseau à monter : poser, câbler, ouvrir, déplacer
p.js("go('netlab')");time.sleep(.5);clic('#nlList [data-id="lan"]');E="document.querySelector('#nlSvg').getScreenCTM().a"
for k in('pc','pc','switch'): clic('#nlAdd [data-k="%s"]'%k)
p.js("(()=>{const s=document.querySelector('#nlCt');s.value='droit';s.dispatchEvent(new Event('change'))})()");clic('#nlSvg .dv[data-id="PC1"] .ic');clic('#nlSvg .dv[data-id="SW1"] .ic');p.js("document.querySelector('#nlPop [data-f]').click()");time.sleep(.2)
vu('câble posé sur le plan recadré',p.js("document.querySelectorAll('#nlSvg [data-link]').length")==1)
clic('#nlTool [data-t="sel"]');clic('#nlSvg .dv[data-id="PC2"] .ic');m=p.js(E);vu('appareil ouvert, plan lisible (x%.2f)'%m,m>=.6,m);p.shot('cad_pc_%d.png'%w)
clic('#nlSvg .dv[data-id="SW1"] .ic');m=p.js(E);vu('terminal du switch, plan lisible (x%.2f)'%m,m>=.5,m);p.shot('cad_sw_%d.png'%w)
o=p.js("document.querySelector('#nlSvg .dv[data-id=PC1]').getAttribute('transform')");x,y0=pos('#nlSvg .dv[data-id="PC1"] .ic')[:2];tire('#nlSvg .dv[data-id="PC1"] .ic',70,-20);x2,y2=pos('#nlSvg .dv[data-id="PC1"] .ic')[:2];vu('glisser un appareil marche',p.js("document.querySelector('#nlSvg .dv[data-id=PC1]').getAttribute('transform')")!=o)
a=pos('#nlWin');tire('.nsep',0,-60);b=pos('#nlWin');vu('la barre agrandit l’appareil ouvert',b[3]>a[3]+20,(a,b));vu('deux zones : le terminal est sous le plan',abs(pos('#nlWin')[0]-pos('.nl-plan')[0])<3)
vu('pleine page : menu caché',pos('.side') is None if p.js("!document.querySelector('.side').offsetParent&&getComputedStyle(document.querySelector('.side')).display=='none'") else False)
clic('#nlGd');vu('Agrandir : le terminal prend toute la zone',p.js("getComputedStyle(document.querySelector('.nl-plan')).display")=='none');p.shot('cad_gd_%d.png'%w);clic('#nlGd');vu('Revoir le plan',p.js("getComputedStyle(document.querySelector('.nl-plan')).display")!='none')
clic('#nlPP');vu('Afficher le menu',p.js("getComputedStyle(document.querySelector('.side')).display")!='none');clic('#nlPP')
clic('.nsep',2)
p.js("go('winsrv')");time.sleep(.5);clic('#wsList [data-id="user"]');vu('Windows : tâche en cours affichée',p.js("document.querySelector('#wsView .ltask').textContent").startswith('Tâche 1 sur 4'))
vu('aucune erreur',not p.errs(),p.errs());p.fin();print(ok,'réussis',ko,'échecs')
