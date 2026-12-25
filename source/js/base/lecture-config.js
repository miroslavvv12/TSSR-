/* =====================================================================
   Lecteur de configuration Cisco : le seul de l'appli.
   On lui donne ce qui a été copié d'un équipement ou de Packet Tracer (show running-config, commandes tapées, show vlan brief,
   show ip interface brief, show ip route, ipconfig, ping…) ; il rend un objet rangé par interface, VLAN, routage…
   Utilisé par l'Atelier (« Vérifier ma réponse »), la leçon NAT et les examens blancs. Sans document ni page.
   Pour rejouer une configuration dans le simulateur : CiscoSim.charge (modules/labs/4a-cisco-complements.js).
   ===================================================================== */
const LectureIOS=(()=>{
/* ---------- adresses IPv4 (nombres entiers, sans opérateurs binaires) ---------- */
const T32=4294967296;
const ipN=s=>{const m=/^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*$/.exec(String(s==null?'':s));if(!m)return null;const a=m.slice(1).map(Number);if(a.some(x=>x>255))return null;return a[0]*16777216+a[1]*65536+a[2]*256+a[3]};
const ipS=n=>[Math.floor(n/16777216)%256,Math.floor(n/65536)%256,Math.floor(n/256)%256,n%256].join('.');
const pm=p=>p<=0?0:T32-2**(32-p);
const mp=m=>{if(m==null)return null;for(let p=0;p<=32;p++)if(pm(p)===m)return p;return null};
const wp=w=>w==null?null:mp(T32-1-w);
const pMask=s=>{s=String(s==null?'':s).trim();const m=/^\/?\s*(\d{1,2})$/.exec(s);if(m)return +m[1]<=32?+m[1]:null;return mp(ipN(s))};

/* ---------- lecture d'un texte collé : configuration, sorties show, PC ---------- */
const P=(u,w,min)=>{if(!u)return false;min=min||2;return u.length>=Math.min(min,w.length)&&w.startsWith(u)};
const IFK={f:'fa',g:'g',s:'s',l:'lo',v:'vlan',e:'e'};
function canonIf(x){x=String(x||'').toLowerCase().replace(/\s+/g,'');const m=/^(fastethernet|fastether|fast|fa|f|gigabitethernet|gigabit|gig|gi|g|serial|ser|se|s|loopback|loop|lo|vlan|vl|ethernet|eth|e)(\d+(?:\/\d+)*(?:\.\d+)?)$/.exec(x);return m?IFK[m[1][0]]+m[2]:null}
const IFN={fa:'Fa',g:'G',s:'S',lo:'Loopback',vlan:'Vlan',e:'E'};
const fIf=c=>{const m=/^(fa|g|s|lo|vlan|e)(.*)$/.exec(c||'');return m?IFN[m[1]]+m[2]:c};
function expandRange(x){const out=[];String(x).toLowerCase().replace(/\s+/g,'').split(',').forEach(p=>{const m=/^([a-z]+)(\d+\/(?:\d+\/)?)(\d+)(?:-(?:[a-z]+\d+\/(?:\d+\/)?)?(\d+))?$/.exec(p);if(!m)return;const a=+m[3],b=m[4]!=null?+m[4]:a;for(let i=a;i<=b&&i-a<48;i++){const c=canonIf(m[1]+m[2]+i);if(c)out.push(c)}});return out}
const ports=x=>String(x).split(/[,\s]+/).map(canonIf).filter(Boolean);
function isGlobal(t){const f=t[0];
 if([['hostname',3],['enable',2],['service',3],['banner',3],['copy',2],['write',3],['access-list',3],['username',3],['version',4],['spanning-tree',4]].some(([w,n])=>P(f,w,n)))return true;
 const u=f==='no'?t.slice(1):t,g=u[0]||'';
 if(f==='no'&&(P(g,'router',3)||P(g,'vlan',2)&&/^\d/.test(u[1]||'')||P(g,'interface',3)||P(g,'access-list',3)||P(g,'service',3)||P(g,'banner',3)||P(g,'hostname',3)))return true;
 if(g==='ip'){const h=u[1]||'';
  if(P(h,'route',3)||P(h,'domain-lookup',3)||P(h,'domain',3)||P(h,'default-gateway',3)||P(h,'name-server',3)||P(h,'routing',4)||P(h,'cef',3)||P(h,'ssh',3)||P(h,'http',3)||P(h,'dhcp',2))return true;
  if(P(h,'nat',2)&&(u[3]&&P(u[3],'source',2)||P(u[2],'pool',2)))return true}
 return false}
const IP='\\d{1,3}(?:\\.\\d{1,3}){3}';
const RE={
 vb:/^(\d{1,4})\s+(\S+)\s+(active|act\/unsup|act\/lshut|suspended|sus\/lshut)\b\s*(.*)$/i,
 vbc:/^(?:(?:fa|gi|gig|po|eth?)\d[\d\/]*\s*,?\s*)+$/i,
 ib:new RegExp('^(\\S+)\\s+('+IP+'|unassigned)\\s+(?:YES|NO)\\s+\\S+\\s+(administratively down|up|down)\\s+(up|down)\\s*$','i'),
 rt:new RegExp('^(C|L|S\\*?|R\\*?|O(?:\\s?\\*?(?:IA|E1|E2))?\\*?|D\\*?(?:\\s?EX)?)\\s+('+IP+')(?:\\/(\\d{1,2}))?\\s+(?:\\[(\\d+)\\/(\\d+)\\]\\s+via\\s+('+IP+')(?:,.*?,\\s*(\\S+))?|is directly connected,?\\s*(\\S+)?)'),
 man:new RegExp('^('+IP+')\\s*[ /]\\s*('+IP+'|\\/?\\d{1,2})\\s*[ /]\\s*(?:passerelle\\s*:?\\s*|gw\\s*:?\\s*)?('+IP+')$','i'),
 sb:/^(gi|fa|se|g|f|s)\S*\s+(\d+)\s+(\d+)\s+(P\s+)?(active|standby|speak|init|listen)\b/i,
 eig:new RegExp('^\\d+\\s+('+IP+')\\s+(?:se|gi|fa|g|s)\\S*','i')
};
function parse(text){
 const C={host:null,ph:null,g:[],ifs:{},rtr:{},ln:{},pool:{},vl:{},acl:{},vb:null,ib:{},rt:[],pc:[],ping:[],nat:[],ctl:{},sb:[],eig:[],full:0,saved:false,run:false,banner:false,cfg:false};
 const lines=String(text||'').replace(/\r/g,'').replace(/\s*--More--\s*/g,' ').split('\n');
 let ctx=null,ban=null,pc=null,pg=null,vbLast=null,ctl=null,wait=null;
 const ifo=(c,nom)=>C.ifs[c]||(C.ifs[c]={l:[],nom:nom||fIf(c)});
 for(let k=0;k<lines.length;k++){
  const raw=lines[k];
  if(ban){if(raw.includes(ban))ban=null;continue}
  let s=raw.trim();if(!s)continue;
  let ind=/^[ \t]/.test(raw),m;
  if(s==='!'){ctx=null;C.run=true;continue}
  if((m=/^[A-Za-z]:\\>\s*(.*)$/.exec(s))){s=m[1];ind=false;if(!s)continue}
  else if((m=/^([A-Za-z][\w.\-]*)(?:\((?:config[\w\-]*)\))?[#>]\s*(.*)$/.exec(s))){C.ph=m[1];s=m[2];ind=false;if(!s)continue}
  /* sorties des commandes (switch, routeur, PC) */
  if(/^(Current configuration|Building configuration)/i.test(s)){C.run=true;continue}
  if(/^\[OK\]/.test(s)||/^Destination filename/i.test(s)||/^Using \d+ (?:out of \d+ )?bytes/i.test(s)){C.saved=true;continue}
  if(vbLast&&ind&&RE.vbc.test(s)){vbLast.ports.push(...ports(s));continue}
  vbLast=null;
  if((m=RE.vb.exec(s))){C.vb=C.vb||{};vbLast=C.vb[+m[1]]={name:m[2],ports:ports(m[4]||'')};continue}
  if((m=RE.ib.exec(s))){const c=canonIf(m[1]);if(c)C.ib[c]={ip:ipN(m[2]),st:m[3].toLowerCase(),pr:m[4].toLowerCase()};continue}
  if((m=RE.rt.exec(s))){C.rt.push({code:m[1].replace(/\s/g,''),net:ipN(m[2]),p:m[3]!=null?+m[3]:null,via:m[6]?ipN(m[6]):null,ifc:canonIf(m[7]||m[8]||'')});continue}
  if((m=/^Interface (Serial\S+)/.exec(s))&&/Hardware is/i.test(lines[k+1]||'')){ctl=canonIf(m[1]);continue}
  if(ctl&&(m=/^(DCE|DTE) V\.35/i.exec(s))){C.ctl[ctl]={t:m[1].toUpperCase(),clk:/clock rate \d+/i.test(s)};continue}
  if(/^\S+ Connection:/.test(s)){pc=null;wait=null;continue}
  if((m=/^(?:Autoconfiguration )?(?:IPv4 Address|IP Address|IP-Address|Adresse IPv4)[\s.]*:\s*(\S*)/i.exec(s))){pc={ip:ipN(m[1].replace(/\(.*$/,'')),mask:null,gw:null,dns:null};C.pc.push(pc);wait=null;continue}
  if(pc&&(m=/^(?:Subnet Mask|Masque de sous-r[ée]seau)[\s.]*:\s*(\S*)/i.exec(s))){pc.mask=ipN(m[1]);continue}
  if(pc&&(m=/^(?:Default Gateway|Passerelle par d[ée]faut)[\s.]*:\s*(\S*)/i.exec(s))){const v=ipN(m[1]);if(v!=null)pc.gw=v;else wait='gw';continue}
  if(pc&&(m=/^(?:DNS Servers?|Serveurs? DNS)[\s.]*:\s*(\S*)/i.exec(s))){const v=ipN(m[1]);if(v!=null)pc.dns=v;else wait='dns';continue}
  if(wait&&pc&&ipN(s)!=null){pc[wait]=ipN(s);wait=null;continue}
  wait=null;
  if((m=RE.man.exec(s))){const p=pMask(m[2]);pc={ip:ipN(m[1]),mask:p!=null?pm(p):null,gw:ipN(m[3]),dns:null,man:true};C.pc.push(pc);continue}
  if((m=/^(?:Pinging|Envoi d.une requ[êe]te .Ping.)\s+(\S+)/i.exec(s))){pg={dst:ipN(m[1]),ok:0,ko:0,src:pc?pc.ip:null};C.ping.push(pg);continue}
  if((m=/^Sending \d+, \d+-byte ICMP Echos to (\S+?),/i.exec(s))){pg={dst:ipN(m[1]),ok:0,ko:0,src:null,rt:true};C.ping.push(pg);continue}
  if(pg&&/^(?:Reply from|R[ée]ponse de)/i.test(s)){if(/unreachable|expired|impossible|expirée/i.test(s))pg.ko++;else pg.ok++;continue}
  if(pg&&/^(Request timed out|Destination host unreachable|D[ée]lai d.attente|Impossible de joindre|PING : échec|General failure)/i.test(s)){pg.ko++;continue}
  if(pg&&(m=/^Success rate is (\d+) percent/i.exec(s))){const r=+m[1];pg.ok=r>0?1:0;pg.ko=r<100?1:0;continue}
  if(/^(Packets:|Paquets\s*:|Statistiques Ping|Configuration IP de Windows|Carte Ethernet|Adresse physique|DHCP activ|Serveur DHCP|Ping statistics|Approximate round trip|Minimum =|Type escape sequence)/i.test(s)||/^[!.U]{2,}$/.test(s))continue;
  if(/^(icmp|tcp|udp|---)\s+\d/i.test(s)){C.nat.push((s.match(new RegExp(IP,'g'))||[]).map(ipN));continue}
  if(/\bFULL\//.test(s)){C.full++;continue}
  if((m=RE.sb.exec(s))){C.sb.push({grp:+m[2],pri:+m[3],pre:!!m[4],st:m[5].toLowerCase()});continue}
  if((m=RE.eig.exec(s))){C.eig.push(ipN(m[1]));continue}
  /* commandes */
  let t=s.split(/\s+/),tl=t.map(x=>x.toLowerCase());const f=tl[0];
  if(f==='do'){if(/^(wr|write|copy)/.test(tl[1]||''))C.saved=true;continue}
  if(tl.length>1&&(f==='sh'||P(f,'show',3))||P(f,'ping',4)||P(f,'ipconfig',4)||P(f,'tracert',4)||P(f,'terminal',3)||(tl.length===1&&(P(f,'enable',2)||P(f,'disable',4)||P(f,'configure',4)))||(P(f,'configure',4)&&tl.length===2))continue;
  if(f==='end'||P(f,'exit',3)){ctx=null;continue}
  const L={t:tl,r:t};
  if(P(f,'interface',3)&&tl[1]){C.cfg=true;if(P(tl[1],'range',2)){const a=expandRange(t.slice(2).join(''));a.forEach(c=>ifo(c));ctx={k:'if',a}}else{const c=canonIf(t.slice(1).join(''));if(c){ifo(c,t.slice(1).join(''));ctx={k:'if',a:[c]}}else ctx=null}continue}
  if(P(f,'router',3)&&tl[1]){C.cfg=true;const p=P(tl[1],'rip',2)?'rip':P(tl[1],'ospf',2)?'ospf':P(tl[1],'eigrp',2)?'eigrp':tl[1];const key=p==='rip'?'rip':p+' '+(tl[2]||'');C.rtr[key]=C.rtr[key]||[];ctx={k:'rtr',key};continue}
  if(P(f,'line',2)&&tl[1]&&/^(c|v|a)/.test(tl[1])){C.cfg=true;const key=tl[1][0]==='c'?'con':tl[1][0]==='v'?'vty':'aux';C.ln[key]=C.ln[key]||[];ctx={k:'ln',key};continue}
  if(f==='ip'&&P(tl[1],'dhcp',2)&&P(tl[2],'pool',2)&&t[3]){C.cfg=true;const key=t[3].toUpperCase();C.pool[key]=C.pool[key]||{name:t[3],l:[]};ctx={k:'pool',key};continue}
  if(f==='ip'&&P(tl[1],'access-list',3)&&t[3]){C.cfg=true;const key=t[3];C.acl[key]=C.acl[key]||{t:P(tl[2],'extended',1)?'extended':'standard',l:[]};ctx={k:'acl',key};continue}
  if(P(f,'vlan',2)&&tl.length===2&&/^\d+$/.test(tl[1])){C.cfg=true;const id=+tl[1];C.vl[id]=C.vl[id]||{name:null};ctx={k:'vlan',id};continue}
  if(P(f,'banner',3)){C.cfg=true;C.banner=true;const w=tl[1]||'',i=s.toLowerCase().indexOf(w);const rest=s.slice(i+w.length).trim();const d=rest.startsWith('^C')?'^C':rest[0];if(d&&rest.slice(d.length).indexOf(d)<0)ban=d;ctx=null;continue}
  if(P(f,'hostname',3)){C.cfg=true;C.host=t[1]||null;ctx=null;continue}
  if(P(f,'copy',2)&&tl[1]&&P(tl[1],'running-config',3)||f==='wr'||P(f,'write',3)){C.saved=true;continue}
  if(!/^[a-z]/.test(f))continue;
  if(ctx&&(ind||!isGlobal(tl)||(ctx.k==='rtr'&&P(f,'version',3)&&/^[12]$/.test(tl[1]||'')))){C.cfg=true;
   if(ctx.k==='if')ctx.a.forEach(c=>C.ifs[c].l.push(L));
   else if(ctx.k==='rtr')C.rtr[ctx.key].push(L);
   else if(ctx.k==='ln')C.ln[ctx.key].push(L);
   else if(ctx.k==='pool')C.pool[ctx.key].l.push(L);
   else if(ctx.k==='acl')C.acl[ctx.key].l.push(L);
   else if(ctx.k==='vlan'&&P(f,'name',2))C.vl[ctx.id].name=t[1]||null;
   continue}
  ctx=null;
  if(isGlobal(tl)){C.cfg=true;C.g.push(L)}
 }
 C.host=C.host||C.ph;
 return C}

/* Lignes d'un bloc (« interface GigabitEthernet0/1 », « line con 0 », « router rip »…), ou null s'il n'est pas dans le texte.
   Le nom d'une interface est reconnu quelle que soit son écriture : g0/1, Gi0/1, GigabitEthernet0/1. */
function bloc(texte,tete){
 const net=x=>x.trim().toLowerCase().replace(/^\S*\(config[^)]*\)#\s*/,'').replace(/\s+/g,' '),nif=x=>{const m=/^int[a-z]*\s+(.+)$/.exec(x);return m?canonIf(m[1]):null};
 const L=String(texte||'').replace(/\r/g,'').split('\n'),h=net(tete),hi=nif(h);let i=-1;
 L.forEach((x,k)=>{const n=net(x);if(n===h||hi&&nif(n)===hi)i=i<0||hi?k:i});if(i<0)return null;
 const dec=/^\s+\S/.test(L[i+1]||''),out=[];
 for(let j=i+1;j<L.length;j++){const n=net(L[j]);if(dec?!/^\s+\S/.test(L[j]):!n||n==='!'||/^(exit|end)$/.test(n)||nif(n)||isGlobal(n.split(' '))||/^(router|line|ip access-list) /.test(n))break;out.push(dec?L[j]:n)}
 return out}

/* Ce qui concerne la NAT : interfaces, listes, pools, règles, route par défaut (leçon NAT) */
function nat(texte){
 const C=parse(texte),R={ifs:{},acl:{},pools:{},dyn:[],st:[],routes:[],any:false},ici=t=>ipN(t)!=null?t:null;
 for(const[c,x]of Object.entries(C.ifs)){const i=R.ifs[x.nom]={n:x.nom,ip:null,nat:null};
  for(const L of x.l){const no=L.t[0]==='no',t=no?L.t.slice(1):L.t;if(P(t[0],'ip')&&P(t[1],'address',3)){if(no)i.ip=null;else if(ipN(t[2])!=null&&!P(t[4],'secondary',3))i.ip=t[2]}else if(P(t[0],'ip')&&t[1]==='nat'&&t[2]){const w=P(t[2],'inside')?'inside':P(t[2],'outside')?'outside':null;if(no){if(i.nat===w)i.nat=null}else if(w)i.nat=w}}}
 const regle=(n,t)=>{const act=P(t[0],'permit')?'permit':P(t[0],'deny')?'deny':null;if(!act)return;const host=t[1]==='host';(R.acl[n]=R.acl[n]||[]).push({act,net:host?t[2]:t[1],w:host?null:ici(t[2])})};
 for(const[n,a]of Object.entries(C.acl))for(const L of a.l){const t=/^\d+$/.test(L.t[0])?L.t.slice(1):L.t;regle(n,t)}
 for(const L of C.g){const t=L.t,u=L.r;if(t[0]==='no')continue;
  if(P(t[0],'access-list',3)&&t[2])regle(t[1],t.slice(2));
  else if(t[0]==='ip'&&P(t[1],'route',3)&&t[2]==='0.0.0.0'&&t[3]==='0.0.0.0'&&t[4])R.routes.push(u[4]);
  else if(t[0]==='ip'&&t[1]==='nat'&&P(t[2],'inside')&&P(t[3],'source',2)){
   if(P(t[4],'list')){const o={acl:u[5],ifn:null,pool:null,ov:P(t[t.length-1],'overload',2)};if(P(t[6],'pool'))o.pool=u[7];else if(P(t[6],'interface',3))o.ifn=u.slice(7,o.ov?-1:undefined).join('');R.dyn.push(o)}
   else if(P(t[4],'static',2)){const p=/^(tcp|udp)$/.test(t[5]||'')?t[5]:null,k=p?6:5;R.st.push({p,l:t[k],g:t[p?k+2:k+1]})}}
  else if(t[0]==='ip'&&t[1]==='nat'&&P(t[2],'pool')&&t[5]){const m=P(t[6],'netmask',3);R.pools[u[3]]={a:t[4],b:t[5],mask:m?t[7]:null,pl:!m&&t[7]?t[7]:null}}}
 R.any=!!(Object.keys(R.ifs).length||Object.keys(R.acl).length||Object.keys(R.pools).length||R.dyn.length||R.st.length||R.routes.length);return R}

return{T32,ipN,ipS,pm,mp,wp,pMask,P,canonIf,fIf,expandRange,ports,isGlobal,parse,bloc,nat}})();
