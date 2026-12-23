# chevauchements des noms de ports, tous les exercices, plan seul puis chaque appareil ouvert. usage : tetiq.py w h [lot n]
from base import *
import sys
w,h,lot,n=(list(map(int,sys.argv[1:]))+[0,1])[:4]
p=Page(iso=True);p.size(w,h);boot(p)
r=p.js(r"""(async()=>{const W=t=>new Promise(r=>setTimeout(r,t)),R={};let vues=0,tot=0,sans=0,touche=0;const D=[],SS=[];const bx=e=>{const r=e.getBoundingClientRect();return r.width?[r.left,r.top,r.right,r.bottom]:null};
const mes=nom=>{const s=document.querySelector('#nlSvg'),k=s.getScreenCTM().a,P=[...s.querySelectorAll('text.pt')].filter(e=>getComputedStyle(e).display!='none');vues++;tot+=P.length;const S=P.filter(e=>getComputedStyle(e).visibility=='hidden');sans+=S.length;if(S.length)SS.push(nom+' '+k.toFixed(2)+' : '+S.map(e=>e.textContent).join(','));
const T=P.filter(e=>!S.includes(e)).map(e=>{const b=bx(e),h=b[3]-b[1];return [e.textContent,[b[0]+1,b[1]+h*.22,b[2]-1,b[3]-h*.24]]});const O=[...s.querySelectorAll('.dv text,.dv .ic,.up,.dn,.bk,.zn text')].filter(e=>getComputedStyle(e).display!='none').map(e=>{const b=bx(e);if(!b)return null;const h=b[3]-b[1];return [e.textContent||e.getAttribute('class'),e.tagName=='text'?[b[0]+1,b[1]+h*.22,b[2]-1,b[3]-h*.2]:b]}).filter(Boolean);
T.forEach((a,i)=>{for(const b of T.slice(i+1).concat(O)){const x=Math.min(a[1][2],b[1][2])-Math.max(a[1][0],b[1][0]),y=Math.min(a[1][3],b[1][3])-Math.max(a[1][1],b[1][1]);if(x>1&&y>1){touche++;D.push(nom+' '+k.toFixed(2)+' : '+a[0]+' / '+b[0])}}})};
const L=NetExos.E.filter((e,i)=>i%"""+str(n)+"=="+str(lot)+r""");for(const e of L)for(const sol of [0,1]){go('netlab');document.querySelector('#nlList .sc[data-id="'+e.id+'"]').click();const N=NetLab.N;if(sol){try{NetExos.apply(N,e.f(N.v).sol)}catch(x){}}
document.querySelector('#nlFit').click();await W(20);NetLab.setTool('sel');await W(20);mes(e.id+(sol?'*':''));for(const d of Object.keys(N.devs)){NetLab.act(d);await W(25);mes(e.id+(sol?'*':'')+' '+d)}const x=document.querySelector('#nlShut');x&&x.click();document.querySelector('#nlBack').click()}
{const a=touche,b=D.length;document.querySelector('#nlList .sc[data-id="l-eth"]').click();document.querySelector('#nlFit').click();await W(30);const P=[...document.querySelectorAll('#nlSvg text.pt')];P[1].setAttribute('x',P[0].getAttribute('x'));P[1].setAttribute('y',P[0].getAttribute('y'));mes('temoin');window.temoin=touche-a;touche=a;D.length=b}
return JSON.stringify({temoin,vues,tot,sans,touche,D:D.slice(0,25),SS:SS.slice(0,25)})})()""")
r=json.loads(r);D,S=r.pop('D'),r.pop('SS');print(w,h,r);print('\n'.join(D[:12]));print('cachés',S[:12]);print(p.errs());p.fin()
