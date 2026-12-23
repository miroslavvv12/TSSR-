# tlab.py : labs ouverts dans toutes les largeurs (seul, demi-ecran) : chevauchements, terminal, champs, echelle du plan
from base import *
import sys,io,contextlib,json
A=json.loads(sys.argv[1]) if len(sys.argv)>1 else [[1440,900],[1920,1080],[1366,768],[1280,720]]
MES="""(()=>{const V=[...document.querySelectorAll('.labview')].find(v=>v.offsetParent);if(!V)return 'pas de lab';const o=[];const R=e=>e.getBoundingClientRect(),P=R(V.closest('.pbody'));
const br=V.querySelector('.ci-brief,.nl-brief'),ma=V.querySelector('.ci-grid>.card:not(.ci-brief),.nl-main,.ws-main'),S=(a,b)=>{const x=R(a),y=R(b);return Math.max(0,Math.min(x.right,y.right)-Math.max(x.left,y.left))>2&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>2};
if(br&&ma&&br.offsetHeight&&S(br,ma))o.push('CHEVAUCHE consignes/simulateur');
for(const e of V.querySelectorAll('.card,.termw,.ws-win,.nl-plan,.nl-win,.ws-con')){if(!e.offsetParent)continue;const s=getComputedStyle(e);if(s.overflowY==='visible'&&e.scrollHeight>e.clientHeight+3)o.push('SORT '+(e.id||e.className)+' '+(e.scrollHeight-e.clientHeight))}
const t=[...V.querySelectorAll('.termw')].find(x=>x.offsetParent);const T=t?Math.round(R(t).height):0;if(t&&T<215)o.push('TERMINAL '+T);
const w=V.querySelector('.ws-win');if(w&&w.offsetParent&&R(w).height<380)o.push('FENETRE '+Math.round(R(w).height));
for(const e of V.querySelectorAll('.ws-q input'))if(e.offsetParent&&R(e).width<110){o.push('CHAMP '+Math.round(R(e).width));break}
const g=document.querySelector('#nlSvg');let k='';if(g&&g.getClientRects().length){const m=g.getScreenCTM();k=' plan x'+m.a.toFixed(2)+' '+Math.round(R(g.parentNode).height);if(m.a<.6)o.push('PLAN PETIT '+m.a.toFixed(2))}
const p=V.closest('.pbody');return Math.round(P.width)+' brief '+(br?Math.round(R(br).height):0)+(T?' term '+T:'')+k+' page '+p.scrollHeight+'/'+p.clientHeight+(p.scrollWidth>p.clientWidth?' DEBORD '+(p.scrollWidth-p.clientWidth):'')+(o.length?'  <<< '+[...new Set(o)].join(', '):'')})()"""
L=[('cisco','ci',"C('#cisco .sc:nth-child(2)')"),('cisco','ci-tout',"C('#cisco .sc:nth-child(2)');await W(200);const z=[...document.querySelectorAll('.curlinks button,.curlinks a')].find(b=>/toutes les t/.test(b.textContent)&&b.getClientRects().length);z&&z.click()"),('linux','lx',"C('#linux .sc')"),('winsrv','ws',"C('#winsrv .sc:nth-child(3)')"),('winsrv','ws-ps',"C('#winsrv .sc');await W(150);[...document.querySelectorAll('.ws-tabs button')].find(b=>/PowerShell/.test(b.textContent)).click()"),
('netlab','nl',"C('#netlab .sc:nth-child(3)')"),('netlab','nl-term',"C('#netlab .sc:nth-child(3)');await W(200);document.querySelector('.nl-pal .add').click();await W(150);const d=document.querySelector('#nlSvg .dv');d&&d.dispatchEvent(new MouseEvent('click',{bubbles:true}));await W(200)")]
ko=0
for w,h in A:
    for duo in (0,1):
        p=Page(iso=True);p.size(w,h);p.theme('light')
        with contextlib.redirect_stdout(io.StringIO()): boot(p)
        for t,n,js in L:
            r=p.js("(async()=>{const C=s=>{const e=document.querySelector(s);if(!e)throw Error('absent '+s);e.click()},W=t=>new Promise(r=>setTimeout(r,t));try{%s;await W(200);const b=[...document.querySelectorAll('.labview')].find(v=>v.offsetParent);if(b){const x=b.querySelector('.labnav button');x&&x.click();await W(120)}%s;await W(350)}catch(e){return 'ERR '+e.message}return %s})()"%("Volet.ouvre('%s','b')"%t if duo else "go('%s')"%t,js,MES))
            if '<<<' in r or 'ERR' in r or 'pas de' in r: ko+=1
            print('%dx%d %s %-8s %s'%(w,h,'duo ' if duo else 'seul',n,r))
            if n in('ci-tout','ws','nl','nl-term','ci','ws-ps'): p.shot('tl_%d_%d_%s.png'%(w,duo,n))
        e=p.errs();p.fin()
        if e: print('ERREURS',e[:3])
print('a revoir :',ko)
