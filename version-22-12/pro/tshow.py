from base import *
p=Page(iso=True);p.go('file:///'+W+'boot_test.html')
print(p.js("""(()=>{const S=CiscoSim,X=NetExos,o=[];const run=(N,i,l)=>{N.devs[i].mode='priv';o.push(i+'# '+l+'\\n'+S.execRaw(N,i,l).out)};
let e=X.E.find(e=>e.id==='l-eth'),N=X.start(e,{});run(N,'SW3','show spanning-tree');X.apply(N,e.f({}).sol);run(N,'SW1','show etherchannel summary');run(N,'SW1','show running-config');run(N,'SW3','show spanning-tree');o.push(JSON.stringify(S.bloques(N)));
e=X.E.find(e=>e.id==='l-stp');N=X.start(e,{});run(N,'SW1','show spanning-tree vlan 10');o.push(JSON.stringify(S.bloques(N)));X.apply(N,e.f({}).sol);run(N,'SW3','show spanning-tree');o.push(JSON.stringify(S.bloques(N)));
e=X.E.find(e=>e.id==='l-multi');N=X.start(e,{});X.apply(N,e.f({}).sol);S.execRaw(N,'PC1','curl http://www.lab.fr');S.execRaw(N,'PC2','ping 198.51.100.10');run(N,'R1','show ip nat translations');
return o.join('\\n----\\n')})()"""));p.fin()
