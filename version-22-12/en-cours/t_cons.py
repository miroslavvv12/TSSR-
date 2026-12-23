# consignes sur l'autre écran : deux vraies fenêtres. usage : t_cons.py direct|base
from base import *
import sys,threading,http.server,functools
mode=sys.argv[1];NUAGE={};ECR=[]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        if s.path.startswith('/nuage'):
            b=json.dumps(NUAGE).encode();s.send_response(200);s.send_header('Content-Length',str(len(b)));s.end_headers();s.wfile.write(b)
        else: super().do_GET()
    def do_POST(s):
        d=json.loads(s.rfile.read(int(s.headers['Content-Length'])));NUAGE[d['p']]=d['d'];ECR.append(d['p']);s.send_response(200);s.send_header('Content-Length','0');s.end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=W));PT=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://127.0.0.1:%d/boot_test.html'%PT;ok=ko=0
FAUX=r"""window.claude={use:async n=>n==='user'?{id:async()=>'u1'}:n!=='db'?null:{doc:p=>({get:async()=>{const o=await (await fetch('/nuage')).json();return{exists:p in o,data:()=>o[p],metadata:{fromCache:false}}},set:async d=>{await fetch('/nuage',{method:'POST',body:JSON.stringify({p,d})})}}),
collection:c=>({onSnapshot:f=>{let av='';const tour=async()=>{try{const o=await (await fetch('/nuage')).json(),D=Object.keys(o).filter(k=>k.startsWith(c+'/')&&!k.slice(c.length+1).includes('/')).map(k=>({id:k.slice(c.length+1),data:()=>o[k]})),j=JSON.stringify(D.map(d=>[d.id,d.data()]));if(j!==av){av=j;f({docs:D,metadata:{fromCache:false}})}}catch(e){}setTimeout(tour,150)};tour()}})}};"""
def vu(n,c,d=''):
    global ok,ko
    if c: ok+=1
    else: ko+=1
    print('OK   ' if c else 'ÉCHEC',n,'' if c else d)
def clic(p,s):
    p.c('Page.bringToFront');x,y=p.js("(()=>{const e=[...document.querySelectorAll(%s)].find(e=>e.getClientRects().length);e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"%json.dumps(s))
    for t in('mousePressed','mouseReleased'): p.c('Input.dispatchMouseEvent',type=t,x=x,y=y,button='left',clickCount=1)
    time.sleep(.4 if mode=='direct' else 1.6)
def cibles(p): return [t for t in p.b.c('Target.getTargets')['targetInfos'] if t.get('browserContextId')==p.ctx and t['type']=='page' and U in t['url']]
def prend(p,vus):
    for _ in range(30):
        n=[t for t in cibles(p) if t['targetId'] not in vus]
        if n: break
        time.sleep(.1)
    q=Page.__new__(Page);q.b=p.b;q.ctx=p.ctx;q.id=n[0]['targetId'];q._open('/devtools/page/'+q.id);q.n=0;q.ev=[]
    for d in('Page','Runtime','Log'): q.c(d+'.enable')
    q.size(1280,900);time.sleep(1.6);return q
class PA(Page):
    def js(s,*a,**k):
        s.c('Page.bringToFront');return super().js(*a,**k)
A=PA(iso=True);A.size(1440,900)
if mode=='base': A.c('Page.addScriptToEvaluateOnNewDocument',source=FAUX)
A.go(U+'?garde=1');A.js(SEED);time.sleep(.8)
A.js("go('netlab')");time.sleep(.6);A.js("document.querySelector('#nlList [data-id=\"l-nat\"]').click()");time.sleep(.5);A.shot('co_a0.png')
avant=len([k for k in A.js("Object.keys(localStorage)")])
clic(A,'#nlView .lext');B=prend(A,[A.id]);print('  ',B.js('location.hash'))
if mode=='base':   # un autre navigateur : autre mémoire
    u=B.js('location.href');B.c('Page.close');time.sleep(.4);A.js("(()=>{const v=1})()");B=Page(iso=True);B.size(1280,900);B.c('Page.addScriptToEvaluateOnNewDocument',source=FAUX);B.go(u);time.sleep(4)
T=lambda:B.js("(document.querySelector('.cs-b')||{textContent:'?'}).textContent")
vu('la fenêtre montre les consignes du lab, et rien d’autre','NAT statique' in T() and B.js("[...document.body.children].filter(e=>e.getClientRects().length&&e.id!='consV'&&e.tagName!='svg').length")==0,T()[:200])
vu('elles laissent toute la place au réseau',A.js("!document.querySelector('#nlBrief').offsetParent&&document.querySelector('.nl-main').offsetWidth>1350"),A.js("document.querySelector('.nl-main').offsetWidth"))
vu('le bouton propose de les reprendre','Reprendre' in A.js("document.querySelector('#nlView .lext').textContent"));A.shot('co_a.png');B.shot('co_b.png')
clic(B,'.nl-goals li:nth-child(2) summary');vu('un indice s’ouvre dans la fenêtre',B.js("document.querySelector('.cs-b .nl-goals li:nth-child(2) details').open"))
A.js("(()=>{const N=NetLab.N,e=NetExos.E.find(x=>x.id==='l-nat');NetExos.apply(N,e.f(N.v).sol);NetLab.setTool('ping');NetLab.act('PC1');NetLab.act('SRV1');NetLab.setTool('sel');NetLab.act('R1')})()");time.sleep(.6 if mode=='direct' else 1.8)
a=A.js("document.querySelectorAll('#nlBrief .nl-goals>li.ok').length");b=B.js("document.querySelectorAll('.cs-b .nl-goals>li.ok').length");vu('les objectifs se cochent en direct (%s)'%a,a>0 and a==b,(a,b))
vu('  l’indice ouvert le reste',B.js("document.querySelector('.cs-b .nl-goals li:nth-child(2) details').open"))
clic(B,'.cs-b .actions:last-child .btn');vu('« Recommencer » agit sur le lab',A.js("document.querySelectorAll('#nlBrief .nl-goals>li.ok').length")<a and B.js("document.querySelectorAll('.cs-b .nl-goals>li.ok').length")<a)
A.js("document.querySelector('#nlBack').click()");time.sleep(.6 if mode=='direct' else 1.8);vu('lab fermé : la fenêtre attend le suivant','Ouvre un exercice' in T(),T()[:100])
A.js("go('cisco')");time.sleep(.6);A.js("document.querySelector('#ciLabs [data-v=\"vlan\"]').click()");time.sleep(.6 if mode=='direct' else 1.8);vu('lab Cisco ouvert : ses consignes arrivent','Switch et VLAN' in T(),T()[:100])
clic(B,'.cs-b .ci-tasks .hb');vu('« Indice » marche',B.js("!document.querySelector('.cs-b .hint').hidden&&document.querySelector('.cs-b .hint').textContent.length>3"));B.shot('co_ci.png')
A.js("(()=>{const i=document.querySelector('#ciIn');for(const c of ['enable','conf t','hostname SW1']){i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}})()");time.sleep(.6 if mode=='direct' else 1.8);vu('tâche Cisco cochée en direct',B.js("document.querySelectorAll('.cs-b .ci-tasks>li.ok').length")==1)
for k,l,t in(('winsrv','#wsList [data-id=user]','Léa Martin'),('linux','#lxLabs .sc','arborescence')):
    A.js("go('%s')"%k);time.sleep(.6);A.js("document.querySelector(%s).click()"%json.dumps(l));time.sleep(.5 if mode=='direct' else 1.8);vu('lab '+k,t in T(),T()[:100])
clic(A,'#lxView .lext');vu('« Reprendre » les ramène dans le lab',A.js("!!document.querySelector('#lxView .ci-brief').offsetParent") and 'revenues' in T(),T()[:80])
clic(B,'[data-cs=ici]');vu('« Les afficher ici » les renvoie',not A.js("!!document.querySelector('#lxView .ci-brief').offsetParent") and 'arborescence' in T())
clic(B,'[data-cs=rends]');vu('« Les remettre à côté du lab » depuis la fenêtre',A.js("!!document.querySelector('#lxView .ci-brief').offsetParent"))
if mode=='direct':
    n=len(cibles(A));clic(A,'#lxView .lext');vu('reclic : la même fenêtre resert, pas de 3e',len(cibles(A))==n and 'arborescence' in T())
    B.c('Page.reload');time.sleep(2.2);vu('fenêtre rechargée : elle retrouve les consignes','arborescence' in T(),T()[:90])
    A.c('Page.reload');time.sleep(2.6);vu('lab rechargé : la fenêtre attend','exercice' in T(),T()[:90]);A.js("go('netlab')");time.sleep(.6);A.js("document.querySelector('#nlList [data-id=\"l-dhcp\"]').click()");time.sleep(.6);vu('  puis se rebranche toute seule','DHCP' in T(),T()[:90])
    B.c('Page.close');time.sleep(.6);vu('fenêtre fermée : les consignes reviennent',A.js("!!document.querySelector('#nlBrief').offsetParent"))
else:
    print('   écritures',{p:ECR.count(p) for p in set(ECR)});vu('la progression n’est pas touchée par la fenêtre',not [k for k in B.js("Object.keys(localStorage)") if k in('tssr-netlab','tssr-cisco')],B.js("Object.keys(localStorage)"));e=B.errs();vu('pas d’erreur dans la fenêtre',not [x for x in e if 'favicon' not in x],e);B.fin()
er=[x for x in A.errs() if 'favicon' not in x];vu('aucune erreur',not er,str(er));A.fin();print(ok,'réussis',ko,'échecs')
