# temps de calcul de la synchro sur une grosse progression (46 soirées, 32 labs Cisco)
from base import *
s=open('new6.html',encoding='utf-8').read();i=s.index('const hash=s=>');j=s.index('const base=k=>',i);a=s.index('const vide=x=>');b=s.index('/* tout ce qui est dans a',a)
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html');time.sleep(2);p.js("Porte.ouvre()")
p.js("(()=>{const r=eval('('+__sim.toString()+')()');return r.soirs})()");p.js("__T('save()')")
net=json.loads(open('vraicisco.json',encoding='utf-8').read())['labs']['vlan'];C={"labs":{'l%d'%k:net for k in range(32)},"cur":"l0"}
print(p.js("(()=>{const KEYS=[];"+s[i:j].split('const HC=')[0]+s[a:b]+"const S=localStorage['tssr-entrainement'],C="+json.dumps(json.dumps(C))+",O={S:S.length,C:C.length};for(const [n,k,t] of [['S','tssr-entrainement',S],['C','tssr-cisco',C]]){const m=[];for(let q=0;q<9;q++){const t0=performance.now();empr(k,t);m.push(performance.now()-t0)}m.sort((x,y)=>x-y);O[n+' ms']=+m[4].toFixed(2);const t1=performance.now();for(let q=0;q<9;q++)hash(t);O[n+' ancien ms']=+((performance.now()-t1)/9).toFixed(2)}return O})()"));print(p.errs()[:2]);p.fin()
