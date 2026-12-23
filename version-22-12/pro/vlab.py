from base import *
import sys
w,h,th=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
p=Page(iso=True);p.size(w,h);p.theme(th);boot(p);p.js("document.querySelector('#parcBack').hidden=true")
cmd="(()=>{const i=$1('#%s');for(const c of %s){i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}})()"
F=[]
def s(n):
    time.sleep(.45);f='v_%d_%s_%s.png'%(w,th[0],n);p.shot(f);F.append(f)
p.js("go('cisco')");time.sleep(.5);p.js("$1('#ciLabs [data-v=\"if\"]').click()");s('c0');p.js(cmd%('ciIn',json.dumps(['enable','conf t','interface g0/0','ip address 192.168.1.254 255.255.255.0','no shutdown'])));s('c1')
print(p.js("[document.querySelector('#ciView .ltask').textContent,document.querySelector('#ciNot').open]"))
p.js("document.querySelector('#ciView .lcons').click()");s('c2')
p.js("go('netlab')");time.sleep(.4);p.js("$1('#nlList [data-id=lan]').click()");time.sleep(.2)
for i in(1,2,3): p.js("document.querySelector('.nl-pal .add:nth-child(%d)').click()"%i)
p.js("document.querySelector('#nlSvg .dv').dispatchEvent(new MouseEvent('click',{bubbles:true}))");s('n_sans');p.js("document.querySelector('#nlView .lcons').click()");s('n_avec')
print(p.js("(()=>{const m=document.querySelector('#nlSvg').getScreenCTM();return [m.a,document.querySelector('#nlSvg').getAttribute('viewBox'),document.querySelector('.nl-main').className]})()"))
p.js("go('winsrv')");time.sleep(.4);p.js("$1('#wsList [data-id=user]').click()");s('w')
p.js("go('linux')");time.sleep(.4);p.js("$1('#lxLabs [data-v=fich]').click()");s('l')
print(p.errs());sheet(p,F[:4],'vp1_%d%s.png'%(w,th[0]),vw=w,vh=h);sheet(p,F[4:],'vp2_%d%s.png'%(w,th[0]),vw=w,vh=h);p.fin()
