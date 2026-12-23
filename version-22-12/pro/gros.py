# données lourdes (tous les labs ouverts) : coût des pages. gros.py [ralentissement]
import sys
from base import *
k=float(sys.argv[1]) if len(sys.argv)>1 else 1
p=Page(iso=True);p.size(1440,900);boot(p)
print(p.js("""(async()=>{go('cisco');const w=ms=>new Promise(r=>setTimeout(r,ms));for(const l of CiscoLabs.LABS){const b=$1(`#ciLabs .sc[data-v="${l.id}"]`);b&&b.click();$1('#ciBack').click()}
go('linux');for(const l of LinuxLabs.LABS){const b=$1(`#lxLabs .sc[data-v="${l.id}"]`);b&&b.click();$1('#lxBack').click()}
go('home');const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k).length}return JSON.stringify(o)})()"""))
if k>1: p.c('Emulation.setCPUThrottlingRate',rate=k)
M="""(()=>{const T=(n,f)=>{const L=[];for(let i=0;i<5;i++){const a=performance.now();f();document.body.offsetHeight;L.push(performance.now()-a)}return n+' '+L.sort((a,b)=>a-b)[2].toFixed(1)};
const c={gi:0,js:0};const G=Storage.prototype.getItem;Storage.prototype.getItem=function(k){c.gi++;return G.call(this,k)};const J=JSON.parse;JSON.parse=function(x,y){c.js++;return J(x,y)};go('quiz','qcm');go('home');const n='1 ouverture accueil : '+c.gi+' lectures, '+c.js+' analyses';Storage.prototype.getItem=G;JSON.parse=J;
return [n,T('accueil',()=>go('home')),T('parcours',()=>go('parc')),T('seance',()=>go('plan')),T('bilan',()=>go('quiz','bilan')),T('qcm',()=>go('quiz','qcm')),T('netlab',()=>go('netlab')),T('winsrv',()=>go('winsrv')),T('planCheck',()=>__T('planCheck()'))].join(' | ')})()"""
print(p.js(M))
print(p.js("(()=>{const r=localStorage.getItem('tssr-cisco');const a=performance.now();for(let i=0;i<50;i++)JSON.parse(localStorage.getItem('tssr-cisco'));const b=performance.now();let z=0;for(let i=0;i<50;i++)z+=localStorage.getItem('tssr-cisco')===r;const c=performance.now();return 'analyse '+((b-a)/50).toFixed(2)+' ms, comparaison '+((c-b)/50).toFixed(3)+' ms'})()"))
p.fin()
