/* Simulateur réseau — terminal style Cisco IOS (moteur original).
   Arbre de commandes par mode ; chaque nœud : {t: type, k: mot-clé, en: aide anglaise (affichée par « ? »), fr: explication en français, ch: suite, run}.
   Types : kw (mot-clé, abréviations acceptées) · num (r=[min,max]) · word · line (reste de la ligne) · ip · slot (n° de port 0/N) · range (liste de ports) · vlist (liste de VLAN).
   API : SIMU.IOS.exec(ctx, ligne) · help(ctx, ligne) · complete(ctx, ligne) · prompt(d) · start(ctx).
   ctx = {net, d, out(texte, surLaMêmeLigne), ask(invite, cb, {pw}), coach(html), changed()}. État de la session : d.cli. */
(function(G){
const S=G.SIMU;if(!S)return;
const {ip,VL,ROLES,L3,clone}=S;const SW=ROLES.switch;

/* ---------- modes ---------- */
const MODES={
 off:{p:'',nom:'Console en veille',fr:'Appuie sur Entrée pour ouvrir la session.'},
 user:{p:'>',nom:'Mode utilisateur',fr:'On peut seulement regarder (quelques show) et tester (ping). Tape <code>enable</code> pour passer en mode privilégié.'},
 priv:{p:'#',nom:'Mode privilégié',fr:'Tous les <code>show</code>, la sauvegarde (<code>copy running-config startup-config</code>), le redémarrage. Tape <code>configure terminal</code> pour modifier la configuration.'},
 config:{p:'(config)#',nom:'Configuration globale',fr:'Réglages de tout le switch : nom, mots de passe, VLAN. <code>interface …</code> pour régler un port, <code>exit</code> ou <code>end</code> pour sortir.'},
 if:{p:'(config-if)#',nom:'Configuration d’interface',fr:'Réglages du port choisi : VLAN, mode access/trunk, description, shutdown. <code>exit</code> revient en configuration globale.'},
 range:{p:'(config-if-range)#',nom:'Plusieurs interfaces',fr:'Chaque commande s’applique à tous les ports de la plage choisie.'},
 svi:{p:'(config-if)#',nom:'Interface VLAN',fr:'Interface virtuelle du VLAN : sert à donner une adresse IP de gestion au switch.'},
 vlan:{p:'(config-vlan)#',nom:'Configuration de VLAN',fr:'Tu règles le VLAN choisi (son nom avec <code>name</code>). <code>exit</code> revient en configuration globale.'},
 line:{p:'(config-line)#',nom:'Configuration de ligne',fr:'Accès console ou à distance (vty) : mot de passe, login.'}
};

/* ---------- constructeurs de nœuds ---------- */
const K=(k,en,fr,o={})=>Object.assign({t:'kw',k,en,fr},o);
const A=(t,en,fr,o={})=>Object.assign({t,en,fr},o);
const LBL=n=>n.t==='kw'?n.k:n.t==='num'?`<${n.r[0]}-${n.r[1]}>`:n.t==='ip'?'A.B.C.D':n.t==='line'?'LINE':n.t==='slot'?'<0-9>':n.t==='range'?'<0-9>':n.t==='vlist'?'WORD':'WORD';

/* ---------- découpage de la ligne ---------- */
const IFT=[['FastEthernet','Fa'],['GigabitEthernet','Gi']];
function tokens(line){const T=[];const re=/\S+/g;let m;while((m=re.exec(line))){const w=m[0],at=m.index;
  const s=/^([a-zA-Z]+)(\d+\/\d+)$/.exec(w);
  if(s&&IFT.some(([L])=>L.toLowerCase().startsWith(s[1].toLowerCase()))){T.push({w:s[1],at});T.push({w:s[2],at:at+s[1].length});continue}
  const v=/^(vl|vla|vlan)(\d+)$/i.exec(w);if(v&&T.length&&'interface'.startsWith(T[T.length-1].w.toLowerCase())&&T[T.length-1].w.length>=3){T.push({w:v[1],at});T.push({w:v[2],at:at+v[1].length});continue}
  T.push({w,at})}return T}
function portsOfRange(d,str){const out=[];for(const seg of str.split(',')){if(!seg.trim())continue;const m=/^\s*([a-zA-Z]+)\s*(\d+)\/(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(seg);if(!m)return null;
  const t=IFT.find(([L])=>L.toLowerCase().startsWith(m[1].toLowerCase()));if(!t)return null;const a=+m[3],b=m[4]?+m[4]:a;if(b<a)return null;
  for(let i=a;i<=b;i++){const p=t[1]+m[2]+'/'+i;if(!d.ports[p])return null;if(!out.includes(p))out.push(p)}}return out.length?out:null}

/* ---------- reconnaissance ---------- */
function m1(n,T,i,c){const t=T[i]&&T[i].w;if(t==null)return null;const lw=t.toLowerCase();
 switch(n.t){
  case'kw':return n.k.toLowerCase().startsWith(lw)?{n:1,v:n.k,x:n.k.toLowerCase()===lw}:null;
  case'num':return/^\d+$/.test(t)&&+t>=n.r[0]&&+t<=n.r[1]?{n:1,v:+t}:null;
  case'word':return{n:1,v:t};
  case'line':return{n:T.length-i,v:T.slice(i).map(x=>x.w).join(' ')};
  case'ip':return ip.n(t)!=null?{n:1,v:t}:null;
  case'slot':return/^\d+\/\d+$/.test(t)&&c.d.ports[n.pre+t]?{n:1,v:n.pre+t}:null;
  case'range':{const r=portsOfRange(c.d,c.line.slice(T[i].at));return r?{n:T.length-i,v:r}:null}
  case'vlist':{const P=VL.parse(t);return P!==undefined&&P!==null&&P.size?{n:1,v:t}:null}
 }return null}
/* parcourt l'arbre ; renvoie {ok, node, args, err, i (n° du mot fautif), level (choix possibles à cet endroit)} */
function walk(c,roots,T){let level=roots,node=null;const args=[];let i=0;
 while(i<T.length){const C=[];for(const n of level){const r=m1(n,T,i,c);if(r)C.push([n,r])}
  if(!C.length)return{err:'invalid',i,level,node,args};
  let pick;const kws=C.filter(([n])=>n.t==='kw');
  if(kws.length){const ex=kws.filter(([,r])=>r.x);if(ex.length)pick=ex[0];else if(kws.length===1)pick=kws[0];else return{err:'ambiguous',i,level,cands:kws.map(([n])=>n.k),node,args}}
  else pick=C[0];
  node=pick[0];args.push(pick[1].v);i+=pick[1].n;level=node.ch||[]}
 if(!node)return{err:'empty',i:0,level:roots,args};
 if(node.run)return{ok:1,node,args,level};
 return{err:'incomplete',i:T.length,level,node,args}}

/* ---------- utilitaires de configuration ---------- */
const run=c=>c.d.cfg.run;
const vname=v=>'VLAN'+String(v).padStart(4,'0');
const DEFV={'1002':'fddi-default','1003':'token-ring-default','1004':'fddinet-default','1005':'trnet-default'};
function t7(pw){const X='dsfd;kfoA,.iyewrkldJKDHSUBsgvca69834ncxv9873254k;fg87';let h=0;for(const ch of pw)h=(h*31+ch.charCodeAt(0))>>>0;const s=h%16;
 return String(s).padStart(2,'0')+[...pw].map((ch,i)=>(ch.charCodeAt(0)^X.charCodeAt((s+i)%X.length)).toString(16).toUpperCase().padStart(2,'0')).join('')}
function md5ish(pw){const A='./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';let h=2166136261,o='';for(let k=0;k<26;k++){for(const ch of pw+k)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;o+=A[h%64]}return'$1$'+o.slice(0,4)+'$'+o.slice(4)}
function eachIf(c,fn){(c.d.cli.ifs||[]).forEach(p=>fn(p))}
function ensureVlan(c,v){const V=c.d.cfg.vlans;if(!V[v]){V[v]={n:vname(v)};return true}return false}
function changed(c){c.net.refresh();c.changed&&c.changed()}
function modified(d){const c=d.cfg;return JSON.stringify(c.run)!==JSON.stringify(c.start||SW.defRun('Switch'))}

/* ---------- running-config ---------- */
function buildCfg(d,R){const L=['!','version 15.0','no service timestamps log datetime msec','no service timestamps debug datetime msec',(R.spe?'':'no ')+'service password-encryption','!','hostname '+R.host,'!'];
 if(R.secret)L.push('enable secret 5 '+md5ish(R.secret));if(R.enpw)L.push('enable password '+(R.spe?'7 '+t7(R.enpw):R.enpw));if(R.secret||R.enpw)L.push('!');
 if(!R.dl)L.push('no ip domain-lookup','!');
 L.push('spanning-tree mode pvst','spanning-tree extend system-id','!');
 for(const p in d.ports){const c=Object.assign({},S.IFDEF,R.ifs[p]||{});L.push('interface '+S.portLong(p));
  if(c.desc)L.push(' description '+c.desc);if(c.av!==1)L.push(' switchport access vlan '+c.av);if(c.nv!==1)L.push(' switchport trunk native vlan '+c.nv);
  if(c.al!=='all')L.push(' switchport trunk allowed vlan '+c.al);
  if(c.mode!=='auto')L.push(' switchport mode '+(c.mode==='desirable'?'dynamic desirable':c.mode));if(c.nonego)L.push(' switchport nonegotiate');
  if(c.shut)L.push(' shutdown');if(c.pf)L.push(' spanning-tree portfast');L.push('!')}
 for(const v of Object.keys(R.svi).sort((a,b)=>a-b)){const s=R.svi[v];L.push('interface Vlan'+v);if(s.desc)L.push(' description '+s.desc);L.push(s.ip?` ip address ${s.ip} ${s.mask}`:' no ip address');if(s.shut)L.push(' shutdown');L.push('!')}
 if(R.dgw)L.push('ip default-gateway '+R.dgw,'!');
 if(R.motd)L.push('banner motd ^C'+R.motd+'^C','!');
 const ln=(o)=>{const x=[];if(o.pw)x.push(' password '+(R.spe?'7 '+t7(o.pw):o.pw));if(o.ls)x.push(' logging synchronous');if(o.login)x.push(' login');return x};
 L.push('line con 0',...ln(R.con),'!','line vty 0 4',...ln(R.vty),'line vty 5 15',...ln(R.vty),'!','!','end');return L.join('\n')}
function showRun(d){const b=buildCfg(d,d.cfg.run);return`Building configuration...\n\nCurrent configuration : ${b.length+30} bytes\n${b}`}

/* ---------- show ---------- */
function stIf(c,p){const d=c.d;if(SW.ifc(d,p).shut)return['administratively down','down'];return c.net.portUp(d.id,p)?['up','up']:['down','down']}
const pad=(s,n)=>String(s).padEnd(n);
function sIpBrief(c){const d=c.d,L=['Interface              IP-Address      OK? Method Status                Protocol '];
 for(const p in d.ports){const[s,pr]=stIf(c,p);L.push(pad(S.portLong(p),23)+pad('unassigned',16)+'YES manual '+pad(s,22)+pr)}
 for(const v of Object.keys(run(c).svi).sort((a,b)=>a-b)){const sv=run(c).svi[v];const up=SW.sviUp(c.net,d,v);L.push(pad('Vlan'+v,23)+pad(sv.ip||'unassigned',16)+'YES manual '+pad(sv.shut?'administratively down':'up',22)+(up?'up':'down'))}
 return L.join('\n')}
function portsInVlan(c,v){const d=c.d;return Object.keys(d.ports).filter(p=>{const x=SW.ifc(d,p);return SW.eff(c.net,d,p)!=='trunk'&&x.av===+v})}
function sVlanBrief(c,full){const d=c.d,V=d.cfg.vlans,L=['','VLAN Name                             Status    Ports','---- -------------------------------- --------- -------------------------------'];
 const ids=Object.keys(V).map(Number).sort((a,b)=>a-b);
 for(const v of ids){const P=portsInVlan(c,v);const rows=[];for(let i=0;i<P.length;i+=4)rows.push(P.slice(i,i+4).join(', '));
  L.push(pad(v,5)+pad(V[v].n,33)+pad('active',10)+(rows[0]||''));for(let i=1;i<rows.length;i++)L.push(' '.repeat(48)+rows[i])}
 for(const v in DEFV)L.push(pad(v,5)+pad(DEFV[v],33)+'act/unsup');
 if(full){L.push('','VLAN Type  SAID       MTU   Parent RingNo BridgeNo Stp  BrdgMode Trans1 Trans2','---- ----- ---------- ----- ------ ------ -------- ---- -------- ------ ------');
  for(const v of ids)L.push(`${pad(v,5)}enet  ${pad(100000+v,11)}1500  -      -      -        -    -        0      0`)}
 return L.join('\n')}
function sTrunk(c){const d=c.d,T=Object.keys(d.ports).filter(p=>SW.eff(c.net,d,p)==='trunk'&&c.net.portUp(d.id,p));if(!T.length)return'';
 const md=p=>{const m=SW.ifc(d,p).mode;return m==='trunk'?'on':m};
 const act=p=>{const x=SW.ifc(d,p);const s=VL.parse(x.al);return VL.fmt(new Set(Object.keys(d.cfg.vlans).map(Number).filter(v=>s==null||s.has(v))))};
 const alw=p=>{const x=SW.ifc(d,p);return x.al==='all'?'1-1005':x.al};
 const L=['Port        Mode         Encapsulation  Status        Native vlan'];T.forEach(p=>L.push(pad(p,12)+pad(md(p),13)+pad('802.1q',15)+pad('trunking',14)+SW.ifc(d,p).nv));
 L.push('','Port        Vlans allowed on trunk');T.forEach(p=>L.push(pad(p,12)+alw(p)));
 L.push('','Port        Vlans allowed and active in management domain');T.forEach(p=>L.push(pad(p,12)+act(p)));
 L.push('','Port        Vlans in spanning tree forwarding state and not pruned');T.forEach(p=>L.push(pad(p,12)+act(p)));return L.join('\n')}
function sMac(c,A){const d=c.d;let L=SW.table(d,c.net.t);const vi=A.indexOf('vlan');if(vi>=0)L=L.filter(e=>e.vlan===A[vi+1]);const ii=A.indexOf('interface');if(ii>=0)L=L.filter(e=>e.port===A[ii+2]);
 return`          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n\n`+L.map(e=>`${String(e.vlan).padStart(4)}    ${pad(e.mac,18)}DYNAMIC     ${e.port}`).join('\n')+(L.length?'\n':'')}
function sStatus(c){const d=c.d,L=['','Port      Name               Status       Vlan       Duplex  Speed Type'];
 for(const p in d.ports){const x=SW.ifc(d,p),st=x.shut?'disabled':c.net.portUp(d.id,p)?'connected':'notconnect',tr=SW.eff(c.net,d,p)==='trunk';
  L.push(pad(p,10)+pad(x.desc.slice(0,18),19)+pad(st,13)+pad(tr?'trunk':x.av,11)+pad('auto',8)+pad('auto',6)+(p.startsWith('Gi')?'10/100/1000BaseTX':'10/100BaseTX'))}return L.join('\n')}
function sIf1(c,p){const d=c.d,x=SW.ifc(d,p),P=d.ports[p],[s,pr]=stIf(c,p),gi=p.startsWith('Gi');
 return[`${S.portLong(p)} is ${s}, line protocol is ${pr} (${s==='up'?'connected':x.shut?'disabled':'notconnect'})`,`  Hardware is Lance, address is ${P.mac} (bia ${P.mac})`,...(x.desc?[`  Description: ${x.desc}`]:[]),
  ` MTU 1500 bytes, BW ${gi?1000000:100000} Kbit, DLY ${gi?10:100} usec,`,'     reliability 255/255, txload 1/255, rxload 1/255','  Encapsulation ARPA, loopback not set','  Keepalive set (10 sec)',
  s==='up'?`  Full-duplex, ${gi?'1000Mb/s':'100Mb/s'}`:'  Auto-duplex, Auto-speed','  input flow-control is off, output flow-control is off','  ARP type: ARPA, ARP Timeout 04:00:00','  Last input 00:00:08, output 00:00:05, output hang never',
  '  Queueing strategy: fifo','  Output queue :0/40 (size/max)',`     ${P.rx} packets input, ${P.rx*64} bytes, 0 no buffer`,'     Received 0 broadcasts, 0 runts, 0 giants, 0 throttles','     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored, 0 abort',
  `     ${P.tx} packets output, ${P.tx*64} bytes, 0 underruns`,'     0 output errors, 0 collisions, 1 interface resets'].join('\n')}
function sIfVlan(c,v){const s=run(c).svi[v];if(!s)return null;const up=SW.sviUp(c.net,c.d,v);
 return[`Vlan${v} is ${s.shut?'administratively down':'up'}, line protocol is ${up?'up':'down'}`,`  Hardware is CPU Interface, address is ${c.d.cpu} (bia ${c.d.cpu})`,...(s.desc?[`  Description: ${s.desc}`]:[]),...(s.ip?[`  Internet address is ${s.ip}/${ip.maskP(s.mask)}`]:[]),
  '  MTU 1500 bytes, BW 100000 Kbit, DLY 1000000 usec,','     reliability 255/255, txload 1/255, rxload 1/255','  Encapsulation ARPA, loopback not set','  ARP type: ARPA, ARP Timeout 04:00:00'].join('\n')}
function sArp(c){const d=c.d,L=['Protocol  Address          Age (min)  Hardware Addr   Type   Interface'];
 for(const i of L3.ifs(c.net,d))L.push(`Internet  ${pad(ip.s(i.a),17)}${pad('-',11)}${pad(i.mac,16)}ARPA   ${i.n}`);
 for(const k in d.arp){const e=d.arp[k];L.push(`Internet  ${pad(ip.s(+k),17)}${pad(String(Math.floor((c.net.t-e.t)/60000)),11)}${pad(e.mac,16)}ARPA   ${e.i}`)}return L.join('\n')}
function sRoute(c){const g=run(c).dgw;return`Default gateway is ${g||'not set'}\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty`}
function sVersion(c){return`Simulated Catalyst 2960 switch (TSSR simulator)\nIOS-style software, Version 15.0 (simulation)\n\n${c.d.name} uptime is ${Math.floor(c.net.t/60000)} minutes\n\n26 Ethernet interfaces (24 FastEthernet, 2 GigabitEthernet)\nBase ethernet MAC Address       : ${c.d.cpu}\nConfiguration register is 0xF`}

/* ---------- ping et traceroute IOS ---------- */
function iosPing(c,dst){const d=c.d,net=c.net;const D=ip.n(dst);
 c.out('Type escape sequence to abort.');c.out(`Sending 5, 100-byte ICMP Echos to ${ip.s(D)}, timeout is 2 seconds:`);c.out('');let i=0,ok=0;const rt=[];c.busy(true);
 const one=()=>{L3.echo(net,d,D,255,r=>{if(r&&r.type===0){ok++;rt.push(Math.round(r.rtt));c.out('!',1)}else c.out(r&&r.fail==='noip'?'.':'.',1);
   if(++i<5)net.sch.at(r&&r.fail?2000:r&&r.type===0?0:0,one);
   else{c.out(`Success rate is ${ok*20} percent (${ok}/5)`+(ok?`, round-trip min/avg/max = ${Math.min(...rt)}/${Math.round(rt.reduce((a,b)=>a+b,0)/ok)}/${Math.max(...rt)} ms`:''));c.busy(false,{ping:{ok,dst:ip.s(D)}})}},2000)};one()}
function iosTrace(c,dst){const d=c.d,net=c.net,D=ip.n(dst);c.out('Type escape sequence to abort.');c.out(`Tracing the route to ${ip.s(D)}`);c.out('');let ttl=1;c.busy(true);
 const hop=()=>{const res=[];const probe=k=>{L3.echo(net,d,D,ttl,r=>{res.push(r);if(k<2)probe(k+1);else{const f=(res.find(x=>x&&!x.fail)||{}).from;
   c.out(`  ${ttl} `+(f!=null?ip.s(f)+' '+res.map(x=>x&&!x.fail?Math.round(x.rtt)+' msec':'*').join(' '):res.map(()=>'*').join('    ')));
   if(f===D||ttl>=30||res.every(x=>x&&x.fail))c.busy(false);else{ttl++;hop()}}},2000)};probe(0)};hop()}

/* ---------- arbres de commandes ---------- */
const IP_ARG=(fr,run)=>A('ip','Destination address',fr,{run});
const PING=K('ping','Send echo messages','Teste la communication avec une adresse (5 échos ICMP : ! = réponse, . = rien).',{ch:[IP_ARG('Adresse à tester.',(c,a)=>iosPing(c,a[1]))]});
const TRACE=K('traceroute','Trace route to destination','Montre les équipements traversés jusqu’à une adresse.',{ch:[IP_ARG('Adresse à atteindre.',(c,a)=>iosTrace(c,a[1]))]});
const IFSEL=(fr)=>[K('FastEthernet','FastEthernet IEEE 802.3','Port FastEthernet (100 Mbit/s) : Fa0/1 à Fa0/24.',{ch:[A('slot','FastEthernet interface number','Numéro du port, ex. 0/1.',{pre:'Fa',run:fr})]}),
 K('GigabitEthernet','GigabitEthernet IEEE 802.3z','Port GigabitEthernet (1 Gbit/s) : Gi0/1 ou Gi0/2.',{ch:[A('slot','GigabitEthernet interface number','Numéro du port, ex. 0/1.',{pre:'Gi',run:fr})]})];
const out=(c,s)=>{c.out(s);};
function SHOW(priv){const ch=[
 K('arp','ARP table','Table ARP du switch (adresses IP ↔ MAC connues par son interface VLAN).',{run:c=>out(c,sArp(c))}),
 K('history','Display the session command history','Les dernières commandes tapées.',{run:c=>out(c,(c.d.cli.h||[]).slice(-10).map(x=>'  '+x).join('\n'))}),
 K('interfaces','Interface status and configuration','État détaillé des ports (ou d’un seul port).',{run:c=>out(c,Object.keys(c.d.ports).map(p=>sIf1(c,p)).join('\n'))
  ,ch:[...IFSEL((c,a)=>out(c,sIf1(c,a[a.length-1]))).map(n=>Object.assign({},n,{ch:n.ch.map(s=>Object.assign({},s,{run:(c,a)=>out(c,sIf1(c,a[a.length-1]))}))}))
   ,K('Vlan','Catalyst Vlans','Interface VLAN (adresse de gestion).',{ch:[A('num','Vlan interface number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>{const r=sIfVlan(c,String(a[a.length-1]));out(c,r||'% Invalid input detected')}})]})
   ,K('status','Show interface line status','Tableau : chaque port, son état (connected / notconnect / disabled) et son VLAN.',{run:c=>out(c,sStatus(c))})
   ,K('trunk','Show interface trunk information','Les ports en trunk, leur VLAN natif et les VLAN autorisés.',{run:c=>out(c,sTrunk(c))})]}),
 K('ip','IP information','Informations IP.',{ch:[K('arp','IP ARP table','Table ARP.',{run:c=>out(c,sArp(c))}),
   K('interface','IP interface status and configuration','État IP des interfaces.',{ch:[K('brief','Brief summary of IP status and configuration','Tableau résumé : chaque interface, son adresse, son état (up/down).',{run:c=>out(c,sIpBrief(c))})]}),
   K('route','IP routing table','Sur un switch de niveau 2 : la passerelle par défaut du switch.',{run:c=>out(c,sRoute(c))})]}),
 K('mac','MAC configuration','Table d’adresses MAC.',{ch:[K('address-table','MAC forwarding table','Table MAC : quelle adresse est derrière quel port, par VLAN.',{run:(c,a)=>out(c,sMac(c,a)),
   ch:[K('dynamic','dynamic entry type','Seulement les adresses apprises.',{run:(c,a)=>out(c,sMac(c,a))}),K('vlan','VLAN keyword','Seulement un VLAN.',{ch:[A('num','VLAN number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>out(c,sMac(c,a))})]}),
    K('interface','interface keyword','Seulement un port.',{ch:IFSEL((c,a)=>out(c,sMac(c,a)))})]})]}),
 K('version','System hardware and software status','Modèle, version, adresse MAC du switch.',{run:c=>out(c,sVersion(c))}),
 K('vlan','VTP VLAN status','Les VLAN, leur nom et leurs ports access.',{run:c=>out(c,sVlanBrief(c,1)),ch:[K('brief','VTP all VLAN status in brief','Tableau des VLAN : numéro, nom, ports access de chacun (les trunks n’y figurent pas).',{run:c=>out(c,sVlanBrief(c))})]})];
 if(priv)ch.push(K('running-config','Current operating configuration','Configuration en cours (en mémoire vive) : perdue au redémarrage si elle n’est pas sauvegardée.',{run:c=>out(c,showRun(c.d))}),
  K('startup-config','Contents of startup configuration','Configuration de démarrage (sauvegardée), chargée au redémarrage.',{run:c=>{const s=c.d.cfg.start;out(c,s?`Using ${buildCfg(c.d,s).length} bytes\n${buildCfg(c.d,s)}`:'startup-config is not present')}}));
 ch.sort((a,b)=>a.k.localeCompare(b.k));return K('show','Show running system information','Affiche des informations (état, tables, configuration). Ne modifie rien.',{ch})}

function enter(c,mode,o={}){Object.assign(c.d.cli,{mode},o)}
const EXITEND=[K('exit','Exit from configuration mode','Remonte d’un niveau (ici : retour en configuration globale).',{run:c=>enter(c,'config',{ifs:null,vl:null,ln:null})}),
 K('end','Exit to privileged EXEC mode','Revient directement au mode privilégié (#).',{run:c=>{enter(c,'priv',{ifs:null,vl:null,ln:null});c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration (ex. do show vlan brief).',{ch:[A('line','Exec Command','La commande à lancer.',{run:(c,a)=>doCmd(c,a[1])})]})];

const U=[K('enable','Turn on privileged commands','Passe en mode privilégié (#).',{run:c=>{const R=run(c);if(!R.secret&&!R.enpw){enter(c,'priv');return}let n=0;
  const tryPw=()=>c.ask('Password:',v=>{if(v===(R.secret||R.enpw)){enter(c,'priv');c.changed&&c.changed(1)}else if(++n<3)tryPw();else c.out(R.secret?'% Bad secrets':'% Access denied')},{pw:1});tryPw()}}),
 K('exit','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),K('logout','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),
 PING,SHOW(false),TRACE];
const P=[K('clear','Reset functions','Remet à zéro une table.',{ch:[K('mac','MAC configuration','Table MAC.',{ch:[K('address-table','MAC forwarding table','Table MAC.',{ch:[K('dynamic','dynamic entry type','Efface les adresses MAC apprises (le switch les réapprendra).',{run:c=>{c.d.mac={}}})]})]})]}),
 K('configure','Enter configuration mode','Passe en configuration globale. Forme courte : conf t.',{run:c=>c.ask('Configuring from terminal, memory, or network [terminal]? ',v=>{if(!v||'terminal'.startsWith(v.toLowerCase()))confT(c);else c.out('?Must be "terminal", "memory" or "network"')}),
  ch:[K('terminal','Configure from the terminal','Configuration depuis le clavier (le cas normal).',{run:c=>confT(c)})]}),
 K('copy','Copy from one file to another','Copie un fichier de configuration.',{ch:[K('running-config','Copy from current system configuration','La configuration en cours…',{ch:[K('startup-config','Copy to startup configuration','… vers celle de démarrage : c’est la SAUVEGARDE. Sans elle, tout est perdu au redémarrage.',{run:c=>c.ask('Destination filename [startup-config]? ',()=>save(c))})]})]}),
 K('disable','Turn off privileged commands','Revient au mode utilisateur (>).',{run:c=>enter(c,'user')}),
 K('erase','Erase a filesystem','Efface un fichier.',{ch:[K('startup-config','Erase contents of configuration memory','Efface la configuration de démarrage (le switch redémarrera « vide »).',{run:c=>c.ask('Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]',v=>{if(v===''||/^y/i.test(v)){c.d.cfg.start=null;c.out('[OK]');c.out('Erase of nvram: complete');c.out('%SYS-7-NV_BLOCK_INIT: Initialized the geometry of nvram');c.changed&&c.changed()}})})]}),
 K('exit','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),
 PING,K('reload','Halt and perform a cold restart','Redémarre le switch : il recharge la configuration de démarrage.',{run:c=>reload(c)}),
 SHOW(true),TRACE,
 K('write','Write running configuration to memory, network, or terminal','Sauvegarde la configuration (ancienne forme de copy running-config startup-config).',{run:c=>save(c),ch:[K('memory','Write to NV memory','Sauvegarde dans la mémoire de démarrage.',{run:c=>save(c)})]})];

const IFCMD=(target)=>[
 K('description','Interface specific description','Ajoute une description au port (ex. « Vers PC compta »). Bonne pratique.',{ch:[A('line','Up to 240 characters describing this interface','Le texte.',{run:(c,a)=>eachIf(c,p=>SW.setIf(c.d,p,'desc',a[1].slice(0,240)))})]}),
 K('exit','Exit from interface configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config',{ifs:null})}),
 ...EXITEND.slice(1),
 K('no','Negate a command or set its defaults','Annule une commande (remet la valeur par défaut).',{ch:[
  K('description','Interface specific description','Retire la description.',{run:c=>eachIf(c,p=>SW.setIf(c.d,p,'desc',''))}),
  K('shutdown','Shutdown the selected interface','Allume le port (no shutdown).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'shut',false));changed(c)}}),
  K('spanning-tree','Spanning Tree Subsystem','STP.',{ch:[K('portfast','Portfast','Retire portfast.',{run:c=>eachIf(c,p=>SW.setIf(c.d,p,'pf',false))})]}),
  K('switchport','Set switching mode characteristics','Réglages de commutation.',{ch:[
   K('access','Set access mode characteristics of the interface','Mode access.',{ch:[K('vlan','Set VLAN when interface is in access mode','Remet le port dans le VLAN 1.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'av',1));changed(c)}})]}),
   K('mode','Set trunking mode of the interface','Remet le mode par défaut (dynamic auto).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','auto'));changed(c)}}),
   K('nonegotiate','Device will not engage in negotiation protocol on this interface','Réactive la négociation DTP.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'nonego',false));changed(c)}}),
   K('trunk','Set trunking characteristics of the interface','Trunk.',{ch:[K('allowed','Set allowed VLAN characteristics when interface is in trunking mode','Autorise de nouveau tous les VLAN.',{ch:[K('vlan','Set allowed VLANs when interface is in trunking mode','Tous les VLAN.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'al','all'));changed(c)}})]}),
    K('native','Set trunking native characteristics when interface is in trunking mode','VLAN natif.',{ch:[K('vlan','Set native VLAN when interface is in trunking mode','Remet le VLAN natif à 1.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'nv',1));changed(c)}})]})]})]})]}),
 K('shutdown','Shutdown the selected interface','Éteint le port (administratively down).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'shut',true));changed(c)}}),
 K('spanning-tree','Spanning Tree Subsystem','Réglages STP du port (STP complet : étape 5).',{ch:[K('portfast','Portfast','Le port passe tout de suite en transmission (pour un PC, jamais vers un switch).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'pf',true));c.out('%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION\n');(c.d.cli.ifs||[]).forEach(p=>c.out(`%Portfast has been configured on ${S.portLong(p)} but will only\n have effect when the interface is in a non-trunking mode.`))}})]}),
 K('switchport','Set switching mode characteristics','Réglages de commutation du port (VLAN, access, trunk).',{ch:[
  K('access','Set access mode characteristics of the interface','Réglages du mode access.',{ch:[K('vlan','Set VLAN when interface is in access mode','Choisit le VLAN du port access.',{ch:[A('num','VLAN ID of the VLAN when this port is in access mode','Numéro du VLAN (1 à 4094).',{r:[1,4094],run:(c,a)=>{const v=a[3];if(v>=1002&&v<=1005){c.out(`% Default VLAN ${v} may not be used as access VLAN`);return}if(ensureVlan(c,v))c.out(`% Access VLAN does not exist. Creating vlan ${v}`);eachIf(c,p=>SW.setIf(c.d,p,'av',v));changed(c)}})]})]}),
  K('mode','Set trunking mode of the interface','Choisit le mode du port.',{ch:[K('access','Set trunking mode to ACCESS unconditionally','Port pour un seul VLAN (on y branche un PC).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','access'));changed(c)}}),
   K('dynamic','Set trunking mode to dynamically negotiate access or trunk mode','Négocie (DTP) avec le switch d’en face.',{ch:[K('auto','Set trunking mode dynamic negotiation parameter to AUTO','Devient trunk seulement si l’autre côté le demande (réglage d’usine).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','auto'));changed(c)}}),
    K('desirable','Set trunking mode dynamic negotiation parameter to DESIRABLE','Demande à devenir trunk.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','desirable'));changed(c)}})]}),
   K('trunk','Set trunking mode to TRUNK unconditionally','Port trunk : transporte plusieurs VLAN (étiquettes 802.1Q). Pour relier deux switchs.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','trunk'));changed(c)}})]}),
  K('nonegotiate','Device will not engage in negotiation protocol on this interface','Coupe la négociation DTP sur ce port.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'nonego',true));changed(c)}}),
  K('trunk','Set trunking characteristics of the interface','Réglages du trunk.',{ch:[
   K('allowed','Set allowed VLAN characteristics when interface is in trunking mode','VLAN autorisés sur le trunk.',{ch:[K('vlan','Set allowed VLANs when interface is in trunking mode','Liste des VLAN autorisés.',{ch:[
    K('add','add VLANs to the current list','Ajoute des VLAN à la liste.',{ch:[A('vlist','VLAN IDs of the allowed VLANs when this port is in trunking mode','Ex. 30 ou 30,40.',{run:(c,a)=>allowed(c,'add',a[a.length-1])})]}),
    K('all','all VLANs','Tous les VLAN (réglage d’usine).',{run:c=>allowed(c,'all')}),
    K('except','all VLANs except the following','Tous sauf ceux-là.',{ch:[A('vlist','VLAN IDs of disallowed VLANS when this port is in trunking mode','VLAN refusés.',{run:(c,a)=>allowed(c,'except',a[a.length-1])})]}),
    K('none','no VLANs','Aucun VLAN.',{run:c=>allowed(c,'none')}),
    K('remove','remove VLANs from the current list','Retire des VLAN de la liste.',{ch:[A('vlist','VLAN IDs of disallowed VLANS when this port is in trunking mode','VLAN à retirer.',{run:(c,a)=>allowed(c,'remove',a[a.length-1])})]}),
    A('vlist','VLAN IDs of the allowed VLANs when this port is in trunking mode','Remplace la liste (ex. 10,20 ou 10-30).',{run:(c,a)=>allowed(c,'set',a[a.length-1])})]})]}),
   K('native','Set trunking native characteristics when interface is in trunking mode','VLAN natif (trames sans étiquette).',{ch:[K('vlan','Set native VLAN when interface is in trunking mode','Choisit le VLAN natif : il doit être le même des deux côtés du trunk.',{ch:[A('num','VLAN ID of the native VLAN when this port is in trunking mode','Numéro du VLAN natif.',{r:[1,4094],run:(c,a)=>{eachIf(c,p=>SW.setIf(c.d,p,'nv',a[a.length-1]));changed(c)}})]})]})]})]}),
 ...(target==='range'?[]:[])];
function allowed(c,op,v){eachIf(c,p=>{const cur=VL.parse(SW.ifc(c.d,p).al);const s=VL.parse(v)||new Set();let n;
  if(op==='all')n=null;else if(op==='none')n=new Set();else if(op==='set')n=s;else if(op==='except'){n=new Set();for(let i=1;i<=4094;i++)if(!s.has(i))n.add(i)}
  else{n=cur==null?new Set(Array.from({length:4094},(_,i)=>i+1)):new Set(cur);s.forEach(x=>op==='add'?n.add(x):n.delete(x))}
  SW.setIf(c.d,p,'al',n==null||n.size===4094?'all':VL.fmt(n))});changed(c)}
const SVICMD=[K('description','Interface specific description','Description de l’interface VLAN.',{ch:[A('line','Up to 240 characters describing this interface','Le texte.',{run:(c,a)=>{svi(c).desc=a[1].slice(0,240)}})]}),
 K('exit','Exit from interface configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config',{vl:null})}),...EXITEND.slice(1),
 K('ip','Interface Internet Protocol config commands','Réglages IP de l’interface.',{ch:[K('address','Set the IP address of an interface','Donne une adresse IP (de gestion) au switch dans ce VLAN.',{ch:[A('ip','IP address','Adresse IP.',{ch:[A('ip','IP subnet mask','Masque en notation complète (255.255.255.0).',{run:(c,a)=>sviAddr(c,a[2],a[3])})]})]})]}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('description','Interface specific description','Retire la description.',{run:c=>{svi(c).desc=''}}),
  K('ip','Interface Internet Protocol config commands','IP.',{ch:[K('address','Set the IP address of an interface','Retire l’adresse IP.',{run:c=>{const s=svi(c);s.ip='';s.mask='';changed(c)}})]}),
  K('shutdown','Shutdown the selected interface','Allume l’interface VLAN.',{run:c=>{const s=svi(c);if(s.shut){s.shut=false;c.out(`%LINK-5-CHANGED: Interface Vlan${c.d.cli.vl}, changed state to up`)}changed(c)}})]}),
 K('shutdown','Shutdown the selected interface','Éteint l’interface VLAN.',{run:c=>{const s=svi(c);if(!s.shut){s.shut=true;c.out(`%LINK-5-CHANGED: Interface Vlan${c.d.cli.vl}, changed state to administratively down`)}changed(c)}})];
const svi=c=>run(c).svi[c.d.cli.vl];
function sviAddr(c,a,m){const p=ip.maskP(m);const A_=ip.n(a);if(p==null||p===0||(p<31&&(A_===ip.net(A_,p)||A_===ip.bcast(A_,p)))){c.out(`Bad mask ${p==null?'0x'+(ip.n(m)>>>0).toString(16).toUpperCase():'/'+p} for address ${a}`);return}const s=svi(c);s.ip=a;s.mask=m;changed(c)}
const VLANCMD=[K('exit','Apply changes, bump revision number, and exit mode','Retour en configuration globale.',{run:c=>enter(c,'config',{vl:null})}),...EXITEND.slice(1),
 K('name','Ascii name of the VLAN','Donne un nom au VLAN (ex. COMPTA).',{ch:[A('word','The ascii name for the VLAN','Le nom (32 caractères max, sans espace).',{run:(c,a)=>{(c.d.cli.vls||[]).forEach(v=>c.d.cfg.vlans[v].n=String(a[1]).slice(0,32));c.changed&&c.changed()}})]}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('name','Ascii name of the VLAN','Remet le nom par défaut (VLAN00xx).',{run:c=>{(c.d.cli.vls||[]).forEach(v=>c.d.cfg.vlans[v].n=vname(v))}})]})];
const lineCfg=c=>run(c)[c.d.cli.ln];
const LINECMD=[...EXITEND.slice(0,1).map(n=>Object.assign({},n,{en:'Exit from line configuration mode',run:c=>enter(c,'config',{ln:null})})),...EXITEND.slice(1),
 K('exec-timeout','Set the EXEC timeout','Déconnecte la session après N minutes sans activité.',{ch:[A('num','Timeout in minutes','Minutes.',{r:[0,35791],run:()=>{},ch:[A('num','Timeout in seconds','Secondes.',{r:[0,2147483],run:()=>{}})]})]}),
 K('logging','Modify message logging facilities','Messages console.',{ch:[K('synchronous','Synchronized message output','Les messages du switch ne coupent plus ce que tu tapes.',{run:c=>{lineCfg(c).ls=true}})]}),
 K('login','Enable password checking','Demande le mot de passe de la ligne à la connexion.',{run:c=>{const L=lineCfg(c);L.login=true;if(!L.pw&&c.d.cli.ln==='vty')c.out('% Login disabled on line 1, until \'password\' is set')}}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('login','Enable password checking','Plus de mot de passe demandé.',{run:c=>{lineCfg(c).login=false}}),K('password','Set a password','Retire le mot de passe.',{run:c=>{lineCfg(c).pw=''}}),
  K('logging','Modify message logging facilities','Messages.',{ch:[K('synchronous','Synchronized message output','Retire logging synchronous.',{run:c=>{lineCfg(c).ls=false}})]})]}),
 K('password','Set a password','Mot de passe de la ligne (console ou accès à distance).',{ch:[A('line','The UNENCRYPTED (cleartext) line password','Le mot de passe.',{run:(c,a)=>{lineCfg(c).pw=a[1]}})]})];

const IFGO=()=>[...IFSEL((c,a)=>{enter(c,'if',{ifs:[a[a.length-1]],vl:null})}),
 K('Vlan','Catalyst Vlans','Interface VLAN (SVI) : adresse IP de gestion du switch.',{ch:[A('num','Vlan interface number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>{const v=String(a[a.length-1]);const R=run(c);if(!R.svi[v]){R.svi[v]={ip:'',mask:'',shut:false,desc:''};c.d.sviSt[v]=false;c.out(`%LINK-5-CHANGED: Interface Vlan${v}, changed state to up`)}enter(c,'svi',{vl:v,ifs:null});changed(c)}})]}),
 K('range','interface range command','Plusieurs ports d’un coup, ex. interface range fa0/1 - 10.',{ch:[A('range','FastEthernet / GigabitEthernet  ex. fa0/1 - 5, fa0/10','Plage de ports : fa0/1 - 5 (ou fa0/1-5, plusieurs plages séparées par des virgules).',{run:(c,a)=>enter(c,'range',{ifs:a[a.length-1],vl:null})})]})];
const IFKW=()=>K('interface','Select an interface to configure','Choisit le port (ou l’interface VLAN) à configurer.',{ch:IFGO()});
const C=[
 K('banner','Define a login banner','Message affiché à la connexion.',{ch:[K('motd','Set Message of the Day banner','Message du jour. Ex. banner motd #Accès réservé#',{ch:[A('line','c  banner-text c, where \'c\' is a delimiting character','Le texte entre deux caractères identiques (# ici).',{run:(c,a)=>{const s=a[2],ch=s[0],e=s.indexOf(ch,1);run(c).motd=e>0?s.slice(1,e):s.slice(1)}})]})]}),
 K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration (ex. do show vlan brief).',{ch:[A('line','Exec Command','La commande.',{run:(c,a)=>doCmd(c,a[1])})]}),
 K('enable','Modify enable password parameters','Mot de passe du mode privilégié.',{ch:[K('password','Assign the privileged level password','Mot de passe en clair (moins sûr que secret).',{ch:[A('line','The UNENCRYPTED (cleartext) \'enable\' password','Le mot de passe.',{run:(c,a)=>{run(c).enpw=a[2];if(a[2]===run(c).secret)c.out('The enable password you have chosen is the same as your enable secret.\nThis is not recommended.  Re-enter the enable password.')}})]}),
  K('secret','Assign the privileged level secret','Mot de passe chiffré (recommandé) : demandé après enable.',{ch:[A('line','The UNENCRYPTED (cleartext) \'enable\' secret','Le mot de passe.',{run:(c,a)=>{run(c).secret=a[2]}})]})]}),
 K('end','Exit from configure mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv');c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('exit','Exit from configure mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv');c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('hostname','Set system\'s network name','Donne un nom au switch (il apparaît dans l’invite).',{ch:[A('word','This system\'s network name','Le nom (commence par une lettre, sans espace).',{run:(c,a)=>{const h=a[1];if(!/^[A-Za-z][A-Za-z0-9-]{0,62}$/.test(h)){c.out('% Hostname contains one or more illegal characters.');return}run(c).host=h;c.d.name=h;c.changed&&c.changed()}})]}),
 IFKW(),
 K('ip','Global IP configuration subcommands','Réglages IP du switch.',{ch:[K('default-gateway','Specify default gateway (if not routing IP)','Passerelle du switch : pour qu’on puisse le joindre depuis un autre réseau.',{ch:[A('ip','IP address of default gateway','Adresse du routeur.',{run:(c,a)=>{run(c).dgw=a[2]}})]}),
  K('domain-lookup','Enable IP Domain Name System hostname translation','Réactive la recherche DNS des mots inconnus.',{run:c=>{run(c).dl=true}})]}),
 K('line','Configure a terminal line','Accès console (con 0) ou à distance (vty 0 15).',{ch:[K('console','Primary terminal line','Port console.',{ch:[A('num','First Line number','0',{r:[0,0],run:c=>enter(c,'line',{ln:'con'})})]}),
  K('vty','Virtual terminal','Accès à distance (Telnet/SSH).',{ch:[A('num','First Line number','Première ligne (0).',{r:[0,15],run:c=>enter(c,'line',{ln:'vty'}),ch:[A('num','Last Line number','Dernière ligne (15).',{r:[0,15],run:c=>enter(c,'line',{ln:'vty'})})]})]})]}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[
  K('banner','Define a login banner','Bannière.',{ch:[K('motd','Set Message of the Day banner','Retire le message du jour.',{run:c=>{run(c).motd=''}})]}),
  K('enable','Modify enable password parameters','Mot de passe enable.',{ch:[K('password','Assign the privileged level password','Retire le mot de passe enable.',{run:c=>{run(c).enpw=''}}),K('secret','Assign the privileged level secret','Retire le secret.',{run:c=>{run(c).secret=''}})]}),
  K('hostname','Set system\'s network name','Remet le nom Switch.',{run:c=>{run(c).host='Switch';c.d.name='Switch';c.changed&&c.changed()}}),
  K('ip','Global IP configuration subcommands','IP.',{ch:[K('default-gateway','Specify default gateway (if not routing IP)','Retire la passerelle.',{run:c=>{run(c).dgw=''}}),
   K('domain-lookup','Enable IP Domain Name System hostname translation','Coupe la recherche DNS : une faute de frappe ne bloque plus la console quelques secondes.',{run:c=>{run(c).dl=false}})]}),
  K('service','Modify use of network based services','Services.',{ch:[K('password-encryption','Encrypt system passwords','Les mots de passe ne sont plus chiffrés dans la configuration.',{run:c=>{run(c).spe=false}})]}),
  K('vlan','Vlan commands','Supprime un VLAN (ses ports deviennent inactifs !).',{ch:[A('vlist','ISL VLAN IDs 1-1005','Numéro(s) du VLAN.',{run:(c,a)=>{for(const v of VL.parse(a[2])){if(v===1||(v>=1002&&v<=1005)){c.out(`%Default VLAN ${v} may not be deleted.`);continue}delete c.d.cfg.vlans[v]}changed(c)}})]})]}),
 K('service','Modify use of network based services','Services du switch.',{ch:[K('password-encryption','Encrypt system passwords','Chiffre (faiblement, type 7) les mots de passe affichés dans la configuration.',{run:c=>{run(c).spe=true}})]}),
 K('vlan','Vlan commands','Crée un VLAN (ou le modifie) et entre dans son mode.',{ch:[A('vlist','ISL VLAN IDs 1-1005','Numéro du VLAN (ex. 10) ; plusieurs : 10,20.',{run:(c,a)=>{const L=[...VL.parse(a[1])];for(const v of L)if(!(v>=1002&&v<=1005))ensureVlan(c,v);enter(c,'vlan',{vls:L.filter(v=>c.d.cfg.vlans[v]),ifs:null});c.changed&&c.changed()}})]})];

const TREES={user:U,priv:P,config:C,if:[...IFCMD('if'),IFKW()],range:[...IFCMD('range'),IFKW()],svi:[...SVICMD,IFKW()],vlan:VLANCMD,line:LINECMD};
for(const k in TREES)TREES[k].sort((a,b)=>(a.k||'~').localeCompare(b.k||'~'));

/* ---------- actions ---------- */
function confT(c){enter(c,'config');c.out('Enter configuration commands, one per line.  End with CNTL/Z.')}
function save(c){c.out('Building configuration...');c.d.cfg.start=clone(c.d.cfg.run);c.out('[OK]');c.changed&&c.changed()}
function logout(c){enter(c,'off',{ifs:null});c.out('');c.out(`${c.d.name} con0 is now available`);c.out('');c.out('');c.out('');c.out('');c.out('');c.out('Press RETURN to get started.')}
function reload(c){const go=()=>c.ask('Proceed with reload? [confirm]',v=>{if(v===''||/^y/i.test(v)){c.busy(true);c.net.sch.at(1500,()=>{SW.reload(c.net,c.d);c.d.cli={mode:'off',h:[]};
   ['','C2960 Boot Loader (simulation)','Loading flash:/c2960-simulated.bin...','##########################################','','Simulated IOS starting...','',`${c.d.cfg.start?'Configuration loaded from startup-config.':'No startup configuration found : factory defaults.'}`,'','Press RETURN to get started!'].forEach(x=>c.out(x));c.busy(false,{reload:1});c.changed&&c.changed()})}});
 if(modified(c.d)){const q=()=>c.ask('System configuration has been modified. Save? [yes/no]:',v=>{if(/^y(es?)?$/i.test(v)){save(c);go()}else if(/^no?$/i.test(v))go();else{c.out("% Please answer 'yes' or 'no'.");q()}});q()}else go()}
function doCmd(c,line){const cli=c.d.cli,m=cli.mode;cli.mode='priv';const r=execIn(c,P,line,'do ');if(cli.mode==='priv')cli.mode=m;else if(cli.mode!=='off'&&cli.mode!=='user')cli.mode=m;return r}

/* ---------- explications en français ---------- */
const WAY={user:'Ferme la session (exit) puis rouvre-la',priv:'Tape <code>enable</code>',config:'Depuis le mode # : <code>configure terminal</code>',if:'Depuis (config)# : <code>interface fa0/1</code> (le port voulu)',svi:'Depuis (config)# : <code>interface vlan 1</code>',vlan:'Depuis (config)# : <code>vlan 10</code>',line:'Depuis (config)# : <code>line console 0</code> ou <code>line vty 0 15</code>'};
const LATER=[[/^(router|ip routing|ip route|show ip ospf|show ip protocols|ip helper|ip dhcp|show ip dhcp|encapsulation)/i,'Cette commande sert sur un routeur ou un switch multicouche : ils arrivent aux étapes 3 et 4 du simulateur.'],
 [/^(show spanning|spanning-tree mode|spanning-tree vlan|standby|show standby)/i,'STP et HSRP arrivent à l’étape 5 du simulateur.']];
function lev(a,b){const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]}
function explain(c,line,T,r){const cli=c.d.cli,m=cli.mode,esc=s=>String(s).replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]));
 for(const[re,msg]of LATER)if(re.test(line.trim()))return msg;
 if(r.err==='ambiguous')return`Plusieurs commandes commencent par « <b>${esc(T[r.i].w)}</b> » : ${r.cands.map(x=>'<code>'+x+'</code>').join(', ')}. Tape une ou deux lettres de plus.`;
 if(r.err==='incomplete'){const ch=(r.node&&r.node.ch||[]).map(LBL).slice(0,8);return`Il manque la suite de la commande. Ajoute un espace et <code>?</code> pour voir ce qui est attendu${ch.length?' : '+ch.map(x=>'<code>'+esc(x)+'</code>').join(', '):''}.`}
 /* la commande existe-t-elle dans un autre mode ? */
 const order=['priv','config','if','vlan','line','svi','user'];
 for(const k of order){if(k===m)continue;const t=walk(c,TREES[k],T);if(t.ok){
   if((m==='config'||m==='if'||m==='range'||m==='svi'||m==='vlan'||m==='line')&&k==='priv')return`<code>${esc(line.trim())}</code> se tape en mode privilégié (#). En configuration, ajoute <b>do</b> devant : <code>do ${esc(line.trim())}</code>.`;
   return`Cette commande existe, mais en <b>${MODES[k].nom}</b> (invite <code>${MODES[k].p}</code>). Tu es en ${MODES[m].nom} (<code>${MODES[m].p}</code>). ${WAY[k]}.`}}
 const bad=T[r.i];if(!bad)return'';const lv=r.level||[];
 const num=lv.find(n=>n.t==='num');if(num&&/^\d+$/.test(bad.w))return`Valeur hors limites : ici il faut un nombre entre ${num.r[0]} et ${num.r[1]}.`;
 if(lv.some(n=>n.t==='ip'))return`« ${esc(bad.w)} » n’est pas une adresse IP valide (4 nombres de 0 à 255 séparés par des points).`;
 if(lv.some(n=>n.t==='slot'))return`Le port « ${esc(bad.w)} » n’existe pas sur ce switch : FastEthernet 0/1 à 0/24, GigabitEthernet 0/1 et 0/2.`;
 if(lv.some(n=>n.t==='range'))return'Plage de ports mal écrite. Exemple : <code>interface range fa0/1 - 10</code> ou <code>interface range fa0/1 - 5 , fa0/10</code>.';
 if(lv.some(n=>n.t==='vlist'))return'Liste de VLAN mal écrite : un numéro de 1 à 4094, ou une liste comme <code>10,20</code> ou <code>10-20</code>.';
 const kws=lv.filter(n=>n.t==='kw').map(n=>n.k);const best=kws.map(k=>[k,lev(bad.w.toLowerCase(),k.toLowerCase().slice(0,Math.max(bad.w.length,3)))]).sort((a,b)=>a[1]-b[1])[0];
 const before=line.slice(0,bad.at).trim();
 return`Le mot « <b>${esc(bad.w)}</b> » n’est pas accepté à cet endroit${r.i===0?` en ${MODES[m].nom}`:''}.${best&&best[1]<=2?` Voulais-tu dire <code>${esc(best[0])}</code> ?`:''} Tape <code>${esc(before?before+' ':'')}?</code> pour voir les choix possibles.`}

/* ---------- exécution d'une ligne ---------- */
function execIn(c,roots,line,pre=''){const T=tokens(line);c.line=line;if(!T.length)return{ok:1};
 const r=walk(c,roots,T);
 if(r.ok){r.node.run(c,r.args,r);const fr=r.node.fr;return{ok:1,fr,node:r.node}}
 const cli=c.d.cli;
 /* en sous-mode de configuration, IOS essaie aussi la commande en configuration globale */
 if(['if','range','svi','vlan','line'].includes(cli.mode)&&!pre){const r2=walk(c,C,T);if(r2.ok){const keep=cli.mode;enter(c,'config',{ifs:null,vl:null,ln:null});r2.node.run(c,r2.args,r2);return{ok:1,fr:r2.node.fr+` <i>(commande de configuration globale : tu as quitté le mode ${MODES[keep].nom})</i>`}}}
 const pl=pre.length+promptOf(c.d).length;
 if(r.err==='ambiguous')c.out(`% Ambiguous command:  "${line.trim()}"`);
 else if(r.err==='incomplete')c.out('% Incomplete command.');
 else if(r.i===0&&T.length===1&&(cli.mode==='user'||cli.mode==='priv')&&!pre){c.out(`Translating "${T[0].w}"`+(run(c).dl?'...domain server (255.255.255.255)':''));c.out('% Unknown command or computer name, or unable to find computer address')}
 else{c.out(' '.repeat(pl+T[r.i].at)+'^');c.out("% Invalid input detected at '^' marker.")}
 c.out('');return{err:r.err,fr:explain(c,line,T,r)}}
function promptOf(d){const m=d.cli?d.cli.mode:'off';return m==='off'?'':d.name+MODES[m].p}
function treeOf(d){return TREES[d.cli.mode]||[]}
function ensure(d){if(!d.cli)d.cli={mode:'off',h:[]};return d.cli}

const IOS={MODES,TREES,tokens,walk,
 prompt:promptOf,
 exec(c,line){const d=c.d,cli=ensure(d);
  if(cli.mode==='off'){const R=run(c);const go=()=>{enter(c,'user');if(R.motd)c.out(R.motd)};c.out('');
   if(R.con.login&&R.con.pw){c.out('User Access Verification');c.out('');let n=0;const q=()=>c.ask('Password:',v=>{if(v===R.con.pw)go();else if(++n<3)q();else{c.out('% Bad passwords');}},{pw:1});q()}else go();return{ok:1,fr:'Session ouverte en <b>mode utilisateur</b> (<code>&gt;</code>). Tape <code>enable</code> pour passer en mode privilégié.'}}
  if(line.trim()){cli.h=cli.h||[];cli.h.push(line.trim());if(cli.h.length>50)cli.h.shift()}
  return execIn(c,treeOf(d),line)},
 /* aide « ? » : renvoie {lines (texte IOS), fr:[[mot, explication]]} */
 help(c,line){const d=c.d;ensure(d);if(d.cli.mode==='off')return{lines:[],fr:[]};c.line=line;const T=tokens(line),space=!line.length||/\s$/.test(line);
  let level=treeOf(d),node=null;const done=space?T:T.slice(0,-1);
  if(done.length){const r=walk(c,level,done);if(r.err==='invalid'||r.err==='ambiguous'||r.err==='empty'){return{lines:[' '.repeat(promptOf(d).length+done[r.i].at)+'^',"% Invalid input detected at '^' marker."],fr:[],err:1}}
   node=r.node;level=node.ch||[];if(r.node.t==='line'||r.node.t==='range')level=[]}
  if(!space){const part=T[T.length-1].w.toLowerCase();const L=level.filter(n=>n.t==='kw'&&n.k.toLowerCase().startsWith(part));
   if(!L.length)return{lines:['% Unrecognized command'],fr:[]};return{lines:[L.map(n=>n.k).join('  ')],fr:L.map(n=>[n.k,n.fr])}}
  const L=level.map(n=>[LBL(n),n.en,n.fr]);if(node&&node.run)L.push(['<cr>','','Tu peux valider la commande telle quelle (touche Entrée).']);if(node&&(node.t==='line'))L.unshift([LBL(node),node.en,node.fr]);
  const w=Math.max(10,...L.map(x=>x[0].length))+2;return{lines:L.map(x=>'  '+x[0].padEnd(w)+x[1]),fr:L.map(x=>[x[0],x[2]])}},
 /* Tab : complète le dernier mot s'il n'y a qu'une possibilité */
 complete(c,line){const d=c.d;ensure(d);if(!line||/\s$/.test(line))return line;c.line=line;const T=tokens(line);let level=treeOf(d);
  if(T.length>1){const r=walk(c,level,T.slice(0,-1));if(!r.node||r.err&&r.err!=='incomplete'&&!r.ok)return line;level=r.node.ch||[]}
  const last=T[T.length-1],L=level.filter(n=>n.t==='kw'&&n.k.toLowerCase().startsWith(last.w.toLowerCase()));
  if(L.length!==1)return line;return line.slice(0,last.at)+L[0].k+' '},
 state(d){ensure(d);return{mode:d.cli.mode,...MODES[d.cli.mode]}},
 showRun,buildCfg,t7
};
S.IOS=IOS;
})(typeof window!=='undefined'?window:globalThis);
