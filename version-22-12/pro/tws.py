# les 14 missions Windows Server, jouées par l'interface
from base import *
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+'boot_test.html')
print(p.js(r"""(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),R=[],q=s=>document.querySelector(s),tab=k=>q('#wsTabs [data-v="'+k+'"]').click();
const vis=e=>e&&!e.hidden&&e.offsetParent,ent=e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
for(const m of WsMis.L.filter(m=>m.T.length)){go('winsrv');q('#wsList .sc[data-id="'+m.id+'"]').click();
 for(let i=0;i<m.T.length;i++){const t=m.T[i],li=q('#wsTasks li[data-i="'+i+'"]');if(li.classList.contains('ok'))continue;
  if(t.q){if(t.c)li.querySelector('.ws-ch[data-c="'+t.a+'"]').click();else{li.querySelector('input').value=t.a[0];li.querySelector('form button').click()}}
  else if(t.log){tab('cli');await w(5);const f=()=>q('#wsCli form');const [u,a,b]=t.log;const F=f();if(F.u)F.u.value=u;F.p.value=a;F.querySelector('button.primary,button').click();await w(5);const G=f();if(G&&G.a&&b){G.a.value=b;G.b.value=b;G.querySelector('button.primary').click()}await w(5)}
  else if(t.p){tab('ps');const I=q('#wsIn');I.value=t.p;ent(I);await w(25);for(const v of t.in||[]){const X=q('#wsSec');if(vis(X)){X.value=v;ent(X);await w(25)}else{I.value=v;ent(I);await w(25)}}for(let k=0;k<20&&!li.classList.contains('ok');k++)await w(15)}
  if(!li.classList.contains('ok')&&!q('#wsTasks li[data-i="'+i+'"]').classList.contains('ok'))R.push(m.id+' '+(i+1)+' non validée')}
 R.push(m.id+' '+q('#wsProg').textContent+(q('#wsFin .ws-fin')?' ✓':' ✗')+(WinSrv.done(m.id)?'':' PAS ENREGISTRÉE'));q('#wsBack').click()}
R.push(q('#wsCount').textContent);return R.join('\n')})()"""))
print('erreurs',p.errs());p.shot('t_ws.png');p.fin()
