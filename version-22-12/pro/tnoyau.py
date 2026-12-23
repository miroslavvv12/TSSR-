# se promener dans toute l'appli sans rien faire ne doit pas compter comme une progression
from base import *
import sys,re
s=open('new6.html',encoding='utf-8').read();i=s.index('const vide=x=>');j=s.index('const empr=',i);NO='(()=>{'+s[i:j]+'window.__noy=noyau;window.__dans=dans})();' if 'const dans' in s[i:j] else '(()=>{'+s[i:j]+'window.__noy=noyau})();'
DIF=r"""window.__dif=(a,b)=>{const O=[];const f=(x,y,p)=>{if(JSON.stringify(x)===JSON.stringify(y))return;if(x&&y&&typeof x==='object'&&typeof y==='object'){new Set([...Object.keys(x),...Object.keys(y)]).forEach(k=>f(x[k],y[k],p+'.'+k));return}O.push(p+' : '+(JSON.stringify(x)||'-').slice(0,60)+' → '+(JSON.stringify(y)||'-').slice(0,80))};f(a,b,'');return O};
window.__pho=()=>{const o={};for(const k of ['tssr-entrainement','tssr-cisco','tssr-netlab','tssr-linux','tssr-winsrv','tssr-ciscolib-fav','tssr-ciscolib-cartes','tssr-ciscolib-quiz','tssr-ciscolib-erreurs','tssr-ecf','tssr-ecf-drill'])o[k]=__noy(k,localStorage.getItem(k));return o};"""
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html');time.sleep(1.5)
if sys.argv[1]=='avance': p.js("Porte.ouvre()");print('seed',p.js(SEED))
else: p.js("Porte.ouvre();__T('save()')")
p.go('file:///'+W+'boot_test.html?garde=1');p.js(NO+DIF+"window.__p0=__pho();Porte.ouvre();1");time.sleep(2.4);p.js("__T('save()')")
print(sys.argv[1],'démarrage :',p.js("__dif(__p0,__pho())"))
n=p.js("""(async()=>{const B=[...document.querySelectorAll('#navPages button[data-tab]')];for(const b of B){b.click();await new Promise(r=>setTimeout(r,60))}
 /* ouvrir puis quitter une leçon, un exercice, un lab de chaque sorte */
 const w=()=>new Promise(r=>setTimeout(r,120)),c=s=>{const e=document.querySelector(s);if(e)e.click();return !!e};const L=[];
 go('parc');L.push(c('#parcBody [data-id], #parcBody [data-po], #parcBody .pst button'));await w();go('home');
 go('cisco');L.push(c('#ciLabs .sc[data-v="vlan"]'));await w();L.push(c('#ciBack'));go('linux');L.push(c('#lxLabs .sc'));await w();L.push(c('#lxBack'));
 go('netlab');L.push(c('#nlList .sc'));await w();L.push(c('#nlBack'));go('winsrv');L.push(c('#wsPick .sc'));await w();L.push(c('#wsBack'));go('home');return B.length+' pages, ouvertures '+L.map(Number).join('')})()""")
time.sleep(.6);p.js("__T('save()')");print('  promenade',n,':');print('\n'.join('    '+x for x in p.js("__dif(__p0,__pho())")) or '    rien');print('  ',p.errs()[:2]);p.fin()
