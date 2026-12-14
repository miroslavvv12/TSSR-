/* Simulateur réseau — terminal style Cisco IOS (moteur original).
   Arbre de commandes par mode ; chaque nœud : {t: type, k: mot-clé, en: aide anglaise (affichée par « ? »), fr: explication en français, ch: suite, run}.
   Types : kw (mot-clé, abréviations acceptées) · num (r=[min,max]) · word · line (reste de la ligne) · ip · slot (n° de port 0/N) · range (liste de ports) · vlist (liste de VLAN).
   API : SIMU.IOS.exec(ctx, ligne) · help(ctx, ligne) · complete(ctx, ligne) · prompt(d) · start(ctx).
   ctx = {net, d, out(texte, surLaMêmeLigne), ask(invite, cb, {pw}), coach(html), changed()}. État de la session : d.cli. */
(function(G){
const S=G.SIMU;if(!S)return;
const {ip,VL,ROLES,L3,clone,RT}=S;const SW=ROLES.switch,RTR=ROLES.router;
const KIND=d=>d.type==='router'?'r':d.type==='mls'?'mls':'sw';
const routingOn=d=>!!(d.role.routing&&d.role.routing(d));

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
 line:{p:'(config-line)#',nom:'Configuration de ligne',fr:'Accès console ou à distance (vty) : mot de passe, login.'},
 rif:{p:'(config-if)#',nom:'Configuration d’interface',fr:'Réglages de l’interface du routeur : <code>ip address</code>, <code>no shutdown</code> (les interfaces d’un routeur sont éteintes au départ), <code>clock rate</code> côté DCE d’une liaison série.'},
 subif:{p:'(config-subif)#',nom:'Sous-interface',fr:'Une « interface virtuelle » dans un port physique, pour un VLAN : d’abord <code>encapsulation dot1Q N</code>, puis <code>ip address</code>. C’est le « router-on-a-stick ».'},
 ospf:{p:'(config-router)#',nom:'Configuration du routage OSPF',fr:'Réglages d’OSPF : <code>network</code> réseau + masque générique + <code>area</code> (la zone, 0 = zone principale), <code>router-id</code>, <code>passive-interface</code> (vers les PC), <code>default-information originate</code>.'},
 dhcp:{p:'(dhcp-config)#',nom:'Pool DHCP',fr:'Ce que le serveur DHCP donnera aux PC : <code>network</code> (réseau + masque), <code>default-router</code> (la passerelle), <code>dns-server</code>, <code>domain-name</code>. Les adresses à ne pas donner : <code>ip dhcp excluded-address</code> en configuration globale.'},
 nacls:{p:'(config-std-nacl)#',nom:'ACL standard nommée',fr:'Tu tapes les lignes de l’ACL : <code>permit</code> ou <code>deny</code> + adresse source (et masque générique). Elles sont lues dans l’ordre ; à la fin, tout ce qui n’a pas été autorisé est refusé.'},
 nacle:{p:'(config-ext-nacl)#',nom:'ACL étendue nommée',fr:'Tu tapes les lignes de l’ACL : <code>permit</code> ou <code>deny</code> + protocole + source + destination (+ port). Lues dans l’ordre ; à la fin, refus implicite de tout le reste.'},
 router:{p:'(config-router)#',nom:'Configuration du routage RIP',fr:'Réglages du protocole RIP : <code>version 2</code>, <code>network</code> (les réseaux branchés sur ce routeur), <code>no auto-summary</code>, <code>passive-interface</code>.'}
};

/* ---------- constructeurs de nœuds ---------- */
const H={glob:[],line0:[],line:[],swif:[],rt:[],proto:[],rif:[]};/* points d'accroche pour les modules ajoutés (acces.js) */
const K=(k,en,fr,o={})=>Object.assign({t:'kw',k,en,fr},o);
const A=(t,en,fr,o={})=>Object.assign({t,en,fr},o);
const LBL=n=>n.t==='kw'?n.k:n.t==='num'?`<${n.r[0]}-${n.r[1]}>`:n.t==='ip'?'A.B.C.D':n.t==='line'?'LINE':n.t==='slot'?'<0-9>':n.t==='range'?'<0-9>':n.t==='vlist'?'WORD':'WORD';

/* ---------- découpage de la ligne ---------- */
const IFT=[['FastEthernet','Fa'],['GigabitEthernet','Gi'],['Serial','Se'],['Loopback','Lo']];
function tokens(line){const T=[];const re=/\S+/g;let m;while((m=re.exec(line))){const w=m[0],at=m.index;
  const s=/^([a-zA-Z]+)(\d+\/\d+(?:\/\d+)?(?:\.\d+)?)$/.exec(w)||/^(lo|loo|loop|loopb|loopba|loopbac|loopback)(\d+)$/i.exec(w);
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
  case'slot':{const m=(n.sub?/^(\d+\/\d+(?:\/\d+)?)(?:\.(\d+))?$/:/^(\d+\/\d+(?:\/\d+)?)$/).exec(t);if(!m||!c.d.ports[n.pre+m[1]])return null;if(m[2]!=null&&(+m[2]<1||+m[2]>4094))return null;return{n:1,v:n.pre+m[1]+(m[2]!=null?'.'+(+m[2]):'')}}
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
const canon=o=>Array.isArray(o)?'['+o.map(canon).join(',')+']':o&&typeof o==='object'?'{'+Object.keys(o).sort().filter(k=>o[k]!==undefined).map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}':JSON.stringify(o);
function modified(d){const c=d.cfg;return canon(c.run)!==canon(Object.assign(d.role.defRun(d.type==='router'?'Router':'Switch'),c.start||{}))}

/* ---------- running-config ---------- */
function buildCfg(d,R){if(d.type==='router')return buildCfgR(d,R);const L=['!','version 15.0','no service timestamps log datetime msec','no service timestamps debug datetime msec',(R.spe?'':'no ')+'service password-encryption','!','hostname '+R.host,'!'];
 if(R.secret)L.push('enable secret 5 '+md5ish(R.secret));if(R.enpw)L.push('enable password '+(R.spe?'7 '+t7(R.enpw):R.enpw));if(R.secret||R.enpw)L.push('!');
 H.glob.forEach(f=>L.push(...f(R)));if(!R.dl)L.push('no ip domain-lookup','!');
 if(R.iprt)L.push('ip routing','!');
 {const T=R.stp||{mode:'pvst',prio:{},off:{}};L.push('spanning-tree mode '+(T.mode||'pvst'),'spanning-tree extend system-id');Object.keys(T.prio||{}).sort((a,b)=>a-b).forEach(v=>L.push(`spanning-tree vlan ${v} priority ${T.prio[v]}`));Object.keys(T.off||{}).sort((a,b)=>a-b).forEach(v=>L.push('no spanning-tree vlan '+v));L.push('!')}
 if(d.type==='mls')L.push(...dhcpCfg(R));
 for(const p in d.ports){const c=Object.assign({},S.IFDEF,R.ifs[p]||{});L.push('interface '+S.portLong(p));
  if(c.desc)L.push(' description '+c.desc);if(c.av!==1)L.push(' switchport access vlan '+c.av);if(c.nv!==1)L.push(' switchport trunk native vlan '+c.nv);
  if(c.al!=='all')L.push(' switchport trunk allowed vlan '+c.al);
  if(c.mode!=='auto')L.push(' switchport mode '+(c.mode==='desirable'?'dynamic desirable':c.mode));if(c.nonego)L.push(' switchport nonegotiate');H.swif.forEach(f=>L.push(...f(c,p,d)));
  if(c.shut)L.push(' shutdown');if(c.pf)L.push(' spanning-tree portfast');if(c.bg)L.push(' spanning-tree bpduguard enable');if(c.stc)L.push(' spanning-tree cost '+c.stc);if(c.spp!=null)L.push(' spanning-tree port-priority '+c.spp);L.push('!')}
 for(const v of Object.keys(R.svi).sort((a,b)=>a-b)){const s=R.svi[v];L.push('interface Vlan'+v);if(s.desc)L.push(' description '+s.desc);L.push(s.ip?` ip address ${s.ip} ${s.mask}`:' no ip address');(s.helper||[]).forEach(h=>L.push(' ip helper-address '+h));if(s.cost)L.push(' ip ospf cost '+s.cost);if(s.pri!=null)L.push(' ip ospf priority '+s.pri);if(s.shut)L.push(' shutdown');L.push('!')}
 if(R.iprt)L.push(...rtCfg(R));
 if(R.dgw)L.push('ip default-gateway '+R.dgw,'!');
 if(R.motd)L.push('banner motd ^C'+R.motd+'^C','!');
 const ln=(o)=>{const x=[];H.line0.forEach(f=>x.push(...f(o,R)));if(o.pw)x.push(' password '+(R.spe?'7 '+t7(o.pw):o.pw));if(o.ls)x.push(' logging synchronous');if(o.login)x.push(o.login==='local'?' login local':' login');H.line.forEach(f=>x.push(...f(o,R)));return x};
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
 for(const p in d.ports){const x=SW.ifc(d,p),st=x.shut?'disabled':SW.errd(d,p)?'err-disabled':c.net.portUp(d.id,p)?'connected':'notconnect',tr=SW.eff(c.net,d,p)==='trunk';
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
const cnt=(d,t)=>Object.keys(d.ports).filter(p=>p.startsWith(t)).length,hwm=d=>S.MODELS[d.type][d.cfg.model]||S.MODELS[d.type][S.DEFMODEL[d.type]];
const sn=(d,k)=>{let h=7;for(const ch of d.id+k)h=(h*31+ch.charCodeAt(0))>>>0;return'FTX'+(1500+h%400)+h.toString(36).toUpperCase().slice(0,4).padEnd(4,'X')};
/* show inventory (forme de la sortie IOS ; numéros de série inventés) */
function sInventory(c){const d=c.d,L=[],e=(n,ds,pid,vid,k)=>L.push(`NAME: "${n}", DESCR: "${ds}"`,`PID: ${pad(pid,18)}, VID: ${vid}, SN: ${sn(d,k)}`,'');
 if(d.type==='router'){e('CISCO2911/K9 chassis','CISCO2911/K9 chassis','CISCO2911/K9','V07 ','ch');const M=S.modsOf(d.cfg);for(let s=0;s<4;s++)if(M[s])e(`${S.MODS[M[s]].desc} on Slot 0 SubSlot ${s}`,S.MODS[M[s]].desc,M[s],'V01 ','s'+s)}
 else{const m=hwm(d);e('1',m.pid,m.pid,'V02 ','ch')}
 return L.join('\n')}
/* show cdp neighbors (CDP : annonces toutes les 60 s entre équipements Cisco ; ici, voisins dont le câble est branché) */
function sCdp(c){const d=c.d,net=c.net,ab=p=>p.replace(/^Fa/,'Fas ').replace(/^Gi/,'Gig ').replace(/^Se/,'Ser '),cap={router:'R B S I',switch:'S I',mls:'R S I'},plat={router:'C2900',switch:'2960',mls:'3560'};
 const L=['Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge','                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone','Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID'];
 for(const p in d.ports){const l=net.linkOf(d.id,p);if(!l||!net.cableUp(l)||!net.adminUp(d.id,p))continue;const o=net.peer(d.id,p),D=net.devs[o.d];if(!D||!D.ios||!net.adminUp(o.d,o.p))continue;
  L.push(pad(D.name,17)+pad(ab(p),18)+pad(String(120+(D.id.length*7)%50),11)+pad(cap[D.type],12)+pad(plat[D.type],10)+ab(o.p))}
 return L.join('\n')}
function sVersion(c){if(KIND(c.d)==='r')return`Cisco IOS Software, C2900 Software (simulation), Version 15.1\n\n${c.d.name} uptime is ${Math.floor(c.net.t/60000)} minutes\n\nCisco CISCO2911/K9 (simulated) processor\n${cnt(c.d,'Gi')} Gigabit Ethernet interfaces\n${cnt(c.d,'Se')?cnt(c.d,'Se')+' Low-speed serial(sync/async) network interface(s)\n':''}Configuration register is 0x2102`;if(KIND(c.d)==='mls')return`Simulated ${hwm(c.d).nom} multilayer switch (TSSR simulator)\nIOS-style software, Version 12.2 (simulation)\n\n${c.d.name} uptime is ${Math.floor(c.net.t/60000)} minutes\n\n${Object.keys(c.d.ports).length} Ethernet interfaces\nBase ethernet MAC Address       : ${c.d.cpu}\nConfiguration register is 0xF`;return`Simulated ${hwm(c.d).nom} switch (TSSR simulator)\nIOS-style software, Version 15.0 (simulation)\n\n${c.d.name} uptime is ${Math.floor(c.net.t/60000)} minutes\n\n${Object.keys(c.d.ports).length} Ethernet interfaces (${cnt(c.d,'Fa')} FastEthernet, ${cnt(c.d,'Gi')} GigabitEthernet)\nBase ethernet MAC Address       : ${c.d.cpu}\nConfiguration register is 0xF`}

/* ---------- ping et traceroute IOS ---------- */
function iosPing(c,dst){const d=c.d,net=c.net;const D=ip.n(dst);
 c.out('Type escape sequence to abort.');c.out(`Sending 5, 100-byte ICMP Echos to ${ip.s(D)}, timeout is 2 seconds:`);c.out('');let i=0,ok=0,u=0;const rt=[];c.busy(true);
 const one=()=>{L3.echo(net,d,D,255,r=>{if(r&&r.type===0){ok++;rt.push(Math.round(r.rtt));c.out('!',1)}else{if(r&&r.type===3)u++;c.out(r&&r.type===3?'U':'.',1)}
   if(++i<5)net.sch.at(r&&r.fail?2000:r&&r.type===0?0:0,one);
   else{c.out(`Success rate is ${ok*20} percent (${ok}/5)`+(ok?`, round-trip min/avg/max = ${Math.min(...rt)}/${Math.round(rt.reduce((a,b)=>a+b,0)/ok)}/${Math.max(...rt)} ms`:''));c.busy(false,{ping:{ok,dst:ip.s(D),u}})}},2000)};one()}
function iosTrace(c,dst){const d=c.d,net=c.net,D=ip.n(dst);c.out('Type escape sequence to abort.');c.out(`Tracing the route to ${ip.s(D)}`);c.out('');let ttl=1;c.busy(true);
 const hop=()=>{const res=[];const probe=k=>{L3.echo(net,d,D,ttl,r=>{res.push(r);if(k<2)probe(k+1);else{const f=(res.find(x=>x&&!x.fail)||{}).from;
   const un=res.some(x=>x&&x.type===3);
   c.out(`  ${ttl} `+(f!=null?ip.s(f)+' '+res.map(x=>x&&!x.fail?(x.type===3?'!N':Math.round(x.rtt)+' msec'):'*').join(' '):res.map(()=>'*').join('    ')));
   if(f===D||un||ttl>=30||res.every(x=>x&&x.fail))c.busy(false);else{ttl++;hop()}}},2000)};probe(0)};hop()}

/* ---------- arbres de commandes ---------- */
const IP_ARG=(fr,run)=>A('ip','Destination address',fr,{run});
const PING=K('ping','Send echo messages','Teste la communication avec une adresse (5 échos ICMP : ! = réponse, . = rien).',{ch:[IP_ARG('Adresse à tester.',(c,a)=>iosPing(c,a[1]))]});
const TRACE=K('traceroute','Trace route to destination','Montre les équipements traversés jusqu’à une adresse.',{ch:[IP_ARG('Adresse à atteindre.',(c,a)=>iosTrace(c,a[1]))]});
const IFSEL=(fr)=>[K('FastEthernet','FastEthernet IEEE 802.3','Port FastEthernet (100 Mbit/s) : Fa0/1 à Fa0/24.',{ch:[A('slot','FastEthernet interface number','Numéro du port, ex. 0/1.',{pre:'Fa',run:fr})]}),
 K('GigabitEthernet','GigabitEthernet IEEE 802.3z','Port GigabitEthernet (1 Gbit/s) : Gi0/1 ou Gi0/2.',{ch:[A('slot','GigabitEthernet interface number','Numéro du port, ex. 0/1.',{pre:'Gi',run:fr})]})];
const out=(c,s)=>{c.out(s);};
function SHOW(priv,kind){const ch=[
 K('arp','ARP table','Table ARP du switch (adresses IP ↔ MAC connues par son interface VLAN).',{run:c=>out(c,sArp(c))}),
 K('history','Display the session command history','Les dernières commandes tapées.',{run:c=>out(c,(c.d.cli.h||[]).slice(-10).map(x=>'  '+x).join('\n'))}),
 K('interfaces','Interface status and configuration','État détaillé des ports (ou d’un seul port).',{run:c=>out(c,Object.keys(c.d.ports).map(p=>sIf1(c,p)).join('\n'))
  ,ch:[...IFSEL((c,a)=>out(c,sIf1(c,a[a.length-1]))).map(n=>Object.assign({},n,{ch:n.ch.map(s=>Object.assign({},s,{run:(c,a)=>out(c,sIf1(c,a[a.length-1]))}))}))
   ,K('Vlan','Catalyst Vlans','Interface VLAN (adresse de gestion).',{ch:[A('num','Vlan interface number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>{const r=sIfVlan(c,String(a[a.length-1]));out(c,r||'% Invalid input detected')}})]})
   ,K('status','Show interface line status','Tableau : chaque port, son état (connected / notconnect / disabled) et son VLAN.',{run:c=>out(c,sStatus(c))})
   ,K('trunk','Show interface trunk information','Les ports en trunk, leur VLAN natif et les VLAN autorisés.',{run:c=>out(c,sTrunk(c))})]}),
 K('ip','IP information','Informations IP.',{ch:[K('arp','IP ARP table','Table ARP.',{run:c=>out(c,sArp(c))}),
   K('interface','IP interface status and configuration','État IP des interfaces.',{ch:[K('brief','Brief summary of IP status and configuration','Tableau résumé : chaque interface, son adresse, son état (up/down).',{run:c=>out(c,sIpBrief(c))})]}),
   K('protocols','IP routing protocol process parameters and statistics','Les protocoles de routage actifs (RIP : version, réseaux annoncés, voisins).',{run:c=>out(c,sProt(c))}),
   ROUTEKW('Sur un switch de niveau 2 : la passerelle par défaut du switch. Sur un switch multicouche avec ip routing : la table de routage.')]}),
 K('mac','MAC configuration','Table d’adresses MAC.',{ch:[K('address-table','MAC forwarding table','Table MAC : quelle adresse est derrière quel port, par VLAN.',{run:(c,a)=>out(c,sMac(c,a)),
   ch:[K('dynamic','dynamic entry type','Seulement les adresses apprises.',{run:(c,a)=>out(c,sMac(c,a))}),K('vlan','VLAN keyword','Seulement un VLAN.',{ch:[A('num','VLAN number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>out(c,sMac(c,a))})]}),
    K('interface','interface keyword','Seulement un port.',{ch:IFSEL((c,a)=>out(c,sMac(c,a)))})]})]}),
 K('version','System hardware and software status','Modèle, version, adresse MAC du switch.',{run:c=>out(c,sVersion(c))}),K('inventory','Show the physical inventory','Matériel : modèle exact et numéro de série.',{run:c=>out(c,sInventory(c))}),K('cdp','CDP information','Voisins Cisco directement reliés (CDP) : nom, port local, port d’en face.',{ch:[K('neighbors','CDP neighbor entries','Tableau des voisins : Device ID, Local Intrfce, Port ID.',{run:c=>out(c,sCdp(c))})]}),
 K('vlan','VTP VLAN status','Les VLAN, leur nom et leurs ports access.',{run:c=>out(c,sVlanBrief(c,1)),ch:[K('brief','VTP all VLAN status in brief','Tableau des VLAN : numéro, nom, ports access de chacun (les trunks n’y figurent pas).',{run:c=>out(c,sVlanBrief(c))})]})];
 if(priv)ch.push(K('running-config','Current operating configuration','Configuration en cours (en mémoire vive) : perdue au redémarrage si elle n’est pas sauvegardée.',{run:c=>out(c,showRun(c.d))}),
  K('startup-config','Contents of startup configuration','Configuration de démarrage (sauvegardée), chargée au redémarrage.',{run:c=>{const s=c.d.cfg.start;out(c,s?`Using ${buildCfg(c.d,s).length} bytes\n${buildCfg(c.d,s)}`:'startup-config is not present')}}));
 ch.sort((a,b)=>a.k.localeCompare(b.k));return K('show','Show running system information','Affiche des informations (état, tables, configuration). Ne modifie rien.',{ch})}

function enter(c,mode,o={}){Object.assign(c.d.cli,{mode},o)}
const EXITEND=[K('exit','Exit from configuration mode','Remonte d’un niveau (ici : retour en configuration globale).',{run:c=>enter(c,'config',{ifs:null,vl:null,ln:null})}),
 K('end','Exit to privileged EXEC mode','Revient directement au mode privilégié (#).',{run:c=>{enter(c,'priv',{ifs:null,vl:null,ln:null});c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration (ex. do show vlan brief).',{ch:[A('line','Exec Command','La commande à lancer.',{run:(c,a)=>doCmd(c,a[1])})]})];

const mkU=k=>[K('enable','Turn on privileged commands','Passe en mode privilégié (#).',{run:c=>{const R=run(c);if(!R.secret&&!R.enpw){if(c.vty){c.out('% No password set');c.err='À distance (Telnet / SSH), IOS refuse <code>enable</code> tant qu’aucun <code>enable secret</code> n’est configuré : c’est une protection.';return}enter(c,'priv');return}let n=0;
  const tryPw=()=>c.ask('Password:',v=>{if(v===(R.secret||R.enpw)){enter(c,'priv');c.changed&&c.changed(1)}else if(++n<3)tryPw();else c.out(R.secret?'% Bad secrets':'% Access denied')},{pw:1});tryPw()}}),
 K('exit','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),K('logout','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),
 PING,k==='r'?SHOWR(false):SHOW(false,k),TRACE];
const mkP=k=>[...(k==='r'?[]:[K('clear','Reset functions','Remet à zéro une table.',{ch:[K('mac','MAC configuration','Table MAC.',{ch:[K('address-table','MAC forwarding table','Table MAC.',{ch:[K('dynamic','dynamic entry type','Efface les adresses MAC apprises (le switch les réapprendra).',{run:c=>{c.d.mac={}}})]})]})]})]),
 K('configure','Enter configuration mode','Passe en configuration globale. Forme courte : conf t.',{run:c=>c.ask('Configuring from terminal, memory, or network [terminal]? ',v=>{if(!v||'terminal'.startsWith(v.toLowerCase()))confT(c);else c.out('?Must be "terminal", "memory" or "network"')}),
  ch:[K('terminal','Configure from the terminal','Configuration depuis le clavier (le cas normal).',{run:c=>confT(c)})]}),
 K('copy','Copy from one file to another','Copie un fichier de configuration.',{ch:[K('running-config','Copy from current system configuration','La configuration en cours…',{ch:[K('startup-config','Copy to startup configuration','… vers celle de démarrage : c’est la SAUVEGARDE. Sans elle, tout est perdu au redémarrage.',{run:c=>c.ask('Destination filename [startup-config]? ',()=>save(c))})]})]}),
 K('disable','Turn off privileged commands','Revient au mode utilisateur (>).',{run:c=>enter(c,'user')}),
 K('erase','Erase a filesystem','Efface un fichier.',{ch:[K('startup-config','Erase contents of configuration memory','Efface la configuration de démarrage (le switch redémarrera « vide »).',{run:c=>c.ask('Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]',v=>{if(v===''||/^y/i.test(v)){c.d.cfg.start=null;c.out('[OK]');c.out('Erase of nvram: complete');c.out('%SYS-7-NV_BLOCK_INIT: Initialized the geometry of nvram');c.changed&&c.changed()}})})]}),
 K('exit','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),
 PING,K('reload','Halt and perform a cold restart','Redémarre le switch : il recharge la configuration de démarrage.',{run:c=>reload(c)}),
 k==='r'?SHOWR(true):SHOW(true,k),TRACE,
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

/* ---------- routeur et switch multicouche : routage ---------- */
const LG=n=>S.portLong(n);
const hms=ms=>{const s=Math.floor(ms/1000);return[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
function ROUTEKW(fr){const go=f=>c=>out(c,routingOn(c.d)?sRouteFull(c,f):sRoute(c));
 return K('route','IP routing table',fr,{run:go(null),ch:[K('connected','Connected','Seulement les réseaux branchés directement (C) et les adresses du routeur (L).',{run:go('C')}),
  K('rip','Routing Information Protocol (RIP)','Seulement les routes apprises par RIP (R).',{run:go('R')}),K('static','Static routes','Seulement les routes statiques (S).',{run:go('S')}),K('ospf','Open Shortest Path First (OSPF)','Seulement les routes apprises par OSPF (O).',{run:go('O')}),K('eigrp','Enhanced Interior Gateway Routing Protocol (EIGRP)','Seulement les routes apprises par EIGRP (D, D EX).',{run:go('D')})]})}
function sRouteFull(c,f){const T=RT.table(c.net,c.d),df=T.find(r=>r.p===0);
 const L=['Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP','       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area','       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2','       E1 - OSPF external type 1, E2 - OSPF external type 2, E - EGP','       i - IS-IS, L1 - IS-IS level-1, L2 - IS-IS level-2, ia - IS-IS inter area','       * - candidate default, U - per-user static route, o - ODR','       P - periodic downloaded static route','',
  df?`Gateway of last resort is ${df.nh!=null?ip.s(df.nh):'0.0.0.0'} to network 0.0.0.0`:'Gateway of last resort is not set',''];
 const rows=T.filter(r=>!f||r.c===f);
 const line=(r,w)=>{const code=(r.c+(r.p===0?'*':'')+(r.sub==='E2'?'E2':r.sub==='IA'?' IA':r.sub==='EX'?(r.p===0?'EX':' EX'):'')).padEnd(w),dst=`${ip.s(r.n)}/${r.p}`;
  if(r.c==='C'||r.c==='L')return`${code}${dst} is directly connected, ${LG(r.i.n)}`;
  if(r.c==='S')return r.nh==null?`${code}${dst} is directly connected, ${LG(r.ifn)}`:`${code}${dst} [${r.ad}/0] via ${ip.s(r.nh)}${r.ifn?', '+LG(r.ifn):''}`;
  return`${code}${dst} [${r.ad}/${r.m}] via ${ip.s(r.nh)}, ${hms(c.net.t-r.t)}, ${LG(r.i.n)}`};
 const G={};for(const r of rows.filter(r=>r.p>0)){const mj=RT.major(r.n);(G[mj.n]=G[mj.n]||{mj,L:[]}).L.push(r)}
 for(const g of Object.values(G).sort((a,b)=>a.mj.n-b.mj.n)){g.L.sort((a,b)=>a.n-b.n||a.p-b.p);
  if(g.L.length===1&&g.L[0].p===g.mj.p){L.push(line(g.L[0],6));continue}
  const M=new Set(g.L.map(r=>r.p));L.push(M.size===1?`      ${ip.s(g.mj.n)}/${[...M][0]} is subnetted, ${g.L.length} subnets`:`      ${ip.s(g.mj.n)}/${g.mj.p} is variably subnetted, ${g.L.length} subnets, ${M.size} masks`);
  g.L.forEach(r=>L.push(line(r,9)))}
 rows.filter(r=>r.p===0).forEach(r=>L.push(line(r,6)));return L.join('\n')}
function sProt(c){return[...H.proto.map(f=>f(c)),sOspfProt(c),sRipProt(c)].filter(Boolean).join('\n\n')}
function sRipProt(c){const R=run(c).rip;if(!R||!routingOn(c.d))return'';const net=c.net,d=c.d,v=R.v,I=S.RIP.ifs(net,d),db=d.rip?Object.values(d.rip.db):[];
 const L=['Routing Protocol is "rip"','Outgoing update filter list for all interfaces is not set','Incoming update filter list for all interfaces is not set',
  `Sending updates every 30 seconds, next due in ${d.rip&&d.rip.tm?Math.max(0,Math.ceil((d.rip.tm.t-net.t)/1000)):30} seconds`,'Invalid after 180 seconds, hold down 180, flushed after 240','Redistributing: rip',
  `Default version control: send version ${v===2?2:1}, receive ${v===2?'2':v===1?'1':'any version'}`,'  Interface             Send  Recv  Triggered RIP  Key-chain'];
 I.filter(i=>!(R.pas||[]).includes(i.n)).forEach(i=>L.push(`  ${pad(LG(i.n),22)}${pad(v===2?2:1,6)}${v===2?'2':v===1?'1':'2 1'}`));
 L.push(R.auto===false?'Automatic network summarization is not in effect':'Automatic network summarization is in effect','Maximum path: 4','Routing for Networks:',...R.nets.slice().sort((a,b)=>a-b).map(n=>'\t'+ip.s(n)));
 if((R.pas||[]).length)L.push('Passive Interface(s):',...R.pas.map(p=>'\t'+LG(p)));
 const src={};db.forEach(e=>{if(!src[e.nh]||src[e.nh]<e.t)src[e.nh]=e.t});
 L.push('Routing Information Sources:','\tGateway         Distance      Last Update',...Object.entries(src).map(([g,t])=>`\t${pad(ip.s(+g),16)}${String(120).padStart(8)}      ${hms(net.t-t)}`),'Distance: (default is 120)');return L.join('\n')}
function rtCfg(R){const L=[];H.rt.forEach(f=>L.push(...f(R)));if(R.ospf){const o=R.ospf;L.push('router ospf '+o.pid);if(o.rid)L.push(' router-id '+o.rid);L.push(' log-adjacency-changes');(o.pas||[]).forEach(p=>L.push(' passive-interface '+LG(p)));o.nets.forEach(x=>L.push(` network ${ip.s(x.n)} ${ip.s(x.w)} area ${x.area}`));if(o.dio)L.push(' default-information originate'+(o.dio==='always'?' always':''));L.push('!')}if(R.rip){L.push('router rip');if(R.rip.v)L.push(' version '+R.rip.v);(R.rip.pas||[]).forEach(p=>L.push(' passive-interface '+LG(p)));
  R.rip.nets.slice().sort((a,b)=>a-b).forEach(n=>L.push(' network '+ip.s(n)));if(R.rip.dio)L.push(' default-information originate');if(R.rip.auto===false)L.push(' no auto-summary');L.push('!')}
 L.push('ip classless',...(S.NAT?S.NAT.cfg(R):[]));(R.routes||[]).forEach(r=>L.push(`ip route ${ip.s(r.n)} ${ip.s(ip.pMask(r.p))}${r.ifn?' '+LG(r.ifn):''}${r.nh!=null?' '+ip.s(r.nh):''}${r.ad&&r.ad!==1?' '+r.ad:''}`));L.push('!');if(S.ACL)L.push(...S.ACL.cfg(R));return L}
function buildCfgR(d,R){const L=['!','version 15.1','no service timestamps log datetime msec','no service timestamps debug datetime msec',(R.spe?'':'no ')+'service password-encryption','!','hostname '+R.host,'!'];
 if(R.secret)L.push('enable secret 5 '+md5ish(R.secret));if(R.enpw)L.push('enable password '+(R.spe?'7 '+t7(R.enpw):R.enpw));if(R.secret||R.enpw)L.push('!');
 L.push(...dhcpCfg(R));H.glob.forEach(f=>L.push(...f(R)));if(!R.dl)L.push('no ip domain-lookup','!');if(R.noRt)L.push('no ip routing','!');
 for(const n of RTR.names(d)){const c=RTR.ifc(d,n),sub=n.includes('.');L.push('interface '+LG(n));if(c.desc)L.push(' description '+c.desc);
  if(sub&&c.enc)L.push(` encapsulation dot1Q ${c.enc.v}${c.enc.nat?' native':''}`);L.push(c.ip?` ip address ${c.ip} ${c.mask}`:' no ip address');
  if(c.acin)L.push(' ip access-group '+c.acin+' in');if(c.acout)L.push(' ip access-group '+c.acout+' out');
  (c.helper||[]).forEach(h=>L.push(' ip helper-address '+h));if(c.nat)L.push(' ip nat '+(c.nat==='in'?'inside':'outside'));if(c.cost)L.push(' ip ospf cost '+c.cost);if(c.pri!=null)L.push(' ip ospf priority '+c.pri);
  if(c.sb)Object.keys(c.sb).sort((a,b)=>a-b).forEach(g=>{const x=c.sb[g];L.push(' standby '+g+' ip'+(x.ip?' '+x.ip:''));if(x.pri!=null&&x.pri!==100)L.push(` standby ${g} priority ${x.pri}`);if(x.pre)L.push(` standby ${g} preempt`)});
  if(c.bw)L.push(' bandwidth '+c.bw);if(!sub&&n.startsWith('Gi'))L.push(' duplex auto',' speed auto');if(c.clock)L.push(' clock rate '+c.clock);if(c.shut)L.push(' shutdown');L.push('!')}
 L.push(...rtCfg(R),'ip flow-export version 9','!');
 if(R.motd)L.push('banner motd ^C'+R.motd+'^C','!');
 const ln=o=>{const x=[];H.line0.forEach(f=>x.push(...f(o,R)));if(o.pw)x.push(' password '+(R.spe?'7 '+t7(o.pw):o.pw));if(o.ls)x.push(' logging synchronous');if(o.login)x.push(o.login==='local'?' login local':' login');H.line.forEach(f=>x.push(...f(o,R)));return x};
 L.push('line con 0',...ln(R.con),'!','line aux 0','!','line vty 0 4',...ln(R.vty),'!','!','end');return L.join('\n')}
function stR(c,n){const d=c.d,x=RTR.ifc(d,n),ph=n.split('.')[0];if(x.shut||RTR.ifc(d,ph).shut)return['administratively down','down'];if(n.startsWith('Lo'))return['up','up'];
 const l1=c.net.portUp(d.id,ph);return[l1?'up':'down',RTR.up(c.net,d,n)?'up':'down']}
function sIpBriefR(c){const L=['Interface              IP-Address      OK? Method Status                Protocol '];
 for(const n of RTR.names(c.d)){const x=RTR.ifc(c.d,n),[s,p]=stR(c,n);L.push(pad(LG(n),23)+pad(x.ip||'unassigned',16)+'YES '+pad(x.ip?'manual':'unset',7)+pad(s,22)+p)}return L.join('\n')}
function sIfR(c,n){if(n.startsWith('Lo')){const x=RTR.ifc(c.d,n),[s,p]=stR(c,n);return[`${LG(n)} is ${s}, line protocol is ${p}`,'  Hardware is Loopback',...(x.desc?['  Description: '+x.desc]:[]),...(x.ip?[`  Internet address is ${x.ip}/${ip.maskP(x.mask)}`]:[]),'  MTU 1514 bytes, BW 8000000 Kbit/sec, DLY 5000 usec,','  Encapsulation LOOPBACK, loopback not set'].join('\n')}const d=c.d,x=RTR.ifc(d,n),ph=n.split('.')[0],[s,p]=stR(c,n),P=d.ports[ph],se=ph.startsWith('Se'),sub=n.includes('.');
 const L=[`${LG(n)} is ${s}, line protocol is ${p}`,se?'  Hardware is HD64570':`  Hardware is ${sub?'PQUICC_FEC':'CN Gigabit Ethernet'}, address is ${P.mac} (bia ${P.mac})`];
 if(x.desc)L.push('  Description: '+x.desc);if(x.ip)L.push(`  Internet address is ${x.ip}/${ip.maskP(x.mask)}`);
 L.push(se?`  MTU 1500 bytes, BW ${x.bw||1544} Kbit/sec, DLY 20000 usec,`:`  MTU 1500 bytes, BW ${x.bw||1000000} Kbit/sec, DLY 10 usec,`,'     reliability 255/255, txload 1/255, rxload 1/255');
 if(sub)L.push(`  Encapsulation 802.1Q Virtual LAN, Vlan ID  ${x.enc?x.enc.v:1}`,'  ARP type: ARPA, ARP Timeout 04:00:00');
 else{L.push(se?'  Encapsulation HDLC, loopback not set, keepalive set (10 sec)':'  Encapsulation ARPA, loopback not set');if(!se)L.push('  Keepalive set (10 sec)',s==='up'?'  Full-duplex, 1Gb/s, media type is RJ45':'  Auto Duplex, Auto Speed, media type is RJ45');
  L.push('  ARP type: ARPA, ARP Timeout 04:00:00','  Last input 00:00:08, output 00:00:05, output hang never','  Queueing strategy: fifo',`     ${P.rx} packets input, ${P.rx*64} bytes, 0 no buffer`,'     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored, 0 abort',`     ${P.tx} packets output, ${P.tx*64} bytes, 0 underruns`,'     0 output errors, 0 collisions, 1 interface resets')}
 return L.join('\n')}
function sCtrl(c,n){const d=c.d,l=c.net.linkOf(d.id,n),x=RTR.ifc(d,n);const L=[`Interface ${LG(n)}`,'Hardware is PowerQUICC MPC860'];
 if(!l)L.push('No serial cable attached');else if(RTR.isDCE(c.net,d,n))L.push(x.clock?`DCE V.35, clock rate ${x.clock}`:'DCE V.35, no clock');else{const o=c.net.peer(d.id,n),D=c.net.devs[o.d];L.push(D.role.ifc(D,o.p).clock?'DTE V.35 TX and RX clocks detected.':'DTE V.35 clocks stopped.')}
 return L.join('\n')}
function SHOWR(priv){const ch=[
 K('arp','ARP table','Table ARP du routeur : adresses IP ↔ MAC de ses voisins sur chaque réseau.',{run:c=>out(c,sArp(c))}),
 K('controllers','Interface controllers status','État matériel d’un port série : côté DCE (qui donne l’horloge) ou DTE, et la valeur de clock rate.',{ch:[K('Serial','Serial','Port série.',{ch:[A('slot','Serial interface number','Numéro, ex. 0/0/0.',{pre:'Se',run:(c,a)=>out(c,sCtrl(c,a[a.length-1]))})]})]}),
 K('history','Display the session command history','Les dernières commandes tapées.',{run:c=>out(c,(c.d.cli.h||[]).slice(-10).map(x=>'  '+x).join('\n'))}),
 K('interfaces','Interface status and configuration','État détaillé des interfaces (ou d’une seule).',{run:c=>out(c,RTR.names(c.d).map(n=>sIfR(c,n)).join('\n')),ch:RIFSEL((c,a)=>{const n=a[a.length-1];if(!RTR.names(c.d).includes(n)){c.out('% Invalid input detected');return}out(c,sIfR(c,n))},true)}),
 K('ip','IP information','Informations IP.',{ch:[K('arp','IP ARP table','Table ARP.',{run:c=>out(c,sArp(c))}),
  K('interface','IP interface status and configuration','État IP des interfaces.',{ch:[K('brief','Brief summary of IP status and configuration','Tableau résumé : chaque interface, son adresse, son état (up/down). La 1re commande à taper pour vérifier un routeur.',{run:c=>out(c,sIpBriefR(c))})]}),
  K('protocols','IP routing protocol process parameters and statistics','Les protocoles de routage actifs (RIP : version, réseaux annoncés, voisins).',{run:c=>out(c,sProt(c))}),
  ROUTEKW('Table de routage : tous les réseaux que le routeur sait joindre, et par où (C connecté, S statique, R RIP).')]}),
 K('version','System hardware and software status','Modèle, version, interfaces du routeur.',{run:c=>out(c,sVersion(c))}),K('inventory','Show the physical inventory','Matériel : châssis et cartes branchées dans chaque emplacement (HWIC-2T…).',{run:c=>out(c,sInventory(c))}),K('cdp','CDP information','Voisins Cisco directement reliés (CDP) : nom, port local, port d’en face.',{ch:[K('neighbors','CDP neighbor entries','Tableau des voisins : Device ID, Local Intrfce, Port ID.',{run:c=>out(c,sCdp(c))})]})];
 if(priv)ch.push(K('running-config','Current operating configuration','Configuration en cours (en mémoire vive) : perdue au redémarrage si elle n’est pas sauvegardée.',{run:c=>out(c,showRun(c.d))}),
  K('startup-config','Contents of startup configuration','Configuration de démarrage (sauvegardée), chargée au redémarrage.',{run:c=>{const s=c.d.cfg.start;out(c,s?`Using ${buildCfg(c.d,s).length} bytes\n${buildCfg(c.d,s)}`:'startup-config is not present')}}));
 ch.sort((a,b)=>a.k.localeCompare(b.k));return K('show','Show running system information','Affiche des informations (état, tables, configuration). Ne modifie rien.',{ch})}

/* sélection d'une interface de routeur */
function RIFSEL(run_,sub,extra,lo){return[K('GigabitEthernet','GigabitEthernet IEEE 802.3z','Port GigabitEthernet du routeur : Gi0/0, Gi0/1 ou Gi0/2.',{ch:[A('slot','GigabitEthernet interface number','Numéro, ex. 0/0'+(sub?' (sous-interface : 0/0.10)':'')+'.',{pre:'Gi',sub,run:run_,ch:extra})]}),
 K('Serial','Serial','Port série (liaison WAN entre deux routeurs) : Se0/0/0, Se0/0/1 (carte HWIC-2T de l’emplacement 0), Se0/1/0… selon les cartes.',{ch:[A('slot','Serial interface number','Numéro, ex. 0/0/0.',{pre:'Se',sub,run:run_,ch:extra})]}),
 ...(lo?[K('Loopback','Loopback interface','Interface virtuelle, toujours active (sauf shutdown) : sert d’identifiant stable au routeur (router-id OSPF) ou à simuler un réseau.',{ch:[A('num','Loopback interface number','Numéro (ex. 0).',{r:[0,2147483647],run:(c,a)=>run_(c,a.slice(0,-1).concat('Lo'+a[a.length-1]))})]})]:[])]}
const ri=c=>RTR.ifc(c.d,c.d.cli.rif),rset=(c,k,v)=>RTR.setIf(c.d,c.d.cli.rif,k,v);
function IFKW_R(){return K('interface','Select an interface to configure','Choisit l’interface à configurer (g0/0, s0/0/0, ou g0/0.10 pour une sous-interface).',{ch:RIFSEL((c,a)=>{const n=a[a.length-1];
  if(n.startsWith('Lo')){if(!run(c).ifs[n]){run(c).ifs[n]={};c.d.ifSt[n]=false}enter(c,'rif',{rif:n,ifs:null});changed(c);return}
  if(n.includes('.')){if(!run(c).ifs[n]){if(n.startsWith('Se')){c.out('% Invalid input detected at \'^\' marker.');c.err='Une sous-interface .N se crée sur un port Ethernet (g0/0.10), pas sur un port série.';return}RTR.setIf(c.d,n,'sub',1);c.d.ifSt[n]=false}enter(c,'subif',{rif:n,ifs:null});changed(c)}
  else enter(c,'rif',{rif:n,ifs:null})},true,null,true)})}
const NOIF_R=K('interface','Select an interface to configure','Supprime une sous-interface (ex. no interface g0/0.10).',{ch:RIFSEL((c,a)=>{const n=a[a.length-1];if(!n.includes('.')&&!n.startsWith('Lo')){c.out('% Invalid input detected at \'^\' marker.');c.err='On ne peut supprimer que des sous-interfaces (avec un point, ex. g0/0.10) ou des loopbacks.';return}delete run(c).ifs[n];delete c.d.ifSt[n];changed(c)},true,null,true)});
function rShut(c,v){const n=c.d.cli.rif,was=ri(c).shut;rset(c,'shut',v);
 if(!n.includes('.')&&was!==v){const o=c.net.peer(c.d.id,n);if(!o||!c.net.adminUp(o.d,o.p))c.out(`%LINK-5-CHANGED: Interface ${LG(n)}, changed state to ${v?'administratively down':'down'}`)}changed(c)}
function rAddr(c,a,m){const n=c.d.cli.rif,p=ip.maskP(m),A_=ip.n(a);
 if(n.includes('.')&&!ri(c).enc){c.out('% Configuring IP routing on a LAN subinterface is only allowed if that\nsubinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q,\nor ISL vLAN.');c.err='Sur une sous-interface, il faut d’abord dire quel VLAN elle traite : <code>encapsulation dot1Q 10</code>, puis l’adresse IP.';return}
 if(p==null||p===0||(p<31&&(A_===ip.net(A_,p)||A_===ip.bcast(A_,p)))){c.out(`Bad mask ${p==null?'0x'+(ip.n(m)>>>0).toString(16).toUpperCase():'/'+p} for address ${a}`);c.err=p==null?'Le masque n’est pas valide (les bits à 1 doivent être à gauche : 255.255.255.0…).':`${a} est l’adresse du réseau ou de diffusion pour ce masque : choisis une adresse d’hôte.`;return}
 for(const x of RTR.names(c.d)){if(x===n)continue;const o=RTR.ifc(c.d,x),oa=ip.n(o.ip),op=ip.maskP(o.mask);if(oa==null||op==null)continue;const q=Math.min(p,op);
  if(ip.net(oa,q)===ip.net(A_,q)){c.out(`% ${ip.s(ip.net(A_,p))} overlaps with ${LG(x)}`);c.err=`Ce réseau est déjà utilisé par l’interface ${LG(x)} : chaque interface d’un routeur doit être dans un réseau différent.`;return}}
 rset(c,'ip',a);rset(c,'mask',m);changed(c)}
function rEnc(c,v,nat){const n=c.d.cli.rif,ph=n.split('.')[0];const o=RTR.subs(c.d,ph).find(x=>x!==n&&RTR.ifc(c.d,x).enc&&RTR.ifc(c.d,x).enc.v===v);
 if(o){c.out(`%Configuration of multiple subinterfaces of the same main interface\n with the same VID (${v}) is not permitted.\n This VID is already configured on ${LG(o)}.`);c.err=`Le VLAN ${v} est déjà traité par ${LG(o)} : une seule sous-interface par VLAN.`;return}
 rset(c,'enc',nat?{v,nat:true}:{v});changed(c)}
const SUBDESC=K('description','Interface specific description','Ajoute une description (ex. « VLAN 10 COMPTA »).',{ch:[A('line','Up to 240 characters describing this interface','Le texte.',{run:(c,a)=>rset(c,'desc',a[1].slice(0,240))})]});
const RIPADDR=K('ip','Interface Internet Protocol config commands','Réglages IP de l’interface.',{ch:[K('address','Set the IP address of an interface','Donne une adresse IP à l’interface (elle sert de passerelle aux PC de ce réseau).',{ch:[A('ip','IP address','Adresse IP.',{ch:[A('ip','IP subnet mask','Masque en notation complète (255.255.255.0).',{run:(c,a)=>rAddr(c,a[2],a[3])})]})]})]});
const REXIT=[K('exit','Exit from interface configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config',{rif:null})}),...EXITEND.slice(1)];
const RNO=extra=>K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('description','Interface specific description','Retire la description.',{run:c=>rset(c,'desc','')}),
 K('ip','Interface Internet Protocol config commands','IP.',{ch:[K('address','Set the IP address of an interface','Retire l’adresse IP.',{run:c=>{rset(c,'ip','');rset(c,'mask','');changed(c)}})]}),
 K('shutdown','Shutdown the selected interface','Allume l’interface (indispensable sur un routeur : ses interfaces sont éteintes au départ).',{run:c=>rShut(c,false)}),...extra]});
const RIFCMD=[SUBDESC,RIPADDR,...REXIT,
 K('bandwidth','Set bandwidth informational parameter','Débit indiqué (en kbit/s) : ne change pas la vitesse réelle, sert aux protocoles de routage.',{ch:[A('num','Bandwidth in kilobits','kbit/s.',{r:[1,10000000],run:(c,a)=>rset(c,'bw',a[1])})]}),
 K('clock','Configure serial interface clock','Horloge de la liaison série.',{ch:[K('rate','Configure serial interface clock speed','Vitesse de l’horloge, seulement côté DCE (ex. clock rate 64000).',{ch:[A('num','Choose clockrate from list above','Valeur en bit/s : 64000, 128000…',{r:[300,8000000],run:(c,a)=>{const n=c.d.cli.rif,v=a[2];
  if(!n.startsWith('Se')){c.out(' '.repeat(promptOf(c.d).length)+'^');c.out("% Invalid input detected at '^' marker.");c.err='clock rate ne se règle que sur un port série (s0/0/0), côté DCE.';return}
  if(!RTR.CLOCKS.includes(v)){c.out(' '.repeat(promptOf(c.d).length+11)+'^');c.out("% Invalid input detected at '^' marker.");c.err='Valeur non proposée par IOS. Valeurs courantes : 64000, 128000, 2000000.';return}
  if(!RTR.isDCE(c.net,c.d,n)){c.out('This command applies only to DCE interfaces');c.err='Ce côté du câble série est DTE : l’horloge se règle sur l’autre routeur (côté DCE). <code>show controllers serial 0/0/0</code> dit de quel côté tu es.';return}
  rset(c,'clock',v);changed(c)}})]})]}),
 RNO([K('bandwidth','Set bandwidth informational parameter','Retire le débit indiqué.',{run:c=>rset(c,'bw',0)}),K('clock','Configure serial interface clock','Horloge.',{ch:[K('rate','Configure serial interface clock speed','Retire l’horloge (la liaison tombe).',{run:c=>{rset(c,'clock',0);changed(c)}})]})]),
 K('shutdown','Shutdown the selected interface','Éteint l’interface (administratively down).',{run:c=>rShut(c,true)})];
const SUBCMD=[SUBDESC,RIPADDR,...REXIT,
 K('encapsulation','Set encapsulation type for an interface','Choisit l’étiquetage des trames de la sous-interface.',{ch:[K('dot1Q','IEEE 802.1Q Virtual LAN','Norme 802.1Q : la sous-interface traite les trames étiquetées avec ce numéro de VLAN.',{ch:[A('num','IEEE 802.1Q VLAN ID','Numéro du VLAN (1 à 4094).',{r:[1,4094],run:(c,a)=>rEnc(c,a[2]),ch:[K('native','Make this as native vlan','VLAN natif : la sous-interface traite les trames SANS étiquette.',{run:(c,a)=>rEnc(c,a[2],true)})]})]})]}),
 RNO([K('encapsulation','Set encapsulation type for an interface','Retire l’encapsulation (et donc l’adresse IP ne sert plus).',{run:c=>{rset(c,'enc',null);rset(c,'ip','');rset(c,'mask','');changed(c)}})]),
 K('shutdown','Shutdown the selected interface','Éteint la sous-interface.',{run:c=>rShut(c,true)})];

/* routes statiques */
function addRoute(c,a,del){if(a.length&&/^no$/i.test(String(a[0])))a=a.slice(1);const n=ip.n(a[2]),m=a[3],p=ip.maskP(m);let nh,ifn,ad,last;
 for(const x of a.slice(4)){if(typeof x==='number'){if(last==='Vlan')ifn='Vlan'+x;else ad=x}else if(ip.n(x)!=null)nh=ip.n(x);else if(/^(Gi|Se|Fa)\d/.test(x))ifn=x;last=x}
 if(p==null||ip.net(n,p)!==n){c.out('%Inconsistent address and mask');c.err=p==null?'Le masque n’est pas valide.':`${a[2]} n’est pas une adresse de réseau pour le masque ${m} (les bits d’hôte doivent être à 0). Réseau correct : ${ip.s(ip.net(n,p))}.`;return}
 const R=run(c);R.routes=R.routes||[];
 if(del){const k=R.routes.length;R.routes=R.routes.filter(r=>!(r.n===n&&r.p===p&&(nh==null||r.nh===nh)&&(ifn==null||r.ifn===ifn)));if(R.routes.length===k){c.out('%No matching route to delete');c.err='Aucune route statique ne correspond : regarde la liste avec <code>do show running-config</code>.'}changed(c);return}
 if(nh!=null&&L3.ifs(c.net,c.d).some(i=>i.a===nh)){c.out("%Invalid next hop address (it's this router)");c.err='Le prochain saut est une adresse de CE routeur : il faut l’adresse du routeur VOISIN, dans le réseau qui vous relie.';return}
 if(nh==null&&ifn==null)return;
 const o=R.routes.find(r=>r.n===n&&r.p===p&&r.nh===nh&&r.ifn===ifn);if(o){if(ad)o.ad=ad;else delete o.ad}else R.routes.push(Object.assign({n,p},nh!=null?{nh}:{},ifn?{ifn}:{},ad?{ad}:{}));changed(c)}
function routeTree(k,del){const go=(c,a)=>addRoute(c,a,del);const AD=A('num','Distance metric for this route','Distance administrative (1 à 255) : une valeur plus grande fait une route « de secours ».',{r:[1,255],run:go});
 const NH=A('ip','Forwarding router\'s address','Adresse du routeur voisin (prochain saut), dans le réseau qui vous relie.',{run:go,ch:[AD]});
 const X=k==='r'?RIFSEL(go,true,[NH,AD]):[K('Vlan','Vlan interface','Interface VLAN de sortie.',{ch:[A('num','Vlan interface number','Numéro.',{r:[1,4094],run:go,ch:[NH,AD]})]})];
 return K('route','Establish static routes',del?'Retire une route statique.':'Ajoute une route statique : réseau, masque, puis prochain saut (ou interface de sortie). 0.0.0.0 0.0.0.0 = route par défaut.',{ch:[A('ip','Destination prefix','Réseau à joindre (ex. 192.168.2.0 ; 0.0.0.0 pour la route par défaut).',{ch:[A('ip','Destination prefix mask','Masque du réseau (0.0.0.0 pour la route par défaut).',del?{run:go,ch:[NH,...X]}:{ch:[NH,...X]})]})]})}
const IPROUTING=K('routing','Enable IP routing','Active le routage entre les interfaces (déjà actif sur un routeur ; à taper sur un switch multicouche).',{run:c=>{if(KIND(c.d)==='r')run(c).noRt=false;else run(c).iprt=true;changed(c)}});
const NOIPROUTING=K('routing','Enable IP routing','Désactive le routage : l’appareil ne fait plus passer les paquets d’un réseau à l’autre.',{run:c=>{if(KIND(c.d)==='r')run(c).noRt=true;else run(c).iprt=false;changed(c)}});
/* RIP */
const ripc=c=>run(c).rip;
const ROUTERKW=K('router','Enable a routing process','Active un protocole de routage dynamique (ici : router rip).',{ch:[K('rip','Routing Information Protocol (RIP)','RIP : les routeurs s’échangent leurs réseaux toutes les 30 s ; la meilleure route = le moins de sauts (15 au plus).',{run:c=>{const R=run(c);if(!R.rip)R.rip={v:0,nets:[],pas:[],auto:true,dio:false};enter(c,'router',{ifs:null});changed(c)}})]});
const NOROUTER=K('router','Enable a routing process','Supprime un protocole de routage.',{ch:[K('rip','Routing Information Protocol (RIP)','Supprime toute la configuration RIP.',{run:c=>{run(c).rip=null;changed(c)}})]});
function mkROUTER(k){const PIF=go=>k==='r'?RIFSEL(go,true):[K('Vlan','Vlan interface','Interface VLAN.',{ch:[A('num','Vlan interface number','Numéro.',{r:[1,4094],run:(c,a)=>go(c,['','','Vlan'+a[a.length-1]])})]})];
 const pas=(on)=>(c,a)=>{const n=a[a.length-1],R=ripc(c);R.pas=(R.pas||[]).filter(x=>x!==n);if(on)R.pas.push(n);changed(c)};
 return[K('auto-summary','Enable automatic network number summarization','Résumé automatique par classe (réglage d’usine) : à couper avec no auto-summary quand un réseau est découpé en sous-réseaux.',{run:c=>{ripc(c).auto=true;changed(c)}}),
  K('default-information','Control distribution of default information','Route par défaut.',{ch:[K('originate','Distribute a default route','Annonce une route par défaut (0.0.0.0/0) aux autres routeurs RIP : à faire sur le routeur qui mène à Internet.',{run:c=>{ripc(c).dio=true;changed(c)}})]}),
  K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration.',{ch:[A('line','Exec Command','La commande.',{run:(c,a)=>doCmd(c,a[1])})]}),
  K('end','Exit to privileged EXEC mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv');c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
  K('exit','Exit from routing protocol configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config')}),
  K('network','Enable routing on an IP network','Annonce un réseau BRANCHÉ sur ce routeur (son adresse de réseau ; RIP la ramène à sa classe A, B ou C).',{ch:[A('ip','Network number','Adresse du réseau (ex. 192.168.1.0).',{run:(c,a)=>{const n=RT.major(ip.n(a[1])).n,R=ripc(c);if(!R.nets.includes(n))R.nets.push(n);changed(c)}})]}),
  K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('auto-summary','Enable automatic network number summarization','Coupe le résumé automatique : les sous-réseaux sont annoncés avec leur vrai masque (RIP version 2).',{run:c=>{ripc(c).auto=false;changed(c)}}),
   K('default-information','Control distribution of default information','Route par défaut.',{ch:[K('originate','Distribute a default route','N’annonce plus la route par défaut.',{run:c=>{ripc(c).dio=false;changed(c)}})]}),
   K('network','Enable routing on an IP network','N’annonce plus ce réseau.',{ch:[A('ip','Network number','Adresse du réseau.',{run:(c,a)=>{const n=RT.major(ip.n(a[2])).n,R=ripc(c);R.nets=R.nets.filter(x=>x!==n);changed(c)}})]}),
   K('passive-interface','Suppress routing updates on an interface','Renvoie les mises à jour sur cette interface.',{ch:PIF(pas(false))}),
   K('version','Set routing protocol version','Revient au réglage d’usine (envoie v1, accepte v1 et v2).',{run:c=>{ripc(c).v=0;changed(c)}})]}),
  K('passive-interface','Suppress routing updates on an interface','N’envoie plus de mises à jour RIP sur cette interface (vers des PC : inutile et moins sûr). Ne jamais le mettre vers un autre routeur.',{ch:PIF(pas(true))}),
  K('version','Set routing protocol version','Version de RIP : 2 envoie aussi les masques (indispensable avec des sous-réseaux).',{ch:[A('num','version','1 ou 2.',{r:[1,2],run:(c,a)=>{ripc(c).v=a[1];changed(c)}})]})]}
/* ---------- étape 4 : OSPF, serveur DHCP, agent de relais ---------- */
const OS=S.OSPF,DS=S.DHCPS;
function graft(L,path,add){let hit=false;const R_=L.map(n=>{if(n.k!==path[0])return n;hit=true;if(path.length===1)return Object.assign({},n,{ch:(n.ch||[]).concat(add)});return Object.assign({},n,{ch:graft(n.ch||[],path.slice(1),add)})});return R_}
const srt=L=>L.sort((a,b)=>(a.k||'~').localeCompare(b.k||'~'));
/* réglages IP d'interface : agent de relais, coût et priorité OSPF */
const IPXK=(g,st)=>[K('helper-address','Specify a destination address for UDP broadcasts','Agent de relais DHCP : les demandes DHCP (envoyées à tout le réseau) reçues sur cette interface sont transmises à ce serveur, qui est dans un AUTRE réseau.',{ch:[A('ip','IP destination address','Adresse IP du serveur DHCP.',{run:(c,a)=>{const h=(g(c).helper||[]).slice(),v=a[a.length-1];if(!h.includes(v))h.push(v);st(c,'helper',h)}})]}),
 K('ospf','OSPF interface commands','Réglages OSPF de cette interface.',{ch:[K('cost','Interface cost','Coût OSPF imposé à cette interface (sinon : 10^8 ÷ bande passante en bit/s). Plus petit = chemin préféré.',{ch:[A('num','Cost','1 à 65535.',{r:[1,65535],run:(c,a)=>{st(c,'cost',a[a.length-1]);changed(c)}})]}),
  K('priority','Router priority','Priorité pour l’élection du DR sur ce réseau : la plus grande gagne ; 0 = ne sera jamais DR ni BDR. Défaut : 1.',{ch:[A('num','Priority','0 à 255.',{r:[0,255],run:(c,a)=>{st(c,'pri',a[a.length-1]);changed(c)}})]})]})];
const NOIPXK=(g,st)=>[K('helper-address','Specify a destination address for UDP broadcasts','Retire l’agent de relais (toutes les adresses, ou une seule).',{run:c=>st(c,'helper',null),ch:[A('ip','IP destination address','Adresse à retirer.',{run:(c,a)=>{const h=(g(c).helper||[]).filter(x=>x!==a[a.length-1]);st(c,'helper',h.length?h:null)}})]}),
 K('ospf','OSPF interface commands','OSPF.',{ch:[K('cost','Interface cost','Revient au coût calculé.',{run:c=>{st(c,'cost',0);changed(c)}}),K('priority','Router priority','Revient à la priorité 1.',{run:c=>{st(c,'pri',null);changed(c)}})]})];
const svSet=(c,k,v)=>{const x=svi(c);if(v==null||v===0)delete x[k];else x[k]=v};
const ext4if=L=>srt(graft(graft(L,['ip'],IPXK(ri,rset)),['no','ip'],NOIPXK(ri,rset)));
const ext4svi=L=>srt(graft(graft(L,['ip'],IPXK(svi,svSet)),['no','ip'],NOIPXK(svi,svSet)));
/* DHCP : configuration globale */
const dhc=c=>run(c).dhcp||(run(c).dhcp={pools:{},ex:[]});
function exSet(c,a,b,del){const x=ip.n(a),y=ip.n(b);if(y<x){c.out('% Invalid input detected');c.err='La 2e adresse doit être plus grande que la 1re (plage de la plus petite à la plus grande).';return}const D=dhc(c);
 D.ex=D.ex.filter(e=>!(e[0]===x&&e[1]===y));if(!del)D.ex.push([x,y]);changed(c)}
const EXA=del=>K('excluded-address','Prevent DHCP from assigning certain addresses',del?'Ne réserve plus ces adresses.':'Adresses que le serveur DHCP ne donnera JAMAIS (passerelle, serveurs, imprimantes…). Une adresse, ou une plage : la 1re puis la dernière.',{ch:[A('ip','Low IP address','Première (ou seule) adresse exclue.',{run:(c,a)=>exSet(c,a[a.length-1],a[a.length-1],del),ch:[A('ip','High IP address','Dernière adresse exclue.',{run:(c,a)=>exSet(c,a[a.length-2],a[a.length-1],del)})]})]});
const DHCPKW=K('dhcp','Configure DHCP server and relay parameters','Serveur DHCP de cet équipement.',{ch:[EXA(false),
 K('pool','Configure DHCP address pools','Crée une réserve d’adresses (pool) et entre dans son mode (dhcp-config).',{ch:[A('word','Pool name','Nom du pool (ex. LAN10).',{run:(c,a)=>{const P=dhc(c).pools,n=a[a.length-1];if(!P[n])P[n]={};enter(c,'dhcp',{pool:n,ifs:null});changed(c)}})]})]});
const NODHCPKW=K('dhcp','Configure DHCP server and relay parameters','DHCP.',{ch:[EXA(true),
 K('pool','Configure DHCP address pools','Supprime un pool.',{ch:[A('word','Pool name','Nom du pool.',{run:(c,a)=>{const D=dhc(c),n=a[a.length-1];if(!D.pools[n]){c.out(`%DHCP pool ${n} not found`);c.err='Ce pool n’existe pas : regarde son nom exact avec <code>do show running-config</code>.';return}delete D.pools[n];changed(c)}})]})]});
/* DHCP : mode dhcp-config */
const pool=c=>dhc(c).pools[c.d.cli.pool];
const DHCPCMD=srt([
 K('default-router','Default routers','Passerelle donnée aux PC : l’adresse de l’interface du routeur dans CE réseau.',{ch:[A('ip','Router\'s IP address','Adresse de la passerelle.',{run:(c,a)=>{pool(c).gw=a[a.length-1];changed(c)}})]}),
 K('dns-server','DNS servers','Serveur DNS donné aux PC (il traduit les noms en adresses IP).',{ch:[A('ip','Server\'s IP address','Adresse du serveur DNS.',{run:(c,a)=>{pool(c).dns=a[a.length-1];changed(c)}})]}),
 K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration.',{ch:[A('line','Exec Command','La commande.',{run:(c,a)=>doCmd(c,a[1])})]}),
 K('domain-name','Domain name','Nom de domaine donné aux PC (ex. tssr.lan).',{ch:[A('word','Domain name','Le nom.',{run:(c,a)=>{pool(c).dom=a[a.length-1];changed(c)}})]}),
 K('end','Exit to privileged EXEC mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv',{pool:null});c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('exit','Exit from DHCP pool configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config',{pool:null})}),
 K('lease','Address lease time','Durée du bail (par défaut 1 jour).',{ch:[A('num','Days','Nombre de jours.',{r:[0,365],run:(c,a)=>{pool(c).lease=a[a.length-1]}}),K('infinite','Infinite lease','Bail sans fin.',{run:c=>{pool(c).lease='infinite'}})]}),
 K('network','Network number and mask','Le réseau que ce pool sert : adresse du réseau puis masque (ex. 192.168.10.0 255.255.255.0).',{ch:[A('ip','Network number in dotted-decimal notation','Adresse du réseau.',{ch:[A('ip','Network mask','Masque complet.',{run:(c,a)=>{const n=ip.n(a[1]),p=ip.maskP(a[2]);if(p==null){c.out('% Invalid input detected');c.err='Masque invalide (ex. 255.255.255.0).';return}
   for(const [k,o] of Object.entries(dhc(c).pools))if(k!==c.d.cli.pool&&o.net===ip.net(n,p)&&o.p===p){c.out(`% ${ip.s(ip.net(n,p))}/${p} is already in use by pool ${k}`);c.err=`Ce réseau est déjà servi par le pool ${k}.`;return}
   const P=pool(c);P.net=ip.net(n,p);P.p=p;changed(c)}})]})]}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('default-router','Default routers','Retire la passerelle.',{run:c=>{delete pool(c).gw;changed(c)}}),K('dns-server','DNS servers','Retire le DNS.',{run:c=>{delete pool(c).dns;changed(c)}}),
  K('domain-name','Domain name','Retire le nom de domaine.',{run:c=>{delete pool(c).dom}}),K('network','Network number and mask','Retire le réseau du pool.',{run:c=>{const P=pool(c);delete P.net;delete P.p;changed(c)}})]})]);
function dhcpCfg(R){const D=R.dhcp;if(!D)return[];const L=[];D.ex.forEach(([x,y])=>L.push('ip dhcp excluded-address '+ip.s(x)+(y!==x?' '+ip.s(y):'')));if(D.ex.length)L.push('!');
 for(const [n,p] of Object.entries(D.pools)){L.push('ip dhcp pool '+n);if(p.net!=null)L.push(` network ${ip.s(p.net)} ${ip.s(ip.pMask(p.p))}`);if(p.gw)L.push(' default-router '+p.gw);if(p.dns)L.push(' dns-server '+p.dns);if(p.dom)L.push(' domain-name '+p.dom);if(p.lease!=null)L.push(' lease '+p.lease);L.push('!')}return L}
/* OSPF : configuration */
const osc=c=>run(c).ospf;
const OSPFKW=K('ospf','Open Shortest Path First (OSPF)','OSPF : chaque routeur connaît toute la carte de la zone et calcule le chemin le moins coûteux (coût = selon le débit). Le numéro (ex. 1) est local au routeur.',{ch:[A('num','Process ID','Numéro de processus (1 à 65535) ; il peut être différent d’un routeur à l’autre.',{r:[1,65535],run:(c,a)=>{const R=run(c),p=a[a.length-1];if(!R.ospf)R.ospf={pid:p,rid:'',nets:[],pas:[],dio:false};else if(R.ospf.pid!==p){R.ospf.pid=p}enter(c,'ospf',{ifs:null});changed(c)}})]});
const NOOSPFKW=K('ospf','Open Shortest Path First (OSPF)','Supprime OSPF.',{ch:[A('num','Process ID','Numéro du processus.',{r:[1,65535],run:(c,a)=>{const R=run(c);if(!R.ospf||R.ospf.pid!==a[a.length-1]){c.out('%OSPF: Process not found');return}R.ospf=null;changed(c)}})]});
function onet(c,a,del){const n=ip.n(a[a.length-4]),w=ip.n(a[a.length-3]),ar=a[a.length-1],O=osc(c);
 const k=O.nets.findIndex(x=>x.n===n&&x.w===w);if(del){if(k<0){c.out('% OSPF: No matching network statement');return}O.nets.splice(k,1);changed(c);return}
 if(k>=0){if(O.nets[k].area!==ar){c.out(`% OSPF: "network ${ip.s(n)} ${ip.s(w)} area ${O.nets[k].area}" is already configured`);c.err='Ce réseau est déjà dans une autre zone : retire d’abord l’ancienne ligne avec <code>no network …</code>.';return}return}
 O.nets.push({n,w,area:ar});changed(c)}
function mkOSPF(k){const PIF=go=>k==='r'?RIFSEL(go,true,null,true):[K('Vlan','Vlan interface','Interface VLAN.',{ch:[A('num','Vlan interface number','Numéro.',{r:[1,4094],run:(c,a)=>go(c,['','','Vlan'+a[a.length-1]])})]})];
 const pas=on=>(c,a)=>{const n=a[a.length-1],O=osc(c);O.pas=(O.pas||[]).filter(x=>x!==n);if(on)O.pas.push(n);changed(c)};
 const NET=del=>K('network','Enable routing on an IP network',del?'Retire une ligne network.':'Active OSPF sur les interfaces dont l’adresse correspond : adresse + masque GÉNÉRIQUE (l’inverse du masque : 0.0.0.255 pour un /24) + area (la zone, 0 = principale).',{ch:[A('ip','Network number','Adresse du réseau (ex. 192.168.1.0).',{ch:[A('ip','OSPF wild card bits','Masque générique : 0.0.0.255 pour un /24, 0.0.0.3 pour un /30.',{ch:[K('area','Set the OSPF area ID','La zone OSPF.',{ch:[A('num','OSPF area ID as a decimal value','Numéro de zone (0 = zone principale, le « backbone »).',{r:[0,4294967295],run:(c,a)=>onet(c,a,del)})]})]})]})]});
 return srt([K('default-information','Control distribution of default information','Route par défaut.',{ch:[K('originate','Distribute a default route','Annonce aux autres routeurs OSPF la route par défaut de CE routeur (il doit en avoir une : ip route 0.0.0.0 0.0.0.0 …).',{run:c=>{osc(c).dio=true;changed(c)},ch:[K('always','Always advertise default route','Annonce la route par défaut même si ce routeur n’en a pas.',{run:c=>{osc(c).dio='always';changed(c)}})]})]}),
  K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration.',{ch:[A('line','Exec Command','La commande.',{run:(c,a)=>doCmd(c,a[1])})]}),
  K('end','Exit to privileged EXEC mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv');c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
  K('exit','Exit from routing protocol configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config')}),NET(false),
  K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('default-information','Control distribution of default information','Route par défaut.',{ch:[K('originate','Distribute a default route','N’annonce plus la route par défaut.',{run:c=>{osc(c).dio=false;changed(c)}})]}),NET(true),
   K('passive-interface','Suppress routing updates on an interface','Renvoie les Hello OSPF sur cette interface.',{ch:PIF(pas(false))}),
   K('router-id','router-id for this OSPF process','Retire le router-id imposé.',{run:c=>{osc(c).rid='';c.out('% OSPF: Reload or use "clear ip ospf process" command, for this to take effect');c.changed&&c.changed()}})]}),
  K('passive-interface','Suppress routing updates on an interface','N’envoie plus de Hello OSPF sur cette interface (vers des PC) : son réseau reste annoncé. Jamais vers un autre routeur : le voisinage tomberait.',{ch:PIF(pas(true))}),
  K('router-id','router-id for this OSPF process','Identifiant du routeur dans OSPF (écrit comme une adresse IP, ex. 1.1.1.1). À choisir AVANT les network ; sinon : clear ip ospf process.',{ch:[A('ip','OSPF router-id in IP address format','L’identifiant (ex. 1.1.1.1).',{run:(c,a)=>{const O=osc(c),v=a[a.length-1];O.rid=v;const st=c.d.ospf;if(st&&st.rid!=null&&st.rid!==ip.n(v)){c.out('% OSPF: Reload or use "clear ip ospf process" command, for this to take effect');c.err='Normal : un routeur OSPF garde son router-id tant qu’on ne relance pas OSPF. En mode privilégié : <code>clear ip ospf process</code> puis <code>yes</code>.'}changed(c)}})]})])}
const ext4c=L=>srt(graft(L.map(n=>n.k==='router'?ROUTERKW4:n.k==='no'?Object.assign({},n,{ch:n.ch.map(x=>x.k==='router'?NOROUTER4:x)}):n),[],[]));
/* OSPF et DHCP : affichages */
function sOspfNb(c){const d=c.d,s=d.ospf;if(!s||!OS.on(d))return'';const L=['','Neighbor ID     Pri   State           Dead Time   Address         Interface'];
 for(const nb of Object.values(s.nb).sort((a,b)=>b.rid-a.rid)){const i=L3.ifs(c.net,d).find(x=>x.n===nb.i),p2p=i&&i.p2p,ro=p2p?'  -':OS.role(d,nb.i,nb.rid);
  L.push(`${pad(ip.s(nb.rid),16)}${String(p2p?0:nb.pri).padStart(3)}   ${pad((nb.st==='2WAY'?'2WAY':nb.st)+'/'+ro,16)}${hms(Math.max(0,40000-(c.net.t-nb.t)))}    ${pad(ip.s(nb.a),16)}${LG(nb.i)}`)}return L.join('\n')}
function ifState(c,i){const d=c.d,s=d.ospf,x=s&&s.ifs[i.n];if(i.lo)return'LOOP';if(i.p2p)return'P2P';if(!x)return'DOWN';if(x.wait)return'WAIT';return OS.role(d,i.n,s.rid)}
function sOspfIfBrief(c){const d=c.d;if(!OS.on(d)||!d.ospf)return'';const L=['Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C'];
 for(const i of OS.ifs(c.net,d)){const nb=Object.values(d.ospf.nb).filter(n=>n.i===i.n);L.push(`${pad(i.n,13)}${pad(OS.pid(d),6)}${pad(OS.area(d,i),16)}${pad(ip.s(i.a)+'/'+i.p,19)}${pad(OS.cost(d,i),6)}${pad(ifState(c,i),6)}${nb.filter(n=>n.st==='FULL').length}/${nb.length}`)}return L.join('\n')}
function sOspfIf(c){const d=c.d,s=d.ospf;if(!OS.on(d)||!s)return'';const L=[];
 for(const i of OS.ifs(c.net,d)){const x=s.ifs[i.n]||{},nb=Object.values(s.nb).filter(n=>n.i===i.n),st=ifState(c,i);
  L.push(`${LG(i.n)} is up, line protocol is up`,`  Internet address is ${ip.s(i.a)}/${i.p}, Area ${OS.area(d,i)}`);
  if(i.lo){L.push(`  Process ID ${OS.pid(d)}, Router ID ${ip.s(s.rid)}, Network Type LOOPBACK, Cost: 1`,'  Loopback interface is treated as a stub Host');continue}
  L.push(`  Process ID ${OS.pid(d)}, Router ID ${ip.s(s.rid)}, Network Type ${i.p2p?'POINT_TO_POINT':'BROADCAST'}, Cost: ${OS.cost(d,i)}`,`  Transmit Delay is 1 sec, State ${i.p2p?'POINT_TO_POINT':st},${i.p2p?'':' Priority '+OS.pri(d,i)}`);
  const who=r=>{if(r===s.rid)return ip.s(i.a);const n=nb.find(b=>b.rid===r);return n?ip.s(n.a):'0.0.0.0'};
  if(!i.p2p){if(x.dr)L.push(`  Designated Router (ID) ${ip.s(x.dr)}, Interface address ${who(x.dr)}`);else L.push('  No designated router on this network');
   if(x.bdr)L.push(`  Backup Designated Router (ID) ${ip.s(x.bdr)}, Interface address ${who(x.bdr)}`);else L.push('  No backup designated router on this network')}
  L.push('  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5',OS.passive(d,i)?'    No Hellos (Passive interface)':`    Hello due in 00:00:${String(Math.max(0,Math.ceil(((s.tm&&s.tm.t)||c.net.t)-c.net.t)/1000)).padStart(2,'0')}`);
  const adj=nb.filter(n=>n.st==='FULL');L.push(`  Neighbor Count is ${nb.length}, Adjacent neighbor count is ${adj.length}`);
  adj.forEach(n=>L.push(`    Adjacent with neighbor ${ip.s(n.rid)}${x.dr===n.rid?'  (Designated Router)':x.bdr===n.rid?'  (Backup Designated Router)':''}`));L.push('  Suppress hello for 0 neighbor(s)')}return L.join('\n')}
function sOspf(c){const d=c.d,s=d.ospf;if(!OS.on(d)||!s||s.rid==null)return'';const I=OS.ifs(c.net,d),A_=[...new Set(I.map(i=>OS.area(d,i)))].sort((a,b)=>a-b);
 const L=[` Routing Process "ospf ${OS.pid(d)}" with ID ${ip.s(s.rid)}`,' Supports only single TOS(TOS0) routes',' Supports opaque LSA',' SPF schedule delay 5 secs, Hold time between two SPFs 10 secs',' Minimum LSA interval 5 secs. Minimum LSA arrival 1 secs',' Number of external LSA 0. Checksum Sum 0x000000',` Number of areas in this router is ${A_.length}. ${A_.length} normal 0 stub 0 nssa`,' External flood list length 0'];
 A_.forEach(a=>L.push(`    Area ${a===0?'BACKBONE(0)':a}`,`        Number of interfaces in this area is ${I.filter(i=>OS.area(d,i)===a).length}`,'        Area has no authentication','        SPF algorithm executed 1 times'));return L.join('\n')}
function sOspfProt(c){const d=c.d,O=run(c).ospf;if(!O||!routingOn(d))return'';const s=d.ospf,A_=[...new Set(O.nets.map(x=>x.area))];
 const L=[`Routing Protocol is "ospf ${O.pid}"`,'  Outgoing update filter list for all interfaces is not set','  Incoming update filter list for all interfaces is not set',`  Router ID ${s&&s.rid!=null?ip.s(s.rid):'0.0.0.0'}`,`  Number of areas in this router is ${A_.length}. ${A_.length} normal 0 stub 0 nssa`,'  Maximum path: 4','  Routing for Networks:',...O.nets.map(x=>`    ${ip.s(x.n)} ${ip.s(x.w)} area ${x.area}`)];
 if((O.pas||[]).length)L.push('  Passive Interface(s):',...O.pas.map(p=>'    '+LG(p)));
 L.push('  Routing Information Sources:','    Gateway         Distance      Last Update',...(s?Object.values(s.nb).filter(n=>n.st==='FULL').map(n=>`    ${pad(ip.s(n.rid),16)}${String(110).padStart(8)}      ${hms(c.net.t-(n.full||n.up))}`):[]),'  Distance: (default is 110)');return L.join('\n')}
function sDhcpBind(c){const L=['IP address       Client-ID/              Lease expiration        Type','                 Hardware address'];
 for(const [a,l] of Object.entries(c.d.leases||{}).sort((x,y)=>x[0]-y[0]))L.push(`${pad(ip.s(+a),17)}${pad(l.mac.toUpperCase(),24)}${pad('--',24)}Automatic`);return L.join('\n')}
function sDhcpPool(c){const P=DS.pools(c.net,c.d),L=[];for(const p of P){const tot=p.last-p.first+1,ls=Object.values(c.d.leases||{}).filter(l=>l.pool===p.name).length,ex=(p.ex||[]).reduce((n,[x,y])=>n+Math.max(0,Math.min(y,p.last)-Math.max(x,p.first)+1),0);
 L.push('',`Pool ${p.name} :`,' Utilization mark (high/low)    : 100 / 0',' Subnet size (first/next)       : 0 / 0',` Total addresses                : ${tot}`,` Leased addresses               : ${ls}`,` Excluded addresses             : ${ex}`,' Pending event                  : none',' 1 subnet is currently in the pool',' Current index        IP address range                    Leased/Excluded/Total',` ${pad(ip.s(p.first),21)}${pad(ip.s(p.first),17)}- ${pad(ip.s(p.last),18)}${pad(ls,5)}/ ${pad(ex,6)}/ ${tot}`)}return L.join('\n')}
const SHOWIP4=[K('ospf','OSPF information','Résumé d’OSPF sur cet appareil (router-id, zones).',{run:c=>out(c,sOspf(c)),ch:[
  K('interface','Interface information','Détail OSPF de chaque interface : zone, coût, état (DR, BDR…), voisins.',{run:c=>out(c,sOspfIf(c)),ch:[K('brief','Brief summary of OSPF interfaces','Tableau : chaque interface OSPF, sa zone, son coût, son état et ses voisins.',{run:c=>out(c,sOspfIfBrief(c))})]}),
  K('neighbor','Neighbor list','Les voisins OSPF : router-id, état (FULL = base de données échangée ; DR/BDR sur Ethernet), adresse, interface. La commande clé pour vérifier OSPF.',{run:c=>out(c,sOspfNb(c))})]}),
 K('dhcp','Show items in the DHCP database','Serveur DHCP.',{ch:[K('binding','DHCP address bindings','Les adresses déjà données par le serveur DHCP (bail) et à quelle adresse MAC.',{run:c=>out(c,sDhcpBind(c))}),
  K('pool','DHCP pools information','Les pools : nombre d’adresses, louées, exclues.',{run:c=>out(c,sDhcpPool(c))})]})];
const CLEARIP4=K('ip','IP','IP.',{ch:[K('dhcp','Delete items from the DHCP database','Base DHCP.',{ch:[K('binding','DHCP address bindings','Baux DHCP.',{ch:[K('*','Clear all automatic bindings','Efface tous les baux : les PC devront redemander une adresse.',{run:c=>{c.d.leases={}}})]})]}),
 K('ospf','OSPF clear commands','OSPF.',{ch:[K('process','Reset OSPF process','Relance OSPF : voisins perdus puis retrouvés ; le nouveau router-id est pris en compte.',{run:c=>c.ask('Reset ALL OSPF processes? [no]: ',v=>{if(/^y/i.test(v)){OS.clear(c.net,c.d);c.changed&&c.changed()}})})]})]});
const ext4u=L=>graft(L,['show','ip'],SHOWIP4);
const ext4p=L=>{let T=graft(L,['show','ip'],SHOWIP4);if(T.some(n=>n.k==='clear'))T=graft(T,['clear'],[CLEARIP4]);else T=T.concat([K('clear','Reset functions','Remet à zéro une table ou un processus.',{ch:[CLEARIP4]})]);return srt(T)};

/* configuration globale du routeur et du switch multicouche : celle du switch, adaptée */
function mapC(k){const isR=k==='r';
 return C.filter(n=>!(isR&&n.k==='vlan')).map(n=>{
  if(n.k==='interface')return isR?IFKW_R():n;
  if(n.k==='ip')return Object.assign({},n,{ch:[...n.ch.filter(x=>!(isR&&x.k==='default-gateway')),routeTree(k),IPROUTING,DHCPKW]});
  if(n.k==='no')return Object.assign({},n,{ch:[...n.ch.filter(x=>!(isR&&x.k==='vlan')).map(x=>x.k==='ip'?Object.assign({},x,{ch:[...x.ch.filter(y=>!(isR&&y.k==='default-gateway')),routeTree(k,true),NOIPROUTING,NODHCPKW]}):x),NOROUTER,...(isR?[NOIF_R]:[])]});
  return n}).concat([ROUTERKW])}
const ROUTERKW4=Object.assign({},ROUTERKW,{fr:'Active un protocole de routage dynamique : router rip, ou router ospf 1.',ch:[...ROUTERKW.ch,OSPFKW]});
const NOROUTER4=Object.assign({},NOROUTER,{ch:[...NOROUTER.ch,NOOSPFKW]});

/* ---------- étape 5 : STP (switchs) et HSRP (routeurs) — hors cours, d'après la documentation Cisco ---------- */
const STPm=S.STP,HS=S.HSRP;
const bidS=b=>b.m.replace(/\./g,'').toUpperCase().match(/..../g).join('.');
const ST_ROLE={Root:'Root',Desg:'Desg',Altn:'Altn',Back:'Back'};
function sStp(c,only){const d=c.d,T=STPm.cfg(d),Rs=d.stp||{},L=[];const vl=only!=null?[only]:Object.keys(Rs).map(Number).sort((a,b)=>a-b);
 if(only!=null&&!SW.vlanOk(d,only))return'Spanning tree instance(s) for vlan '+only+' does not exist.';
 if(only!=null&&!STPm.on(d,only))return'Spanning tree instance(s) for vlan '+only+' does not exist.';
 if(!vl.length)return'No spanning tree instance exists.';
 for(const v of vl){const R=Rs[v];if(!R){L.push('Spanning tree instance(s) for vlan '+v+' does not exist.');continue}const me=STPm.bid(d,v),isRoot=R.rootDev===d.id;
  L.push(vname(v),'  Spanning tree enabled protocol '+(T.mode==='rapid-pvst'?'rstp':'ieee'),'  Root ID    Priority    '+R.root.p,'             Address     '+bidS(R.root));
  if(isRoot)L.push('             This bridge is the root');else L.push('             Cost        '+R.cost,'             Port        '+STPm.pnum(d,R.rp)+'('+S.portLong(R.rp)+')');
  L.push('             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec','','  Bridge ID  Priority    '+me.p+'  (priority '+(me.p-v)+' sys-id-ext '+v+')','             Address     '+bidS(me),
   '             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec','             Aging Time  300 sec','','Interface        Role Sts Cost      Prio.Nbr Type','---------------- ---- --- --------- -------- --------------------------------');
  for(const p of Object.keys(R.ports)){const P=R.ports[p];L.push(pad(p,17)+pad(ST_ROLE[P.role],5)+pad(STPm.st(d,p,v),4)+pad(P.cost,10)+pad(P.pid[0]+'.'+P.pid[1],9)+'P2p'+(P.edge?' Edge':''))}
  L.push('')}
 return L.join('\n')}
const STPSHOW=K('spanning-tree','Spanning tree topology','Spanning Tree (hors cours) : qui est le pont racine, et pour chaque port son rôle (Root, Desg, Altn) et son état (FWD = transmet, BLK = bloqué, LIS/LRN = en attente).',{run:c=>out(c,sStp(c)),
 ch:[K('vlan','VLAN Switch Spanning Trees','Seulement un VLAN.',{ch:[A('num','VLAN number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>out(c,sStp(c,a[a.length-1]))})]})]});
const x5s=L=>srt(graft(L,['show'],[STPSHOW]));
const PRIOS='% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440';
function stpRoot(c,v,sec){const T=STPm.cfg(c.d);if(sec){T.prio[v]=28672;return}const R=c.d.stp&&c.d.stp[v];let p=24576;
 if(R&&R.rootDev!==c.d.id){const rp=R.root.p-v;if(rp<=24576)p=Math.max(0,rp-4096)}T.prio[v]=p}
const STPCFG=K('spanning-tree','Spanning Tree Subsystem','Réglages du Spanning Tree (hors cours) : il coupe les boucles entre switchs en bloquant des ports.',{ch:[
 K('mode','Spanning tree operating mode','Version de STP.',{ch:[K('pvst','Per-Vlan spanning tree mode','PVST+ (réglage d’usine) : un arbre par VLAN, 30 s d’attente avant qu’un port transmette.',{run:c=>{STPm.cfg(c.d).mode='pvst';changed(c)}}),
  K('rapid-pvst','Per-Vlan rapid spanning tree mode','Rapid PVST+ (802.1w) : même principe, mais les ports passent en transmission en 1 à 2 secondes.',{run:c=>{STPm.cfg(c.d).mode='rapid-pvst';changed(c)}})]}),
 K('vlan','VLAN Switch Spanning Tree','Réglages pour un VLAN.',{ch:[A('num','Spanning tree VLAN id','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>{delete STPm.cfg(c.d).off[a[2]];changed(c)},ch:[
  K('priority','Set the bridge priority for the spanning tree','Priorité du switch (32768 par défaut, multiple de 4096) : la plus BASSE devient pont racine.',{ch:[A('num','bridge priority in increments of 4096','0 à 61440, par pas de 4096.',{r:[0,61440],run:(c,a)=>{const v=a[2],p=a[4];if(p%4096){c.out(PRIOS);c.err='La priorité STP doit être un multiple de 4096 (0, 4096, 8192… 24576, 28672, 32768).';return}STPm.cfg(c.d).prio[v]=p;changed(c)}})]}),
  K('root','Configure switch as root','Fait de ce switch le pont racine (primary) ou son remplaçant (secondary).',{ch:[K('primary','Configure this switch as primary root for this spanning tree','Priorité 24576 (ou 4096 de moins que la racine actuelle si elle est déjà plus basse).',{run:(c,a)=>{stpRoot(c,a[2]);changed(c)}}),
   K('secondary','Configure switch as secondary root','Priorité 28672 : prend le relais si la racine tombe.',{run:(c,a)=>{stpRoot(c,a[2],1);changed(c)}})]})]})]})]});
const NOSTPCFG=K('spanning-tree','Spanning Tree Subsystem','Annule un réglage STP.',{ch:[K('mode','Spanning tree operating mode','Remet PVST+.',{run:c=>{STPm.cfg(c.d).mode='pvst';changed(c)}}),
 K('vlan','VLAN Switch Spanning Tree','Pour un VLAN.',{ch:[A('num','Spanning tree VLAN id','Sans rien après : COUPE le Spanning Tree dans ce VLAN (danger : boucles possibles).',{r:[1,4094],run:(c,a)=>{STPm.cfg(c.d).off[a[3]]=true;changed(c)},ch:[
  K('priority','Set the bridge priority for the spanning tree','Remet la priorité à 32768.',{run:(c,a)=>{delete STPm.cfg(c.d).prio[a[3]];changed(c)}}),
  K('root','Configure switch as root','Remet la priorité à 32768.',{run:(c,a)=>{delete STPm.cfg(c.d).prio[a[3]];changed(c)}})]})]})]});
const x5c=L=>srt(graft(L.concat([STPCFG]),['no'],[NOSTPCFG]));
const IFSTP=[K('bpduguard','Don\'t accept BPDUs on this interface','BPDU Guard : si un switch est branché sur ce port portfast, le port se coupe (err-disabled).',{ch:[K('enable','Enable BPDU guard for this interface','Active la protection.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'bg',true));changed(c)}}),K('disable','Disable BPDU guard for this interface','Désactive la protection.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'bg',false));changed(c)}})]}),
 K('cost','Change an interface\'s spanning tree port path cost','Coût STP du port (19 pour 100 Mbit/s, 4 pour 1 Gbit/s par défaut) : plus petit = chemin préféré vers la racine.',{ch:[A('num','port path cost','1 à 200000000.',{r:[1,200000000],run:(c,a)=>{eachIf(c,p=>SW.setIf(c.d,p,'stc',a[a.length-1]));changed(c)}})]}),
 K('port-priority','Change an interface\'s spanning tree port priority','Priorité du port (128 par défaut, multiple de 16) : départage deux liens de même coût.',{ch:[A('num','port priority in increments of 16','0 à 240.',{r:[0,240],run:(c,a)=>{const v=a[a.length-1];if(v%16){c.out('% Port Priority in increments of 16 is required');c.err='La priorité de port doit être un multiple de 16 (0, 16, 32… 128… 240).';return}eachIf(c,p=>SW.setIf(c.d,p,'spp',v));changed(c)}})]})];
const NOIFSTP=[K('bpduguard','Don\'t accept BPDUs on this interface','Retire BPDU Guard.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'bg',false));changed(c)}}),
 K('cost','Change an interface\'s spanning tree port path cost','Coût par défaut.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'stc',null));changed(c)}}),
 K('port-priority','Change an interface\'s spanning tree port priority','Priorité 128.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'spp',null));changed(c)}})];
const x5i=L=>srt(graft(graft(L,['spanning-tree'],IFSTP),['no','spanning-tree'],NOIFSTP));
/* HSRP */
const hsGet=c=>Object.assign({},ri(c).sb||{}),hsSet=(c,o)=>{rset(c,'sb',Object.keys(o).length?o:null);changed(c)};
function hsUpd(c,g,fn){const o=hsGet(c),x=Object.assign({ip:'',pri:null,pre:false},o[g]||{});fn(x);o[g]=x;hsSet(c,o)}
const STANDBY=K('standby','HSRP interface configuration commands','HSRP (hors cours) : plusieurs routeurs partagent une adresse de passerelle virtuelle ; si le routeur actif tombe, un autre prend le relais.',{ch:[
 A('num','group number','Numéro du groupe HSRP (le même sur tous les routeurs du groupe).',{r:[0,255],ch:[
  K('ip','Enable HSRP and set the virtual IP address','L’adresse IP virtuelle : c’est la passerelle à donner aux PC. Sans adresse : le routeur l’apprend d’un autre membre du groupe.',{run:(c,a)=>hsUpd(c,a[1],x=>{}),ch:[A('ip','Virtual IP address','Adresse virtuelle, dans le réseau de l’interface, libre (ni un PC ni un routeur).',{run:(c,a)=>{const v=ip.n(a[3]),x=ri(c),me=ip.n(x.ip),p=ip.maskP(x.mask);
    if(me!=null&&p!=null&&!ip.same(v,me,p)){c.out(`% Address ${a[3]} in group ${a[1]} not within a subnet on this interface`);c.err='L’adresse virtuelle doit être dans le réseau de l’interface ('+ip.s(ip.net(me,p))+'/'+p+').';return}
    if(v===me){c.out(`% address ${a[3]} in group ${a[1]} is the same as the interface address`);c.err='L’adresse virtuelle doit être différente de l’adresse de l’interface : elle est partagée par les routeurs du groupe.';return}
    hsUpd(c,a[1],x=>{x.ip=a[3]})}})]}),
  K('preempt','Overthrow lower priority Active routers','Preempt : ce routeur reprend le rôle actif dès qu’il a la plus haute priorité (sinon l’actif en place le garde).',{run:(c,a)=>hsUpd(c,a[1],x=>{x.pre=true})}),
  K('priority','Priority level','Priorité (100 par défaut) : la plus HAUTE devient active ; à égalité, la plus haute adresse IP.',{ch:[A('num','Priority value','0 à 255.',{r:[0,255],run:(c,a)=>hsUpd(c,a[1],x=>{x.pri=a[3]})})]})]})]});
const NOSTANDBY=K('standby','HSRP interface configuration commands','Retire HSRP.',{ch:[A('num','group number','Sans rien après : supprime le groupe.',{r:[0,255],run:(c,a)=>{const o=hsGet(c);delete o[a[2]];hsSet(c,o)},ch:[
 K('ip','Enable HSRP and set the virtual IP address','Supprime le groupe.',{run:(c,a)=>{const o=hsGet(c);delete o[a[2]];hsSet(c,o)}}),
 K('preempt','Overthrow lower priority Active routers','Retire preempt.',{run:(c,a)=>hsUpd(c,a[2],x=>{x.pre=false})}),
 K('priority','Priority level','Priorité 100.',{run:(c,a)=>hsUpd(c,a[2],x=>{x.pri=null})})]})]});
const x5r=L=>srt(graft(L.concat([STANDBY]),['no'],[NOSTANDBY]));
function hsMine(c){const d=c.d,L=[];if(!d.hsrp)return L;for(const k in d.hsrp){const s=d.hsrp[k];const i=L3i(c,s.n);L.push({s,i})}return L.sort((a,b)=>RTR.names(d).indexOf(a.s.n)-RTR.names(d).indexOf(b.s.n)||a.s.g-b.s.g)}
const L3i=(c,n)=>S.L3.ifs(c.net,c.d).find(i=>i.n===n);
function hsWho(c,s,st){const i=L3i(c,s.n);if(s.st===st)return'local';const nb=Object.values(s.nb).find(x=>x.st===st);return nb?ip.s(nb.ip):'unknown'}
function sStandby(c){return hsMine(c).map(({s,i})=>{const d=c.d,v=HS.vip(d,s),pre=!!(HS.c(d,s)||{}).pre,pri=HS.pri(d,s),act=Object.values(s.nb).find(x=>x.st==='Active'),sb=Object.values(s.nb).find(x=>x.st==='Standby'),age=Math.floor((c.net.t-(s.last||0))/1000);
  const hm=s=>String(Math.floor(s/3600)).padStart(2,'0')+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  return[`${S.portLong(s.n)} - Group ${s.g}`,`  State is ${s.st}`,`    ${s.ch} state change${s.ch>1?'s':''}, last state change ${hm(age)}`,`  Virtual IP address is ${v!=null?ip.s(v):'unknown'}`,
   `  Active virtual MAC address is ${s.st==='Active'||act?HS.vmac(s.g):'unknown'}`,`    Local virtual MAC address is ${HS.vmac(s.g)} (v1 default)`,'  Hello time 3 sec, hold time 10 sec',
   `  Preemption ${pre?'enabled':'disabled'}`,`  Active router is ${s.st==='Active'?'local':act?ip.s(act.ip)+', priority '+act.pri:'unknown'}`,`  Standby router is ${s.st==='Standby'?'local':sb?ip.s(sb.ip)+', priority '+sb.pri:'unknown'}`,
   `  Priority ${pri} (${pri===100?'default 100':'configured '+pri})`,`  Group name is "hsrp-${s.n}-${s.g}" (default)`].join('\n')}).join('\n')}
function sStandbyB(c){const L=['                     P indicates configured to preempt.','                     |','Interface   Grp  Pri P State   Active          Standby         Virtual IP'];
 for(const{s}of hsMine(c)){const d=c.d,v=HS.vip(d,s);L.push(pad(s.n,12)+pad(s.g,5)+pad(HS.pri(d,s),4)+((HS.c(d,s)||{}).pre?'P ':'  ')+pad(s.st,8)+pad(hsWho(c,s,'Active'),16)+pad(hsWho(c,s,'Standby'),16)+(v!=null?ip.s(v):'unknown'))}
 return L.join('\n')}
const STANDBYSHOW=K('standby','Hot Standby Router Protocol (HSRP)','HSRP (hors cours) : état du groupe (Active, Standby, Listen…), adresse virtuelle, priorité, preempt.',{run:c=>out(c,sStandby(c)),ch:[K('brief','Brief output','Tableau résumé : groupe, priorité, P = preempt, état, routeur actif et de secours, adresse virtuelle.',{run:c=>out(c,sStandbyB(c))})]});
const x5h=L=>srt(graft(L,['show'],[STANDBYSHOW]));

/* ---------- étape 9 : ACL et NAT / PAT (routeur) ---------- */
const AC=S.ACL,NT=S.NAT;
const LOG=go=>K('log','Log matches against this entry','Note dans le journal chaque paquet qui correspond à cette ligne.',{run:go});
const SRC_STD=go=>[K('any','Any source host','N’importe quelle adresse source.',{run:go,ch:[LOG(go)]}),
 K('host','A single host address','Une seule adresse (un poste précis).',{ch:[A('ip','Host address','L’adresse du poste.',{run:go,ch:[LOG(go)]})]}),
 A('ip','Address to match','Adresse du réseau à reconnaître (ex. 192.168.10.0), suivie de son masque GÉNÉRIQUE.',{run:go,ch:[A('ip','Wildcard bits','Masque générique : 0 = bit vérifié, 1 = peu importe (ex. 0.0.0.255 pour un /24). Ce n’est PAS le masque de sous-réseau.',{run:go,ch:[LOG(go)]}),LOG(go)]})];
const ICFR={echo:['Echo (ping)','La demande de ping.'],'echo-reply':['Echo reply','La réponse au ping.'],unreachable:['All unreachables','Les messages « injoignable ».'],'time-exceeded':['All time exceededs','Les messages « TTL épuisé » (tracert).']};
const PORTS=(pr,run_,ch)=>[A('num','Port number','Numéro de port (80 = web, 23 = telnet, 22 = SSH, 53 = DNS, 67/68 = DHCP).',{r:[0,65535],run:run_,ch}),...Object.keys(AC.PN[pr]).map(k=>K(k,`${k} (${AC.PN[pr][k]})`,`Port ${AC.PN[pr][k]}.`,{run:run_,ch}))];
const PORTOP=(pr,ch,run_)=>[['eq','Match only packets on a given port number','Port égal à…'],['neq','Match only packets not on a given port number','Port différent de…'],['gt','Match only packets with a greater port number','Port plus grand que…'],['lt','Match only packets with a lower port number','Port plus petit que…']].map(([k,en,fr])=>K(k,en,fr,{ch:PORTS(pr,run_,ch)}))
 .concat([K('range','Match only packets in the range of port numbers','Plage de ports (de… à…).',{ch:PORTS(pr,null,PORTS(pr,run_,ch))})]);
const TAIL=(pr,go)=>[LOG(go),...(pr==='tcp'?[K('established','Match established connections','Seulement les paquets d’une connexion TCP déjà ouverte (les réponses).',{run:go,ch:[LOG(go)]})]:[]),...(pr==='icmp'?Object.keys(ICFR).map(k=>K(k,ICFR[k][0],ICFR[k][1],{run:go,ch:[LOG(go)]})):[])];
const DSTX=(pr,go)=>{const tl=TAIL(pr,go),af=(pr==='tcp'||pr==='udp')?[...PORTOP(pr,tl,go),...tl]:tl;
 return[K('any','Any destination host','N’importe quelle destination.',{run:go,ch:af}),K('host','A single destination host','Une seule adresse de destination.',{ch:[A('ip','Destination address','Adresse.',{run:go,ch:af})]}),
  A('ip','Destination address','Réseau de destination, suivi de son masque générique.',{ch:[A('ip','Destination wildcard bits','Masque générique de la destination.',{run:go,ch:af})]})]};
const SRCX=(pr,go)=>{const D=DSTX(pr,go),af=(pr==='tcp'||pr==='udp')?[...PORTOP(pr,D,null),...D]:D;
 return[K('any','Any source host','N’importe quelle source.',{ch:af}),K('host','A single source host','Une seule adresse source.',{ch:[A('ip','Source address','Adresse.',{ch:af})]}),
  A('ip','Source address','Réseau source, suivi de son masque générique.',{ch:[A('ip','Source wildcard bits','Masque générique de la source (0.0.0.255 pour un /24).',{ch:af})]})]};
const PROTOS=go=>[['icmp','Internet Control Message Protocol','ICMP : ping et messages d’erreur.'],['ip','Any Internet Protocol','Tous les paquets IP (ping, web, DNS…).'],['ospf','OSPF routing protocol','Les messages du protocole OSPF.'],['tcp','Transmission Control Protocol','TCP : web (80), telnet (23), SSH (22)…'],['udp','User Datagram Protocol','UDP : DNS (53), DHCP (67/68)…']].map(([k,en,fr])=>K(k,en,fr,{ch:SRCX(k,go)}));
const RULES=(std,go)=>[K('deny','Specify packets to reject','Refuse les paquets qui correspondent.',{ch:std?SRC_STD(go):PROTOS(go)}),K('permit','Specify packets to forward','Autorise les paquets qui correspondent.',{ch:std?SRC_STD(go):PROTOS(go)}),
 K('remark','Access list entry comment','Commentaire pour expliquer l’ACL (ne filtre rien).',{ch:[A('line','Comment up to 100 characters','Le texte.',{run:go})]})];
function aclGo(c,a){a=a.slice();let no=false;if(String(a[0]).toLowerCase()==='no'){no=true;a.shift()}let key,t,seq=null,k=0;
 if(String(a[0]).toLowerCase()==='access-list'){key=String(a[1]);t=AC.kind(key);k=2}else{key=c.d.cli.acl;t=c.d.cli.aclt;if(typeof a[0]==='number'){seq=a[0];k=1}}
 const act=String(a[k]).toLowerCase();
 if(act==='remark'){if(!no)AC.add(c.d,key,t,{act:'remark',txt:String(a.slice(k+1).join(' ')).slice(0,100)},seq);changed(c);return}
 const r=AC.parse(a.slice(k),t==='std');
 if(no){const L=AC.get(c.d,key);if(L){const sig=x=>JSON.stringify(Object.assign({},x,{seq:0,raw:0}));L.r=L.r.filter(x=>sig(x)!==sig(r))}changed(c);return}
 delete r.s.raw;if(r.d)delete r.d.raw;
 const e=AC.add(c.d,key,t,r,seq);
 if(e==='dup'){c.out('% Duplicate sequence number');c.err='Ce numéro de ligne existe déjà dans l’ACL : choisis-en un autre, ou supprime l’ancienne ligne avec <code>no '+seq+'</code>.';return}
 changed(c)}
function naclGo(c,name,t){const kd=AC.kind(name);if(kd&&kd!==t){c.out(`% Access-list type conflicts with prior definition`);c.err=`Le numéro ${name} est réservé aux ACL ${kd==='std'?'standard (1-99)':'étendues (100-199)'}.`;return}
 const X=AC.get(c.d,name);if(X&&X.t!==t){c.out(`% Access-list type conflicts with prior definition`);c.err='Une ACL de l’autre type porte déjà ce nom : choisis un autre nom, ou supprime-la d’abord.';return}
 const A_=AC.all(c.d);if(!A_[name])A_[name]={t,r:[],named:!/^\d+$/.test(name)};enter(c,t==='std'?'nacls':'nacle',{acl:name,aclt:t});changed(c)}
const ACLNUM=go=>[A('num','IP standard access list','1 à 99 : ACL standard (filtre seulement sur l’adresse SOURCE).',{r:[1,99],ch:RULES(true,go)}),A('num','IP extended access list','100 à 199 : ACL étendue (source, destination, protocole et port).',{r:[100,199],ch:RULES(false,go)}),
 A('num','IP standard access list (expanded range)','1300 à 1999 : ACL standard.',{r:[1300,1999],ch:RULES(true,go)}),A('num','IP extended access list (expanded range)','2000 à 2699 : ACL étendue.',{r:[2000,2699],ch:RULES(false,go)})];
const ACCESSLIST=K('access-list','Add an access list entry','Ajoute une ligne à une ACL numérotée. Les lignes sont lues dans l’ordre ; la 1re qui correspond décide ; à la fin, tout le reste est REFUSÉ (refus implicite).',{ch:ACLNUM(aclGo)});
const NOACCESSLIST=K('access-list','Add an access list entry','Supprime TOUTE l’ACL de ce numéro (même si tu tapes une ligne précise après : piège classique).',{ch:[A('num','Access list number','Numéro de l’ACL.',{r:[1,2699],run:(c,a)=>{AC.del(c.d,String(a[2]));changed(c)},ch:[A('line','','La suite est ignorée : toute l’ACL est supprimée.',{run:(c,a)=>{AC.del(c.d,String(a[2]));changed(c)}})]})]});
const IPACL=K('access-list','Named access list','ACL nommée : on lui donne un nom (ex. WEB), puis on tape ses lignes une par une.',{ch:[K('extended','Extended Access List','ACL étendue nommée.',{ch:[A('word','name','Nom de l’ACL (ex. FILTRE-WEB) ou numéro 100-199.',{run:(c,a)=>naclGo(c,String(a[a.length-1]),'ext')})]}),
 K('standard','Standard Access List','ACL standard nommée.',{ch:[A('word','name','Nom de l’ACL (ex. GESTION) ou numéro 1-99.',{run:(c,a)=>naclGo(c,String(a[a.length-1]),'std')})]})]});
const NOIPACL=K('access-list','Named access list','Supprime une ACL nommée.',{ch:['extended','standard'].map(k=>K(k,k==='extended'?'Extended Access List':'Standard Access List','Supprime cette ACL.',{ch:[A('word','name','Nom.',{run:(c,a)=>{AC.del(c.d,String(a[a.length-1]));changed(c)}})]}))});
const NACLT=t=>{const R=RULES(t==='std',aclGo);return[...R,A('num','Sequence Number','Numéro de ligne (ex. 15 pour l’insérer entre la 10 et la 20).',{r:[1,2147483647],ch:R.filter(n=>n.k!=='remark')}),
 K('no','Negate a command or set its defaults','Supprime une ligne de l’ACL (par son numéro, ou en la retapant).',{ch:[A('num','Sequence Number','Numéro de la ligne à supprimer (show access-lists les montre).',{r:[1,2147483647],run:(c,a)=>{const L=AC.get(c.d,c.d.cli.acl);if(L)L.r=L.r.filter(x=>x.seq!==a[1]);changed(c)}}),...R]}),
 Object.assign({},EXITEND[0],{en:'Exit from access-list configuration mode',fr:'Retour en configuration globale.',run:c=>enter(c,'config',{acl:null})}),...EXITEND.slice(1)]};
/* interface : ACL et côté NAT */
const agSet=(k,v)=>c=>{rset(c,k,v);changed(c)};
const IPX9=[K('access-group','Specify access control for packets','Applique une ACL à cette interface. in = paquets qui ENTRENT dans le routeur par ici ; out = paquets qui en SORTENT. Une seule ACL par sens.',{ch:[A('word','IP access list (standard or extended) number or name','Numéro ou nom de l’ACL.',{ch:[K('in','inbound packets','Filtre les paquets qui arrivent sur cette interface.',{run:(c,a)=>agSet('acin',String(a[2]))(c)}),K('out','outbound packets','Filtre les paquets qui sortent par cette interface.',{run:(c,a)=>agSet('acout',String(a[2]))(c)})]})]}),
 K('nat','NAT interface commands','NAT : de quel côté est cette interface.',{ch:[K('inside','Inside interface for address translation','Côté réseau privé (le LAN).',{run:agSet('nat','in')}),K('outside','Outside interface for address translation','Côté Internet (adresse publique).',{run:agSet('nat','out')})]})];
const NOIPX9=[K('access-group','Specify access control for packets','Retire l’ACL de cette interface.',{ch:[A('word','IP access list number or name','Numéro ou nom.',{ch:[K('in','inbound packets','Sens entrant.',{run:agSet('acin',null)}),K('out','outbound packets','Sens sortant.',{run:agSet('acout',null)})]}),K('in','inbound packets','Sens entrant.',{run:agSet('acin',null)}),K('out','outbound packets','Sens sortant.',{run:agSet('acout',null)})]}),
 K('nat','NAT interface commands','Retire le côté NAT.',{ch:[K('inside','Inside interface for address translation','Plus côté intérieur.',{run:agSet('nat',null)}),K('outside','Outside interface for address translation','Plus côté extérieur.',{run:agSet('nat',null)})]})];
/* NAT : configuration globale */
function poolGo(c,a){const name=String(a[3]),s=ip.n(a[4]),e=ip.n(a[5]),kw=String(a[6]);const p=kw==='netmask'?ip.maskP(a[7]):a[7];
 if(p==null){c.out('%Invalid netmask');c.err='Masque invalide (les bits à 1 doivent être à gauche : 255.255.255.248…).';return}
 if(e<s){c.out('%End address less than starting address');c.err='La dernière adresse du pool doit être plus grande que la première.';return}
 if(ip.net(s,p)!==ip.net(e,p)){c.out('%Start and end addresses on different subnets');c.err='Les deux adresses du pool doivent être dans le même réseau, d’après le masque donné.';return}
 NT.cc(c.d).pools[name]={a:s,b:e,p};changed(c)}
function dynGo(c,a){const acl=String(a[5]),C=NT.cc(c.d),ov=a.includes('overload');let r;
 if(a[6]==='interface')r={acl,ifn:a[8],ov};else r={acl,pool:String(a[7]),ov};
 C.dyn=C.dyn.filter(x=>x.acl!==acl);C.dyn.push(r);changed(c)}
function stGo(c,a){const C=NT.cc(c.d),l=String(a[5]),g=String(a[6]);const o=C.st.find(x=>x.l===l||x.g===g);
 if(o){c.out(`% similar static entry (${o.l} -> ${o.g}) already exists`);c.err='Une traduction statique utilise déjà cette adresse : supprime-la d’abord (no ip nat inside source static …).';return}C.st.push({l,g});changed(c)}
function noDyn(c,a){const C=NT.c(c.d);if(!C)return;const acl=String(a[6]);const go=()=>{C.dyn=C.dyn.filter(x=>x.acl!==acl);NT.clear(c.d);changed(c)};
 if((c.d.natT||[]).length||(c.d.natS||[]).length)c.ask('%Dynamic mapping in use, do you want to delete all entries? [no]: ',v=>{if(/^y/i.test(v))go()});else go()}
function noPool(c,a){const C=NT.c(c.d);if(!C)return;const name=String(a[4]);if(C.dyn.some(x=>x.pool===name)&&((c.d.natT||[]).length||(c.d.natS||[]).length)){c.out(`%Pool ${name} in use, cannot destroy`);c.err='Des traductions utilisent encore ce pool : <code>clear ip nat translation *</code> d’abord.';return}delete C.pools[name];changed(c)}
const OVL=go=>K('overload','Overload an address translation','Surcharge = PAT : tous les postes partagent la même adresse publique ; le routeur les distingue par le numéro de port.',{run:go});
const NATKW=K('nat','NAT configuration commands','Traduction d’adresses (NAT) : remplace les adresses privées par une adresse publique pour sortir sur Internet.',{ch:[
 K('inside','Inside address translation','Traduction des adresses du réseau intérieur (privé).',{ch:[K('source','Source address translation','On traduit l’adresse SOURCE des paquets qui sortent.',{ch:[
  K('list','Specify access list describing local addresses','ACL qui dit QUELLES adresses privées peuvent être traduites (souvent une ACL standard, ex. 1).',{ch:[A('word','Access list number or name','Numéro ou nom de l’ACL.',{ch:[
   K('interface','Specify interface for global address','Utilise l’adresse de cette interface (côté Internet).',{ch:RIFSEL(dynGo,false,[OVL(dynGo)])}),
   K('pool','Name pool of global addresses','Prend les adresses publiques dans un pool.',{ch:[A('word','Pool name for global addresses','Nom du pool.',{run:dynGo,ch:[OVL(dynGo)]})]})]})]}),
  K('static','Specify static local->global mapping','NAT statique : une adresse privée ↔ une adresse publique, fixe (pour publier un serveur).',{ch:[A('ip','Inside local IP address','Adresse privée (ex. celle du serveur).',{ch:[A('ip','Inside global IP address','Adresse publique qui la représente.',{run:stGo})]})]})]})]}),
 K('pool','Define pool of addresses','Pool = plage d’adresses publiques que le NAT peut donner.',{ch:[A('word','Pool name','Nom du pool (ex. PUBLIC).',{ch:[A('ip','Start IP address','Première adresse du pool.',{ch:[A('ip','End IP address','Dernière adresse du pool.',{ch:[
  K('netmask','Specify the network mask','Masque du réseau des adresses publiques.',{ch:[A('ip','Network mask','Ex. 255.255.255.248.',{run:poolGo})]}),K('prefix-length','Specify the prefix length','Longueur du préfixe (ex. 29).',{ch:[A('num','Prefix length','1 à 32.',{r:[1,32],run:poolGo})]})]})]})]})]})]});
const NONATKW=K('nat','NAT configuration commands','Retire une règle NAT.',{ch:[
 K('inside','Inside address translation','Intérieur.',{ch:[K('source','Source address translation','Source.',{ch:[
  K('list','Specify access list describing local addresses','Supprime la règle de NAT dynamique / PAT.',{ch:[A('word','Access list number or name','Numéro ou nom.',{run:noDyn,ch:[A('line','','La suite de la règle.',{run:noDyn})]})]}),
  K('static','Specify static local->global mapping','Supprime une traduction statique.',{ch:[A('ip','Inside local IP address','Adresse privée.',{ch:[A('ip','Inside global IP address','Adresse publique.',{run:(c,a)=>{const C=NT.c(c.d);if(C)C.st=C.st.filter(x=>!(x.l===String(a[6])&&x.g===String(a[7])));changed(c)}})]})]})]})]}),
 K('pool','Define pool of addresses','Supprime un pool.',{ch:[A('word','Pool name','Nom.',{run:noPool,ch:[A('line','','La suite.',{run:noPool})]})]})]});
/* affichage et remise à zéro */
const SHACL=fr=>K('access-lists','List access lists',fr,{run:c=>out(c,AC.show(c.d)),ch:[A('word','ACL number or name','Une seule ACL.',{run:(c,a)=>out(c,AC.show(c.d,String(a[a.length-1])))})]});
const SHOWNAT=K('nat','IP NAT information','NAT : traductions en cours et statistiques.',{ch:[K('statistics','Translation statistics','Interfaces inside / outside, nombre de traductions, règles, pool utilisé.',{run:c=>out(c,NT.stats(c.net,c.d))}),
 K('translations','Translation entries','Table de traduction : adresse privée (Inside local) ↔ adresse publique (Inside global), avec le port en PAT.',{run:c=>out(c,NT.show(c.net,c.d)),ch:[K('verbose','Show extra information','Plus de détails.',{run:c=>out(c,NT.show(c.net,c.d))})]})]});
const CLEARNAT=K('nat','Clear NAT','NAT.',{ch:[K('translation','Clear dynamic translation','Efface les traductions dynamiques.',{ch:[K('*','Delete all dynamic translations','Efface toutes les traductions dynamiques (les statiques restent).',{run:c=>NT.clear(c.d)})]})]});
const CLEARACL=K('access-list','Clear access list statistical information','ACL.',{ch:[K('counters','Clear access list counters','Remet à zéro les compteurs « matches » de show access-lists.',{run:c=>{c.d.aclHit={}}})]});
const x9u=L=>srt(graft(graft(L,['show'],[SHACL('Les ACL et leurs lignes, avec le nombre de paquets qui ont correspondu à chaque ligne (matches).')]),['show','ip'],[SHACL('Les ACL IP (comme show access-lists).'),SHOWNAT]));
const x9p=L=>srt(graft(graft(x9u(L),['clear'],[CLEARACL]),['clear','ip'],[CLEARNAT]));
const x9c=L=>srt(graft(graft(graft(graft(L.concat([ACCESSLIST]),['ip'],[IPACL,NATKW]),['no'],[NOACCESSLIST]),['no','ip'],[NOIPACL,NONATKW]),[],[]));
const x9i=L=>srt(graft(graft(L,['ip'],IPX9),['no','ip'],NOIPX9));
const TREESET={sw:{user:x5s(mkU('sw')),priv:x5s(mkP('sw')),config:x5c(C),if:x5i([...IFCMD('if'),IFKW()]),range:x5i([...IFCMD('range'),IFKW()]),svi:[...SVICMD,IFKW()],vlan:VLANCMD,line:LINECMD},
 mls:{user:x5s(ext4u(mkU('mls'))),priv:x5s(ext4p(mkP('mls'))),config:x5c(ext4c(mapC('mls'))),if:x5i([...IFCMD('if'),IFKW()]),range:x5i([...IFCMD('range'),IFKW()]),svi:ext4svi([...SVICMD,IFKW()]),vlan:VLANCMD,line:LINECMD,router:[...mkROUTER('mls')],ospf:mkOSPF('mls'),dhcp:DHCPCMD},
 r:{user:x9u(x5h(ext4u(mkU('r')))),priv:x9p(x5h(ext4p(mkP('r')))),config:x9c(ext4c(mapC('r'))),rif:x9i(x5r(ext4if([...RIFCMD,IFKW_R()]))),subif:x9i(x5r(ext4if([...SUBCMD,IFKW_R()]))),nacls:NACLT('std'),nacle:NACLT('ext'),line:LINECMD,router:[...mkROUTER('r')],ospf:mkOSPF('r'),dhcp:DHCPCMD}};
for(const s in TREESET)for(const k in TREESET[s])TREESET[s][k].sort((a,b)=>(a.k||'~').localeCompare(b.k||'~'));
const TREES=TREESET.sw;

/* ---------- actions ---------- */
function confT(c){enter(c,'config');c.out('Enter configuration commands, one per line.  End with CNTL/Z.')}
function save(c){c.out('Building configuration...');c.d.cfg.start=clone(c.d.cfg.run);c.out('[OK]');c.changed&&c.changed()}
function logout(c){if(c.vty){enter(c,'off',{ifs:null});return}enter(c,'off',{ifs:null});c.out('');c.out(`${c.d.name} con0 is now available`);c.out('');c.out('');c.out('');c.out('');c.out('');c.out('Press RETURN to get started.')}
function reload(c){const go=()=>c.ask('Proceed with reload? [confirm]',v=>{if(v===''||/^y/i.test(v)){c.busy(true);c.net.sch.at(1500,()=>{c.d.role.reload(c.net,c.d);c.d.cli={mode:'off',h:[]};
   [...(KIND(c.d)==='r'?['','System Bootstrap, Version 15.1 (simulation)','Cisco 2911 (simulated) processor','Loading flash0:c2900-simulated.bin...']:['','C'+(KIND(c.d)==='mls'?'3560':'2960')+' Boot Loader (simulation)','Loading flash:/c'+(KIND(c.d)==='mls'?'3560':'2960')+'-simulated.bin...']),'##########################################','','Simulated IOS starting...','',`${c.d.cfg.start?'Configuration loaded from startup-config.':'No startup configuration found : factory defaults.'}`,'','Press RETURN to get started!'].forEach(x=>c.out(x));c.busy(false,{reload:1});c.changed&&c.changed()})}});
 if(modified(c.d)){const q=()=>c.ask('System configuration has been modified. Save? [yes/no]:',v=>{if(/^y(es?)?$/i.test(v)){save(c);go()}else if(/^no?$/i.test(v))go();else{c.out("% Please answer 'yes' or 'no'.");q()}});q()}else go()}
function doCmd(c,line){const cli=c.d.cli,m=cli.mode;cli.mode='priv';const r=execIn(c,TREESET[KIND(c.d)].priv,line,'do ');if(cli.mode==='priv')cli.mode=m;else if(cli.mode!=='off'&&cli.mode!=='user')cli.mode=m;return r}

/* ---------- explications en français ---------- */
const WAY={user:'Ferme la session (exit) puis rouvre-la',priv:'Tape <code>enable</code>',config:'Depuis le mode # : <code>configure terminal</code>',if:'Depuis (config)# : <code>interface fa0/1</code> (le port voulu)',svi:'Depuis (config)# : <code>interface vlan 1</code>',vlan:'Depuis (config)# : <code>vlan 10</code>',line:'Depuis (config)# : <code>line console 0</code> ou <code>line vty 0 15</code>',rif:'Depuis (config)# : <code>interface g0/0</code> (ou s0/0/0)',subif:'Depuis (config)# : <code>interface g0/0.10</code> (port + point + numéro)',router:'Depuis (config)# : <code>router rip</code>',ospf:'Depuis (config)# : <code>router ospf 1</code>',dhcp:'Depuis (config)# : <code>ip dhcp pool NOM</code>',nacls:'Depuis (config)# : <code>ip access-list standard NOM</code>',nacle:'Depuis (config)# : <code>ip access-list extended NOM</code>'};
const LATER=[];
function lev(a,b){const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]}
function explain(c,line,T,r){const cli=c.d.cli,m=cli.mode,TS=TREESET[KIND(c.d)],esc=s=>String(s).replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]));
 for(const[re,msg]of LATER)if(re.test(line.trim()))return msg;
 if(r.err==='ambiguous')return`Plusieurs commandes commencent par « <b>${esc(T[r.i].w)}</b> » : ${r.cands.map(x=>'<code>'+x+'</code>').join(', ')}. Tape une ou deux lettres de plus.`;
 if(r.err==='incomplete'){const ch=(r.node&&r.node.ch||[]).map(LBL).slice(0,8);return`Il manque la suite de la commande. Ajoute un espace et <code>?</code> pour voir ce qui est attendu${ch.length?' : '+ch.map(x=>'<code>'+esc(x)+'</code>').join(', '):''}.`}
 /* la commande existe-t-elle dans un autre mode ? */
 const order=['priv','config','if','rif','subif','router','eigrp','vlan','line','svi','nacls','nacle','user'];
 for(const k of order){if(k===m||!TS[k])continue;const t=walk(c,TS[k],T);if(t.ok){
   if(m!=='user'&&m!=='priv'&&k==='priv')return`<code>${esc(line.trim())}</code> se tape en mode privilégié (#). En configuration, ajoute <b>do</b> devant : <code>do ${esc(line.trim())}</code>.`;
   return`Cette commande existe, mais en <b>${MODES[k].nom}</b> (invite <code>${MODES[k].p}</code>). Tu es en ${MODES[m].nom} (<code>${MODES[m].p}</code>). ${WAY[k]}.`}}
 const other=KIND(c.d)==='r'?[['sw','un switch'],['mls','un switch multicouche']]:[...(KIND(c.d)==='sw'?[['mls','un switch multicouche (Switch N3)']]:[]),['r','un routeur']];
 for(const[o,nom]of other)for(const k of order){const tr=TREESET[o][k];if(!tr||(TS[k]&&walk(c,TS[k],T).ok))continue;if(walk(c,tr,T).ok)return`Cette commande n’existe pas sur cet appareil : elle se tape sur <b>${nom}</b> (en ${MODES[k].nom}).`+(o==='mls'&&/routing|route|rip/.test(line)?' Un switch de niveau 2 (2960) ne route pas ; prends un « Switch N3 » ou un routeur.':'')}
 const bad=T[r.i];if(!bad)return'';const lv=r.level||[];
 const num=lv.find(n=>n.t==='num');if(num&&/^\d+$/.test(bad.w))return`Valeur hors limites : ici il faut un nombre entre ${num.r[0]} et ${num.r[1]}.`;
 if(lv.some(n=>n.t==='ip'))return`« ${esc(bad.w)} » n’est pas une adresse IP valide (4 nombres de 0 à 255 séparés par des points).`;
 if(lv.some(n=>n.t==='slot'))return KIND(c.d)==='r'?`L’interface « ${esc(bad.w)} » n’existe pas sur ce routeur : GigabitEthernet 0/0 à 0/2, Serial 0/0/0 et 0/0/1 (sous-interface : g0/0.10).`:`Le port « ${esc(bad.w)} » n’existe pas sur ce switch : FastEthernet 0/1 à 0/24, GigabitEthernet 0/1 et 0/2.`;
 if(lv.some(n=>n.t==='range'))return'Plage de ports mal écrite. Exemple : <code>interface range fa0/1 - 10</code> ou <code>interface range fa0/1 - 5 , fa0/10</code>.';
 if(lv.some(n=>n.t==='vlist'))return'Liste de VLAN mal écrite : un numéro de 1 à 4094, ou une liste comme <code>10,20</code> ou <code>10-20</code>.';
 const kws=lv.filter(n=>n.t==='kw').map(n=>n.k);const best=kws.map(k=>[k,lev(bad.w.toLowerCase(),k.toLowerCase().slice(0,Math.max(bad.w.length,3)))]).sort((a,b)=>a[1]-b[1])[0];
 const before=line.slice(0,bad.at).trim();
 return`Le mot « <b>${esc(bad.w)}</b> » n’est pas accepté à cet endroit${r.i===0?` en ${MODES[m].nom}`:''}.${best&&best[1]<=2?` Voulais-tu dire <code>${esc(best[0])}</code> ?`:''} Tape <code>${esc(before?before+' ':'')}?</code> pour voir les choix possibles.`}

/* ---------- exécution d'une ligne ---------- */
function execIn(c,roots,line,pre=''){const T=tokens(line);c.line=line;if(!T.length)return{ok:1};
 const r=walk(c,roots,T);
 if(r.ok){c.err=null;r.node.run(c,r.args,r);if(c.err){const e=c.err;c.err=null;c.out('');return{err:'sem',fr:e}}const fr=r.node.fr;return{ok:1,fr,node:r.node}}
 const cli=c.d.cli;
 /* en sous-mode de configuration, IOS essaie aussi la commande en configuration globale */
 if(['if','range','svi','vlan','line','rif','subif','router','nacls','nacle','ospf','dhcp','eigrp'].includes(cli.mode)&&!pre){const r2=walk(c,TREESET[KIND(c.d)].config,T);if(r2.ok){const keep=cli.mode;enter(c,'config',{ifs:null,vl:null,ln:null});r2.node.run(c,r2.args,r2);return{ok:1,fr:r2.node.fr+` <i>(commande de configuration globale : tu as quitté le mode ${MODES[keep].nom})</i>`}}}
 const pl=pre.length+promptOf(c.d).length;
 if(r.err==='ambiguous')c.out(`% Ambiguous command:  "${line.trim()}"`);
 else if(r.err==='incomplete')c.out('% Incomplete command.');
 else if(r.i===0&&T.length===1&&(cli.mode==='user'||cli.mode==='priv')&&!pre){c.out(`Translating "${T[0].w}"`+(run(c).dl?'...domain server (255.255.255.255)':''));c.out('% Unknown command or computer name, or unable to find computer address')}
 else{c.out(' '.repeat(pl+T[r.i].at)+'^');c.out("% Invalid input detected at '^' marker.")}
 c.out('');return{err:r.err,fr:explain(c,line,T,r)}}
function promptOf(d){const m=d.cli?d.cli.mode:'off';return m==='off'?'':d.name+MODES[m].p}
function treeOf(d){return TREESET[KIND(d)][d.cli.mode]||[]}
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
IOS.H=H;IOS._={showRun,buildCfg,sVlanBrief,K,A,graft,srt,run,enter,changed,lineCfg,eachIf,TREESET,KIND,ensure,execIn,IFSEL,RIFSEL,EXITEND,rset,WAY,routingOn};
S.IOS=IOS;
})(typeof window!=='undefined'?window:globalThis);
