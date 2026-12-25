# mini client DevTools : lance / pilote un Chrome sans fenêtre, profil séparé
import socket,os,base64,json,struct,subprocess,sys,tempfile,time,urllib.request
PORT=int(os.environ.get('TSSR_PORT',9333))   # un port = un Chrome : des tests peuvent tourner en parallèle
HERE=os.path.join(tempfile.gettempdir(),'tssr-essai','divers')   # jamais dans le dépôt, qui est public : le profil Chrome contient des chemins de ce PC
CH=os.environ.get('TSSR_CHROME') or r'C:\Program Files\Google\Chrome\Application\chrome.exe'
def _get(p,m='GET'):
    return json.load(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:%d%s'%(PORT,p),method=m),timeout=5))
def ensure():
    try: _get('/json/version'); return
    except Exception: pass
    os.makedirs(HERE,exist_ok=True)
    p=subprocess.Popen([CH,'--headless=new','--disable-gpu','--hide-scrollbars=false','--no-first-run','--no-default-browser-check','--mute-audio','--allow-file-access-from-files','--remote-debugging-port=%d'%PORT,'--remote-allow-origins=*','--user-data-dir='+os.path.join(HERE,'chr%d'%PORT),'about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=0x00000008|0x00000200)
    open(os.path.join(HERE,'chr%d.pid'%PORT),'w').write(str(p.pid))
    for _ in range(60):
        try: _get('/json/version'); return
        except Exception: time.sleep(.25)
    raise SystemExit('chrome ne repond pas')
class Page:
    def __init__(s,new=False,iso=False):
        ensure()
        if iso:
            b=Page.__new__(Page);b._open(_get('/json/version')['webSocketDebuggerUrl'].split(str(PORT),1)[1]);b.n=0;b.ev=[]
            s.b=b;s.ctx=b.c('Target.createBrowserContext')['browserContextId'];s.id=b.c('Target.createTarget',url='about:blank',browserContextId=s.ctx)['targetId'];path='/devtools/page/'+s.id
        else:
            L=[t for t in _get('/json/list') if t['type']=='page']
            t=_get('/json/new?about:blank','PUT') if new or not L else L[0]
            s.id=t['id'];u=t['webSocketDebuggerUrl'];path=u.split(str(PORT),1)[1]
        s._open(path)
        s.n=0;s.ev=[]
        for d in('Page','Runtime','Log'): s.c(d+'.enable')
    def fin(s):
        try: s.b.c('Target.disposeBrowserContext',browserContextId=s.ctx)
        except Exception: pass
    def _open(s,path):
        s.k=socket.create_connection(('127.0.0.1',PORT),timeout=180)
        key=base64.b64encode(os.urandom(16)).decode()
        s.k.sendall(('GET %s HTTP/1.1\r\nHost: 127.0.0.1:%d\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n'%(path,PORT,key)).encode())
        b=b''
        while b'\r\n\r\n' not in b: b+=s.k.recv(1)
        assert b' 101 ' in b.split(b'\r\n')[0]+b' ',b
    def _s(s,t):
        d=t.encode();m=os.urandom(4);h=b'\x81';n=len(d)
        h+=struct.pack('!B',128|n) if n<126 else struct.pack('!BH',254,n) if n<65536 else struct.pack('!BQ',255,n)
        if n<4096: x=bytes(c^m[i%4] for i,c in enumerate(d))
        else:
            k=(m*(n//4+1))[:n]; x=(int.from_bytes(d,'big')^int.from_bytes(k,'big')).to_bytes(n,'big')
        s.k.sendall(h+m+x)
    def _rn(s,n):
        b=bytearray()
        while len(b)<n:
            c=s.k.recv(min(1<<20,n-len(b)))
            if not c: raise EOFError
            b+=c
        return bytes(b)
    def _r(s):
        o=b''
        while 1:
            a,b=s._rn(2);n=b&127
            if n==126:n=struct.unpack('!H',s._rn(2))[0]
            elif n==127:n=struct.unpack('!Q',s._rn(8))[0]
            d=s._rn(n);op=a&15
            if op==9: continue
            if op==8: raise EOFError
            o+=d
            if a&128: return json.loads(o)
    def c(s,m,**p):
        s.n+=1;i=s.n;s._s(json.dumps({'id':i,'method':m,'params':p}))
        while 1:
            r=s._r()
            if r.get('id')==i:
                if 'error' in r: raise RuntimeError(m+': '+json.dumps(r['error']))
                return r['result']
            if 'method' in r: s.ev.append(r)
    def size(s,w=1440,h=900,dpr=1,mob=False): s.c('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=dpr,mobile=mob)
    # calme : le réglage Windows « Effets d'animation » coupé, comme sur les machines de GitHub. Fixé ici pour avoir le même résultat partout.
    def theme(s,t,calme=False): s.c('Emulation.setEmulatedMedia',features=[{'name':'prefers-color-scheme','value':t},{'name':'prefers-reduced-motion','value':'reduce' if calme else 'no-preference'}])
    def go(s,u,wait=60):
        s.ev=[];s.c('Page.navigate',url=u);t=time.time()
        while time.time()-t<wait:
            if any(e['method']=='Page.loadEventFired' for e in s.ev): break
            s.c('Runtime.evaluate',expression='1');time.sleep(.05)
        if '/boot_' in u and 'attend=0' not in u:
            for _ in range(80):
                if s.c('Runtime.evaluate',expression='!window.Mod||!!window.__pret',returnByValue=True)['result'].get('value'): break
                time.sleep(.05)
        time.sleep(.3)
    def js(s,x,aw=True):
        r=s.c('Runtime.evaluate',expression=x,returnByValue=True,awaitPromise=aw,userGesture=True)
        if 'exceptionDetails' in r:
            e=r['exceptionDetails'];return 'ERREUR JS: '+(e.get('exception',{}).get('description') or e.get('text',''))[:900]
        return r['result'].get('value')
    def shot(s,f,clip=None,q=None):
        a={'format':'png'}
        if clip:a['clip']=dict(x=clip[0],y=clip[1],width=clip[2],height=clip[3],scale=clip[4] if len(clip)>4 else 1);a['captureBeyondViewport']=True
        open(f,'wb').write(base64.b64decode(s.c('Page.captureScreenshot',**a)['data']))
    def errs(s):
        o=[]
        for e in s.ev:
            if e['method']=='Runtime.exceptionThrown':
                d=e['params']['exceptionDetails'];o.append((d.get('exception',{}).get('description') or d.get('text',''))[:400])
            elif e['method']=='Runtime.consoleAPICalled' and e['params']['type']=='error': o.append('console: '+str([a.get('value') or a.get('description') for a in e['params']['args']])[:300])
            elif e['method']=='Log.entryAdded' and e['params']['entry']['level']=='error': o.append('log: '+e['params']['entry']['text'][:200]+' '+str(e['params']['entry'].get('url',''))[:120])
        return o
def _m(s,t,x,y,b='left',n=1,mod=0,btns=None): s.c('Input.dispatchMouseEvent',type=t,x=x,y=y,button=b,clickCount=n,modifiers=mod,buttons=(1 if b=='left' else 0) if btns is None else btns)
def _click(s,x,y,n=1,mod=0):
    _m(s,'mouseMoved',x,y,'none',0,mod,0);_m(s,'mousePressed',x,y,'left',n,mod);_m(s,'mouseReleased',x,y,'left',n,mod,0)
def _drag(s,x,y,X,Y,pas=8,lache=True,photo=None):
    _m(s,'mouseMoved',x,y,'none',0,0,0);_m(s,'mousePressed',x,y)
    for i in range(1,pas+1): _m(s,'mouseMoved',x+(X-x)*i/pas,y+(Y-y)*i/pas,'left',0);time.sleep(.01)
    if photo: s.shot(photo)
    if lache: _m(s,'mouseReleased',X,Y,'left',1,0,0);time.sleep(.08)
def _pos(s,sel):
    r=s.js("(()=>{const e=document.querySelector(%s);if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]})()"%json.dumps(sel));return r
def _tap(s,sel,**k):
    q=_pos(s,sel);assert q and q[2]>0,(sel,q);_click(s,q[0],q[1],**k);time.sleep(.06)
def _key(s,k,code=None,mod=0,txt=None):
    vk={'Escape':27,'Enter':13,'Tab':9,'ArrowDown':40,'ArrowUp':38,'ArrowLeft':37,'ArrowRight':39,' ':32}.get(k) or ord(k.upper()[0])
    s.c('Input.dispatchKeyEvent',type='keyDown',key=k,code=code or k,windowsVirtualKeyCode=vk,modifiers=mod,**({'text':txt} if txt else {}));s.c('Input.dispatchKeyEvent',type='keyUp',key=k,code=code or k,windowsVirtualKeyCode=vk,modifiers=mod);time.sleep(.05)
def _type(s,t): s.c('Input.insertText',text=t);time.sleep(.12)
Page.m=_m;Page.click=_click;Page.drag=_drag;Page.pos=_pos;Page.tap=_tap;Page.key=_key;Page.type=_type
def ferme():
    """Ferme le Chrome de ce test (celui de ce port, donc jamais celui de l'utilisateur)."""
    try:
        b=Page.__new__(Page);b._open(_get('/json/version')['webSocketDebuggerUrl'].split(str(PORT),1)[1]);b.k.settimeout(5);b.n=0;b.ev=[];b.c('Browser.close')
    except Exception: pass
    for _ in range(60):
        try: _get('/json/version');time.sleep(.2)
        except Exception: break
    time.sleep(1)
