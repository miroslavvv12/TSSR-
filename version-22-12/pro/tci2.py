# labs Cisco joués par l'interface, en suivant à la lettre la solution écrite de chaque tâche (une seule passe)
from base import *
import sys
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+(sys.argv[3] if len(sys.argv)>3 else 'boot_test.html'))
print(p.js(r"""(async()=>{const q=s=>document.querySelector(s),R=[];window.go?go('cisco'):__T("nav('cisco')");let tot=0,ok=0,nb=0;const T0=performance.now();
const run=c=>{nb++;const i=q('#ciIn');i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))},ps=()=>q('#ciPs').textContent.trim();
const EX=/^(show|ping|copy|write|clear|trace|telnet|ssh|reload|erase|debug|delete)/,GL=/^(hostname|interface|int|router|line|vlan \d+$|ip (route|dhcp|domain|nat inside source|nat pool|ssh|access-list|default-gateway|routing)|access-list|username|enable (secret|password)|service|banner|crypto|spanning-tree (mode|vlan|portfast default)|no (router|ip (domain|route|routing|dhcp)|access-list)|conf|enable$|end$|exit$|do )/;
for(const l of CiscoLabs.LABS.filter(l=>l.tasks.length).slice(__A,__B)){q('#ciLabs .sc[data-v="'+l.id+'"]').click();const li=i=>document.querySelectorAll('#ciTasks li')[i].classList.contains('ok'),ctx={},V=l.devs.map(d=>d.replace(/[-]/g,'\\-')).sort((a,b)=>b.length-a.length).join('|');let act=l.devs[0];
 const btn=d=>[...document.querySelectorAll('#ciDevs button')][l.devs.indexOf(d)],pc=d=>/^(PC|SRV|NET)/.test(d),trouve=s=>[...new Set([...s.matchAll(new RegExp('(?:^|[^\\w-])('+V+')(?![\\w-])','g'))].map(m=>m[1]))];
 const sec=(l.tasks.map(t=>t[1]).join('\n').match(/enable secret (\S+)/)||[])[1]||'';
 const exec=(d,c,mdp)=>{if(act!==d){btn(d).click();act=d}
   const pw=()=>{for(let k=0;k<4&&/assword|login:|Username/i.test(ps());k++)run(mdp||sec)};
   if(!pc(d)&&!/^\d+$/.test(c)){if(/^(conf|enable$)/.test(c)&&/\(config/.test(ps()))return;
     if(EX.test(c)){if(/\(config/.test(ps()))run('end')}else if(!/\(config/.test(ps())&&!/^(enable$|end$|exit$|do )/.test(c)){if(/>$/.test(ps())){run('enable');pw()}if(!/^conf/.test(c))run('configure terminal')}
     if(EX.test(c)&&/>$/.test(ps())){run('enable');pw()}
     if(!GL.test(c)&&!EX.test(c)&&/\(config\)#/.test(ps())&&ctx[d])run(ctx[d])}
   run(c);if(/^(interface|int|router|line|vlan \d+$|ip dhcp pool|ip access-list)\b/.test(c)&&!/^router-id/.test(c))ctx[d]=c;pw();if(/^(copy|write|reload|erase)/.test(c)&&/\?|\[/.test(ps()))run('')};
 for(let i=0;i<l.tasks.length;i++){if(li(i))continue;const t=l.tasks[i],mdp=(t[1].match(/mot de passe : (\S+)/)||[])[1];const def=trouve(t[0]),tous=l.devs.filter(d=>!pc(d)&&d!=='FAI');let cur=null;
  for(let c of t[1].split('\n\n')[0].split('\n')){c=c.trim().replace(/^Solution(?: \(sur [\w-]+\))? : /,'').replace(/^\d\) /,'').replace(/^(Puis|puis),? /,'').trim();if(!c||/^[(→•]/.test(c))continue;
   let m=c.match(new RegExp('^(?:Étapes, )?(?:Clique sur|Depuis|[Ss]ur)\\s+((?:(?:'+V+')(?:,| et sur| et| puis sur)? ?)+)[^:]*:\\s*(.*)$'))||(/^Sur chaque routeur : /i.test(c)?[0,tous.filter(d=>/^R/.test(d)).join(' '),c.replace(/^[^:]*: /,'')]:null);
   if(m){cur=trouve(m[1]);c=m[2]}if(!c)continue;const com=(c.match(/\(([^)]*)\)/)||[])[1]||'';
   c=c.replace(/\s{2,}[←(→].*$/,'').replace(/\s+[→←].*$/,'').replace(/\s+\([^)]*\)\s*$/,'').replace(/, partie .*$/,'').trim();
   if(/^[A-ZÀ-Ý]/.test(c)||/^mot de passe/.test(c)||/ (= |: |est |avec )/.test(c))continue;
   for(let u of c.split(/\s+puis\s+|\s{2,}\/\s{2,}|\s+et (?=curl|ping|show)/)){let D=cur;const h=u.match(/^hostname (\S+)$/),s2=u.match(new RegExp('^(.*?) sur ((?:'+V+'))$'));if(s2){u=s2[1];D=[s2[2]]}
    if(!D&&h&&l.devs.includes(h[1]))D=[h[1]];if(!D){const k=/sur les (deux|trois|quatre)|sur chaque/.test(com)?tous.filter(d=>def.length&&!/chaque/.test(com)?1:1):trouve(com);if(k.length)D=k}
    if(!D){const ppc=/^(ipconfig|arp|tracert|curl|nslookup|netsh|ssh|browser)/.test(u);D=ppc?[def.find(pc)||(pc(act)?act:l.devs.find(pc))]:/^ping/.test(u)?[def[0]&&(pc(def[0])||!pc(act))?def[0]:act]:def.filter(d=>!pc(d)).length?(/les deux|chaque|sur tous/.test(t[0])||/^(Sur|Passe|Mets|Crée|Sauvegarde)/.test(t[0])&&/ et (sur )?(R|S)/.test(t[0].slice(0,60))?def.filter(d=>!pc(d)):[def.find(d=>!pc(d))]):[pc(act)?l.devs.find(d=>!pc(d)):act]}
    for(const d of D)exec(d,u,mdp)}}
  if(!li(i)&&/les deux|chaque|tous/.test(t[0]))for(const d of tous)for(const c of t[1].split('\n\n')[0].split('\n')){const u=c.replace(/\s{2,}[←(→].*$/,'').trim();if(u&&!/^[(A-ZÀ-Ý•→]/.test(u)&&!li(i))exec(d,u,mdp)}}
 const n=l.tasks.filter((_,i)=>li(i)).length;tot+=l.tasks.length;ok+=n;const D=!!((JSON.parse(localStorage['tssr-cisco']).labs[l.id]||{}).done);
 R.push(l.id+' '+n+'/'+l.tasks.length+(D?' ✓':'')+(D&&q('#ciDone').hidden?' SANS MESSAGE':'')+(n<l.tasks.length?' | '+l.tasks.map((t,i)=>li(i)?'':(i+1)+' '+t[1].replace(/\n/g,'⏎').slice(0,150)).filter(Boolean).join(' ; '):''));q('#ciBack').click();if(performance.now()-T0>60000){R.push('ARRÊT après '+l.id);break}}
R.push(ok+' tâches sur '+tot+' · '+q('#ciCount').textContent+' · '+nb+' commandes');return R.join('\n')})()""".replace('__A',sys.argv[1]).replace('__B',sys.argv[2])))
print('erreurs',p.errs()[:4]);p.fin()
