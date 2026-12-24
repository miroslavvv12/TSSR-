/* =========================================================
   4 bis. RÉSEAU : pannes à trouver sur un schéma, trajet d'un paquet
   Le petit réseau est vraiment simulé : ping et validation sont calculés à partir des réglages affichés.
   ========================================================= */
const RZ=(()=>{
const dm=p=>ipStr(maskN(p)), NOM='srv.tssr.local';
let mode=S.pref.rzMode||'panne', lvl=S.pref.rzLvl||'1', P=null, T=null, lastF='';
const uniq=(n,f)=>{const s=new Set();while(s.size<n)s.add(f());return[...s]};
const same=(a,b,p)=>((a&maskN(p))>>>0)===((b&maskN(p))>>>0);

/* ---- simulation ---- */
const hostAt=(N,l,v,ip)=>N.hosts.filter(h=>h.lan===l&&h.vlan===v&&h.ip===ip);
const rPort=(N,l,v)=>N.r.find(i=>i.lan===l&&i.up&&N.lans[l].vlan===v);
function find(N,l,v,ip){const H=hostAt(N,l,v,ip),r=rPort(N,l,v);if(r&&r.ip===ip)return H.length?'dup':r;return H.length>1?'dup':H[0]||null}
function path(N,s,dip){
  if(find(N,s.lan,s.vlan,s.ip)==='dup')return'dup';
  if(same(s.ip,dip,s.p))return find(N,s.lan,s.vlan,dip)||'arp';
  if(s.gw==null||!same(s.ip,s.gw,s.p))return'gwnet';
  const g=find(N,s.lan,s.vlan,s.gw);if(!g)return'gwarp';if(!g.rt)return'gwnot';
  const me=N.r.find(i=>i.up&&i.ip===dip);if(me)return me;
  const o=N.r.find(i=>i.up&&same(i.ip,dip,i.p));if(!o)return'noroute';
  return find(N,o.lan,N.lans[o.lan].vlan,dip)||'rarp';
}
function ping(N,s,dip){
  const t=path(N,s,dip);if(typeof t==='string')return{ok:false,why:t};
  if(t===s)return{ok:true};
  if(t.rt){const o=N.r.find(i=>i.up&&same(i.ip,s.ip,i.p));return o&&find(N,o.lan,N.lans[o.lan].vlan,s.ip)===s?{ok:true,ttl:255}:{ok:false,why:'retour'}}
  return path(N,t,s.ip)===s?{ok:true,ttl:same(s.ip,dip,s.p)?128:127}:{ok:false,why:'retour'};
}
const srvOf=N=>N.hosts.find(h=>h.id==='SRV');
function pingNom(N,s){const v=srvOf(N);if(s.dns!==v.ip||!ping(N,s,s.dns).ok)return{ok:false,why:'nom'};return ping(N,s,v.ip)}
function problems(N){
  const out=[];
  for(const h of N.hosts){const L=N.lans[h.lan];
    if(!same(h.ip,L.net,L.p)||h.ip===L.net||h.ip===L.net+2**(32-L.p)-1)out.push(`l'adresse de ${h.id} n'est pas une adresse utilisable de son LAN`);
    else if(h.p!==L.p)out.push(`le masque de ${h.id} n'est pas celui du LAN`)}
  if(out.length)return out;
  for(const a of N.hosts){for(const b of N.hosts)if(a!==b&&!ping(N,a,b.ip).ok)out.push(`${a.id} ne joint pas ${b.id}`);
    if(a.id!=='SRV'&&!pingNom(N,a).ok)out.push(`${a.id} n'ouvre pas ${NOM}`)}
  for(const i of N.r)if(i.p!==N.lans[i.lan].p)out.push(`le masque de ${i.id} n'est pas celui du LAN`);
  return out;
}

/* ---- création d'un réseau sain, puis d'une seule erreur ---- */
function sain(lv){
  const p=lv==='1'?24:lv==='2'?rnd(25,27):rnd(26,28), sz=2**(32-p), x=rnd(1,200), nb=256/sz;
  let a,b;if(p===24){a=parseIP(`192.168.${x}.0`);b=parseIP(`192.168.${x+10}.0`)}
  else{const [i,j]=uniq(2,()=>rnd(0,nb-1));a=parseIP(`192.168.${x}.${i*sz}`);b=parseIP(`192.168.${x}.${j*sz}`)}
  const lans=[{n:'LAN A',net:a,p,vlan:10},{n:'LAN B',net:b,p,vlan:20}], gw=[a+sz-2,b+sz-2];
  const A=uniq(2,()=>a+rnd(1,sz/2-2)), B=uniq(2,()=>b+rnd(1,sz-3));
  const h=(id,lan,ip)=>({id,lan,ip,p,gw:gw[lan],dns:B[0],vlan:lans[lan].vlan});
  return{lv,lans,hosts:[h('PC1',0,A[0]),h('PC2',0,A[1]),h('SRV',1,B[0]),h('PC3',1,B[1])],
    r:[{id:'R1 G0/0',rt:1,lan:0,ip:gw[0],p,up:true},{id:'R1 G0/1',rt:1,lan:1,ip:gw[1],p,up:true}]};
}
function libre(N,l){const L=N.lans[l],sz=2**(32-L.p);let v;do v=L.net+rnd(1,sz-2);while(N.hosts.some(h=>h.ip===v)||N.r.some(i=>i.ip===v));return v}
const PANNES={
 gw:{l:'1',t:'Passerelle inexistante',f(N,h){h.gw=libre(N,h.lan);return{c:`La passerelle de ${h.id} (${ipStr(h.gw)}) n'existe pas : personne ne porte cette adresse.`,r:`Passerelle de ${h.id} : ${ipStr(N.r[h.lan].ip)}, l'adresse de R1 dans ce LAN.`,m:`${h.id} joint son voisin du même LAN, mais rien au-delà : c'est typique d'un problème de passerelle. On compare la passerelle du poste avec l'adresse de R1.`}}},
 ip:{l:'12',t:'Adresse dans le mauvais réseau',f(N,h){const L=N.lans[h.lan],sz=2**(32-L.p),d=h.ip-L.net,ok=N.ref.ip;let n;
   if(L.p===24)n=L.net+256*rnd(1,8);else{const base=(L.net&0xFFFFFF00)>>>0,F=[...Array(256/sz).keys()].map(i=>base+i*sz).filter(v=>N.lans.every(q=>q.net!==v));n=F.length?pick(F):L.net+256}
   h.ip=n+d;return{c:`${h.id} a l'adresse ${ipStr(h.ip)}, qui est dans le réseau ${ipStr(n)}/${L.p}, alors que son LAN est ${ipStr(L.net)}/${L.p}.`,r:`Adresse de ${h.id} : n'importe quelle adresse libre du LAN, par exemple ${ipStr(ok)}.`,m:`${h.id} ne joint même pas son voisin. On applique le masque à son adresse IP : le réseau trouvé n'est pas celui du LAN.`}}},
 mask:{l:'123',t:'Mauvais masque',f(N,h){const L=N.lans[h.lan];h.p=L.p+1;return{c:`${h.id} a le masque ${dm(h.p)} (/${h.p}) au lieu de ${dm(L.p)} (/${L.p}). Il croit que son réseau s'arrête à ${ipStr(((h.ip&maskN(h.p))>>>0)+2**(32-h.p)-1)} : sa passerelle ${ipStr(h.gw)} est en dehors.`,r:`Masque de ${h.id} : ${dm(L.p)}.`,m:`On compare le masque de ${h.id} avec celui de son voisin et de R1 : dans un même LAN, il doit être identique partout.`}}},
 dns:{l:'12',t:'Mauvais serveur DNS',f(N,h){h.dns=libre(N,1);return{c:`${h.id} utilise le DNS ${ipStr(h.dns)}, où il n'y a aucun serveur.`,r:`DNS de ${h.id} : ${ipStr(srvOf(N).ip)}, l'adresse de SRV.`,m:`Le ping vers l'adresse IP de SRV marche, mais pas le ping vers son nom : le réseau est bon, c'est la résolution de noms (DNS) qui échoue.`}}},
 gwlan:{l:'2',t:'Passerelle de l\'autre LAN',f(N,h){h.gw=N.r[1-h.lan].ip;return{c:`La passerelle de ${h.id} est ${ipStr(h.gw)} : c'est bien R1, mais son adresse dans l'autre LAN. ${h.id} ne peut pas la joindre directement.`,r:`Passerelle de ${h.id} : ${ipStr(N.r[h.lan].ip)}.`,m:`La passerelle doit toujours être dans le même réseau que le poste. On applique le masque à la passerelle : le réseau trouvé est celui de l'autre LAN.`}}},
 dup:{l:'23',t:'Adresse IP en double',f(N,h){const o=N.hosts.find(x=>x.lan===h.lan&&x!==h);h.ip=o.ip;return{c:`${h.id} et ${o.id} ont la même adresse, ${ipStr(h.ip)}. Dans un réseau, chaque adresse IP doit être unique.`,r:`Donne à l'un des deux une autre adresse libre du LAN, par exemple ${ipStr(N.ref.ip)} à ${h.id}.`,m:`Deux postes du même LAN sont en panne en même temps : on compare leurs adresses.`}}},
 down:{l:'23',t:'Interface du routeur éteinte',f(N){const i=N.r[rnd(0,1)];i.up=false;return{c:`L'interface ${i.id} est désactivée (shutdown) : le ${N.lans[i.lan].n} n'a plus de passerelle.`,r:`${i.id} : activée. Sur un routeur Cisco : interface ${i.id.slice(3)} puis no shutdown.`,m:`Chaque LAN fonctionne tout seul, mais plus rien ne passe de l'un à l'autre : on regarde ce qu'ils ont en commun, le routeur.`}}},
 srvgw:{l:'3',t:'Passerelle du serveur (trajet retour)',f(N){const s=srvOf(N);s.gw=libre(N,1);return{c:`Les PC du LAN A sont bien réglés : c'est SRV qui a une mauvaise passerelle (${ipStr(s.gw)}). Il reçoit les demandes, mais ne sait pas renvoyer ses réponses.`,r:`Passerelle de SRV : ${ipStr(N.r[1].ip)}.`,m:`PC3, dans le même LAN que SRV, le joint. Le LAN A non, mais il joint PC3 : le routeur est bon. Un ping, c'est un aller ET un retour : on vérifie aussi la destination.`}}},
 rip:{l:'3',t:'Mauvaise adresse sur le routeur',f(N){const i=N.r[rnd(0,1)],v=i.ip;i.ip=libre(N,i.lan);return{c:`${i.id} a l'adresse ${ipStr(i.ip)}, alors que tous les postes du ${N.lans[i.lan].n} ont ${ipStr(v)} comme passerelle.`,r:`${i.id} : ${ipStr(v)}.`,m:`Tous les postes du ${N.lans[i.lan].n} sont touchés et ont la même passerelle : l'erreur est donc plutôt sur le routeur.`}}},
 vlan:{l:'3',t:'Mauvais VLAN sur le port du switch',f(N,h){const v=N.lans[h.lan].vlan;h.vlan=N.lans[1-h.lan].vlan;return{c:`Le port du switch où est branché ${h.id} est dans le VLAN ${h.vlan} au lieu du VLAN ${v}. Il est isolé de son LAN, même avec une adresse IP juste.`,r:`Port de ${h.id} : VLAN ${v}. Sur un switch Cisco : switchport access vlan ${v}.`,m:`L'adresse, le masque et la passerelle de ${h.id} sont justes, et pourtant il ne joint même pas son voisin : on descend à la couche 2 et on regarde le VLAN.`}}}
};
function genPanne(lv,force){
  for(;;){const N=sain(lv),K=Object.keys(PANNES).filter(k=>PANNES[k].l.includes(lv)&&k!==lastF),k=force||pick(K);
    const h=N.hosts[rnd(0,1)];N.ref={ip:h.ip};const F=PANNES[k].f(N,h);
    if(problems(N).length){lastF=k;return{N,k,F,tries:0,done:false,init:snap(N)}}}
}
const snap=N=>[...N.hosts.flatMap(h=>[h.ip,h.p,h.gw,h.dns,h.vlan]),...N.r.flatMap(i=>[i.ip,i.p,i.up])];

/* ---- schéma ---- */
const box=(x,y,w,t,s,ic)=>`<g><rect x="${x-w/2}" y="${y-24}" width="${w}" height="48" rx="8" class="rzb"/><use href="#i-${ic}" x="${x-w/2+9}" y="${y-19}" width="19" height="19" class="rzi"/><text x="${x+10}" y="${y-3}" class="rzt">${t}</text><text x="${x}" y="${y+14}" class="rzs">${s}</text></g>`;
const line=(a,b,c,d)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="rzl"/>`;
const zone=(x,w,t)=>`<rect x="${x}" y="8" width="${w}" height="204" rx="12" class="rzz"/><text x="${x+w/2}" y="28" class="rzn">${t}</text>`;
const svg=(w,l,h)=>`<div class="rzsvg"><svg viewBox="0 0 ${w} 220" style="max-width:${Math.round(w*1.12)}px" role="img" aria-label="${l}">${h}</svg></div>`;
function schemaP(N){const L=N.lans.map(l=>`${l.n} · ${ipStr(l.net)}/${l.p}`+(N.lv==='3'?` · VLAN ${l.vlan}`:''));
  return svg(860,'Schéma : PC1 et PC2 dans le LAN A, SRV et PC3 dans le LAN B, reliés par le routeur R1',
   zone(8,350,L[0])+zone(502,350,L[1])+line(75,70,240,120)+line(75,170,240,120)+line(240,120,430,120)+line(430,120,620,120)+line(620,120,785,70)+line(620,120,785,170)
   +box(75,70,110,'PC1','poste','pc')+box(75,170,110,'PC2','poste','pc')+box(240,120,110,'SW1','switch','switch')+box(430,120,120,'R1','routeur','router')+box(620,120,110,'SW2','switch','switch')+box(785,70,110,'SRV','web + DNS','server')+box(785,170,110,'PC3','poste','pc'))}

/* ---- pannes : affichage ---- */
const fld=(k,l,v,o)=>`<label>${l}${o?`<select data-f="${k}">${o.map(([x,t])=>`<option value="${x}"${String(x)===String(v)?' selected':''}>${t}</option>`).join('')}</select>`:`<input type="text" data-f="${k}" value="${v}" inputmode="decimal" autocomplete="off" spellcheck="false">`}</label>`;
function pNew(){P=genPanne(lvl);pRender()}
function pRender(){
  const N=P.N,B=$('#rzBody'),V=N.lans.map(l=>[l.vlan,'VLAN '+l.vlan]);
  const etat=N.hosts.filter(h=>h.id!=='SRV').map(h=>{const v=ping(N,h,N.hosts.find(x=>x.id===(h.id==='PC1'?'PC2':'PC1')).ip).ok,s=pingNom(N,h).ok;
    return `<li><b>${h.id}</b> : ${s?'✓ ouvre':'✗ n\'ouvre pas'} le site ${NOM}, ${v?'✓ joint':'✗ ne joint pas'} ${h.id==='PC1'?'PC2':'PC1'}</li>`}).join('');
  B.innerHTML=`<div class="card"><span class="eyebrow">Une seule erreur à trouver</span>
    <div class="q">Quelque chose ne communique plus. Trouve le réglage faux et corrige-le.</div><ul class="ctx">${etat}</ul>${schemaP(N)}
    <p class="empty" style="margin:0">Tout doit pouvoir communiquer, et chaque PC doit ouvrir ${NOM}. SRV est aussi le serveur DNS.</p></div>
   <div class="card"><h3 aria-level="2">1. Teste</h3>
    <div class="rzfr"><span>Depuis</span><select id="rzSrc" aria-label="Machine d'où part le test">${N.hosts.map(h=>`<option>${h.id}</option>`).join('')}</select><div class="chips" id="rzT"></div></div>
    <pre class="out rzlog" id="rzLog" aria-live="polite">Choisis une machine, puis un test.</pre></div>
   <div class="card" id="rzCard"><h3 aria-level="2">2. Corrige les réglages</h3>
    <div class="rzdev">${N.hosts.map((h,i)=>`<fieldset data-h="${i}"><legend>${h.id}</legend>${fld('ip','Adresse IP',ipStr(h.ip))}${fld('p','Masque',dm(h.p))}${fld('gw','Passerelle',ipStr(h.gw))}${fld('dns','Serveur DNS',ipStr(h.dns))}${N.lv==='3'?fld('vlan','Port du switch',h.vlan,V):''}</fieldset>`).join('')}
     ${N.r.map((r,i)=>`<fieldset data-r="${i}"><legend>${r.id} <small>(vers ${N.lans[r.lan].n})</small></legend>${fld('ip','Adresse IP',ipStr(r.ip))}${fld('p','Masque',dm(r.p))}${fld('up','État',r.up?1:0,[[1,'activée (up)'],[0,'désactivée (shutdown)']])}</fieldset>`).join('')}</div>
    <div class="fb" id="rzFb" hidden></div>
    <div class="actions"><button class="btn primary" id="rzOk">Valider ma correction</button><button class="btn" id="rzGive">Voir la réponse</button><button class="btn next" id="rzNext">Nouvelle panne →</button></div></div>`;
  $$('#rzCard [data-f]').forEach(e=>e.onchange=()=>rzRead(e));
  const src=$('#rzSrc');src.onchange=pTests;pTests();
  $('#rzOk').onclick=pValid;$('#rzGive').onclick=()=>pEnd(false);$('#rzNext').onclick=()=>{pNew();vHaut()};
}
function rzRead(e){
  const fs=e.closest('fieldset'),o=fs.dataset.h!=null?P.N.hosts[+fs.dataset.h]:P.N.r[+fs.dataset.r],k=e.dataset.f;let v;
  if(k==='vlan')v=+e.value;else if(k==='up')v=e.value==='1';else if(k==='p'){v=parsePrefix(e.value);if(v===-1||v>32)v=null}else v=parseIP(e.value);
  const bad=v===null;e.classList.toggle('ko',bad);if(!bad)o[k]=v;return !bad;
}
function pTests(){const N=P.N,s=N.hosts.find(h=>h.id===$('#rzSrc').value);
  const L=[['gw','ping passerelle'],...N.hosts.filter(h=>h!==s).map(h=>[h.id,'ping '+h.id+' (IP)']),...(s.id==='SRV'?[]:[['nom','ping '+NOM]])];
  $('#rzT').innerHTML=L.map(([k,t])=>`<button class="chip" data-k="${k}">${t}</button>`).join('');
  $$('#rzT .chip').forEach(b=>b.onclick=()=>pPing(s,b.dataset.k))}
function pingTxt(N,s,k){
  if(k==='nom'){const R=pingNom(N,s);if(R.why==='nom')return`C:\\> ping ${NOM}\nLa requête Ping n'a pas pu trouver l'hôte ${NOM}. Vérifiez le nom et essayez à nouveau.`;k='SRV';return pingTxt(N,s,k).replace(/ping \S+/,'ping '+NOM)}
  const d=k==='gw'?s.gw:N.hosts.find(h=>h.id===k).ip,R=ping(N,s,d),a=ipStr(d);
  return`C:\\> ping ${a}\n`+(R.ok?`Réponse de ${a} : octets=32 temps<1ms TTL=${R.ttl||128}`:R.why==='arp'?`Réponse de ${ipStr(s.ip)} : Impossible de joindre l'hôte de destination.`:R.why==='noroute'?`Réponse de ${ipStr(s.gw)} : Impossible de joindre l'hôte de destination.`:R.why==='gwnet'?'PING : échec de la transmission. Défaillance générale.':'Délai d\'attente de la demande dépassé.')}
function pPing(s,k){const l=$('#rzLog');if(!P.log){P.log=1;l.textContent=''}l.textContent+=(l.textContent?'\n\n':'')+`[${s.id}] `+pingTxt(P.N,s,k);l.scrollTop=l.scrollHeight}
function pValid(){
  if(P.done)return;const fb=$('#rzFb'),bad=$$('#rzCard input[data-f]').filter(e=>!rzRead(e));
  const say=(t,h)=>{fb.hidden=false;fb.className='fb ko rzmsg';fb.innerHTML=`<span class="verdict ko">${t}</span><div>${h}</div>`};
  if(bad.length)return say('Une valeur n\'est pas lisible.','Écris une adresse IPv4 (exemple : 192.168.1.10) et un masque en décimal ou en /xx.');
  const now=snap(P.N);if(now.every((v,i)=>v===P.init[i]))return say('Tu n\'as encore rien changé.','Fais des tests, puis modifie le réglage qui te paraît faux.');
  const L=problems(P.N);if(!L.length)return pEnd(true);
  P.tries++;say('Pas encore.',`Il reste un problème : ${esc(L[0])}${L.length>1?` (et ${L.length-1} autre${L.length>2?'s':''})`:''}. Si ta modification n'a rien changé, remets la valeur d'avant.`);
}
function pEnd(ok){
  if(P.done)return;P.done=true;const first=ok&&P.tries===0;tally('reseau',first);SERIE('jeux','reseau',first);
  const n=snap(P.N).filter((v,i)=>v!==P.init[i]).length,fb=$('#rzFb');
  $$('#rzCard [data-f]').forEach(e=>e.disabled=true);fb.hidden=false;fb.className='fb '+(ok?'ok':'');
  fb.innerHTML=`<span class="verdict ${ok?'ok':''}">${first?'Panne réparée du premier coup.':ok?`Panne réparée en ${P.tries+1} essais.`:'Voici la réponse.'}</span>
   <div><strong>${PANNES[P.k].t}.</strong> ${P.F.c}</div><div><strong>Correction :</strong> ${P.F.r}</div><div><strong>Comment la trouver :</strong> ${P.F.m}</div>${ok&&n>1?`<div class="empty">Tu as changé ${n} réglages ; un seul était faux au départ. En dépannage, on ne change qu'une chose à la fois.</div>`:''}`;
}

/* ---- trajet d'un paquet ---- */
function genTrajet(lv){
  const p=lv==='1'?24:rnd(24,27),sz=2**(32-p),x=rnd(1,200),A=parseIP(`192.168.${x}.0`),B=parseIP(`192.168.${x+20}.0`);
  const [i1,i2]=uniq(2,()=>rnd(1,sz-3)),ms=uniq(6,()=>rnd(16,255)).map((v,i)=>`02:00:00:00:0${i+1}:${v.toString(16).toUpperCase().padStart(2,'0')}`);
  const loc=lv==='1',two=lv==='3',https=Math.random()<.5;
  const D={PC1:{ip:A+i1,mac:ms[0]},S1:{ip:A+i2,mac:ms[1]},R1a:{ip:A+sz-2,mac:ms[2]},R1b:{ip:two?parseIP('10.0.0.1'):B+sz-2,mac:ms[3]}};
  if(!loc)D.WEB={ip:B+rnd(1,sz-3),mac:ms[4]};if(two){D.R2a={ip:parseIP('10.0.0.2'),mac:ms[5]};D.R2b={ip:B+sz-2,mac:'02:00:00:00:07:'+rnd(16,99)}}
  const N={PC1:'PC1',S1:loc?'FS1':'DNS1',R1a:two||!loc?'R1 G0/0':'R1 G0/0',R1b:'R1 G0/1',WEB:'WEB',R2a:'R2 G0/0',R2b:'R2 G0/1'};
  const I=k=>ipStr(D[k].ip),Q=[],q=(t,o,w)=>Q.push({k:'q',t,o,w}),fr=(t,a,b,s,d,w)=>Q.push({k:'f',t,v:[D[a].mac,D[b].mac,I(s),I(d)],w});
  const dst=loc?'S1':'WEB',net=ipStr((D[dst].ip&maskN(p))>>>0);
  if(!loc){
    Q.push({k:'o',t:`Remets dans l'ordre ce qui se passe quand PC1 ouvre ${https?'https':'http'}://web.tssr.local (caches vides).`,o:['PC1 demande au DNS l\'adresse IP de web.tssr.local','PC1 compare cette IP avec son masque : autre réseau','PC1 cherche l\'adresse MAC de sa passerelle (ARP)','PC1 envoie la trame à R1',two?'R1 consulte sa table de routage et envoie à R2':'R1 consulte sa table de routage et envoie vers WEB',...(two?['R2 envoie la trame à WEB']:[]),'WEB répond à PC1'],w:'Le nom d\'abord, puis la décision « même réseau ou pas », puis l\'adresse MAC, puis l\'envoi.'});
    q('Quel protocole et quel port PC1 utilise-t-il pour demander l\'adresse de web.tssr.local ?',['DNS, port 53 (UDP)','DHCP, port 67 (UDP)','ARP, sans port','HTTP, port 80 (TCP)'],'Une demande DNS classique part en UDP vers le port 53 du serveur DNS.');
  }
  q(`PC1 a l'adresse ${I('PC1')}/${p}. La destination est ${I(dst)}. Est-elle dans le même réseau ?`,loc?['Oui, même réseau : PC1 envoie directement','Non, autre réseau : PC1 passe par sa passerelle']:['Non, autre réseau : PC1 passe par sa passerelle','Oui, même réseau : PC1 envoie directement'],`Réseau de PC1 : ${ipStr(A)}/${p}. Avec le masque de PC1, la destination est dans ${net}/${p} : ${loc?'c\'est le même.':'c\'est un autre réseau.'}`);
  q('PC1 doit remplir l\'adresse MAC de destination. Pour quelle adresse IP fait-il une demande ARP ?',loc?[`${I('S1')} (FS1)`,`${I('R1a')} (R1)`,'255.255.255.255',`${I('PC1')} (PC1)`]:[`${I('R1a')} (R1)`,`${I('WEB')} (WEB)`,`${I('S1')} (DNS1)`,'255.255.255.255'],loc?'Même réseau : PC1 cherche directement l\'adresse MAC de la destination.':'ARP ne traverse pas les routeurs. Pour sortir du réseau, PC1 a besoin de la MAC de sa passerelle, pas de celle de WEB.');
  q('À quelle adresse MAC de destination la demande ARP est-elle envoyée ?',['FF:FF:FF:FF:FF:FF (broadcast)',D[loc?'S1':'R1a'].mac,'00:00:00:00:00:00',D.PC1.mac],'PC1 ne connaît pas encore la MAC cherchée : il demande à tout le monde dans son LAN, donc en broadcast.');
  if(loc){
    fr('Remplis la trame envoyée par PC1 à FS1.','PC1','S1','PC1','S1','Même réseau : la MAC et l\'IP de destination sont toutes les deux celles de FS1.');
    q('Que regarde le switch SW1 pour savoir sur quel port envoyer la trame ?',['L\'adresse MAC de destination','L\'adresse IP de destination','Le numéro de port TCP','Le masque de sous-réseau'],'Un switch travaille en couche 2 : il cherche la MAC de destination dans sa table d\'adresses MAC.');
    q('PC1 ouvre un partage Windows sur FS1. Quel port de destination ?',['TCP 445 (SMB)','UDP 53 (DNS)','TCP 3389 (RDP)','TCP 22 (SSH)'],'Les partages Windows utilisent SMB, port TCP 445.');
    fr('FS1 répond. Remplis la trame de réponse.','S1','PC1','S1','PC1','Pour la réponse, source et destination sont inversées.');
  }else{
    fr('Remplis la trame qui quitte PC1.','PC1','R1a','PC1','WEB','La MAC de destination est celle de R1 (le prochain saut), mais l\'IP de destination est déjà celle de WEB (la destination finale).');
    q('R1 reçoit le paquet. Que regarde-t-il pour savoir où l\'envoyer ?',['L\'adresse IP de destination, dans sa table de routage','L\'adresse MAC source','Le nom web.tssr.local','Le port TCP'],'Un routeur travaille en couche 3 : il cherche dans sa table de routage la route qui correspond à l\'IP de destination.');
    if(two)fr('Remplis la trame entre R1 et R2.','R1b','R2a','PC1','WEB','À chaque routeur, les adresses MAC changent. Les adresses IP restent celles de PC1 et de WEB.');
    fr(`Remplis la trame envoyée par ${two?'R2':'R1'} à WEB.`,two?'R2b':'R1b','WEB','PC1','WEB',`Dernier saut : la MAC source est celle de l'interface de sortie du routeur, la MAC de destination celle de WEB. Les IP n'ont pas changé.`);
    q('Qu\'est-ce qu\'un routeur modifie quand il transmet le paquet (sans NAT) ?',['Les adresses MAC, et le TTL baisse de 1','Les adresses IP source et destination','Seulement l\'IP source','Rien du tout'],'Le routeur refait une trame (nouvelles MAC) et enlève 1 au TTL. Les adresses IP ne changent que s\'il fait du NAT.');
    q('Quel est le port de destination de la connexion vers WEB ?',https?['TCP 443 (HTTPS)','TCP 80 (HTTP)','UDP 53 (DNS)','TCP 22 (SSH)']:['TCP 80 (HTTP)','TCP 443 (HTTPS)','UDP 53 (DNS)','TCP 25 (SMTP)'],`${https?'HTTPS utilise le port TCP 443':'HTTP utilise le port TCP 80'}.`);
    fr('WEB répond. Remplis la trame qui quitte WEB.','WEB',two?'R2b':'R1b','WEB','PC1','La réponse suit la même logique : IP de destination = PC1, mais MAC de destination = la passerelle de WEB.');
  }
  return{lv,p,D,N,Q,i:0,ok:0,loc,two,A,B};
}
function schemaT(t){const {D,N,p}=t,I=k=>ipStr(D[k].ip);
  const lanA=`LAN A · ${ipStr(t.A)}/${p}`,lanB=`LAN B · ${ipStr(t.B)}/${p}`;
  const s=t.loc?svg(560,'Schéma : PC1 et FS1 sur le même switch, avec le routeur R1',zone(8,544,lanA)+line(90,70,270,120)+line(90,170,270,120)+line(270,120,460,120)+box(90,70,130,'PC1',I('PC1'),'pc')+box(90,170,130,'FS1',I('S1'),'server')+box(270,120,110,'SW1','switch','switch')+box(460,120,130,'R1',I('R1a'),'router'))
   :t.two?svg(980,'Schéma : PC1 et DNS1 dans le LAN A, WEB dans le LAN B, reliés par R1 et R2',zone(8,360,lanA)+zone(722,250,lanB)+line(85,70,260,120)+line(85,170,260,120)+line(260,120,430,120)+line(430,120,630,120)+line(630,120,890,120)+box(85,70,130,'PC1',I('PC1'),'pc')+box(85,170,130,'DNS1',I('S1'),'server')+box(260,120,110,'SW1','switch','switch')+box(430,120,90,'R1','routeur','router')+box(630,120,90,'R2','routeur','router')+box(770,120,90,'SW2','switch','switch')+box(890,120,130,'WEB',I('WEB'),'server')+`<text x="530" y="108" class="rzs">10.0.0.0/30</text>`)
   :svg(860,'Schéma : PC1 et DNS1 dans le LAN A, WEB dans le LAN B, reliés par R1',zone(8,360,lanA)+zone(532,320,lanB)+line(85,70,260,120)+line(85,170,260,120)+line(260,120,450,120)+line(450,120,610,120)+line(610,120,775,120)+box(85,70,130,'PC1',I('PC1'),'pc')+box(85,170,130,'DNS1',I('S1'),'server')+box(260,120,110,'SW1','switch','switch')+box(450,120,100,'R1','routeur','router')+box(610,120,90,'SW2','switch','switch')+box(770,120,130,'WEB',I('WEB'),'server'));
  return s+`<div class="rztab"><table><thead><tr><th>Interface</th><th>Adresse IP</th><th>Adresse MAC</th></tr></thead><tbody>${Object.keys(D).filter(k=>!(t.loc&&k==='R1b')).map(k=>`<tr><td>${N[k]}</td><td>${I(k)}</td><td>${D[k].mac}</td></tr>`).join('')}</tbody></table></div>`}
function tNew(){T=genTrajet(lvl);
  $('#rzBody').innerHTML=`<div class="card"><span class="eyebrow">Trajet d'un paquet</span><div class="q">${T.loc?'PC1 ouvre un partage de fichiers sur FS1.':'PC1 ouvre le site web.tssr.local, sur un autre réseau.'}</div>${schemaT(T)}</div><div class="card" id="rzStep"></div>`;tStep()}
const FL=['MAC source','MAC destination','IP source','IP destination'];
function tStep(){
  const c=$('#rzStep'),n=T.Q.length;
  if(T.i>=n){c.innerHTML=`<span class="eyebrow">Bilan</span><div class="hud"><span class="big">${T.ok}/${n}</span></div><div class="fb"><strong>À retenir</strong><div>${T.loc?'Dans le même réseau, PC1 parle directement à la destination : ARP pour trouver sa MAC, puis le switch transmet.':'L\'adresse IP de destination désigne la destination finale : elle ne change pas en route (sans NAT). L\'adresse MAC de destination désigne le prochain saut : elle change à chaque routeur.'}</div></div><div class="actions"><button class="btn primary" id="rzTn">Nouveau trajet</button></div>`;
    $('#rzTn').onclick=()=>{tNew();vHaut()};return}
  const s=T.Q[T.i];T.ans=false;
  let h=`<div class="bar"><span class="eyebrow">Étape ${T.i+1}/${n}</span></div><div class="q">${typo(esc(s.t))}</div>`;
  if(s.k==='q')h+=`<div class="opts col">${shuffle(s.o.map((_,i)=>i)).map(i=>`<button class="opt" data-i="${i}">${esc(s.o[i])}</button>`).join('')}</div>`;
  if(s.k==='f'){const K=Object.keys(T.D).filter(k=>!(T.loc&&k==='R1b')),M=[...K.map(k=>T.D[k].mac),'FF:FF:FF:FF:FF:FF'],J=K.map(k=>ipStr(T.D[k].ip));
    h+=`<div class="fields">${FL.map((l,i)=>`<label>${l}<select data-i="${i}"><option value="">Choisis…</option>${(i<2?M:J).map(v=>`<option>${v}</option>`).join('')}</select><span class="hint ko" hidden></span></label>`).join('')}</div>`}
  if(s.k==='o'){T.pl=[];h+=`<div class="placed" id="rzPl"></div><div class="tiles" id="rzTi"></div>`}
  h+=`<div class="fb" id="rzTf" hidden></div><div class="actions">${s.k==='f'?'<button class="btn primary" id="rzTv">Vérifier</button>':''}${s.k==='o'?'<button class="btn" id="rzUn">Annuler le dernier</button>':''}<button class="btn next" id="rzTs" hidden>Étape suivante →</button></div>`;
  c.innerHTML=h;
  $('#rzTs').onclick=()=>{T.i++;tStep()};
  if(s.k==='q')c.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(T.ans)return;const ok=b.dataset.i==='0';c.querySelectorAll('.opt').forEach(x=>{if(x.dataset.i==='0')x.classList.add('ok');else if(x===b)x.classList.add('ko')});tDone(ok)});
  if(s.k==='f')$('#rzTv').onclick=()=>{const E=[...c.querySelectorAll('select')];if(T.ans||E.some(e=>!e.value)){const e=E.find(e=>!e.value);if(e)e.focus();return}
    let ok=true;E.forEach((e,i)=>{const g=e.value===s.v[i];ok=ok&&g;e.className=g?'ok':'ko';e.disabled=true;const H=e.nextElementSibling;H.hidden=g;H.textContent='→ '+s.v[i]});tDone(ok)};
  if(s.k==='o'){const mix=shuffle(s.o.map((_,i)=>i)),dr=()=>{$('#rzPl').innerHTML=T.pl.length?T.pl.map((v,i)=>`<div class="${T.ans?(v===i?'ok':'ko'):''}">${esc(s.o[v])}</div>`).join(''):'<span class="empty">Commence par ce qui arrive en premier.</span>';
      $('#rzTi').innerHTML=mix.filter(i=>!T.pl.includes(i)).map(i=>`<button class="tile" data-i="${i}">${esc(s.o[i])}</button>`).join('');
      $$('#rzTi .tile').forEach(b=>b.onclick=()=>{T.pl.push(+b.dataset.i);if(T.pl.length===s.o.length){const ok=T.pl.every((v,i)=>v===i);T.ans=true;dr();$('#rzUn').hidden=true;T.ans=false;tDone(ok,ok?'':`<div>Bon ordre : ${s.o.map(esc).join(' → ')}</div>`)}else dr()})};
    $('#rzUn').onclick=()=>{T.pl.pop();dr()};dr()}
}
function tDone(ok,x){T.ans=true;if(ok)T.ok++;tally('reseau',ok);SERIE('jeux','reseau',ok);const f=$('#rzTf');f.hidden=false;f.className='fb '+(ok?'ok':'ko');f.innerHTML=`<span class="verdict ${ok?'ok':'ko'}">${ok?'Exact.':'Raté.'}</span>${x||''}<div>${esc(T.Q[T.i].w)}</div>`;const n=$('#rzTs');n.hidden=false;if(T.i===T.Q.length-1)n.textContent='Voir le bilan →'}

function apply(){$('#rzDesc').textContent=mode==='panne'?({1:'Facile : l\'erreur est sur un poste.',2:'Moyen : sous-réseaux plus petits, erreur sur un poste ou sur le routeur.',3:'Difficile : l\'erreur peut être sur un poste, le serveur, le routeur ou le VLAN.'})[lvl]:({1:'Facile : dans le même réseau.',2:'Moyen : vers un autre réseau, avec un routeur.',3:'Difficile : avec deux routeurs.'})[lvl];mode==='panne'?pNew():tNew()}
let on=false;
return{show(){if(on)return;on=true;chips('rzMode',mode,v=>{mode=S.pref.rzMode=v;save();apply()});chips('rzLvl',lvl,v=>{lvl=S.pref.rzLvl=v;save();apply()});apply()}/*TEST*/};
})();

