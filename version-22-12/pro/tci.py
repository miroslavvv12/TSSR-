# labs Cisco et Linux joués par l'interface avec les solutions écrites dans l'appli
from base import *
import sys
which=sys.argv[1]
p=Page(iso=True);p.size(1440,900);p.go('file:///'+W+(sys.argv[4] if len(sys.argv)>4 else 'boot_test.html'))
if which=='linux':
    print(p.js(r"""(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),R=[];go('linux');
const run=c=>{const i=q('#lxIn');i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))};
for(const l of LinuxLabs.LABS.filter(l=>l.tasks.length)){q('#lxLabs .sc[data-v="'+l.id+'"]').click();
 l.tasks.forEach((t,i)=>{for(let c of t[1].split('\n')){c=c.trim();if(!c||/^[(→]/.test(c))continue;c=c.replace(/\s{2,}\(.*$/,'').replace(/^(Solution|Puis|Tape)\s*:\s*/,'').replace(/^puis /,'');run(c);for(let k=0;k<4&&/mot de passe|password|\[O\/n\]|\(y\/n\)/i.test(q('#lxPs').textContent);k++){const mp=(t[1].match(/mot de passe : (\w+)/)||[])[1];run(mp||'tssr')}}});
 const n=[...document.querySelectorAll('#lxTasks li')].filter(x=>x.classList.contains('ok')).length;R.push(l.id+' '+n+'/'+l.tasks.length+' '+!!((JSON.parse(localStorage['tssr-linux']).labs[l.id]||{}).done)+(n<l.tasks.length?' manque '+[...document.querySelectorAll('#lxTasks li')].map((x,i)=>x.classList.contains('ok')?'':(i+1)+':'+l.tasks[i][1].replace(/\n/g,'⏎').slice(0,90)).filter(Boolean).join(' ; '):''));q('#lxBack').click()}
R.push(q('#lxCount').textContent);return R.join('\n')})()"""))
else:
    print(p.js(r"""(async()=>{const q=s=>document.querySelector(s),R=[];go('cisco');let tot=0,ok=0,nb=0;const T0=performance.now();
const run=c=>{nb++;const i=q('#ciIn');i.value=c;i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))},dev=d=>{const b=[...document.querySelectorAll('#ciDevs button')].find(b=>b.textContent.trim().split(/\s/)[0].startsWith(d));b&&b.getAttribute('aria-selected')!=='true'&&b.click()},ps=()=>q('#ciPs').textContent.trim();
const L=CiscoLabs.LABS.filter(l=>l.tasks.length);
for(const l of L.slice(__A,__B)){q('#ciLabs .sc[data-v="'+l.id+'"]').click();const li=i=>document.querySelectorAll('#ciTasks li')[i].classList.contains('ok'),ctx={};
 const sec=(l.tasks.map(t=>t[1]).join('\n').match(/enable secret (\S+)/)||[])[1]||'';
 const priv=d=>{if(/^(PC|SRV)/.test(d))return;for(let k=0;k<3&&/assword|\?|\]/.test(ps());k++)run('');if(/\(config/.test(ps()))run('end');if(/>$/.test(ps())){run('enable');if(/assword/.test(ps()))run(sec)}};
 const cmd=(d,c)=>{run(c);if(/^(interface|int|router|line|vlan|ip dhcp pool|ip access-list|ipv6 router)\b/.test(c)&&!/^vlan \d+ name/.test(c))ctx[d]=c;if(/^(copy|write|reload|erase)/.test(c)&&/\?|\[/.test(ps()))run('');for(let k=0;k<3&&/assword/.test(ps());k++)run(sec)};
 for(let i=0;i<l.tasks.length;i++){if(li(i))continue;const t=l.tasks[i],sol=t[1];let cur=null;const lignes=[];
  for(let c of sol.split('\n')){c=c.trim();if(!c||/^[(→•]/.test(c))continue;const d=c.match(/^(?:Solution : )?(?:Puis,? ?)?(?:Clique sur|Depuis|Sur|sur)\s+((?:R|SW|PC|SRV|FAI|DSW|ASW)\w*)(?:\s*(?:,|et)\s*(?:sur )?((?:R|SW|PC|SRV)\w*))?[^:]*:\s*(.*)$/);if(d){cur=[d[1],d[2]].filter(Boolean);c=d[3];if(!c)continue}
   c=c.replace(/^(Solution|Puis|Tape|Commande)\s*:\s*/,'').replace(/\s{2,}\(.*$/,'').replace(/\s+\([^)]*\)\s*$/,'').replace(/,? puis .*$/,'').trim();
   for(const u of c.split(/\s{2,}\/\s{2,}/)){const h=u.match(/^hostname (\S+)$/);if(u)lignes.push([h&&/\//.test(c)?[h[1]]:cur,u])}}
  const cite=[...new Set((t[0]+' '+sol).match(/\b(?:R|SW|PC|SRV|FAI)\d*\b/g)||[])].filter(d=>l.devs.includes(d)),fixe=lignes.some(x=>x[0]);
  const D=[...new Set([...cite.filter(d=>!/^PC/.test(d)),...cite,...l.devs])];
  if(fixe){for(const essai of [0,1]){if(li(i))break;let av=null;for(const [w,c] of lignes)for(const d of (w||[cite[0]||l.devs[0]])){dev(d);if(av!==d&&!/^(PC|SRV)/.test(d)){priv(d);if(essai||!/^(show|ping|copy|enable|conf|write|clear|trace|telnet)/.test(c)){run('configure terminal');if(ctx[d]&&!/^(interface|int|router|line|vlan|ip |hostname|no ip|spanning)/.test(c))run(ctx[d])}}av=d;cmd(d,c)}}}
  for(const essai of [0,1,2]){for(const d of D){if(li(i))break;const pc=/^(PC|SRV)/.test(d);dev(d);if(pc&&essai)continue;
    if(essai===1){priv(d);if(!/^(show|ping|copy|enable|conf|write|clear|trace)/.test(lignes[0]?lignes[0][1]:''))run('configure terminal')}
    if(essai===2){priv(d);run('configure terminal');if(ctx[d])run(ctx[d])}
    for(const [w,c] of lignes)if(!w||w.includes(d))cmd(d,c)}}}
 const n=l.tasks.filter((_,i)=>li(i)).length;tot+=l.tasks.length;ok+=n;const D=!!((JSON.parse(localStorage['tssr-cisco']).labs[l.id]||{}).done);
 R.push(l.id+' '+n+'/'+l.tasks.length+(D?' ✓':'')+(D&&q('#ciDone').hidden?' SANS MESSAGE':'')+(n<l.tasks.length?' | '+l.tasks.map((t,i)=>li(i)?'':(i+1)+' '+t[1].replace(/\n/g,'⏎').slice(0,110)).filter(Boolean).join(' ; '):''));q('#ciBack').click();if(performance.now()-T0>70000){R.push('ARRÊT après '+l.id);break}}
R.push(ok+' tâches sur '+tot+' · '+q('#ciCount').textContent+' · '+nb+' commandes');return R.join('\n')})()""".replace('__A',sys.argv[2]).replace('__B',sys.argv[3])))
print('erreurs',p.errs()[:4]);p.fin()
