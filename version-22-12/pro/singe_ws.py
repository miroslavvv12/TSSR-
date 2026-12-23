# clics au hasard (tirage fixe) sur chaque page : erreurs, débordements. usage : singe.py l h theme graine secondes pages…
from base import *
import sys,io,contextlib
w,h,th,gr,sec=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],int(sys.argv[4]),float(sys.argv[5])
p=Page(iso=True);p.size(w,h)
if th!='n': p.theme({'l':'light','d':'dark'}[th])
with contextlib.redirect_stdout(io.StringIO()): boot(p)
if th=='n': p.js("__T('S.pref.theme=\"nb\"')")
JS=r"""(async(pg,qm,gr,ms)=>{const w=t=>new Promise(r=>setTimeout(r,t));if(!window.__rej){window.__rej=[];addEventListener('unhandledrejection',e=>__rej.push('PROMESSE '+(e.reason&&(e.reason.stack||e.reason))));addEventListener('error',e=>__rej.push('ERREUR '+e.message+' '+(e.error&&e.error.stack||'').split('\n').slice(1,4).join(' < ')))}
let a=gr;const rnd=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const nom=e=>(e.id?'#'+e.id:e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:''))+'«'+(e.textContent||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,30)+'»';
const vus=new Set(),out=[];let n=0,tr=[],n0=__rej.length,k=0;const T0=performance.now();go(pg,qm);await w(5);const base=__T('S.pref.tab+"/"+(S.pref.tab==="quiz"?qMode:"")');
while(performance.now()-T0<ms){
 const E=[...document.querySelectorAll('button,summary,a[href],[role=button],[role=tab],input[type=checkbox],input[type=radio],select,.sc,tr[data-i],[data-go]')].filter(e=>e.offsetParent&&!e.disabled&&!e.closest('[hidden]')&&!(e.tagName==='A'&&/^(https?:|mailto|blob|data)/.test(e.getAttribute('href')||'')));
 const I=[...document.querySelectorAll('input[type=text],input:not([type]),input[type=search],input[type=number],textarea')].filter(e=>e.offsetParent&&!e.disabled&&!e.readOnly);
 if(!E.length)break;let e;const neufs=E.filter(x=>!vus.has(nom(x))&&!x.closest('#sideNav,#navPages'));e=neufs.length&&rnd()<.75?neufs[rnd()*neufs.length|0]:E[rnd()*E.length|0];
 if(I.length&&rnd()<.2){const f=I[rnd()*I.length|0];f.value=['192.168.1.10','show ip route','ls -l','vlan','255.255.255.0','8','é'][rnd()*7|0];f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));tr.push('saisie '+nom(f)+'='+f.value)}
 else{vus.add(nom(e));tr.push(nom(e));if(e.tagName==='SELECT'){e.selectedIndex=rnd()*e.options.length|0;e.dispatchEvent(new Event('change',{bubbles:true}))}else e.click()}
 n++;k++;if(n%4===0)await w(0);{const v=document.querySelector('#wsView');if(!window.__ws&&!v.hidden&&!WinSrv._t.R){window.__ws=1;out.push('VUE SANS MISSION duo='+Volet.on+' '+Volet.cle('a')+' | '+(Volet.on?Volet.cle('b'):'')+' : '+tr.slice(-14).join(' → '))}}
 if(__rej.length>n0){out.push(__rej.slice(n0).join(' || ').slice(0,420)+'\n      après : '+tr.slice(-5).join(' → '));n0=__rej.length;go(pg,qm);k=0}
 const d=document.documentElement;if(d.scrollWidth>innerWidth+1){out.push('DÉBORDE '+d.scrollWidth+'>'+innerWidth+' page '+__T('S.pref.tab+"/"+qMode')+' après : '+tr.slice(-3).join(' → '));go(pg,qm);k=0}
 for(const b of document.querySelectorAll('.pbody'))if(b.offsetParent&&b.scrollWidth>b.clientWidth+1){const m=[...b.querySelectorAll('*')].filter(x=>x.offsetParent&&x.getBoundingClientRect().right>b.getBoundingClientRect().right+1)[0];out.push('DÉBORDE volet '+b.scrollWidth+'>'+b.clientWidth+' page '+__T('S.pref.tab+"/"+qMode')+' '+(m?nom(m):'')+' après : '+tr.slice(-3).join(' → '));go(pg,qm);k=0;break}
 if(k>45){go(pg,qm);k=0}}
return base+' '+n+' clics, '+vus.size+' éléments'+(out.length?'\n   '+[...new Set(out)].slice(0,6).join('\n   '):'')})"""
for a in sys.argv[6:]:
    t,_,q=a.partition(':')
    r=p.js(JS+"(%s,%s,%d,%d)"%(json.dumps(t),json.dumps(q) if q else 'undefined',gr,int(sec*1000)));print(r)
print('erreurs page',p.errs()[:3]);p.fin()
