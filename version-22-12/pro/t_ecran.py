# second écran : vrais clics, deux vraies fenêtres, par http local
from base import *
import threading,http.server,functools
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=W));PT=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://127.0.0.1:%d/boot_test.html'%PT;ok=ko=0
def vu(n,c,d=''):
    global ok,ko
    if c: ok+=1
    else: ko+=1
    print('OK   ' if c else 'ÉCHEC',n,'' if c else d)
def clic(p,s,mod=0):
    p.c('Page.bringToFront');x,y=p.js("(()=>{const r=[...document.querySelectorAll(%s)].find(e=>e.getClientRects().length).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"%json.dumps(s))
    for t in('mousePressed','mouseReleased'): p.c('Input.dispatchMouseEvent',type=t,x=x,y=y,button='left',clickCount=1,modifiers=mod)
    time.sleep(.35)
def cibles(p): return [t for t in p.b.c('Target.getTargets')['targetInfos'] if t.get('browserContextId')==p.ctx and t['type']=='page' and U in t['url']]
def prend(p,vus):
    for _ in range(30):
        n=[t for t in cibles(p) if t['targetId'] not in vus]
        if n: break
        time.sleep(.1)
    q=Page.__new__(Page);q.b=p.b;q.ctx=p.ctx;q.id=n[0]['targetId'];q._open('/devtools/page/'+q.id);q.n=0;q.ev=[]
    for d in('Page','Runtime','Log'): q.c(d+'.enable')
    q.size(1440,900);time.sleep(1.6);return q
def tape(p,L): p.js("(()=>{const i=$1('#ciIn');for(const c of %s){i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}})()"%json.dumps(L))
pg="(__T('S.pref.tab')+' '+[...document.querySelectorAll('.labview')].filter(v=>v.offsetParent).map(v=>v.dataset.lab).join())"
net="JSON.parse(localStorage['tssr-cisco']).labs.vlan.net"
A=Page(iso=True);A.size(1440,900);A.go(U+'?garde=1');A.js(SEED);time.sleep(.8)
clic(A,'#sideNav [data-grp=memo]');clic(A,'#ecranBtn');B=prend(A,[A.id])
vu('la page affichée s’ouvre dans une autre fenêtre',B.js(pg)==A.js(pg),B.js(pg)+' / '+A.js(pg));print('  ',[t['url'][-30:] for t in cibles(A)],'|',B.js('location.hash'))
vu('menu réduit dans la seconde, pas dans la première',B.js("document.body.classList.contains('rail')") and not A.js("document.body.classList.contains('rail')"))
A.js("go('cisco')");time.sleep(.6);A.js("$1('#ciLabs [data-v=\"vlan\"]').click()");time.sleep(.3)
tape(A,['enable','conf t','vlan 10','name COMPTA','exit'])
n=len(cibles(A));clic(A,'#ecranBtn');time.sleep(.9)
vu('fenêtre déjà ouverte : le lab y est envoyé, pas de 3e fenêtre',B.js(pg)=='cisco vlan' and len(cibles(A))==n,B.js(pg))
vu('  il se ferme dans la première',A.js(pg).strip()=='cisco',A.js(pg))
tape(B,['enable','conf t','vlan 20','name RH','end'])
vu('  il continue là où il en était',B.js("/COMPTA/.test(%s)&&/RH/.test(%s)"%(net,net)))
A.js("$1('#ciLabs [data-v=\"vlan\"]').click()");time.sleep(.6)
vu('repris dans la première, il se ferme dans la seconde, rien de perdu',A.js(pg)=='cisco vlan' and B.js(pg).strip()=='cisco' and A.js("/COMPTA/.test(%s)&&/RH/.test(%s)"%(net,net)),A.js(pg)+'/'+B.js(pg))
B.js("go('winsrv')");time.sleep(.6);B.js("$1('#wsList [data-id=user]').click()");time.sleep(.4);print('  ',B.js('location.hash'))
B.js("__T('save()')");t=A.js("JSON.parse(localStorage['tssr-entrainement']).pref.tab");vu('la page de la seconde ne remplace pas celle de la première',t!='winsrv',t)
B.c('Page.reload');time.sleep(2.4);vu('seconde rechargée : elle retrouve sa page et son lab',B.js(pg)=='winsrv user',B.js(pg))
A.js("go('quiz','qcm')");time.sleep(.2);clic(A,'#ecranBtn');time.sleep(.5);t=B.js("__T('S.pref.tab+qMode')");vu('page de questions envoyée',t=='quizqcm',t)
A.js("go('parc')");A.js("__T(\"Volet.ouvre('glo','b')\")");time.sleep(.5);clic(A,'#paneB .ptools [data-o=ecran]');time.sleep(.6);t=B.js("__T('S.pref.tab')");vu('à deux pages, on envoie celle que l’on veut',t=='glo',t)
A.shot('ec_duo.png');B.shot('ec_b.png')
B.c('Page.close');time.sleep(.6);k=[t['targetId'] for t in cibles(A)];clic(A,'#ecranBtn');C=prend(A,k);vu('seconde fermée : un clic en ouvre une nouvelle',C.js("document.body.classList.contains('second')"))
er=[x for x in A.errs()+C.errs() if 'favicon' not in x];vu('aucune erreur',not er,str(er))
D=Page(iso=True);D.size(1440,900);D.go(U+'#n-importe-quoi');time.sleep(.6);vu('adresse inconnue : ouverture normale',not D.js("document.body.classList.contains('second')"));D.fin();A.fin()
print(ok,'réussis',ko,'échecs')
