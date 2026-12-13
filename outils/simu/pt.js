/* Simulateur réseau — étape 7 : correction d'un travail Packet Tracer à partir du TEXTE que Packet Tracer affiche
   (show running-config, show cdp neighbors, show mac address-table, show arp, show vlan brief, ipconfig /all).
   Aucun fichier .pkt n'est lu : l'élève copie-colle ce que montrent les terminaux. Le réseau est reconstruit dans le simulateur
   (la configuration est retapée ligne par ligne dans le terminal IOS simulé), puis corrigé (lab guidé, diagnostic, pings). */
(function(G){
const S=G.SIMU;if(!S||!S.IOS)return;
const {ip,Net,ROLES,IOS}=S;const RTR=ROLES.router;

/* noms d'interfaces : « Fas 0/1 », « FastEthernet0/1 », « Gig0/0 », « Ser 0/0/0 » → Fa0/1, Gi0/0, Se0/0/0 */
function ifShort(s){const m=/^(fa|fas|fastethernet|gi|gig|gigabitethernet|se|ser|serial|eth|ethernet)\s*(\d+(?:\/\d+)*(?:\.\d+)?)$/i.exec(String(s).trim());if(!m)return null;
 const t=m[1].toLowerCase();return(t.startsWith('fa')?'Fa':t.startsWith('gi')?'Gi':t.startsWith('se')?'Se':'Fa')+m[2]}
const macN=s=>{const h=String(s).toLowerCase().replace(/[^0-9a-f]/g,'');return h.length===12?h.slice(0,4)+'.'+h.slice(4,8)+'.'+h.slice(8):null};
const IPRE=/\b(\d{1,3}(?:\.\d{1,3}){3})\b/;

/* découpe le texte collé en blocs : {dev, cmd, kind, lines} ; un PC = une ligne avec son nom, puis « C:\>ipconfig /all » */
function split(text){const L=String(text||'').replace(/\r/g,'').split('\n').map(l=>l.replace(/\s*--More--\s*/g,'').replace(/[\b]/g,''));const B=[];let cur=null,lastWord='';
 const kindOf=c=>{c=c.trim().toLowerCase().replace(/\s+/g,' ');
  if(/^(do )?sh(o(w)?)? run(n(i(n(g(-config)?)?)?)?)?/.test(c))return'run';if(/^(do )?sh(o(w)?)? start/.test(c))return'start';
  if(/^(do )?sh(o(w)?)? cdp n/.test(c))return'cdp';if(/^(do )?sh(o(w)?)? mac/.test(c))return'mac';if(/^(do )?sh(o(w)?)? (ip )?arp/.test(c))return'arp';
  if(/^(do )?sh(o(w)?)? vl(an)? br/.test(c)||/^(do )?sh(o(w)?)? vlan$/.test(c))return'vlan';if(/^ipconfig( \/all)?$/.test(c))return'ipc';return'other'};
 for(const raw of L){const l=raw.replace(/\s+$/,'');
  const pc=/^\s*[A-Z]:\\>\s*(.*)$/i.exec(l);
  if(pc){const k=kindOf(pc[1]);cur={dev:lastWord||'PC',host:1,cmd:pc[1],kind:k,lines:[]};B.push(cur);continue}
  const pr=/^([A-Za-z][\w.-]{0,62})(\([\w-]+\))?[#>]\s*(.*)$/.exec(l);
  if(pr&&!/^\s/.test(l)){if(!pr[3]){cur=null;continue}const k=kindOf(pr[3]);cur={dev:pr[1],cmd:pr[3],kind:k,lines:[]};B.push(cur);continue}
  if(cur)cur.lines.push(l);
  const w=l.trim();lastWord=/^[A-Za-z][\w.-]{0,30}$/.test(w)?w:(w?'':lastWord)}
 return B}

/* ---- lecture des sorties ---- */
function pCdp(lines){const R=[],IF='((?:fas|fa|gig|gi|ser|se|eth)\\s?\\d+(?:\\/\\d+)*)';const re=new RegExp('^(\\S+)\\s+'+IF+'\\s+\\d+\\s+.*?\\s'+IF+'\\s*$','i');
 for(const l of lines){const m=re.exec(l.trim());if(m&&!/^device/i.test(m[1]))R.push({peer:m[1].split('.')[0],lp:ifShort(m[2]),pp:ifShort(m[3])})}return R}
function pMac(lines){const R=[];for(const l of lines){const m=/^\s*(\d+)\s+([0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4})\s+(\S+)\s+(\S+)\s*$/i.exec(l);if(m&&!/^cpu$/i.test(m[4]))R.push({vlan:+m[1],mac:macN(m[2]),port:ifShort(m[4])})}return R}
function pArp(lines){const R=[];for(const l of lines){const m=/^\s*Internet\s+(\d+\.\d+\.\d+\.\d+)\s+(\S+)\s+([0-9a-f.]{14})\s+ARPA\s+(\S+)/i.exec(l);if(m)R.push({ip:m[1],own:m[2]==='-',mac:macN(m[3]),port:ifShort(m[4])})}return R}
function pVlan(lines){const R=[];for(const l of lines){const m=/^(\d{1,4})\s+(\S+)\s+(active|act\/unsup|suspended|act\/lshut)/i.exec(l);if(m&&+m[1]>1&&+m[1]<1002)R.push({v:+m[1],n:m[2]})}return R}
function pIpc(lines){const o={};const get=(re)=>{for(let i=0;i<lines.length;i++){const m=re.exec(lines[i]);if(m){let v=(m[1]||'').trim();if(!IPRE.test(v)){for(let j=i+1;j<lines.length&&/^\s+\S+\s*$/.test(lines[j])&&!/:/.test(lines[j].replace(/::/g,''));j++){const x=IPRE.exec(lines[j]);if(x){v=x[1];break}}}return v}}return''};
 const a=IPRE.exec(get(/^\s*(?:IPv4 Address|IP Address|Autoconfiguration IPv4 Address)[ .]*:\s*(.*)$/i)||'');o.ip=a?a[1]:'';
 const m=IPRE.exec(get(/^\s*Subnet Mask[ .]*:\s*(.*)$/i)||'');o.mask=m?m[1]:'';const g=IPRE.exec(get(/^\s*Default Gateway[ .]*:\s*(.*)$/i)||'');o.gw=g?g[1]:'';
 const d=IPRE.exec(get(/^\s*DNS Servers?[ .]*:\s*(.*)$/i)||'');o.dns=d&&d[1]!=='0.0.0.0'?d[1]:'';const mac=get(/^\s*Physical Address[ .]*:\s*(.*)$/i);o.mac=macN(mac);
 const ds=IPRE.exec(get(/^\s*DHCP Servers?[ .]*:\s*(.*)$/i)||'');o.dhcp=!!(ds&&ds[1]!=='0.0.0.0')||lines.some(l=>/DHCP Enabled[ .]*:\s*Yes/i.test(l));
 o.apipa=/^169\.254\./.test(o.ip);return o}

/* running-config → type, cartes / modèle, liste d'interfaces, lignes */
function pRun(lines){const L=lines.filter(l=>!/^(Building configuration|Current configuration|Last configuration|NVRAM config)/i.test(l.trim()));
 const ifs=L.map(l=>/^interface\s+(\S+)/i.exec(l)).filter(Boolean).map(m=>m[1]);const host=(L.map(l=>/^hostname\s+(\S+)/i.exec(l)).find(Boolean)||[])[1];
 const sw=ifs.some(i=>/^vlan\d+$/i.test(i))||L.some(l=>/^\s*switchport\b/i.test(l)),mls=sw&&L.some(l=>/^ip routing\b/i.test(l));
 const type=sw?(mls?'mls':'switch'):'router';const sh=ifs.map(ifShort).filter(Boolean);const cfg={},notes=[];
 if(type==='router'){const fa=sh.filter(p=>/^Fa0\/\d+$/.test(p));if(fa.length)notes.push('Routeur avec des ports FastEthernet (modèle 1841/2811) : ils sont lus comme les ports GigabitEthernet du 2911 (Fa0/0 → Gi0/0).');
  const mods={};for(const p of sh){const m=/^(Se|Gi)0\/(\d)\/\d+$/.exec(p);if(m)mods[m[2]]=m[1]==='Se'?'HWIC-2T':'HWIC-1GE-SFP'}cfg.mods=mods}
 else{const n48=sh.some(p=>/^Fa0\/(2[5-9]|[34]\d)$/.test(p));cfg.model=type==='mls'?(n48?'3560-48PS':'3560-24PS'):(n48?'2960-48TT':'2960-24TT')}
 return{type,host,cfg,lines:L,notes,fa:type==='router'}}

/* noms courts IOS → ports du simulateur (routeur ancien modèle : Fa0/x → Gi0/x) */
const fixP=(D,p)=>D&&D.fa&&p&&/^Fa0\/\d+(\.\d+)?$/.test(p)?p.replace(/^Fa/,'Gi'):p;
const BENIGN=/^(router-id |log-adjacency-changes|version |service |no service |boot-|license |ip cef|no ip cef|ipv6 |no ipv6|logging |no logging|ntp |spanning-tree extend|duplex |speed |no ip address|control-plane|end$|security |multilink |crypto |voice-card|redundancy|line aux|transport |exec-timeout|privilege |history |stopbits|flowcontrol|no cdp |cdp |mdix |ip classless|ip flow|ip http|no ip http|ip ssh|username |no ip domain|ip domain|archive|log config|hidekeys|vtp |mac-address|no shutdown$|shutdown$|login$|clock rate|ip subnet-zero|no ip source-route|no ip bootp|ntp|banner |dot11|scheduler|memory-size|no aaa|aaa |interface Vlan1$|no switchport$)/i;

/* reconstruit un réseau ; map : nom (minuscules) → id voulu ; renvoie {net, devs, notes, bad, miss} */
function build(text,map){const B=split(text),D={},notes=[],bad=[];const key=n=>n.toLowerCase();
 for(const b of B){const k=key(b.dev);const x=D[k]||(D[k]={name:b.dev,host:!!b.host,blocks:{}});(x.blocks[b.kind]=x.blocks[b.kind]||[]).push(...b.lines)}
 /* un appareil IOS renommé : son prompt a changé ; on regroupe sous le hostname de sa config */
 for(const k of Object.keys(D)){const x=D[k];if(x.host||!x.blocks.run)continue;x.R=pRun(x.blocks.run);if(x.R.host&&key(x.R.host)!==k){const y=D[key(x.R.host)];if(!y){D[key(x.R.host)]=x;x.name=x.R.host;delete D[k]}else if(!y.host&&!y.blocks.run){for(const b in y.blocks)(x.blocks[b]=x.blocks[b]||[]).push(...y.blocks[b]);x.name=x.R.host;D[key(x.R.host)]=x;delete D[k]}}}
 const N=new Net(),idOf={};let n=0;const used=new Set(Object.values(map||{}));
 const mkId=x=>{const m=map&&map[key(x.name)];if(m)return m;let id='i'+(++n);while(used.has(id))id='i'+(++n);return id};
 for(const k in D){const x=D[k];
  if(x.host){const c=x.blocks.ipc?pIpc(x.blocks.ipc):null;if(!c){notes.push(`${x.name} : pas de sortie de ipconfig, appareil ignoré.`);continue}
   const type=/srv|serv/i.test(x.name)?'server':'pc';const id=mkId(x);x.id=id;x.c=c;idOf[k]=id;
   N.add(type,{id,name:x.name,cfg:{ip:c.ip,mask:c.mask,gw:c.gw,dns:c.dns,ptdhcp:c.dhcp}});if(c.apipa)notes.push(`${x.name} a une adresse APIPA (${c.ip}) : il n’a pas reçu de réponse DHCP dans Packet Tracer.`);continue}
  if(!x.R){notes.push(`${x.name} : pas de « show running-config », appareil ignoré.`);continue}
  const id=mkId(x);x.id=id;idOf[k]=id;N.add(x.R.type,{id,name:x.R.host||x.name,cfg:x.R.cfg});notes.push(...x.R.notes.map(s=>x.name+' : '+s))}
 /* câbles entre équipements IOS (CDP) ; série : le côté qui a « clock rate » est le DCE */
 const clockOn=(x,p)=>{let inI=false;for(const l of x.R.lines){const m=/^interface\s+(\S+)/i.exec(l);if(m){inI=fixP(x.R,ifShort(m[1]))===p;continue}if(inI&&/^\s+clock rate/i.test(l))return true;if(!/^\s/.test(l))inI=false}return false};
 const linkTry=(a,pa,b,pb)=>{const A=N.devs[a],B_=N.devs[b];if(!A||!B_||!A.ports[pa]||!B_.ports[pb]){notes.push(`Câble ${A?A.name:a} ${pa} ↔ ${B_?B_.name:b} ${pb} : port inconnu, ignoré.`);return}if(A.ports[pa].link||B_.ports[pb].link)return;N.link(a,pa,b,pb,{quiet:1})};
 const cdpSeen=new Set();
 for(const k in D){const x=D[k];if(x.host||!x.id||!x.blocks.cdp)continue;for(const e of pCdp(x.blocks.cdp)){const y=D[key(e.peer)];if(!y||!y.id){notes.push(`${x.name} voit ${e.peer} (CDP), mais je n’ai pas sa configuration.`);continue}
   const lp=fixP(x.R,e.lp),pp=fixP(y.R,e.pp),sig=[x.id+lp,y.id+pp].sort().join('|');if(cdpSeen.has(sig))continue;cdpSeen.add(sig);
   if(lp.startsWith('Se')&&clockOn(y,pp)&&!clockOn(x,lp))linkTry(y.id,pp,x.id,lp);else linkTry(x.id,lp,y.id,pp)}}
 /* postes : leur MAC (ipconfig /all) dans une table MAC de switch ou une table ARP de routeur */
 const miss=[];
 for(const k in D){const h=D[k];if(!h.host||!h.id)continue;if(!h.c.mac){miss.push(h.name);continue}let done=false;
  const cands=[];for(const j in D){const s=D[j];if(s.host||!s.id)continue;const S_=N.devs[s.id];
   if(s.blocks.mac)for(const e of pMac(s.blocks.mac))if(e.mac===h.c.mac&&S_.ports[e.port]&&!S_.ports[e.port].link)cands.push({s,p:e.port});
   if(s.blocks.arp)for(const e of pArp(s.blocks.arp)){const p=fixP(s.R,e.port);if(e.mac===h.c.mac&&p&&!p.includes('.')&&S_.ports[p]&&!S_.ports[p].link)cands.push({s,p})}}
  /* plusieurs switchs voient la MAC : le bon port est celui qui n'est pas un lien vers un autre équipement (déjà câblé) */
  for(const c of cands){if(done)break;linkTry(h.id,'Fa0',c.s.id,c.p);done=!!N.devs[h.id].ports.Fa0.link}
  if(!done)miss.push(h.name)}
 /* VLAN (show vlan brief) puis configuration retapée dans le terminal simulé */
 for(const k in D){const x=D[k];if(x.host||!x.id)continue;const d=N.devs[x.id];
  const c={net:N,d,out:s=>{c.o+=s+'\n'},o:'',ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};IOS.exec(c,'');IOS.exec(c,'enable');if(c.q){c.q('');c.q=null}IOS.exec(c,'configure terminal');
  const lines=[];if(x.blocks.vlan)for(const v of pVlan(x.blocks.vlan))lines.push('vlan '+v.v,' name '+v.n);
  /* une interface sans « shutdown » est allumée : on ajoute « no shutdown » (les ports d'un routeur sont éteints par défaut) */
  let inIf=false,shut=false;const close=()=>{if(inIf&&!shut)lines.push(' no shutdown');inIf=false;shut=false};
  for(let l of x.R.lines){if(!l.trim()||/^!/.test(l.trim())){continue}if(/^end$/i.test(l.trim()))break;
   l=l.replace(/^(\s*)(enable secret|enable password|password|username \S+ (?:password|secret))\s+[57]\s+\S+.*$/i,'$1$2 imported');
   if(x.R.fa)l=l.replace(/FastEthernet0\/(\d)/gi,'GigabitEthernet0/$1');
   if(!/^\s/.test(l)){close();if(/^interface\s/i.test(l))inIf=true}else if(inIf&&/^\s+shutdown\s*$/i.test(l))shut=true;lines.push(l)}
  close();if(lines.some(l=>/ imported$/.test(l)))notes.push(`${x.name} : mots de passe chiffrés (service password-encryption / secret) remplacés par « imported ».`);
  for(const l of lines){const sub=/^\s/.test(l),st=IOS.state(d).mode;if(!sub&&st!=='config'){c.o='';IOS.exec(c,'exit')}
   c.o='';const r=IOS.exec(c,l.trim());if(c.q){c.q('y');c.q=null}
   if(/% Invalid|% Incomplete|% Ambiguous|% Unknown/i.test(c.o)||(r&&r.err&&r.err!=='info'))if(!BENIGN.test(l.trim()))bad.push(`${x.name} : ${l.trim()}`)}
  IOS.exec(c,'end');d.cli=null;d.cfg.start=JSON.parse(JSON.stringify(d.cfg.run))}
 /* sauvegarde : « show startup-config » collé → on la compare ; sinon on considère la config sauvegardée inconnue */
 const net=Net.from(N.toJSON());net.pt={miss,notes,bad};
 for(const k in D){const x=D[k];if(!x.id||x.host)continue;const d=net.devs[x.id];if(!d)continue;d.ptStart=!!x.blocks.start;
  if(x.blocks.start){const same=x.blocks.start.filter(l=>l.trim()&&!/^!|^(Building|Current|Using|NVRAM|Last)/.test(l.trim())).join('\n')===x.R.lines.filter(l=>l.trim()&&!/^!/.test(l.trim())).join('\n');d.ptSaved=same}}
 return{net,D,notes,bad,miss}}

/* correction : lab (ou rien) ; les tâches marquées pt:'manual' ne se vérifient pas depuis le texte */
function correct(text,lab){let map=null;
 if(lab){const T=Net.from(lab.topo()),B=split(text),seen={};const names=[];for(const b of B){const k=b.dev.toLowerCase();if(!seen[k]){seen[k]=1;names.push({n:b.dev,host:!!b.host,b})}}
  /* hostnames dans la config */
  const R={};for(const b of B)if(b.kind==='run'){const r=pRun(b.lines);R[b.dev.toLowerCase()]=r}
  map={};const free=new Set(Object.keys(T.devs));const typ=x=>x.host?(/srv|serv/i.test(x.n)?'server':'pc'):(R[x.n.toLowerCase()]||{}).type;
  const nm=x=>((R[x.n.toLowerCase()]||{}).host||x.n).toLowerCase();
  for(const x of names){const id=[...free].find(i=>T.devs[i].name.toLowerCase()===nm(x));if(id){map[nm(x)]=id;free.delete(id);x.ok=1}}
  for(const x of names){if(x.ok)continue;const t=typ(x);if(!t)continue;const L=[...free].filter(i=>T.devs[i].type===t),rest=names.filter(y=>!y.ok&&typ(y)===t);if(L.length===1&&rest.length===1){map[nm(x)]=L[0];free.delete(L[0]);x.ok=1}}
  map.__free=[...free].map(i=>T.devs[i].name)}
 const free=map?map.__free:[];if(map)delete map.__free;
 const r=build(text,map);const net=r.net;
 /* positions sur la carte : celles du lab si l'appareil y est, sinon une grille (routeurs, switchs, postes) */
 const T0=lab?Net.from(lab.topo()):null,col={router:0,mls:1,switch:1,pc:2,laptop:2,server:2},cnt=[0,0,0];
 for(const d of Object.values(net.devs)){const t=T0&&T0.devs[d.id];if(t){d.x=t.x;d.y=t.y;continue}const k=col[d.type]||0;d.x=120+cnt[k]++*180;d.y=60+k*170}
 net.run(120000);net.ptMode=true;
 let tasks=null;if(lab)tasks=lab.tasks.map((t,i)=>{if(t.pt==='manual')return{t:t.t,st:'?',why:t.ptw||'À vérifier toi-même dans Packet Tracer (pas visible dans le texte collé).'};if(t.info)return{t:t.t,st:'i'};let ok=false;try{ok=!!t.ok(net)}catch(e){}if(!ok&&t.ptw)return{t:t.t,st:'?',why:t.ptw};return{t:t.t,st:ok?'ok':'ko',h:t.h1,s:t.h2}});
 return{net,tasks,notes:r.notes,bad:r.bad,miss:r.miss,free,count:Object.keys(net.devs).length,links:net.links.length}}
S.PT={split,pCdp,pMac,pArp,pVlan,pIpc,pRun,build,correct,ifShort,macN};
})(typeof window!=='undefined'?window:globalThis);
