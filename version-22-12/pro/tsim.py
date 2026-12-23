# simulateur réseau à la vraie souris : poser, tirer un câble, menus, zoom, zones, Wi-Fi, pare-feu, annuler
from base import *
w,h=int(sys.argv[1]),int(sys.argv[2]);th=sys.argv[3] if len(sys.argv)>3 else 'light';ok=ko=0
def vu(n,c,d=''):
    global ok,ko
    if c: ok+=1
    else: ko+=1
    print('OK   ' if c else 'ÉCHEC',n,'' if c else d)
p=Page(iso=True);p.size(w,h);p.theme(th);boot(p);p.js("document.querySelector('#parcBack').hidden=true")
def pos(s): return p.js("(()=>{const e=[...document.querySelectorAll(%s)].find(e=>e.getClientRects().length);if(!e)return null;const b0=e.getBoundingClientRect();const o=document.elementFromPoint(b0.x+b0.width/2,b0.y+b0.height/2);if(!o||!(e.contains(o)||o.contains(e)&&o.tagName=='LABEL'))e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]})()"%json.dumps(s))
def ms(t,x,y,b='left',n=1): p.c('Input.dispatchMouseEvent',type=t,x=x,y=y,button=b if t!='mouseMoved' or b!='none' else 'none',clickCount=n,buttons=(2 if b=='right' else 1) if t!='mouseReleased' and b!='none' else 0)
def cl(x,y,b='left'): ms('mouseMoved',x,y,'none');ms('mousePressed',x,y,b);ms('mouseReleased',x,y,b);time.sleep(.15)
def clic(s,b='left'):
    r=pos(s)
    if not r: print('   absent :',s);return
    cl(r[0],r[1],b)
def dv(i): return p.js("(()=>{const m=document.querySelector('#nlSvg').getScreenCTM(),q=NetLab.N.pos[%s];return [q.x*m.a+m.e,q.y*m.d+m.f,m.a]})()"%json.dumps(i))
def fil(a,b):
    A=dv(a);B=dv(b);ms('mouseMoved',A[0],A[1],'none');x,y=A[0]+40*A[2],A[1]-26*A[2];ms('mousePressed',x,y)
    for i in range(1,6): ms('mouseMoved',x+(B[0]-x)*i/5,y+(B[1]-y)*i/5)
    ms('mouseReleased',B[0],B[1]);time.sleep(.12)
def ed(s,v): p.js("(()=>{const i=[...document.querySelectorAll(%s)].find(e=>e.getClientRects().length);i.value=%s;i.dispatchEvent(new Event('change',{bubbles:true}))})()"%(json.dumps(s),json.dumps(v)))
def m(): return p.js("document.querySelector('#nlMsg').textContent")
def key(k,c,mod=2): p.c('Input.dispatchKeyEvent',type='keyDown',key=k,code='Key'+k.upper(),windowsVirtualKeyCode=c,modifiers=mod);p.c('Input.dispatchKeyEvent',type='keyUp',key=k,modifiers=mod);time.sleep(.15)
F=[]
def s(n): time.sleep(.35);f='s_%d%s_%s.png'%(w,th[0],n);p.shot(f);F.append(f)
p.js("go('netlab')");time.sleep(.6);s('liste');clic('#nlList .nl-fam [data-fam=exist]');vu('filtre Réseau existant',p.js("[...document.querySelectorAll('#nlList .sc')].filter(e=>e.offsetParent).length")==8);clic('#nlList .nl-fam [data-fam=tous]')
clic('#nlFree .sc');vu('réseau libre vide',p.js("Object.keys(NetLab.N.devs).length")==0)
for k in ['switch','ap','lap','pc','fw','net','srv','voip','mls','router','tel','imp']: clic('#nlAdd [data-k=%s]'%k)
vu('douze appareils posés',p.js("Object.keys(NetLab.N.devs).length")==12);s('tous');vu('barres avec un appareil ouvert',p.js("[...document.querySelectorAll('.nl-tools .chip,.nl-tools .tb,.nl-pal .add')].every(e=>e.getBoundingClientRect().right<=document.querySelector('.nl-plan').getBoundingClientRect().right)"))
vu('tous visibles',p.js("(()=>{const c=document.querySelector('#nlCv').getBoundingClientRect();return [...document.querySelectorAll('#nlSvg .dv')].every(g=>{const r=g.getBoundingClientRect();return r.left>=c.left-2&&r.right<=c.right+2&&r.top>=c.top-2&&r.bottom<=c.bottom+2})})()"))
if pos('#nlShut'): clic('#nlShut')
time.sleep(.2)
fil('PC1','SW1');vu('câble tiré à la souris',p.js("JSON.stringify(NetLab.N.links)")=='[["PC1","nic","SW1","FastEthernet0/1"]]',(p.js("JSON.stringify(NetLab.N.links)"),m()))
fil('SW1','FW1');fil('FW1','NET1');fil('SRV1','FW1');fil('AP1','SW1');fil('VOIP1','SW1')
L=p.js("NetLab.N.links.map(l=>l.map(x=>x.replace('GigabitEthernet','g').replace('FastEthernet','f')).join(' '))");vu('ports choisis seuls',L[1:]==['SW1 g0/1 FW1 g0/1','FW1 g0/0 NET1 g0/0','SRV1 nic FW1 g0/2','AP1 g0 SW1 f0/2','VOIP1 nic SW1 f0/3'],L)
clic('#nlUndo');vu('annuler',p.js("NetLab.N.links.length")==5);clic('#nlRedo');vu('rétablir',p.js("NetLab.N.links.length")==6);p.js("document.activeElement.blur()");key('z',90);vu('Ctrl+Z',p.js("NetLab.N.links.length")==5);key('y',89);vu('Ctrl+Y',p.js("NetLab.N.links.length")==6)
# pare-feu par l'interface
q=dv('FW1');cl(q[0],q[1]);ed('#faWAN','203.0.113.2');ed('#fmWAN','255.255.255.252');ed('#faLAN','192.168.1.254');ed('#faDMZ','172.16.1.254');ed('#faG','203.0.113.1');ed('#fd1','192.168.1.50');ed('#fd2','192.168.1.99');ed('#fd3','8.8.8.8');s('fw');clic('#nlBody form button[type=submit]');vu('pare-feu réglé','réglées' in m(),m())
clic('#nlWin [data-tb=fwr]');clic('[data-zf=DMZ]');ed('#rA','block');ed('#rP','any');ed('#rD','réseau LAN');clic('#nlRf button');vu('règle ajoutée',p.js("NetLab.N.devs.FW1.fw.rules.filter(r=>r.on==='DMZ'&&r.dst==='LAN').length")==1,m());s('regles')
clic('#nlWin [data-tb=fwn]');ed('#fP','80');ed('#fI','172.16.1.10');clic('#nlFf button');vu('redirection',p.js("NetLab.N.devs.FW1.nat.statics.length")==1,m())
q=dv('PC1');cl(q[0],q[1]);p.js("document.querySelector('input[name=nlDh][value=\"1\"]').click()");clic('#nlOk');vu('DHCP du pare-feu',m().startswith('PC1 a reçu 192.168.1.50'),m())
# Wi-Fi
q=dv('AP1');cl(q[0],q[1]);ed('#nlSn','Bureau');ed('#nlSk','motdepasse');clic('#nlSs button');vu('Wi-Fi créé','diffuse' in m(),m());s('ap')
q=dv('LAP1');cl(q[0],q[1]);clic('#nlBody [data-w]');ed('#nlWc','faux-code');clic('#nlWk button');vu('mauvaise clé refusée','clé' in m(),m());clic('#nlBody [data-w]');ed('#nlWc','motdepasse');clic('#nlWk button');vu('portable connecté et adressé','192.168.1.5' in m(),m());s('wifi')
# test web vers Internet
clic('#nlShut');ed('#nlPro','1');q=dv('PC1');cl(q[0],q[1]);q=dv('NET1');cl(q[0],q[1]);clic('#nlPop [data-a]');time.sleep(6);vu('test web vers Internet',m().startswith('Réussi'),m());s('trajet')
clic('#nlClose');clic('#nlTool [data-t=sel]')
# menus
q=dv('SW1');cl(q[0],q[1],'right');vu('menu du clic droit',p.js("[...document.querySelectorAll('#nlPop .nl-mi')].map(b=>b.textContent).join()")=='Ouvrir,Tirer un câble,Donner un nom,Éteindre,Dupliquer,Supprimer',p.js("document.querySelector('#nlPop').textContent"));s('menu')
clic('#nlPop [data-i="3"]');vu('switch éteint',p.js("!!NetLab.N.devs.SW1.off"));q=dv('SW1');cl(q[0],q[1],'right');clic('#nlPop [data-i="3"]');vu('rallumé',not p.js("!!NetLab.N.devs.SW1.off"))
q=dv('SW1');cl(q[0],q[1],'right');clic('#nlPop [data-i="2"]');p.js("document.querySelector('.nl-nm input').value='Étage 1'");clic('.nl-nm button');vu('nom affiché',p.js("NetLab.N.devs.SW1.nom")=='Étage 1')
a=dv('PC1');b=dv('SW1');cl(a[0]+(b[0]-a[0])*.5,a[1]+(b[1]-a[1])*.5);vu('menu du câble','Couper' in p.js("document.querySelector('#nlPop').textContent"),p.js("document.querySelector('#nlPop').textContent"));clic('#nlPop [data-i="0"]');vu('câble coupé',p.js("NetLab.N.links[0].length")==5 or p.js("NetLab.N.links.some(l=>l[4])"),m())
# zoom, zone
k=p.js("NetLab.vue&&NetLab.vue.k");r=pos('#nlCv');p.c('Input.dispatchMouseEvent',type='mouseWheel',x=r[0],y=r[1],deltaX=0,deltaY=-100);time.sleep(.2);vu('molette : zoom',p.js("NetLab.vue.k")>k);clic('#nlFit');vu('Ajuster',abs(p.js("NetLab.vue.k")-k)<.02,(k,p.js("NetLab.vue.k")))
clic('#nlTool [data-t=zone]');q=dv('PC1');ms('mousePressed',q[0]-70*q[2],q[1]-60*q[2]);ms('mouseMoved',q[0],q[1]);ms('mouseMoved',q[0]+80*q[2],q[1]+85*q[2]);ms('mouseReleased',q[0]+80*q[2],q[1]+85*q[2]);time.sleep(.3);p.js("document.querySelector('.nl-nm input').value='Bureau'");clic('.nl-nm button');vu('zone nommée',p.js("(NetLab.N.zones||[]).map(z=>z.t).join()")=='Bureau',p.js("JSON.stringify(NetLab.N.zones)"));s('zone')
vu('barres : rien ne dépasse',p.js("[...document.querySelectorAll('#nlSvg,.nl-pal,.nl-tools,.nl-plan')].every(e=>e.scrollWidth<=e.clientWidth+1||e.id=='nlSvg')&&[...document.querySelectorAll('.nl-tools .chip,.nl-tools .tb,.nl-pal .add')].every(e=>e.getBoundingClientRect().right<=document.querySelector('.nl-plan').getBoundingClientRect().right)"))
clic('#nlBack')
for e in ['t4','coeur','l-eth','l-multi']:
    clic('#nlList .sc[data-id=%s]'%e);s(e)
    vu(e+' : rien ne dépasse',p.js("document.querySelector('#nlView').scrollWidth<=document.querySelector('#nlView').clientWidth+1"));clic('#nlBack')
clic('#nlList .sc[data-id=t1]');q=dv('SW2');cl(q[0],q[1]);p.js("(()=>{const i=document.querySelector('#nlIn');for(const c of ['enable','show vlan brief']){const j=document.querySelector('#nlIn');j.value=c;j.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}})()");s('t1')
print('%d/%d'%(ok,ok+ko),'erreurs',p.errs())
for i in range(0,len(F),4): sheet(p,F[i:i+4],'ps%d_%d%s.png'%(i//4,w,th[0]),vw=w,vh=h)
p.fin()
