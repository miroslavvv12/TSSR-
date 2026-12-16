/* Atelier ECF · « Vérifier ma réponse » : Dimitri colle ce qu'il a fait dans Packet Tracer
   (show running-config, commandes tapées, show vlan brief, show ip interface brief, show ip route,
   ipconfig, ping…) ou remplit son plan d'adressage ; l'appli dit ce qui est juste, ce qui est faux, pourquoi,
   et quoi taper. Réponses gardées dans « tssr-ecf-rep » (pas dans le transfert : les configurations collées sont longues). */
(()=>{
const KEY='tssr-ecf-rep';
let R={};try{R=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
if(!R.a)R.a={};if(!R.p)R.p={};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(R))}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cap=s=>s.charAt(0)+s.slice(1).toLowerCase();

/* ---------- adresses IPv4 (nombres entiers, sans opérateurs binaires) ---------- */
const T32=4294967296;
const ipN=s=>{const m=/^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*$/.exec(String(s==null?'':s));if(!m)return null;const a=m.slice(1).map(Number);if(a.some(x=>x>255))return null;return a[0]*16777216+a[1]*65536+a[2]*256+a[3]};
const ipS=n=>[Math.floor(n/16777216)%256,Math.floor(n/65536)%256,Math.floor(n/256)%256,n%256].join('.');
const pm=p=>p<=0?0:T32-2**(32-p);
const mp=m=>{if(m==null)return null;for(let p=0;p<=32;p++)if(pm(p)===m)return p;return null};
const wp=w=>w==null?null:mp(T32-1-w);
const pMask=s=>{s=String(s==null?'':s).trim();const m=/^\/?\s*(\d{1,2})$/.exec(s);if(m)return +m[1]<=32?+m[1]:null;return mp(ipN(s))};
const netOf=(ip,p)=>ip-ip%2**(32-p);
const bcOf=(n,p)=>n+2**(32-p)-1;
const inS=(ip,S)=>ip!=null&&!!S&&netOf(ip,S.p)===S.net;
const hostOk=(ip,S)=>inS(ip,S)&&ip!==S.net&&ip!==bcOf(S.net,S.p);
const cidr=S=>ipS(S.net)+'/'+S.p, mS=p=>ipS(pm(p)), wS=p=>ipS(T32-1-pm(p));
const overlap=(a,b)=>{const p=Math.min(a.p,b.p);return netOf(a.net,p)===netOf(b.net,p)};
const HALF=2147483648;

/* ---------- plans par défaut (ceux des exemples corrigés) ---------- */
const ip=ipN;
const P1D={v:[[10,'ADMINISTRATION'],[20,'PRODUCTION'],[30,'COMMERCIAL']].map(([id,nom])=>({id,nom,net:ip(`172.18.${id}.0`),p:24,gw:ip(`172.18.${id}.254`),pc:[ip(`172.18.${id}.1`),ip(`172.18.${id}.2`)]}))};
const P2D={L:{S:{net:ip('192.168.40.0'),p:25,gw:ip('192.168.40.126')},E:{net:ip('192.168.40.128'),p:26,gw:ip('192.168.40.190')},A:{net:ip('192.168.40.192'),p:27,gw:ip('192.168.40.222')}},
 K:{SE:{net:ip('192.168.40.224'),p:30,s:ip('192.168.40.225'),o:ip('192.168.40.226')},SA:{net:ip('192.168.40.228'),p:30,s:ip('192.168.40.229'),o:ip('192.168.40.230')}},dns:ip('192.168.40.10')};
const plan=sid=>sid==='s1'?(R.p.s1||P1D):(R.p.s2||P2D);
const PORTS={10:['fa0/1','fa0/2'],20:['fa0/11','fa0/12'],30:['fa0/21','fa0/22']};
const PCN={10:'PC-ADM',20:'PC-PROD',30:'PC-COM'};
const SITE={S:'Siège',E:'Entrepôt',A:'Agence'};
const POOLN={S:'SIEGE',E:'ENTREPOT',A:'AGENCE'};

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
  if(P(h,'nat',2)&&u[3]&&P(u[3],'source',2))return true}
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
 const C={host:null,ph:null,g:[],ifs:{},rtr:{},ln:{},pool:{},vl:{},vb:null,ib:{},rt:[],pc:[],ping:[],nat:[],ctl:{},sb:[],eig:[],full:0,saved:false,run:false,banner:false,cfg:false};
 const lines=String(text||'').replace(/\r/g,'').replace(/\s*--More--\s*/g,' ').split('\n');
 let ctx=null,ban=null,pc=null,pg=null,vbLast=null,ctl=null,wait=null;
 const ifo=c=>C.ifs[c]||(C.ifs[c]={l:[]});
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
  if(pg&&/^(?:Reply from|R[ée]ponse de)/i.test(s)){if(/unreachable|expired/i.test(s))pg.ko++;else pg.ok++;continue}
  if(pg&&/^(Request timed out|Destination host unreachable|D[ée]lai d.attente|Impossible de joindre)/i.test(s)){pg.ko++;continue}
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
  if(P(f,'interface',3)&&tl[1]){C.cfg=true;if(P(tl[1],'range',2)){const a=expandRange(t.slice(2).join(''));a.forEach(ifo);ctx={k:'if',a}}else{const c=canonIf(t.slice(1).join(''));if(c){ifo(c);ctx={k:'if',a:[c]}}else ctx=null}continue}
  if(P(f,'router',3)&&tl[1]){C.cfg=true;const p=P(tl[1],'rip',2)?'rip':P(tl[1],'ospf',2)?'ospf':P(tl[1],'eigrp',2)?'eigrp':tl[1];const key=p==='rip'?'rip':p+' '+(tl[2]||'');C.rtr[key]=C.rtr[key]||[];ctx={k:'rtr',key};continue}
  if(P(f,'line',2)&&tl[1]&&/^(c|v|a)/.test(tl[1])){C.cfg=true;const key=tl[1][0]==='c'?'con':tl[1][0]==='v'?'vty':'aux';C.ln[key]=C.ln[key]||[];ctx={k:'ln',key};continue}
  if(f==='ip'&&P(tl[1],'dhcp',2)&&P(tl[2],'pool',2)&&t[3]){C.cfg=true;const key=t[3].toUpperCase();C.pool[key]=C.pool[key]||{name:t[3],l:[]};ctx={k:'pool',key};continue}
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
   else if(ctx.k==='vlan'&&P(f,'name',2))C.vl[ctx.id].name=t[1]||null;
   continue}
  ctx=null;
  if(isGlobal(tl)){C.cfg=true;C.g.push(L)}
 }
 C.host=C.host||C.ph;
 return C}

/* ---------- accès à la configuration lue ---------- */
const mt=(t,pat)=>{const e=pat.split(' ');return t.length>=e.length&&e.every((w,i)=>w==='*'||(/^[\d.]+$/.test(w)?t[i]===w:P(t[i],w)))};
const fnd=(ls,pat)=>(ls||[]).filter(L=>mt(L.t,pat));
const last=(ls,pat)=>{const a=fnd(ls,pat);return a[a.length-1]||null};
const IFL=(C,c)=>C.ifs[c]?C.ifs[c].l:[];
function ifAddr(C,c){const L=IFL(C,c).filter(L=>L.t[0]==='ip'&&mt(L.t,'ip address')&&ipN(L.t[2])!=null).pop();if(L)return{ip:ipN(L.t[2]),p:pMask(L.t[3])};const b=C.ib[c];if(b&&b.ip!=null)return{ip:b.ip,p:null};return null}
function ifState(C,c,sw){const b=C.ib[c];if(b)return b.st==='up'&&b.pr==='up'?'up':b.st.startsWith('adm')?'shut':'down';
 let st=null;IFL(C,c).forEach(L=>{if(L.t.length===1&&P(L.t[0],'shutdown',2))st='shut';else if(L.t[0]==='no'&&L.t.length===2&&P(L.t[1],'shutdown',2))st='up'});
 if(st)return st;if(sw||(C.ifs[c]&&C.run))return 'up';return null}
function routesOf(C){let a=[];C.g.forEach(L=>{const no=L.t[0]==='no',t=no?L.t.slice(1):L.t;if(t[0]!=='ip'||!mt(t,'ip route'))return;const n=ipN(t[2]),m=ipN(t[3]);
  if(no){a=a.filter(x=>!(x.net===n&&x.mask===m));return}
  const nh=ipN(t[4]);a.push({net:n,mask:m,p:mp(m),nh,ifc:nh==null?(canonIf(t[4]||'')||canonIf((t[4]||'')+(t[5]||''))):null,raw:L.r.join(' ')})});
 C.rt.filter(x=>/^S/.test(x.code)).forEach(x=>{if(!a.some(y=>y.net===x.net&&y.p===x.p))a.push({net:x.net,mask:x.p!=null?pm(x.p):null,p:x.p,nh:x.via,ifc:x.ifc,raw:'S '+ipS(x.net)+'/'+x.p})});
 return a}

/* ---------- résultats : ✓ juste, ✗ faux, ? à compléter ---------- */
const OK=(t,w)=>({s:1,t,w:w||''}), KO=(t,w,fix)=>({s:0,t,w,fix}), NC=(t,w,req)=>({s:2,t,w,req:!!req});
const H_CFG='Packet Tracer : clic sur l’équipement › onglet <b>CLI</b> › en mode privilégié (#), tape <code>show running-config</code> (Espace pour passer les « --More-- »). Sélectionne le texte, copie (Ctrl+C), colle ici. Les commandes que tu as tapées marchent aussi.';
const H_PC='PC › Desktop › <b>Command Prompt</b> : tape <code>ipconfig</code> puis tes <code>ping</code>, copie le texte et colle-le ici (plusieurs PC à la suite, c’est possible). Sans copier-coller : une ligne par PC, <code>IP / masque / passerelle</code>.';
const needC=C=>C.cfg?null:[NC('Configuration introuvable','Je ne reconnais aucune commande de configuration. Colle la sortie complète de show running-config, ou les commandes que tu as tapées.',true)];
function cHost(C,want){const h=C.host;
 if(!h)return KO(`Nom d’hôte ${want}`,'Je ne trouve ni la commande hostname ni l’invite avec le nom.',`hostname ${want}`);
 if(h===want)return OK(`Nom d’hôte ${want}`);
 if(h.toLowerCase()===want.toLowerCase())return KO(`Nom d’hôte « ${h} »`,`Presque : écris exactement « ${want} » (majuscules comprises), comme dans la consigne.`,`hostname ${want}`);
 return KO(`Nom d’hôte « ${h} » au lieu de « ${want} »`,'Le jury lit le nom dans l’invite : il doit être celui de la consigne. (As-tu collé la configuration du bon équipement ?)',`hostname ${want}`)}
const saveItem=C=>C.saved?OK('Configuration sauvegardée'):NC('Sauvegarde','La sauvegarde ne se voit pas dans show running-config. Tape copy running-config startup-config ; pour la prouver, colle aussi show startup-config.');
function cBase(C,host,o){o=o||{};const it=[cHost(C,host)];
 const sec=last(C.g,'enable secret'),pw=last(C.g,'enable password');
 if(sec){const v=sec.r[2]||'';if(/^[4589]$/.test(v)&&sec.r[3])it.push(OK('enable secret','Haché dans la configuration (on ne lit plus « class ») : c’est normal.'));else if(v==='class')it.push(OK('enable secret class'));else it.push(KO(`enable secret « ${v} »`,'Le mot de passe demandé est « class ».','enable secret class'))}
 else if(pw)it.push(KO('enable password au lieu de enable secret','enable password n’est pas haché : la consigne demande un mot de passe chiffré, donc enable secret.','enable secret class'));
 else it.push(KO('Mot de passe du mode privilégié','Je ne trouve pas enable secret.','enable secret class'));
 const con=C.ln.con;
 if(!con)it.push(KO('Mot de passe console','Je ne trouve pas la section line console 0.','line console 0 · password cisco · login'));
 else{const p=last(con,'password');
  if(!p)it.push(KO('Mot de passe console','Dans line console 0, il manque password.','password cisco'));
  else if(p.r[1]==='7'&&p.r[2])it.push(OK('Mot de passe console','Chiffré (type 7) grâce à service password-encryption.'));
  else if(p.r[1]==='cisco')it.push(OK('Mot de passe console cisco'));
  else it.push(KO(`Mot de passe console « ${p.r[1]||''} »`,'La consigne demande « cisco ».','password cisco'));
  if(con.some(L=>L.t.length===1&&P(L.t[0],'login',3)))it.push(OK('login sur la console'));
  else if(fnd(con,'login local').length)it.push(KO('login local au lieu de login','login local demande un compte (username) au lieu du mot de passe de la ligne. Ici : login seul.','login'));
  else it.push(KO('login sur la console','Sans login, le mot de passe n’est jamais demandé à la connexion.','login'))}
 it.push(fnd(C.g,'no ip domain-lookup').length?OK('no ip domain-lookup'):KO('Pas de recherche DNS','Il manque no ip domain-lookup : chaque faute de frappe bloque la console quelques secondes (« Translating… »).','no ip domain-lookup'));
 it.push(fnd(C.g,'service password-encryption').length?OK('service password-encryption'):KO('Mots de passe chiffrés','Il manque service password-encryption : le mot de passe console reste lisible dans la configuration.','service password-encryption'));
 if(o.banner)it.push(C.banner?OK('Bannière (bonus)'):NC('Bannière (bonus)','Pas de banner motd : pas grave, c’est un bonus.'));
 it.push(saveItem(C));return it}

/* ---------- séance 1 : VLAN, PC, router-on-a-stick, HSRP ---------- */
function cVlans(C,pl){return pl.v.map(v=>{const nom=(P1D.v.find(x=>x.id===v.id)||v).nom;const src=C.vb&&C.vb[v.id]?C.vb[v.id]:C.vl[v.id];
 if(!src){if(!C.vb)return NC(`VLAN ${v.id} ${nom}`,'Sur un switch 2960, les VLAN n’apparaissent pas dans show running-config (ils sont rangés à part, dans vlan.dat) : colle aussi la sortie de show vlan brief.',true);
  return KO(`VLAN ${v.id} ${nom}`,'Ce VLAN n’existe pas sur le switch.',`vlan ${v.id} · name ${nom}`)}
 if(!src.name||/^VLAN0*\d+$/i.test(src.name))return KO(`VLAN ${v.id} sans nom`,`Il a le nom par défaut : donne-lui le nom ${nom}.`,`vlan ${v.id} · name ${nom}`);
 if(src.name.toUpperCase()!==nom)return KO(`VLAN ${v.id} nommé « ${src.name} »`,`La consigne demande le nom ${nom}.`,`vlan ${v.id} · name ${nom}`);
 return OK(`VLAN ${v.id} ${nom}`)})}
function portVlan(C,c){if(C.vb){for(const id in C.vb)if(C.vb[id].ports.includes(c))return{v:+id};return{v:null}}
 const a=last(IFL(C,c),'switchport access vlan');if(a)return{v:+a.t[3]};if(C.ifs[c]||C.run)return{v:1};return null}
function cPorts(C,pl,only){const it=[];for(const v of pl.v)for(const c of PORTS[v.id]){if(only&&c!==only)continue;const lab=`${fIf(c)} → VLAN ${v.id}`,pv=portVlan(C,c),fix=`interface ${c} · switchport mode access · switchport access vlan ${v.id}`;
 const mode=last(IFL(C,c),'switchport mode'),trunk=mode&&P(mode.t[2],'trunk',1);
 if(!pv){it.push(NC(lab,'Je ne vois pas ce port : colle show vlan brief (ou show running-config du switch).',true));continue}
 if(trunk){it.push(KO(lab,'Ce port est en mode trunk : un PC se branche sur un port access.',fix));continue}
 if(pv.v===v.id){if(C.ifs[c]&&C.ifs[c].l.length&&!mode)it.push(KO(lab+' : mode access manquant','Le port est dans le bon VLAN, mais sans switchport mode access il reste en mode « dynamique » et pourrait devenir un trunk.',`interface ${c} · switchport mode access`));else it.push(OK(lab));continue}
 if(pv.v==null)it.push(KO(lab,'Ce port n’apparaît dans aucun VLAN de show vlan brief (trunk ou éteint ?).',fix));
 else if(pv.v===1)it.push(KO(lab,'Le port est encore dans le VLAN 1 (default) : il n’a pas été affecté.',fix));
 else it.push(KO(`${fIf(c)} est dans le VLAN ${pv.v}`,`Il doit être dans le VLAN ${v.id} : son PC se retrouve coupé de son service.`,`interface ${c} · switchport access vlan ${v.id}`))}
 return it}
const vlanOf=(pl,x)=>pl.v.find(v=>inS(x,v));
function cPCs(C,pl,want){const it=[];const pcs=C.pc.filter(p=>p.ip);
 if(!pcs.length)return[NC('Configuration IP des PC','Je ne trouve aucune adresse : colle la sortie de ipconfig (ou une ligne « IP / masque / passerelle » par PC).',true)];
 const seen={};
 pcs.forEach(p=>{const lab=`PC ${ipS(p.ip)}`;
  if(ipS(p.ip).startsWith('169.254.')){it.push(KO(lab,'Adresse automatique 169.254.x.x (APIPA) : le PC n’a pas d’IP fixe (ou aucune réponse DHCP). IP Configuration › Static, puis saisis l’adresse.'));return}
  const v=vlanOf(pl,p.ip);if(!v){it.push(KO(lab,'Cette adresse n’est dans aucun réseau de ton plan d’adressage.'));return}
  const sub=[];
  if(seen[p.ip])sub.push('adresse déjà utilisée par un autre PC (conflit)');seen[p.ip]=1;
  if(p.ip===v.net||p.ip===bcOf(v.net,v.p))sub.push('adresse réseau ou broadcast : interdite pour un équipement');
  if(p.ip===v.gw)sub.push('c’est l’adresse de la passerelle (le routeur)');
  if(p.mask==null)sub.push('masque non trouvé');else if(mp(p.mask)!==v.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(v.p)}`);
  if(p.gw==null)sub.push(`pas de passerelle (attendu ${ipS(v.gw)})`);else if(p.gw!==v.gw)sub.push(`passerelle ${ipS(p.gw)} au lieu de ${ipS(v.gw)}${inS(p.gw,v)?'':' : elle n’est même pas dans le réseau du PC'}`);
  it.push(sub.length?KO(`${lab} (VLAN ${v.id})`,sub.join(' ; ')+'.','Desktop › IP Configuration › Static'):OK(`${lab} · VLAN ${v.id} · masque et passerelle justes`))});
 if(want&&pcs.length<want)it.push(NC(`${pcs.length} PC vérifié${pcs.length>1?'s':''} sur ${want}`,'Colle aussi ipconfig des autres PC pour tout vérifier.'));
 return it}
function cPings(C,pl,mode){const it=[];C.ping.filter(g=>g.dst!=null).forEach(g=>{const vd=vlanOf(pl,g.dst),vs=g.src!=null?vlanOf(pl,g.src):null,good=g.ok>0;
 const lab=`ping ${ipS(g.dst)}${g.src!=null?' depuis '+ipS(g.src):''}`,same=vd&&vs?vd===vs:null;
 if(mode==='pc'&&same===false){it.push(good?OK(lab+' : réponse','Entre deux VLAN, ça répond déjà : ton routeur est donc déjà configuré.'):OK(lab+' : échec attendu','Entre deux VLAN, rien ne passe tant que le routeur n’est pas configuré : c’est normal ici.'));return}
 if(good){it.push(OK(lab+' : réponse'));return}
 it.push(KO(lab+' : pas de réponse',same===true?'Même VLAN : vérifie le VLAN des deux ports sur le switch, puis l’adresse et le masque des deux PC.':mode==='pc'?'Si les deux PC sont dans le même VLAN, ce ping doit répondre. Colle aussi ipconfig du PC qui envoie, juste avant ses pings, pour que je sache d’où il part.':'Entre VLAN : vérifie la passerelle du PC, le trunk du switch (G0/1) et les sous-interfaces du routeur. Le 1er paquet peut se perdre (résolution ARP) : relance le ping.'))});
 return it}
function g00(C){const st=ifState(C,'g0/0');const it=[];
 if(st==='up')it.push(OK('G0/0 active (up)'));
 else if(st==='down')it.push(KO('G0/0 : up / down','Allumée, mais rien au bout : vérifie le câble vers le switch (G0/1).'));
 else it.push(KO('G0/0 éteinte',st==='shut'?'Elle est en shutdown (administratively down).':'Je ne vois pas no shutdown : les interfaces d’un routeur sont éteintes par défaut.','interface g0/0 · no shutdown'));
 return it}
function subFor(C,id){const cand=Object.keys(C.ifs).concat(Object.keys(C.ib)).filter(c=>/^g0\/0\.\d+$/.test(c));const c=cand.find(c=>{const e=last(IFL(C,c),'encapsulation dot1q');return e&&+e.t[2]===id});return c||(C.ifs['g0/0.'+id]||C.ib['g0/0.'+id]?'g0/0.'+id:null)}
function cSub(C,v){const c=subFor(C,v.id),fix=`interface g0/0.${v.id} · encapsulation dot1Q ${v.id} · ip address ${ipS(v.gw)} ${mS(v.p)}`;
 if(!c)return[KO(`Sous-interface du VLAN ${v.id}`,`Je ne trouve pas G0/0.${v.id}.`,fix)];
 const it=[],e=last(IFL(C,c),'encapsulation dot1q');
 if(C.ifs[c]){if(!e)it.push(KO(`${fIf(c)} : encapsulation`,`Il manque encapsulation dot1Q ${v.id} : sans elle, la sous-interface ne sait pas quel VLAN elle traite (et IOS refuse son adresse IP).`,`encapsulation dot1Q ${v.id}`));
  else if(+e.t[2]!==v.id)it.push(KO(`${fIf(c)} : dot1Q ${e.t[2]}`,`Le numéro après dot1Q doit être celui du VLAN (${v.id}) : c’est l’étiquette des trames de ce VLAN sur le trunk.`,`encapsulation dot1Q ${v.id}`));
  else it.push(OK(`${fIf(c)} : encapsulation dot1Q ${v.id}`))}
 const a=ifAddr(C,c);
 if(!a)it.push(KO(`${fIf(c)} : adresse IP`,`Il manque l’adresse de passerelle du VLAN ${v.id}.`,`ip address ${ipS(v.gw)} ${mS(v.p)}`));
 else if(a.ip!==v.gw)it.push(KO(`${fIf(c)} : ${ipS(a.ip)}`,`Elle doit être la passerelle des PC du VLAN ${v.id} : ${ipS(v.gw)}${inS(a.ip,v)?'':' (cette adresse n’est même pas dans le réseau du VLAN)'}.`,`ip address ${ipS(v.gw)} ${mS(v.p)}`));
 else if(a.p!=null&&a.p!==v.p)it.push(KO(`${fIf(c)} : masque ${mS(a.p)}`,`Il doit être ${mS(v.p)}, le même que celui des PC du VLAN.`,`ip address ${ipS(v.gw)} ${mS(v.p)}`));
 else it.push(OK(`${fIf(c)} : ${ipS(v.gw)}${a.p!=null?' '+mS(a.p):''}`));
 const b=C.ib[c];if(b&&!(b.st==='up'&&b.pr==='up'))it.push(KO(`${fIf(c)} : ${b.st} / ${b.pr}`,'La sous-interface suit l’état de G0/0 : allume G0/0 (no shutdown) et vérifie le trunk côté switch.'));
 return it}
function cTrunk(C){const mode=last(IFL(C,'g0/1'),'switchport mode');
 if(mode&&P(mode.t[2],'trunk',1))return OK('G0/1 en mode trunk');
 if(C.vb){for(const id in C.vb)if(C.vb[id].ports.includes('g0/1'))return KO(`G0/1 en access (VLAN ${id})`,'Un port access ne transporte qu’un seul VLAN : le lien vers le routeur doit être un trunk.','interface g0/1 · switchport mode trunk');
  if(!C.cfg)return OK('G0/1 absent de show vlan brief : c’est bien un trunk')}
 return KO('G0/1 en mode trunk','Je ne vois pas switchport mode trunk sur G0/1 : le lien vers le routeur doit transporter les trois VLAN.','interface g0/1 · switchport mode trunk')}
function stby(C,c){const o={};IFL(C,c).forEach(L=>{if(!P(L.t[0],'standby',4))return;const num=/^\d+$/.test(L.t[1]||''),g=num?+L.t[1]:0,k=num?2:1,x=o[g]||(o[g]={}),w=L.t[k];
 if(P(w,'ip',2))x.ip=ipN(L.t[k+1]);else if(P(w,'priority',2))x.pri=+L.t[k+1];else if(P(w,'preempt',2))x.pre=true});return o}
function cHsrp(CV,CS,v,G,rsIf,tag){const it=[],virt=v.gw,r2=ipS(netOf(v.gw,v.p)+252),r3=ipS(netOf(v.gw,v.p)+253);let rvIp=null,rvPri=null;
 if(CV&&CV.cfg){const c=subFor(CV,v.id);
  if(!c)it.push(KO(`R-VASSEUR : sous-interface du VLAN ${v.id}`,`Je ne trouve pas G0/0.${v.id}.`));
  else{const a=ifAddr(CV,c),sb=stby(CV,c),x=sb[G];
   if(!a)it.push(KO(`R-VASSEUR ${fIf(c)} : adresse réelle`,'Pas d’adresse IP.',`ip address ${r2} ${mS(v.p)}`));
   else if(a.ip===virt)it.push(KO(`R-VASSEUR ${fIf(c)} garde ${ipS(virt)}`,'Cette adresse devient l’adresse virtuelle (partagée) : le routeur doit prendre une autre adresse réelle.',`ip address ${r2} ${mS(v.p)}`));
   else if(!hostOk(a.ip,v))it.push(KO(`R-VASSEUR ${fIf(c)} : ${ipS(a.ip)}`,`Hors du réseau du VLAN ${v.id} (${cidr(v)}).`,`ip address ${r2} ${mS(v.p)}`));
   else{rvIp=a.ip;it.push(OK(`R-VASSEUR ${fIf(c)} : adresse réelle ${ipS(a.ip)}`))}
   if(!x){const gs=Object.keys(sb).map(Number),g2=gs.find(g=>sb[g].ip===virt);
    it.push(KO(`R-VASSEUR : groupe HSRP ${G}`,g2!=null?`Tu as utilisé le groupe ${g2} : la consigne demande le groupe ${G} pour le VLAN ${v.id} (et le même numéro sur les deux routeurs).`:`Aucune commande standby ${G} sur ${fIf(c)}.`,`standby ${G} ip ${ipS(virt)} · standby ${G} priority 150 · standby ${G} preempt`))}
   else{it.push(x.ip===virt?OK(`R-VASSEUR : standby ${G} ip ${ipS(virt)}`):KO(`R-VASSEUR : standby ${G} ip ${x.ip!=null?ipS(x.ip):'?'}`,`L’adresse virtuelle doit être la passerelle des PC (${ipS(virt)}) : ainsi les PC n’ont rien à changer.`,`standby ${G} ip ${ipS(virt)}`));
    rvPri=x.pri==null?100:x.pri;
    it.push(rvPri>100?OK(`R-VASSEUR : priorité ${rvPri}`):KO(`R-VASSEUR : priorité ${rvPri}${x.pri==null?' (par défaut)':''}`,'Elle doit être plus haute que 100 (valeur par défaut de R-SECOURS) pour que R-VASSEUR soit le routeur actif.',`standby ${G} priority 150`));
    it.push(x.pre?OK(`R-VASSEUR : standby ${G} preempt`):KO(`R-VASSEUR : preempt manquant`,'Sans preempt, R-VASSEUR ne reprend pas le rôle actif quand il revient après une panne.',`standby ${G} preempt`))}}}
 if(CS&&CS.cfg){const a=ifAddr(CS,rsIf),sb=stby(CS,rsIf),x=sb[G];
  if(!a)it.push(KO(`R-SECOURS ${fIf(rsIf)} : adresse`,'Pas d’adresse IP sur cette interface.',`interface ${rsIf} · ip address ${r3} ${mS(v.p)}`));
  else if(a.ip===virt)it.push(KO(`R-SECOURS ${fIf(rsIf)} : ${ipS(a.ip)}`,'C’est l’adresse virtuelle : chaque routeur a sa propre adresse réelle.',`ip address ${r3} ${mS(v.p)}`));
  else if(!hostOk(a.ip,v))it.push(KO(`R-SECOURS ${fIf(rsIf)} : ${ipS(a.ip)}`,`Hors du réseau du VLAN ${v.id} (${cidr(v)}).`,`ip address ${r3} ${mS(v.p)}`));
  else if(a.ip===rvIp)it.push(KO(`R-SECOURS ${fIf(rsIf)} : ${ipS(a.ip)}`,'Même adresse que R-VASSEUR : conflit.',`ip address ${r3} ${mS(v.p)}`));
  else it.push(OK(`R-SECOURS ${fIf(rsIf)} : adresse réelle ${ipS(a.ip)}`));
  if(!x)it.push(KO(`R-SECOURS : groupe HSRP ${G}`,`Aucune commande standby ${G} sur ${fIf(rsIf)} (le numéro de groupe doit être le même que sur R-VASSEUR).`,`standby ${G} ip ${ipS(virt)}`));
  else{it.push(x.ip===virt?OK(`R-SECOURS : standby ${G} ip ${ipS(virt)}`):KO(`R-SECOURS : standby ${G} ip ${x.ip!=null?ipS(x.ip):'?'}`,`Même adresse virtuelle que R-VASSEUR : ${ipS(virt)}.`,`standby ${G} ip ${ipS(virt)}`));
   const pr=x.pri==null?100:x.pri;if(rvPri!=null&&pr>=rvPri)it.push(KO(`R-SECOURS : priorité ${pr}`,'Elle doit rester plus basse que celle de R-VASSEUR, sinon c’est R-SECOURS qui devient actif.',`no standby ${G} priority`))}
  const st=ifState(CS,rsIf);it.push(st==='up'?OK(`R-SECOURS ${fIf(rsIf)} active`):KO(`R-SECOURS ${fIf(rsIf)} éteinte`,'Je ne vois pas no shutdown : les interfaces d’un routeur sont éteintes par défaut.',`interface ${rsIf} · no shutdown`))}
 return it}

/* ---------- séance 2 : interfaces, routage, DHCP, NAT ---------- */
const RT={S:{h:'R-SIEGE',k:'S',ifs:[['g0/0','L','S'],['s0/0/0','K','SE','s'],['s0/0/1','K','SA','s']]},E:{h:'R-ENTREPOT',k:'E',ifs:[['g0/0','L','E'],['s0/0/0','K','SE','o']]},A:{h:'R-AGENCE',k:'A',ifs:[['g0/0','L','A'],['s0/0/0','K','SA','o']]}};
const rIfs=(pl,r)=>r.ifs.map(([c,t,n,side])=>{const S=t==='L'?pl.L[n]:pl.K[n];return{c,net:S.net,p:S.p,ip:t==='L'?S.gw:S[side],lab:t==='L'?`LAN ${SITE[n]}`:`liaison ${n==='SE'?'Siège–Entrepôt':'Siège–Agence'}`}});
function cIfs2(C,r,pl){const it=[cHost(C,r.h)];rIfs(pl,r).forEach(x=>{const a=ifAddr(C,x.c),lab=`${fIf(x.c)} (${x.lab})`,S={net:x.net,p:x.p},fix=`interface ${x.c} · ip address ${ipS(x.ip)} ${mS(x.p)}`;
 if(!a)it.push(KO(lab,'Pas d’adresse IP sur cette interface.',fix));
 else if(a.p!=null&&a.p!==x.p)it.push(KO(`${lab} : masque ${mS(a.p)}`,`Il doit être ${mS(x.p)} (/${x.p}), celui de ce réseau dans ton plan.`,fix));
 else if(a.ip===x.ip)it.push(OK(`${lab} : ${ipS(a.ip)}${a.p!=null?' '+mS(a.p):''}`));
 else if(hostOk(a.ip,S))it.push(OK(`${lab} : ${ipS(a.ip)}`,`Adresse valable, mais ton plan prévoyait ${ipS(x.ip)} : garde le plan et la configuration identiques.`));
 else it.push(KO(`${lab} : ${ipS(a.ip)}`,`Elle n’est pas utilisable dans ${cidr(S)} (hors du réseau, ou adresse réseau / broadcast). Attendu : ${ipS(x.ip)}.`,fix));
 const st=ifState(C,x.c);
 if(st==='up')it.push(OK(`${fIf(x.c)} active (up)`));
 else if(st==='down')it.push(KO(`${fIf(x.c)} : up / down`,x.c[0]==='s'?'Allumée, mais la liaison ne monte pas : vérifie le câble série, et le clock rate côté DCE (R-SIEGE).':'Allumée, mais rien au bout : vérifie le câble vers le switch.'));
 else it.push(KO(`${fIf(x.c)} éteinte`,st==='shut'?'Elle est en shutdown (administratively down).':'Je ne vois pas no shutdown : les interfaces d’un routeur sont éteintes par défaut.',`interface ${x.c} · no shutdown`))});
 if(r.k==='S')['s0/0/0','s0/0/1'].forEach(c=>{const b=C.ib[c];
  if(fnd(IFL(C,c),'clock rate').length||(C.ctl[c]&&C.ctl[c].clk)||(b&&b.st==='up'&&b.pr==='up'))it.push(OK(`${fIf(c)} : horloge (clock rate) côté DCE`));
  else it.push(KO(`${fIf(c)} : clock rate`,'R-SIEGE est côté DCE : c’est lui qui fournit l’horloge de la liaison série. Sans clock rate, la liaison reste up / down.',`interface ${c} · clock rate 128000`))});
 else if(fnd(IFL(C,'s0/0/0'),'clock rate').length)it.push(KO('clock rate sur un côté DTE',`${r.h} est côté DTE : IOS refuse cette commande (« This command applies only to DCE interfaces »). L’horloge se règle sur R-SIEGE.`));
 return it}
function cPC2(C,pl,o){o=o||{};const it=[];const pcs=C.pc.filter(p=>p.ip);
 if(!pcs.length)return[NC('Configuration IP','Je ne trouve aucune adresse : colle la sortie de ipconfig (ou une ligne « IP / masque / passerelle » par PC).',true)];
 const sites={};
 pcs.forEach(p=>{const lab=`${o.name||'PC'} ${ipS(p.ip)}`;
  if(ipS(p.ip).startsWith('169.254.')){it.push(KO(lab,'Adresse 169.254.x.x (APIPA) : le PC n’a reçu aucune réponse DHCP. Vérifie le serveur DHCP de son site (Services > DHCP : Service On, Start IP et masque dans le LAN du site), puis ipconfig /renew.'));return}
  const k=Object.keys(pl.L).find(k=>inS(p.ip,pl.L[k]));if(!k){it.push(KO(lab,'Cette adresse n’est dans aucun LAN de ton plan.'));return}
  const S=pl.L[k],sub=[];sites[k]=1;
  if(o.only&&o.only!==k)return;
  if(p.ip===S.net||p.ip===bcOf(S.net,S.p))sub.push('adresse réseau ou broadcast');
  if(p.ip===S.gw)sub.push('c’est l’adresse du routeur');
  if(o.dhcp&&p.ip<=S.net+20)sub.push('adresse dans la plage exclue : elle ne vient pas du DHCP (le PC est-il encore en IP fixe ?)');
  if(o.ip!=null&&p.ip!==o.ip)sub.push(`ton plan prévoit ${ipS(o.ip)}`);
  if(p.mask==null)sub.push('masque non trouvé');else if(mp(p.mask)!==S.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(S.p)}${mp(p.mask)<S.p?' : le PC croit que des adresses d’autres sites sont « chez lui » et ne passe plus par la passerelle pour elles':' : son réseau est trop petit, la passerelle risque d’en sortir'}`);
  if(p.gw==null)sub.push(`pas de passerelle (attendu ${ipS(S.gw)})`);else if(p.gw!==S.gw)sub.push(`passerelle ${ipS(p.gw)} au lieu de ${ipS(S.gw)}`);
  if(o.dns&&p.dns!=null&&p.dns!==pl.dns)sub.push(`DNS ${ipS(p.dns)} au lieu de ${ipS(pl.dns)}`);
  it.push(sub.length?KO(`${lab} (${SITE[k]})`,sub.join(' ; ')+'.'):OK(`${lab} · ${SITE[k]} · masque et passerelle${o.dns&&p.dns!=null?', DNS':''} justes`));
  if(o.dns&&p.dns==null)it.push(NC(`${lab} : DNS`,'Je ne vois pas le serveur DNS : tape ipconfig /all.'))});
 if(o.all){const miss=['S','E','A'].filter(k=>!sites[k]);if(miss.length)it.push(NC('Un PC par site',`Il manque : ${miss.map(k=>SITE[k]).join(', ')}.`))}
 return it}
function cPing2(C,why){return C.ping.filter(g=>g.dst!=null).map(g=>g.ok>0?OK(`ping ${ipS(g.dst)} : réponse`):KO(`ping ${ipS(g.dst)} : pas de réponse`,why||'Vérifie la passerelle du PC, puis la table de routage des routeurs (show ip route) dans les deux sens.'))}
const peer=(pl,r,d)=>r.k==='S'?(d==='E'?{nh:pl.K.SE.o,ifc:'s0/0/0'}:{nh:pl.K.SA.o,ifc:'s0/0/1'}):(r.k==='E'?{nh:pl.K.SE.s,ifc:'s0/0/0'}:{nh:pl.K.SA.s,ifc:'s0/0/0'});
function cStatic(C,r,pl){const it=[cHost(C,r.h)],rs=routesOf(C),own=rIfs(pl,r).map(x=>x.ip);
 if(!rs.length&&!C.rt.length)return it.concat([KO('Routes statiques','Je ne trouve aucune commande ip route.',r.k==='S'?`ip route ${ipS(pl.L.E.net)} ${mS(pl.L.E.p)} ${ipS(pl.K.SE.o)}`:`ip route 0.0.0.0 0.0.0.0 ${ipS(peer(pl,r).nh)}`)]);
 rs.forEach(x=>{if(x.p==null)it.push(KO(x.raw,x.mask!=null&&x.mask<HALF?'Le 2e nombre doit être le masque de sous-réseau (255.255.255.x), pas un masque générique.':'Masque illisible.'));
  else if(x.net!=null&&netOf(x.net,x.p)!==x.net)it.push(KO(x.raw,`IOS la refuse (« Inconsistent address and mask ») : avec ce masque, l’adresse réseau est ${ipS(netOf(x.net,x.p))}.`))});
 const good=rs.filter(x=>x.p!=null&&x.net!=null&&netOf(x.net,x.p)===x.net&&!(r.k==='S'&&x.p===0&&(x.nh===ipN('203.0.113.2')||x.ifc==='g0/1')));
 Object.keys(pl.L).filter(k=>k!==r.k).forEach(k=>{const D=pl.L[k],e=peer(pl,r,k),lab=`Route vers le LAN ${SITE[k]}`;
  const b=good.filter(x=>x.p<=D.p&&netOf(D.net,x.p)===x.net).sort((a,c)=>c.p-a.p)[0];
  if(!b){it.push(KO(lab,'Aucune route ne couvre ce réseau : le routeur ne sait pas où envoyer ces paquets.',r.k==='S'?`ip route ${ipS(D.net)} ${mS(D.p)} ${ipS(e.nh)}`:`ip route 0.0.0.0 0.0.0.0 ${ipS(e.nh)}`));return}
  const via=b.nh!=null?ipS(b.nh):fIf(b.ifc);
  if(b.nh===e.nh||b.ifc===e.ifc)it.push(OK(`${lab} : via ${via}${b.p===0?' (route par défaut)':''}`));
  else if(own.includes(b.nh))it.push(KO(`${lab} : via ${via}`,'C’est l’adresse de ce routeur lui-même : il faut l’adresse du voisin, de l’autre côté de la liaison.',`ip route ${b.p===0?'0.0.0.0 0.0.0.0':ipS(D.net)+' '+mS(D.p)} ${ipS(e.nh)}`));
  else it.push(KO(`${lab} : via ${via}`,`Le prochain saut doit être le routeur voisin sur la liaison qui mène à ce réseau : ${ipS(e.nh)}.`,`ip route ${b.p===0?'0.0.0.0 0.0.0.0':ipS(D.net)+' '+mS(D.p)} ${ipS(e.nh)}`))});
 if(r.k!=='S'&&!good.some(x=>x.p===0)){const K=r.k==='E'?pl.K.SA:pl.K.SE;if(!good.some(x=>x.p<=K.p&&netOf(K.net,x.p)===x.net))it.push(NC('Liaison de l’autre site',`Ça marche entre PC, mais sans route vers ${cidr(K)} certains pings depuis ce routeur n’auront pas de retour. Une route par défaut règle tout.`))}
 return it}
function rtInfo(C,code,nom){const n=C.rt.filter(x=>x.code[0]===code).length;if(n)return[OK(`${n} route${n>1?'s':''} ${code} apprise${n>1?'s':''} par ${nom}`)];if(C.rt.length)return[NC(`Aucune route ${code}`,`Ta table de routage ne montre pas encore de route ${nom} : attends quelques secondes et relance show ip route.`)];return[]}
function cRip(C,r){const it=[cHost(C,r.h)],st=routesOf(C).filter(x=>!(x.net===0&&x.p===0&&r.k==='S'&&x.nh===ipN('203.0.113.2')));
 it.push(st.length?KO(`Route${st.length>1?'s':''} statique${st.length>1?'s':''} encore présente${st.length>1?'s':''}`,'Avec une distance administrative de 1, une route statique passe avant RIP (120) : RIP ne servirait à rien.',st.map(x=>'no '+x.raw.replace(/^S /,'ip route ')).join(' · ')):OK('Plus aucune route statique'));
 const rip=C.rtr.rip;if(!rip)return it.concat([KO('router rip','Je ne trouve pas la section router rip.','router rip · version 2 · network 192.168.40.0')]);
 it.push(fnd(rip,'version 2').length?OK('version 2'):KO('version 2 manquante','RIP version 1 n’envoie pas les masques : avec des sous-réseaux de tailles différentes (VLSM), les routes seraient fausses.','version 2'));
 const nets=fnd(rip,'network').map(L=>ipN(L.t[1])).filter(x=>x!=null),cl=ipN('192.168.40.0');
 it.push(nets.some(n=>netOf(n,24)===cl)?OK('network 192.168.40.0',nets.some(n=>n!==cl)?'IOS le transforme en 192.168.40.0 : RIP raisonne par classe.':''):KO('network 192.168.40.0','RIP doit annoncer le réseau de classe C qui contient toutes tes interfaces.','network 192.168.40.0'));
 const pas=fnd(rip,'passive-interface').map(L=>canonIf(L.t.slice(1).join('')));
 if(pas.includes('g0/0'))it.push(OK('passive-interface g0/0 (facultatif)'));
 const bad=pas.filter(c=>c&&c[0]==='s');if(bad.length)it.push(KO(`passive-interface ${bad.map(fIf).join(', ')}`,'Une liaison série mène à un autre routeur : en passive, RIP n’y envoie plus rien et les routeurs ne s’échangent plus leurs routes.',`no passive-interface ${bad[0]}`));
 return it.concat(rtInfo(C,'R','RIP'))}
function stmts(L){return fnd(L,'network').map(x=>({n:ipN(x.t[1]),w:x.t[2]!=null?ipN(x.t[2]):null,area:x.t[4],raw:x.r.join(' ')}))}
function cOspf(C,r,pl){const it=[cHost(C,r.h)];if(C.rtr.rip)it.push(KO('RIP encore présent','La consigne demande de remplacer RIP par OSPF : retire-le.','no router rip'));
 const k=Object.keys(C.rtr).find(x=>x.startsWith('ospf'));if(!k)return it.concat([KO('router ospf','Je ne trouve pas router ospf.','router ospf 1')]);
 it.push(OK(`router ${k}`));const st=stmts(C.rtr[k]);
 st.forEach(x=>{if(x.w!=null&&x.w>=HALF)it.push(KO(x.raw,'OSPF attend un masque générique (wildcard) : l’inverse du masque, 0.0.0.x, pas 255.255.255.x.'))});
 rIfs(pl,r).forEach(x=>{const s=st.find(y=>y.n!=null&&y.w!=null&&y.w<HALF&&wp(y.w)!=null&&netOf(x.ip,wp(y.w))===netOf(y.n,wp(y.w))),fix=`network ${ipS(x.net)} ${wS(x.p)} area 0`;
  if(!s)it.push(KO(`${x.lab} annoncé`,'Aucune ligne network ne couvre ce réseau : OSPF ne l’annonce pas (et ne cherche pas de voisin sur cette interface).',fix));
  else if(s.area!=='0'&&s.area!=='0.0.0.0')it.push(KO(`${x.lab} : area ${s.area||'?'}`,'Tous les routeurs sont dans la zone 0 : avec une autre zone, ils ne deviennent pas voisins sur ce lien.',fix));
  else it.push(OK(`${x.lab} : ${s.raw}`))});
 if(C.full)it.push(OK(`${C.full} voisin${C.full>1?'s':''} OSPF en FULL`));
 return it.concat(rtInfo(C,'O','OSPF'))}
function cEigrp(C,r,pl,asAll){const it=[cHost(C,r.h)];
 if(Object.keys(C.rtr).some(x=>x.startsWith('ospf')))it.push(KO('OSPF encore présent','La consigne demande de remplacer OSPF par EIGRP : retire-le.','no router ospf 1'));
 const k=Object.keys(C.rtr).find(x=>x.startsWith('eigrp'));if(!k)return it.concat([KO('router eigrp','Je ne trouve pas router eigrp.','router eigrp 1')]);
 const as=k.split(' ')[1],oth=asAll.filter(a=>a&&a!==as);
 it.push(oth.length?KO(`router eigrp ${as}`,`Un autre routeur utilise le numéro ${oth[0]} : avec des numéros différents, les routeurs ne deviennent jamais voisins.`,`router eigrp ${oth[0]}`):OK(`router eigrp ${as}`));
 const st=stmts(C.rtr[k]).map(y=>y.w!=null&&y.w>=HALF?{...y,w:T32-1-y.w,conv:true}:y);
 st.filter(y=>y.conv).forEach(y=>it.push(OK(y.raw,'Tu as mis le masque : IOS le convertit en masque générique. À l’ECF, écris directement le masque générique (0.0.0.x).')));
 rIfs(pl,r).forEach(x=>{const s=st.find(y=>{if(y.n==null)return false;if(y.w==null)return netOf(x.ip,24)===netOf(y.n,24);const p=wp(y.w);return p!=null&&netOf(x.ip,p)===netOf(y.n,p)});
  it.push(s?OK(`${x.lab} : ${s.raw}`):KO(`${x.lab} annoncé`,'Aucune ligne network ne couvre ce réseau : EIGRP ne l’annonce pas.',`network ${ipS(x.net)} ${wS(x.p)}`))});
 const L=C.rtr[k];
 if(fnd(L,'no auto-summary').length)it.push(OK('no auto-summary'));
 else if(L.some(x=>x.t.length===1&&P(x.t[0],'auto-summary',4)))it.push(KO('auto-summary actif','Le résumé automatique annonce 192.168.40.0/24 entier au lieu de tes sous-réseaux.','no auto-summary'));
 else it.push(C.run?NC('no auto-summary','Je ne la vois pas : tape-la quand même, comme dans ta doc (selon la version d’IOS, le résumé automatique peut être actif par défaut).'):KO('no auto-summary manquant','À faire sur chaque routeur, comme dans ta doc.','no auto-summary'));
 if(C.eig.length)it.push(OK(`${C.eig.length} voisin${C.eig.length>1?'s':''} EIGRP`));
 return it.concat(rtInfo(C,'D','EIGRP'))}
function cDhcp(C,r,pl){const it=[cHost(C,r.h)],S=pl.L[r.k],helper=fnd(IFL(C,'g0/0'),'ip helper-address'),pools=Object.values(C.pool);
 if(helper.length&&r.k!=='S'){it.push(OK(`Bonus : agent de relais vers ${helper[0].t[2]}`));if(pools.length)it.push(KO('Pool encore présent sur le routeur','Avec un serveur DHCP central, supprime le pool du routeur : sinon deux serveurs répondent au même client.',`no ip dhcp pool ${pools[0].name}`));return it}
 const ex=fnd(C.g,'ip dhcp excluded-address').filter(L=>L.t[0]==='ip').map(L=>[ipN(L.t[3]),L.t[4]!=null?ipN(L.t[4]):ipN(L.t[3])]).filter(x=>x[0]!=null);
 const isEx=x=>ex.some(([a,b])=>x>=a&&x<=(b==null?a:b));
 const miss=[];for(let i=1;i<=20;i++)if(!isEx(S.net+i))miss.push(S.net+i);
 const fx=`ip dhcp excluded-address ${ipS(S.net+1)} ${ipS(S.net+20)}`;
 it.push(!ex.length?KO('Adresses exclues','Aucune commande ip dhcp excluded-address : le routeur pourrait distribuer l’adresse d’un serveur ou d’une imprimante.',fx):miss.length?KO('20 premières adresses exclues',`Pas exclues : ${miss.length>3?`${ipS(miss[0])} … ${ipS(miss[miss.length-1])} (${miss.length} adresses)`:miss.map(ipS).join(', ')}.`,fx):OK(`${ipS(S.net+1)} à ${ipS(S.net+20)} exclues`));
 it.push(isEx(S.gw)?OK(`Passerelle ${ipS(S.gw)} exclue`):KO(`Passerelle ${ipS(S.gw)} exclue`,'L’adresse du routeur doit être exclue, sinon le DHCP pourrait la donner à un PC (conflit d’adresse).',`ip dhcp excluded-address ${ipS(S.gw)}`));
 if(!pools.length)return it.concat([KO('Pool DHCP','Aucun ip dhcp pool sur ce routeur.',`ip dhcp pool ${POOLN[r.k]} · network ${ipS(S.net)} ${mS(S.p)} · default-router ${ipS(S.gw)} · dns-server ${ipS(pl.dns)}`)]);
 const pv=pools.map(pp=>{const n=last(pp.l,'network'),d=last(pp.l,'default-router'),s=last(pp.l,'dns-server');return{nm:pp.name,n:n?ipN(n.t[1]):null,p:n?pMask(n.t[2]):null,d:d?ipN(d.t[1]):null,s:s?ipN(s.t[1]):null}});
 const Q=pv.find(x=>x.n===S.net)||pv[0];
 if(Q.n==null)it.push(KO(`Pool ${Q.nm} : network`,'Il manque la ligne network (le réseau à distribuer).',`network ${ipS(S.net)} ${mS(S.p)}`));
 else if(Q.n!==S.net||Q.p!==S.p)it.push(KO(`Pool ${Q.nm} : network ${ipS(Q.n)}${Q.p!=null?' '+mS(Q.p):''}`,`Le pool doit correspondre au réseau de G0/0 (${cidr(S)}) : sinon le routeur ne répond pas aux clients de ce LAN.`,`network ${ipS(S.net)} ${mS(S.p)}`));
 else it.push(OK(`Pool ${Q.nm} : network ${ipS(S.net)} ${mS(S.p)}`));
 it.push(Q.d===S.gw?OK(`default-router ${ipS(S.gw)}`):KO(Q.d==null?'default-router manquant':`default-router ${ipS(Q.d)}`,`Les clients doivent recevoir la passerelle de leur site, ${ipS(S.gw)} (option 3) : sinon ils ne sortent pas de leur réseau.`,`default-router ${ipS(S.gw)}`));
 it.push(Q.s===pl.dns?OK(`dns-server ${ipS(pl.dns)}`):KO(Q.s==null?'dns-server manquant':`dns-server ${ipS(Q.s)}`,`Le serveur DNS de l’entreprise est ${ipS(pl.dns)} (option 6).`,`dns-server ${ipS(pl.dns)}`));
 return it}
function cNat(C,pl){const it=[],pub=ipN('203.0.113.1'),fai=ipN('203.0.113.2');
 const a=ifAddr(C,'g0/1');
 it.push(a&&a.ip===pub?OK('G0/1 : 203.0.113.1 (adresse publique)'):KO('G0/1 : adresse publique',a?`${ipS(a.ip)} au lieu de 203.0.113.1.`:'Pas d’adresse sur G0/1.','interface g0/1 · ip address 203.0.113.1 255.255.255.252 · no shutdown'));
 const def=routesOf(C).find(x=>x.net===0&&x.p===0);
 it.push(def&&(def.nh===fai||def.ifc==='g0/1')?OK('Route par défaut vers 203.0.113.2'):KO('Route par défaut vers le fournisseur','Sans elle, R-SIEGE ne sait pas où envoyer les paquets destinés à Internet.','ip route 0.0.0.0 0.0.0.0 203.0.113.2'));
 const ek=Object.keys(C.rtr).find(x=>x.startsWith('eigrp'));
 it.push(ek&&fnd(C.rtr[ek],'redistribute static').length?OK('redistribute static'):KO('redistribute static','Sans elle, R-ENTREPOT et R-AGENCE ne reçoivent pas la route par défaut : leurs paquets vers Internet s’arrêtent chez eux.','router eigrp 1 · redistribute static'));
 const n=fnd(C.g,'ip nat inside source').filter(L=>L.t[0]==='ip').pop();let list='1';
 if(!n)it.push(KO('Règle ip nat inside source','Il manque la règle qui traduit les adresses.','ip nat inside source list 1 interface g0/1 overload'));
 else{const li=n.t.findIndex(x=>P(x,'list',2));if(li>0)list=n.t[li+1];const ii=n.t.findIndex(x=>P(x,'interface',3)),ifc=ii>0?canonIf(n.t.slice(ii+1).filter(x=>!P(x,'overload',2)).join('')):null;
  if(ifc!=='g0/1')it.push(KO('Traduction vers G0/1','La règle doit utiliser l’adresse de l’interface côté Internet : interface g0/1.',`ip nat inside source list ${list} interface g0/1 overload`));
  it.push(n.t.some(x=>P(x,'overload',2))?OK(`PAT : list ${list} … overload`):KO('overload manquant','Sans overload, une seule adresse privée est traduite à la fois. La PAT (overload) fait partager l’adresse publique à tous les postes, grâce aux ports.',`ip nat inside source list ${list} interface g0/1 overload`))}
 const acl=fnd(C.g,'access-list').filter(L=>L.t[0]==='access-list'&&L.t[1]===list);
 const perm=acl.filter(L=>P(L.t[2],'permit',2)).map(L=>L.t[3]==='any'?{n:0,w:T32-1,raw:L.r.join(' ')}:P(L.t[3],'host',2)?{n:ipN(L.t[4]),w:0,raw:L.r.join(' ')}:{n:ipN(L.t[3]),w:L.t[4]!=null?ipN(L.t[4]):0,raw:L.r.join(' ')});
 if(!acl.length)it.push(KO(`access-list ${list}`,`La règle NAT utilise la liste ${list}, mais je ne trouve aucune ligne access-list ${list}.`,`access-list ${list} permit ${ipS(pl.L.S.net)} ${wS(pl.L.S.p)}`));
 perm.filter(x=>x.w>=HALF&&x.w!==T32-1).forEach(x=>it.push(KO(x.raw,'Une liste de contrôle d’accès prend un masque générique (0.0.0.x), pas le masque de sous-réseau.')));
 ['S','E','A'].forEach(k=>{const S=pl.L[k],ok=perm.some(x=>{if(x.n==null||(x.w>=HALF&&x.w!==T32-1))return false;const p=wp(x.w);return p!=null&&p<=S.p&&netOf(S.net,p)===netOf(x.n,p)});
  it.push(ok?OK(`LAN ${SITE[k]} dans la liste ${list}`):KO(`LAN ${SITE[k]} dans la liste ${list}`,'Ses adresses ne sont pas dans la liste : elles ne seront pas traduites, donc pas de sortie vers Internet.',`access-list ${list} permit ${ipS(S.net)} ${wS(S.p)}`))});
 const io=c=>{const L=IFL(C,c).filter(L=>L.t[0]==='ip'&&P(L.t[1],'nat',2)&&L.t.length===3).pop();return L?(P(L.t[2],'inside',2)?'inside':P(L.t[2],'outside',2)?'outside':null):null};
 [['g0/0','inside','LAN Siège'],['s0/0/0','inside','trafic de l’Entrepôt'],['s0/0/1','inside','trafic de l’Agence'],['g0/1','outside','côté Internet']].forEach(([c,w,l])=>{const v=io(c);
  it.push(v===w?OK(`${fIf(c)} : ip nat ${w} (${l})`):KO(`${fIf(c)} : ip nat ${w}`,v?`Elle est marquée « ${v} » : c’est l’inverse. Inside = côté réseau privé, outside = côté Internet.`:(w==='inside'?`Le ${l} entre dans R-SIEGE par cette interface : elle doit être marquée inside.`:'L’interface vers le fournisseur doit être marquée outside.'),`interface ${c} · ip nat ${w}`))});
 return it}

/* ---------- plans d'adressage (formulaires) ---------- */
function readNet(f,k){const raw=(f[k+'net']||'').trim(),mm=/^(.*?)\s*\/\s*(\d{1,2})$/.exec(raw);let n=ipN(mm?mm[1]:raw),p=pMask(f[k+'mask']||'');if(p==null&&mm&&!(f[k+'mask']||'').trim())p=+mm[2];return{raw,n,p,mraw:(f[k+'mask']||'').trim()}}
function netItems(x,lab,inBlock,blockTxt){const it=[];
 if(!x.raw){it.push(KO(`${lab} : réseau`,'Case vide.'));return{it}}
 if(x.n==null){it.push(KO(`Réseau « ${x.raw} »`,'Adresse illisible : écris 4 nombres de 0 à 255 séparés par des points.'));return{it}}
 if(x.p==null){it.push(KO('Masque',x.mraw?`« ${x.mraw} » n’est pas un masque valide (exemples : 255.255.255.0 ou /24).`:'Case vide.'));return{it}}
 if(!inBlock(x)){it.push(KO(`${ipS(x.n)}/${x.p}`,`Ce réseau sort du bloc ${blockTxt} donné dans la consigne.`));return{it}}
 if(netOf(x.n,x.p)!==x.n){it.push(KO(`Réseau ${ipS(x.n)}/${x.p}`,`Ce n’est pas une adresse réseau : avec le masque /${x.p}, le réseau qui contient cette adresse commence à ${ipS(netOf(x.n,x.p))}.`));return{it}}
 return{it,S:{net:x.n,p:x.p}}}
function addrItem(x,raw,l,S){if(!raw)return KO(l,'Case vide.');if(x==null)return KO(`${l} « ${raw} »`,'Adresse illisible.');
 if(!inS(x,S))return KO(`${l} ${ipS(x)}`,`Elle n’est pas dans ${cidr(S)} : avec le masque ${mS(S.p)}, elle appartient au réseau ${ipS(netOf(x,S.p))}/${S.p}.`);
 if(x===S.net)return KO(`${l} ${ipS(x)}`,'C’est l’adresse réseau : elle désigne le réseau lui-même, on ne la donne à aucun équipement.');
 if(x===bcOf(S.net,S.p))return KO(`${l} ${ipS(x)}`,'C’est l’adresse de broadcast (envoi à tout le réseau) : interdite pour un équipement.');
 return OK(`${l} ${ipS(x)}`)}
function dupItems(all){const seen={},it=[];all.forEach(([x,l])=>{if(x==null)return;if(seen[x])it.push(KO(`${ipS(x)} en double`,`Elle est donnée à ${seen[x]} et à ${l} : deux équipements ne peuvent pas avoir la même adresse.`));else seen[x]=l});return it}
function vP1(f){const G=[],V=[],all=[];let bad=false;const B=ipN('172.18.0.0');
 P1D.v.forEach(v=>{const k='v'+v.id,x=readNet(f,k),r=netItems(x,'VLAN '+v.id,y=>y.p>=16&&netOf(y.n,16)===B,'172.18.0.0/16'),it=r.it,h=`VLAN ${v.id} · ${cap(v.nom)}`;
  if(!r.S){bad=true;G.push({h,items:it});return}const S=r.S;
  it.push(OK(`Réseau ${cidr(S)} · masque ${mS(S.p)}`,`${2**(32-S.p)-2} adresses utilisables, de ${ipS(S.net+1)} à ${ipS(bcOf(S.net,S.p)-1)}.`));
  const val=[['gw','Passerelle'],['pc1',PCN[v.id]+'1'],['pc2',PCN[v.id]+'2']].map(([q,l])=>{const raw=(f[k+q]||'').trim(),a=ipN(raw);all.push([a,l]);return{a,i:addrItem(a,raw,l,S)}});
  it.push(...val.map(y=>y.i));
  if(val.every(y=>y.i.s===1))V.push({id:v.id,nom:v.nom,net:S.net,p:S.p,gw:val[0].a,pc:[val[1].a,val[2].a]});else bad=true;
  G.push({h,items:it})});
 const gi=dupItems(all);
 for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)if(overlap(V[i],V[j]))gi.push(KO(`VLAN ${V[i].id} et VLAN ${V[j].id} se chevauchent`,`${cidr(V[i])} et ${cidr(V[j])} ont des adresses en commun : chaque VLAN doit avoir son propre sous-réseau.`));
 if(V.length===3){gi.push(new Set(V.map(x=>x.p)).size>1?NC('Masques différents','Ça peut fonctionner, mais ton cours recommande le même masque partout : plus simple à retenir et à dépanner.'):OK(`Même masque partout (${mS(V[0].p)})`));
  gi.push(new Set(V.map(x=>x.gw-x.net)).size===1?OK('Même règle de passerelle dans chaque VLAN'):NC('Règle de passerelle','Les passerelles ne suivent pas la même règle (par exemple toujours .254) : ça marche, mais une règle unique évite les erreurs.'))}
 if(gi.length)G.push({h:'Le plan dans son ensemble',items:gi});
 return{groups:G,plan:!bad&&V.length===3&&!gi.some(x=>x.s===0)?{v:V}:null}}
const NEED={LS:100,LE:50,LA:20,SE:2,SA:2},ROWL={LS:'LAN Siège',LE:'LAN Entrepôt',LA:'LAN Agence',SE:'Liaison Siège–Entrepôt',SA:'Liaison Siège–Agence'};
const AT2=[['aSg','R-SIEGE G0/0','LS'],['aDNS','SRV-DNS','LS'],['aEg','R-ENTREPOT G0/0','LE'],['aAg','R-AGENCE G0/0','LA'],['aSs0','R-SIEGE S0/0/0','SE'],['aEs0','R-ENTREPOT S0/0/0','SE'],['aSs1','R-SIEGE S0/0/1','SA'],['aAs0','R-AGENCE S0/0/0','SA']];
const ideal=n=>{let h=2;while(2**h-2<n)h++;return 32-h};
function vP2(f){const G=[],S={},all=[];let bad=false;const B=ipN('192.168.40.0');
 Object.keys(NEED).forEach(k=>{const x=readNet(f,k),r=netItems(x,ROWL[k],y=>y.p>=24&&netOf(y.n,24)===B,'192.168.40.0/24'),it=r.it,h=`${ROWL[k]} (${NEED[k]===2?'2 routeurs':NEED[k]+' postes'})`;
  if(!r.S){bad=true;G.push({h,items:it});return}const N=r.S,hosts=2**(32-N.p)-2,id=ideal(NEED[k]);
  if(hosts<NEED[k]){it.push(KO(`${cidr(N)} trop petit`,`Un /${N.p} n’offre que ${hosts} adresses utilisables pour ${NEED[k]} besoins. Il faut au moins un /${id} (${2**(32-id)-2} adresses).`));bad=true}
  else{it.push(OK(`${cidr(N)} · ${mS(N.p)} · ${hosts} adresses utilisables`));if(N.p<id)it.push(NC('Taille',`Ça marche, mais un /${id} (${2**(32-id)-2} adresses) suffisait : tu gaspilles des adresses du /24.`))}
  const bc=bcOf(N.net,N.p);
  [['first','1re utilisable',N.net+1,'adresse réseau + 1'],['last','Dernière utilisable',bc-1,'broadcast − 1'],['bc','Broadcast',bc,`adresse réseau + taille du bloc (${2**(32-N.p)}) − 1`]].forEach(([q,l,e,how])=>{const raw=(f[k+q]||'').trim(),a=ipN(raw);
   if(!raw){it.push(KO(l,'Case vide.'));bad=true}else if(a!==e){it.push(KO(`${l} ${raw}`,`C’est ${ipS(e)} : ${how}.`));bad=true}else it.push(OK(`${l} ${ipS(e)}`))});
  S[k]=N;G.push({h,items:it})});
 const gi=[],ks=Object.keys(S);
 for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++)if(overlap(S[ks[i]],S[ks[j]]))gi.push(KO(`${ROWL[ks[i]]} et ${ROWL[ks[j]]} se chevauchent`,`${cidr(S[ks[i]])} et ${cidr(S[ks[j]])} ont des adresses en commun. Méthode VLSM : place les réseaux du plus grand au plus petit, chacun juste après le broadcast du précédent.`));
 if(S.SE&&S.SA)gi.push(S.SE.p===30||S.SA.p===30?OK('Liaisons point à point en /30'):KO('Liaisons en /30','Une liaison entre deux routeurs n’a besoin que de 2 adresses : un /30 (4 adresses dont 2 utilisables). La consigne en demande au moins une.'));
 const at=AT2.map(([q,l,row])=>{const raw=(f[q]||'').trim(),a=ipN(raw);all.push([a,l]);if(!S[row]){bad=true;return KO(l,`Corrige d’abord le réseau « ${ROWL[row]} ».`)}const i=addrItem(a,raw,l,S[row]);if(i.s===1)i.t+=` (${ROWL[row]})`;else bad=true;return i});
 G.push({h:'Adresses attribuées',items:at});
 gi.push(...dupItems(all));
 if(gi.length)G.push({h:'Le plan dans son ensemble',items:gi});
 if(bad||gi.some(x=>x.s===0))return{groups:G,plan:null};
 const A=q=>ipN(f[q]);
 return{groups:G,plan:{L:{S:{...S.LS,gw:A('aSg')},E:{...S.LE,gw:A('aEg')},A:{...S.LA,gw:A('aAg')}},K:{SE:{...S.SE,s:A('aSs0'),o:A('aEs0')},SA:{...S.SA,s:A('aSs1'),o:A('aAs0')}},dns:A('aDNS')}}}

/* ---------- les étapes ---------- */
const cfg=(id,lab,what,help)=>({id,lab,what:what||'la sortie de show running-config de '+lab,help:help||H_CFG});
const pcb=(id,lab,opt)=>({id,lab:lab||'PC (ipconfig et ping)',what:'la sortie de ipconfig (et de tes ping)',help:H_PC,opt:!!opt});
const H_VB='Sur le switch (#) : tape <code>show vlan brief</code>, puis <code>show running-config</code>. Copie les deux sorties et colle-les ici, l’une après l’autre.';
const H_IB='Tape <code>show ip interface brief</code> (et <code>show running-config</code> si tu veux plus de détails), copie et colle ici.';
const SPEC={
'cab':{intro:'Réponds aux questions de contrôle sur ton câblage.',quiz:[
 {q:'Quel câble entre un PC et le switch ?',o:['Copper Cross-Over (croisé)','Copper Straight-Through (droit)','Console','Serial DCE'],a:1,w:'deux équipements de types différents (PC et switch) se relient avec un câble droit.'},
 {q:'Quel câble entre le switch (G0/1) et le routeur (G0/0) ?',o:['Copper Straight-Through (droit)','Copper Cross-Over (croisé)','Fiber','Serial DTE'],a:0,w:'switch et routeur sont de types différents : câble droit.'},
 {q:'Sur quel port du switch se branche PC-PROD2 ?',o:['Fa0/2','Fa0/22','Fa0/12','G0/1'],a:2,w:'Production = ports Fa0/11 et Fa0/12 (voir le schéma).'},
 {q:'Juste après le câblage, le voyant côté routeur reste rouge. Pourquoi ?',o:['Le câble n’est pas le bon','Les interfaces d’un routeur sont éteintes par défaut','Le VLAN n’existe pas encore','Il manque le mot de passe console'],a:1,w:'il faudra un no shutdown sur G0/0 (étape 6).'}]},
'swbase':{boxes:[cfg('sw','SW-VASSEUR')],run:(X,box)=>box('sw','SW-VASSEUR',C=>needC(C)||cBase(C,'SW-VASSEUR',{banner:true}))},
'vlan':{boxes:[cfg('sw','SW-VASSEUR','la sortie de show vlan brief et de show running-config',H_VB)],run:(X,box)=>box('sw','SW-VASSEUR',C=>!C.cfg&&!C.vb?needC(C):[...cVlans(C,X.pl),...cPorts(C,X.pl),saveItem(C)])},
'pc':{boxes:[pcb('pcs','Les 6 PC (ipconfig, puis tes ping)')],run:(X,box)=>box('pcs','PC',C=>{const a=cPCs(C,X.pl,6);a.push(...cPings(C,X.pl,'pc'));if(!C.ping.length)a.push(NC('Tests ping','Ajoute au moins un ping entre deux PC du même VLAN (la sortie complète, avec « Pinging… »).',true));return a})},
'rbase':{boxes:[cfg('r','R-VASSEUR')],run:(X,box)=>box('r','R-VASSEUR',C=>{const n=needC(C);if(n)return n;const a=cBase(C,'R-VASSEUR');a.splice(a.length-1,0,...g00(C));
  const ad=ifAddr(C,'g0/0');if(ad)a.push(KO(`G0/0 a l’adresse ${ipS(ad.ip)}`,'L’interface physique ne porte pas d’adresse : à l’étape suivante, les passerelles vont sur les sous-interfaces G0/0.10, .20, .30.','interface g0/0 · no ip address'));return a})},
'intervlan':{boxes:[cfg('sw','SW-VASSEUR'),cfg('r','R-VASSEUR'),pcb('pcs','PC : ping entre VLAN',true)],run:(X,box)=>{
  box('sw','SW-VASSEUR',C=>!C.cfg&&!C.vb?needC(C):[cTrunk(C),saveItem(C)]);
  box('r','R-VASSEUR',C=>{if(!C.cfg&&!Object.keys(C.ib).length)return needC(C);const a=[...g00(C)];X.pl.v.forEach(v=>a.push(...cSub(C,v)));a.push(saveItem(C));return a});
  box('pcs','PC',C=>{const a=cPings(C,X.pl,'all');return a.length?a:[NC('Pings','Je ne trouve aucun ping (colle la sortie complète, avec « Pinging… »).')]})}},
'hsrp':{intro:'Colle la configuration des deux routeurs : je vérifie le VLAN 10 (partie guidée) et le VLAN 20 (à toi de jouer).',boxes:[cfg('rv','R-VASSEUR'),cfg('rs','R-SECOURS')],run:(X,box,G)=>{
  const CV=X.B.rv,CS=X.B.rs;
  box('rv','R-VASSEUR',C=>needC(C)||[cHost(C,'R-VASSEUR')]);box('rs','R-SECOURS',C=>needC(C)||[cHost(C,'R-SECOURS')]);
  const v10=X.pl.v.find(v=>v.id===10),v20=X.pl.v.find(v=>v.id===20);
  if(CV||CS){G.push({h:'VLAN 10 · groupe 1 (partie guidée)',items:cHsrp(CV,CS,v10,1,'g0/0')});G.push({h:'VLAN 20 · groupe 2 (à toi de jouer)',items:cHsrp(CV,CS,v20,2,'g0/1')})}}},
'verif':{boxes:[cfg('sw','SW-VASSEUR : show vlan brief','la sortie de show vlan brief','Sur le switch : <code>show vlan brief</code>, copie et colle ici.'),cfg('r','R-VASSEUR : show ip interface brief et show startup-config','la sortie de show ip interface brief',`Sur le routeur : <code>show ip interface brief</code> puis <code>show startup-config</code>, copie et colle ici.`),pcb('pcs','PC : ping vers les autres VLAN')],run:(X,box)=>{
  box('sw','SW-VASSEUR',C=>C.vb?[...cPorts(C,X.pl),cTrunk(C)]:[NC('show vlan brief','Je ne reconnais pas la sortie de show vlan brief.',true)]);
  box('r','R-VASSEUR',C=>{if(!Object.keys(C.ib).length)return[NC('show ip interface brief','Je ne reconnais pas la sortie de show ip interface brief.',true)];const a=[];
   const b=C.ib['g0/0'];a.push(b&&b.st==='up'&&b.pr==='up'?OK('G0/0 up / up'):KO(`G0/0 ${b?b.st+' / '+b.pr:'absente'}`,'L’interface vers le switch doit être up / up.','interface g0/0 · no shutdown'));
   X.pl.v.forEach(v=>{const c=Object.keys(C.ib).find(c=>/^g0\/0\.\d+$/.test(c)&&inS(C.ib[c].ip,v));if(!c){a.push(KO(`Sous-interface du VLAN ${v.id}`,`Aucune ligne G0/0.x avec une adresse de ${cidr(v)}.`));return}const y=C.ib[c];
    a.push(y.st==='up'&&y.pr==='up'?OK(`${fIf(c)} up / up · ${ipS(y.ip)}`,y.ip===v.gw?'':'Adresse réelle différente de la passerelle : normal si tu as fait HSRP (la passerelle est alors virtuelle).'):KO(`${fIf(c)} ${y.st} / ${y.pr}`,'Elle doit être up / up : vérifie G0/0 et le trunk.'))});
   a.push(C.saved?OK('show startup-config : la sauvegarde existe'):NC('show startup-config','Colle aussi la sortie de show startup-config pour prouver la sauvegarde.',true));return a});
  box('pcs','PC',C=>{const a=cPings(C,X.pl,'all');return a.length?a:[NC('Pings','Je ne trouve aucun ping (colle la sortie complète, avec « Pinging… »).',true)]})}},
'p1':{boxes:[cfg('sw','SW-VASSEUR : show vlan brief (après ta correction)','la sortie de show vlan brief','Après ta correction, sur le switch : <code>show vlan brief</code>, copie et colle ici.')],run:(X,box)=>box('sw','SW-VASSEUR',C=>!C.cfg&&!C.vb?needC(C):cPorts(C,X.pl))},
'p2':{boxes:[cfg('dev','show ip interface brief (après ta correction)','la sortie de show ip interface brief',H_IB)],run:(X,box)=>{const c=['g0/0','fa0/12','g0/1'][X.vi]||'g0/0',dev=X.vi===0?'R-VASSEUR':'SW-VASSEUR';
  box('dev',dev,C=>{if(!C.cfg&&!Object.keys(C.ib).length)return needC(C);const st=ifState(C,c,X.vi!==0);const a=[st==='up'?OK(`${fIf(c)} up / up`):KO(`${fIf(c)} ${st==='shut'?'administratively down':st==='down'?'up / down':'pas trouvée'}`,st==='shut'?'Elle est toujours éteinte par la commande shutdown.':'Colle la sortie de show ip interface brief de '+dev+'.',`interface ${c} · no shutdown`)];
   Object.keys(C.ib).filter(k=>k!==c&&C.ib[k].st.startsWith('adm')&&(k==='g0/0'||k==='g0/1'||/^fa0\/(1|2|11|12|21|22)$/.test(k))).forEach(k=>a.push(KO(`${fIf(k)} administratively down`,'Cette interface utilisée est éteinte aussi.',`interface ${k} · no shutdown`)));return a})}},
'p3':{boxes:[pcb('pc','Le PC touché : ipconfig (après ta correction)')],run:(X,box)=>{const v=X.pl.v[X.vi]||X.pl.v[0];box('pc','PC',C=>{const a=cPCs(C,{v:[v]});a.push(...cPings(C,X.pl,'all'));return a})}},
'topo':{intro:'Réponds aux questions, puis colle ce que montrent R-SIEGE et le serveur.',quiz:[
 {q:'Quel module ajouter au 1941 pour avoir des ports série ?',o:['HWIC-4ESW','HWIC-2T','WIC-1ENET','NM-1FE-TX'],a:1,w:'2T = 2 ports série (Serial0/0/0 et Serial0/0/1).'},
 {q:'Avant de glisser le module dans le routeur…',o:['on éteint le routeur (interrupteur)','on tape no shutdown','on supprime la configuration','rien de spécial'],a:0,w:'Packet Tracer refuse le module si le routeur est allumé.'},
 {q:'Pour que R-SIEGE soit côté DCE avec le câble « Serial DCE »…',o:['on clique d’abord sur R-ENTREPOT','peu importe l’ordre','on clique d’abord sur R-SIEGE','on tape clock rate avant de câbler'],a:2,w:'le premier équipement cliqué devient le côté DCE (celui qui fournit l’horloge).'},
 {q:'Quel câble entre R-SIEGE G0/0 et SW-SIEGE ?',o:['Copper Cross-Over','Serial DTE','Console','Copper Straight-Through'],a:3,w:'routeur et switch sont de types différents : câble droit.'}],
 boxes:[cfg('ctl','R-SIEGE : show controllers s0/0/0 et s0/0/1','la sortie de show controllers','Sur R-SIEGE (#) : <code>show controllers s0/0/0</code> puis <code>show controllers s0/0/1</code> ; copie les deux premières lignes de chaque sortie (« Interface Serial0/0/0 », « Hardware is… », « DCE V.35… »).'),pcb('srv','SRV-DNS : ipconfig')],
 run:(X,box)=>{box('ctl','R-SIEGE',C=>['s0/0/0','s0/0/1'].map(c=>{const t=C.ctl[c];return !t?NC(`${fIf(c)} : DCE ?`,'Je ne trouve pas la ligne « DCE V.35 » ou « DTE V.35 » de cette interface.',true):t.t==='DCE'?OK(`${fIf(c)} côté DCE`):KO(`${fIf(c)} côté DTE`,'R-SIEGE doit fournir l’horloge : supprime ce câble et refais-le avec « Serial DCE » en cliquant d’abord sur R-SIEGE.')}));
  box('srv','SRV-DNS',C=>{const S=X.pl.L.S,a=cPC2(C,X.pl,{name:'SRV-DNS',ip:X.pl.dns});return a})}},
'intf':{boxes:[cfg('rS','R-SIEGE'),cfg('rE','R-ENTREPOT'),cfg('rA','R-AGENCE'),pcb('pcs','PC de test : ipconfig',true)],run:(X,box)=>{
  ['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>needC(C)&&!Object.keys(C.ib).length?needC(C):[...cIfs2(C,RT[k],X.pl),saveItem(C)]));
  box('pcs','PC de test',C=>[...cPC2(C,X.pl,{all:true}),...cPing2(C)])}},
'static':{boxes:[cfg('rS','R-SIEGE','la sortie de show running-config (ou show ip route)'),cfg('rE','R-ENTREPOT','la sortie de show running-config (ou show ip route)'),cfg('rA','R-AGENCE','la sortie de show running-config (ou show ip route)'),pcb('pcs','PC : ping entre sites',true)],run:(X,box)=>{
  ['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>!C.cfg&&!C.rt.length?needC(C):cStatic(C,RT[k],X.pl)));box('pcs','PC',C=>{const a=cPing2(C);return a.length?a:[NC('Pings','Je ne trouve aucun ping.')]})}},
'rip':{boxes:[cfg('rS','R-SIEGE'),cfg('rE','R-ENTREPOT'),cfg('rA','R-AGENCE')],run:(X,box)=>['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>needC(C)||cRip(C,RT[k])))},
'ospf':{boxes:[cfg('rS','R-SIEGE'),cfg('rE','R-ENTREPOT'),cfg('rA','R-AGENCE')],run:(X,box)=>['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>needC(C)||cOspf(C,RT[k],X.pl)))},
'eigrp':{intro:'R-AGENCE est la partie « à toi de jouer » ; colle aussi R-SIEGE et R-ENTREPOT pour vérifier la partie guidée.',boxes:[cfg('rS','R-SIEGE'),cfg('rE','R-ENTREPOT'),cfg('rA','R-AGENCE')],run:(X,box)=>{
  const as=['S','E','A'].map(k=>{const C=X.B['r'+k];const kk=C&&Object.keys(C.rtr).find(x=>x.startsWith('eigrp'));return kk?kk.split(' ')[1]:null});
  ['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>needC(C)||cEigrp(C,RT[k],X.pl,as)))}},
'dhcp':{intro:'Le réglage du serveur ne se voit pas dans un show : on vérifie ce que les PC ont reçu.',boxes:[pcb('pcs','Un PC par site en DHCP : ipconfig /all')],run:(X,box)=>box('pcs','PC',C=>cPC2(C,X.pl,{dhcp:true,dns:true,all:true}))},
'client':{boxes:[pcb('pcs','Un PC par site : ipconfig /all, puis ping')],run:(X,box)=>box('pcs','PC',C=>{const a=cPC2(C,X.pl,{dhcp:true,dns:true,all:true});const p=cPing2(C,'Vérifie la passerelle reçue (ipconfig /all) et les routes EIGRP des routeurs.');return a.concat(p.length?p:[NC('Pings','Ajoute un ping vers un PC d’un autre site et vers le serveur DNS.',true)])})},
'q1':{boxes:[cfg('rs','R-SIEGE : show ip route','la sortie de show ip route','Sur R-SIEGE : <code>show ip route</code>, copie et colle ici.',),cfg('rx','Le routeur du site touché : show running-config')],run:(X,box,G)=>{const k=X.vi===1?'E':'A',D=X.pl.L[k];
  if(!X.B.rs&&!X.B.rx){G.push({h:'',items:[NC('Rien à vérifier','Colle au moins show ip route de R-SIEGE, ou la configuration du routeur du site touché.',true)]});return}
  if(X.B.rs)G.push({h:'R-SIEGE',items:[X.B.rs.rt.some(x=>x.code[0]==='D'&&x.net===D.net)?OK(`Route D vers le LAN ${SITE[k]} (${cidr(D)})`):KO(`Route vers le LAN ${SITE[k]}`,`Pas de ligne D pour ${cidr(D)} : ce LAN n’est toujours pas annoncé par ${RT[k].h}.`,`${RT[k].h} : router eigrp 1 · network ${ipS(D.net)} ${wS(D.p)}`)]});
  if(X.B.rx)G.push({h:RT[k].h,items:needC(X.B.rx)||cEigrp(X.B.rx,RT[k],X.pl,[])})}},
'q2':{boxes:[pcb('pc','Le PC du site : ipconfig /all (après /renew)')],run:(X,box)=>{const k=X.vi===1?'E':'A';
  box('pc','PC',C=>cPC2(C,X.pl,{dhcp:true,only:k}))}},
'q3':{boxes:[pcb('pc','Le PC touché : ipconfig (après ta correction), puis ping')],run:(X,box)=>{const k=X.vi===1?'E':'A';box('pc','PC',C=>[...cPC2(C,X.pl,{only:k}),...cPing2(C)])}},
'nat':{boxes:[cfg('r','R-SIEGE'),{id:'tr',lab:'PC : ping 198.51.100.1, puis R-SIEGE : show ip nat translations',what:'',opt:true,help:'Depuis un PC de l’Entrepôt et un PC de l’Agence : <code>ping 198.51.100.1</code>. Juste après, sur R-SIEGE : <code>show ip nat translations</code>. Colle le tout ici.'}],run:(X,box)=>{
  box('r','R-SIEGE',C=>needC(C)||[cHost(C,'R-SIEGE'),...cNat(C,X.pl)]);
  box('tr','Pings et traductions',C=>{const a=C.ping.filter(g=>g.dst!=null).map(g=>g.ok?OK(`ping ${ipS(g.dst)} : réponse`):KO(`ping ${ipS(g.dst)} : pas de réponse`,'Vérifie la liste d’accès, ip nat inside sur les liaisons série et la route par défaut annoncée (D*EX).'));
   const loc=[].concat(...C.nat).filter(x=>x!=null);['E','A'].forEach(k=>{if(C.nat.length)a.push(loc.some(x=>inS(x,X.pl.L[k]))?OK(`Une adresse de l’${SITE[k]} est traduite`):NC(`Pas de traduction pour l’${SITE[k]}`,'Fais un ping depuis un PC de ce site juste avant show ip nat translations (les entrées s’effacent vite).'))});
   return a.length?a:[NC('Rien de reconnu','Je ne trouve ni ping ni ligne de show ip nat translations.')]})}}
};
SPEC.plan={form:'p1',intro:'Recopie ton tableau (fait sur papier). Chaque adresse est vérifiée, et ton plan est ensuite utilisé pour vérifier les étapes suivantes.'};
SPEC.decoup={form:'p2',intro:'Recopie ton découpage. Masque : 255.255.255.x ou /xx. Chaque calcul est vérifié, et ton plan sert ensuite pour les étapes suivantes.'};
/* ---------- labs 11 à 14 (exos.js) : contrôles décrits dans les données (step.v), forme {b:[boîtes], quiz} ---------- */
const nTok=w=>{const c=/^[a-z]/.test(w)&&/\d/.test(w)?canonIf(w):null;return c||w};
const mt2=(t,pat)=>{const T=t.map(nTok),e=pat.toLowerCase().split(' ').map(nTok);return T.length>=e.length&&e.every((w,i)=>w==='*'||(/^[\d.\/]+$/.test(w)?T[i]===w:P(T[i],w,1)))};
function rKey(C,r){if(r==='ospf')return Object.keys(C.rtr).find(x=>x.startsWith('ospf'));return C.rtr[r]?r:null}
function ctxL(C,c){if(c==='g')return C.g;const i=c.indexOf(':'),k=c.slice(0,i),v=c.slice(i+1);
 if(k==='if')return IFL(C,canonIf(v));if(k==='rtr'){const kk=rKey(C,v);return kk?C.rtr[kk]:[]}if(k==='ln')return C.ln[v]||[];if(k==='pool'){const p=C.pool[v.toUpperCase()];return p?p.l:[]}return[]}
function ctxFix(c){if(c==='g')return'';const i=c.indexOf(':'),k=c.slice(0,i),v=c.slice(i+1);
 return k==='if'?`interface ${v} · `:k==='rtr'?`router ${v==='ospf'?'ospf 1':v} · `:k==='ln'?(v==='con'?'line console 0 · ':'line vty 0 4 · '):k==='pool'?`ip dhcp pool ${v} · `:''}
const clsP=a=>a<2147483648?8:a<3221225472?16:24;
const wild=c=>c.w!=null?` ${c.w}`:'';
function xPorts(C,c){return c.p.map(pp=>{const pc=canonIf(pp),lab=`${fIf(pc)} → VLAN ${c.id}`,pv=portVlan(C,pc),mode=last(IFL(C,pc),'switchport mode'),trunk=mode&&P(mode.t[2],'trunk',1),fix=`interface ${pc} · switchport mode access · switchport access vlan ${c.id}`;
 if(!pv)return NC(lab,'Je ne vois pas ce port : colle show vlan brief (ou show running-config du switch).',true);
 if(trunk)return KO(lab,'Ce port est en mode trunk : un PC se branche sur un port access.',fix);
 if(pv.v===c.id)return C.ifs[pc]&&C.ifs[pc].l.length&&!mode?KO(lab+' : mode access manquant','Le port est dans le bon VLAN, mais sans switchport mode access il reste en mode « dynamique » et pourrait devenir un trunk.',`interface ${pc} · switchport mode access`):OK(lab);
 if(pv.v==null)return KO(lab,'Ce port n’apparaît dans aucun VLAN de show vlan brief (trunk ou éteint ?).',fix);
 if(pv.v===1)return KO(lab,'Le port est encore dans le VLAN 1 (default) : il n’a pas été affecté.',fix);
 return KO(`${fIf(pc)} est dans le VLAN ${pv.v}`,`Il doit être dans le VLAN ${c.id} : son PC se retrouve coupé de son service.`,`interface ${pc} · switchport access vlan ${c.id}`)})}
function xVlan(C,c){const src=C.vb&&C.vb[c.id]?C.vb[c.id]:C.vl[c.id],fix=`vlan ${c.id} · name ${c.n}`,lab=`VLAN ${c.id} ${c.n}`;
 if(!src)return C.vb?KO(lab,'Ce VLAN n’existe pas sur ce switch'+(c.w?` : ${c.w}`:'.'),fix):NC(lab,'Sur un switch 2960, les VLAN ne sont pas dans show running-config (ils sont rangés à part, dans vlan.dat) : colle aussi show vlan brief.',true);
 if(!src.name||/^VLAN0*\d+$/i.test(src.name))return KO(`VLAN ${c.id} sans nom`,`Il a le nom par défaut : donne-lui le nom ${c.n}.`,fix);
 if(src.name.toUpperCase()!==c.n.toUpperCase())return KO(`VLAN ${c.id} nommé « ${src.name} »`,`La consigne demande le nom ${c.n}.`,fix);
 return OK(lab)}
function xTrunk(C,c){const ic=canonIf(c.i),mode=last(IFL(C,ic),'switchport mode'),fix=`interface ${ic} · switchport mode trunk`;
 if(mode&&P(mode.t[2],'trunk',1))return OK(`${fIf(ic)} en mode trunk`);
 if(mode)return KO(`${fIf(ic)} en mode ${mode.t[2]}`,'Un port access ne transporte qu’un seul VLAN : ce lien doit être un trunk'+(c.w?` (${c.w})`:'.'),fix);
 if(C.vb){for(const id in C.vb)if(C.vb[id].ports.includes(ic))return KO(`${fIf(ic)} en access (VLAN ${id})`,'Un port access ne transporte qu’un seul VLAN : ce lien doit être un trunk.',fix);
  if(!C.cfg)return OK(`${fIf(ic)} absent de show vlan brief : c’est bien un trunk`)}
 return KO(`${fIf(ic)} en mode trunk`,`Je ne vois pas switchport mode trunk sur ${fIf(ic)}`+(c.w?` : ${c.w}`:'.'),fix)}
function xIp(C,c){const ic=canonIf(c.i),a=ifAddr(C,ic),want=ipN(c.a),p=pMask(c.m),fix=`interface ${ic} · ip address ${c.a} ${c.m}`,lab=fIf(ic)+(c.lab?` (${c.lab})`:'');
 if(!a)return KO(`${lab} : adresse IP`,'Pas d’adresse IP sur cette interface.',fix);
 if(a.ip!==want)return KO(`${lab} : ${ipS(a.ip)}`,`L’adresse attendue est ${c.a}${a.ip!=null&&p!=null&&netOf(a.ip,p)!==netOf(want,p)?' : ton adresse n’est même pas dans le bon réseau':''}.`,fix);
 if(a.p!=null&&a.p!==p)return KO(`${lab} : masque ${mS(a.p)}`,`Le masque attendu est ${c.m} (/${p}) : tous les équipements d’un même réseau ont le même masque.`,fix);
 return OK(`${lab} : ${c.a}${a.p!=null?' '+mS(a.p):''}`)}
function xUp(C,c){const ic=canonIf(c.i),st=ifState(C,ic,!!c.sw),fix=`interface ${ic} · no shutdown`;
 if(st==='up')return OK(`${fIf(ic)} active`);
 if(st==='down')return KO(`${fIf(ic)} : up / down`,'Allumée, mais le lien en face ne répond pas : vérifie le câble et l’interface de l’autre côté'+(/^s/.test(ic)?' (et clock rate côté DCE).':'.'));
 return KO(`${fIf(ic)} éteinte`,st==='shut'?'Elle est en shutdown (administratively down).':'Je ne vois pas no shutdown : les interfaces d’un routeur (et l’interface VLAN d’un switch) sont éteintes par défaut.',fix)}
function xSub(C,c){const par=canonIf(c.i),gw=ipN(c.a),p=pMask(c.m),S={net:netOf(gw,p),p},fix=`interface ${par}.${c.id} · encapsulation dot1Q ${c.id} · ip address ${c.a} ${c.m}`;
 const cand=Object.keys(C.ifs).concat(Object.keys(C.ib)).filter(k=>k.startsWith(par+'.'));
 const sc=cand.find(k=>{const e=last(IFL(C,k),'encapsulation dot1q');return e&&+e.t[2]===c.id})||(C.ifs[par+'.'+c.id]||C.ib[par+'.'+c.id]?par+'.'+c.id:null);
 if(!sc)return[KO(`Sous-interface du VLAN ${c.id}`,`Je ne trouve pas ${fIf(par)}.${c.id}.`,fix)];
 const it=[],e=last(IFL(C,sc),'encapsulation dot1q');
 if(C.ifs[sc]){if(!e)it.push(KO(`${fIf(sc)} : encapsulation`,`Il manque encapsulation dot1Q ${c.id} : sans elle, la sous-interface ne sait pas quel VLAN elle traite (et IOS refuse son adresse IP).`,`encapsulation dot1Q ${c.id}`));
  else if(+e.t[2]!==c.id)it.push(KO(`${fIf(sc)} : dot1Q ${e.t[2]}`,`Le numéro après dot1Q doit être celui du VLAN (${c.id}) : c’est l’étiquette des trames de ce VLAN sur le trunk.`,`encapsulation dot1Q ${c.id}`));
  else it.push(OK(`${fIf(sc)} : encapsulation dot1Q ${c.id}`))}
 const a=ifAddr(C,sc);
 if(!a)it.push(KO(`${fIf(sc)} : adresse IP`,`Il manque l’adresse de passerelle du VLAN ${c.id}.`,`ip address ${c.a} ${c.m}`));
 else if(a.ip!==gw)it.push(KO(`${fIf(sc)} : ${ipS(a.ip)}`,`Elle doit être la passerelle des PC du VLAN ${c.id} : ${c.a}${inS(a.ip,S)?'':' (ton adresse n’est même pas dans le réseau du VLAN)'}.`,`ip address ${c.a} ${c.m}`));
 else if(a.p!=null&&a.p!==p)it.push(KO(`${fIf(sc)} : masque ${mS(a.p)}`,`Il doit être ${c.m}, le même que celui des PC du VLAN.`,`ip address ${c.a} ${c.m}`));
 else it.push(OK(`${fIf(sc)} : ${c.a}${a.p!=null?' '+mS(a.p):''}`));
 const b=C.ib[sc];if(b&&!(b.st==='up'&&b.pr==='up'))it.push(KO(`${fIf(sc)} : ${b.st} / ${b.pr}`,`La sous-interface suit l’état de ${fIf(par)} : allume-la (no shutdown) et vérifie le trunk côté switch.`));
 return it}
function xLine(C,c){const L=ctxL(C,c.c),pats=[].concat(c.p),hit=L.find(x=>pats.some(pt=>mt2(x.t,pt))),lab=c.lab||pats[0];
 if(c.no)return hit?KO(c.lab||`« ${hit.r.join(' ')} » à retirer`,c.w||'Cette ligne ne doit pas être là.',c.fix||(ctxFix(c.c)+'no '+hit.r.join(' '))):OK(c.okl||`Pas de « ${pats[0]} »`);
 return hit?OK(lab,c.ok||''):KO(lab,c.w||'Ligne absente.',c.fix||(ctxFix(c.c)+pats[0]))}
function xCover(C,c){const lab=c.lab||`Réseau ${c.n} annoncé`,proto=c.r.split(' ')[0],fix=c.fix||`router ${c.r==='ospf'?'ospf 1':c.r} · network ${c.n}${wild(c)}${proto==='ospf'?' area '+(c.area||'0'):''}`;
 let k=rKey(C,c.r);
 if(!k){const o=Object.keys(C.rtr).find(x=>x.startsWith(proto+' '));
  if(o&&proto==='eigrp')return[KO(`router ${o} au lieu de router ${c.r}`,`Le numéro d’AS doit être le même sur tous les routeurs (${c.r.split(' ')[1]}) : sinon ils ne deviennent jamais voisins.`,`no router ${o} · router ${c.r}`)];
  return[KO(`router ${c.r==='ospf'?'ospf':c.r}`,`Je ne trouve pas la section router ${c.r==='ospf'?'ospf':c.r}.`,`router ${c.r==='ospf'?'ospf 1':c.r}`)]}
 const ipA=ipN(c.a),st=stmts(C.rtr[k]),it=[];
 const s=st.find(y=>{if(y.n==null)return false;let w=y.w;if(proto==='eigrp'&&w!=null&&w>=HALF)w=T32-1-w;
  if(proto==='rip'||w==null){const p=clsP(ipA);return netOf(ipA,p)===netOf(y.n,p)}
  if(w>=HALF)return false;const p=wp(w);return p!=null&&netOf(ipA,p)===netOf(y.n,p)});
 if(proto==='ospf')st.filter(y=>y.w!=null&&y.w>=HALF).forEach(y=>it.push(KO(y.raw,'OSPF attend un masque générique (wildcard) : l’inverse du masque, 0.0.0.x, pas 255.255.255.x.',fix)));
 if(!s)it.push(KO(lab,`Aucune ligne network ne couvre ${c.a} : ${proto.toUpperCase()} n’annonce pas ce réseau (et ne cherche pas de voisin sur cette interface).`,fix));
 else if(proto==='ospf'&&s.area!==(c.area||'0')&&s.area!=='0.0.0.0')it.push(KO(`${lab} : area ${s.area||'?'}`,'Tous les routeurs sont dans la zone 0 : avec une autre zone, ils ne deviennent pas voisins sur ce lien.',fix));
 else it.push(OK(`${lab} : ${s.raw}`));
 return it}
function xRoute(C,c){const rs=routesOf(C),N=ipN(c.n),M=ipN(c.m),lab=c.lab||`Route ${c.n} ${c.m}`,fix=`ip route ${c.n} ${c.m} ${c.nh||c.ifc}`;
 const r=rs.find(x=>x.net===N&&(x.mask===M||x.p===mp(M)));
 if(!r){const near=rs.find(x=>x.net===N);return KO(lab,near?`Tu as une route vers ${c.n} mais avec le masque ${near.mask!=null?ipS(near.mask):'?'} : il doit être ${c.m}.`:(c.w||'Route absente : ce routeur ne sait pas où envoyer les paquets vers ce réseau.'),fix)}
 if(c.nh&&r.nh!==ipN(c.nh)&&!(c.ifc&&r.ifc===canonIf(c.ifc)))return KO(`${lab} via ${r.nh!=null?ipS(r.nh):fIf(r.ifc)}`,`Le prochain saut doit être ${c.nh} : l’adresse du routeur voisin, sur le réseau qui vous relie (pas ta propre adresse, ni un réseau lointain).`,fix);
 if(!c.nh&&c.ifc&&r.ifc!==canonIf(c.ifc)&&r.nh==null)return KO(`${lab} via ${fIf(r.ifc)}`,`La sortie doit être ${fIf(canonIf(c.ifc))}.`,fix);
 return OK(`${lab} via ${r.nh!=null?ipS(r.nh):fIf(r.ifc)}`)}
function xRt(C,c){const lab=c.lab||`Route ${c.code} vers ${c.n}`;
 if(!C.rt.length)return NC(lab,'Colle aussi show ip route pour que je vérifie la table de routage (facultatif).');
 const h=C.rt.find(x=>x.code[0]===c.code[0]&&x.net===ipN(c.n));return h?OK(lab):KO(lab,c.w||`Pas de ligne ${c.code} pour ${c.n} dans show ip route : ce réseau n’est pas (encore) appris. Attends quelques secondes et relance, puis vérifie les lignes network des routeurs.`)}
function xNbr(C,c){const n=c.p==='eigrp'?C.eig.length:C.full,lab=`${c.n} voisin${c.n>1?'s':''} ${c.p==='eigrp'?'EIGRP':'OSPF'}`;
 if(!n)return NC(lab,`Colle aussi ${c.p==='eigrp'?'show ip eigrp neighbors':'show ip ospf neighbor'} pour vérifier les voisins (facultatif).`);
 return n>=c.n?OK(`${n} voisin${n>1?'s':''} ${c.p==='eigrp'?'EIGRP':'OSPF (FULL)'}`):KO(`${n} voisin${n>1?'s':''} sur ${c.n}`,'Il manque un voisin : vérifie les lignes network des deux côtés du lien'+(c.p==='eigrp'?', le même numéro d’AS':', la même zone')+', et que l’interface est up / up.')}
function xSb(C,c){const ic=canonIf(c.i),x=stby(C,ic)[c.g],fx=`interface ${ic} · standby ${c.g} ip ${c.ip}`,it=[];
 if(!x){const sb=stby(C,ic),g2=Object.keys(sb).find(g=>sb[g].ip===ipN(c.ip));return[KO(`HSRP groupe ${c.g} sur ${fIf(ic)}`,g2!=null?`Tu as utilisé le groupe ${g2} : la consigne demande le groupe ${c.g} (le même numéro sur les deux routeurs).`:`Aucune commande standby ${c.g} sur ${fIf(ic)}.`,fx)]}
 it.push(x.ip===ipN(c.ip)?OK(`standby ${c.g} ip ${c.ip}`):KO(`standby ${c.g} ip ${x.ip!=null?ipS(x.ip):'?'}`,`L’adresse virtuelle doit être ${c.ip} (la passerelle des PC), la même sur les deux routeurs.`,fx));
 if(c.pri!=null){const pr=x.pri==null?100:x.pri;it.push(c.pri>100?(pr>100?OK(`Priorité ${pr}`):KO(`Priorité ${pr}${x.pri==null?' (par défaut)':''}`,'Elle doit être plus haute que 100 (valeur par défaut de l’autre routeur) pour que ce routeur soit actif.',`standby ${c.g} priority ${c.pri}`)):(pr<=100?OK(`Priorité ${pr}${x.pri==null?' (par défaut)':''}`):KO(`Priorité ${pr}`,'Ce routeur est le secours : sa priorité doit rester plus basse que celle du routeur principal.',`no standby ${c.g} priority`)))}
 if(c.pre)it.push(x.pre?OK(`standby ${c.g} preempt`):KO('preempt manquant','Sans preempt, ce routeur ne reprend pas le rôle actif quand il revient après une panne.',`standby ${c.g} preempt`));
 if(c.st&&C.sb.length){const b=C.sb.find(y=>y.grp===c.g);if(b)it.push(b.st===c.st?OK(`show standby brief : ${b.st}`):KO(`show standby brief : ${b.st}`,`Ce routeur devrait être ${c.st==='active'?'actif (Active)':'en secours (Standby)'} : vérifie les priorités et preempt.`))}
 return it}
function xPool(C,c){const pools=Object.values(C.pool),it=[],fix=`ip dhcp pool ${c.name} · network ${c.net} ${c.m} · default-router ${c.gw}${c.dns?' · dns-server '+c.dns:''}`;
 if(!pools.length)return[KO(`Pool DHCP ${c.name}`,'Aucun ip dhcp pool dans ce que tu as collé.',fix)];
 const pv=pools.map(pp=>{const n=last(pp.l,'network'),d=last(pp.l,'default-router'),s=last(pp.l,'dns-server');return{nm:pp.name,n:n?ipN(n.t[1]):null,p:n?pMask(n.t[2]):null,d:d?ipN(d.t[1]):null,s:s?ipN(s.t[1]):null}});
 const N=ipN(c.net),p=pMask(c.m),Q=pv.find(x=>x.n===N)||pv.find(x=>x.nm.toUpperCase()===c.name.toUpperCase());
 if(!Q)return[KO(`Pool pour ${c.net}`,`Aucun pool ne distribue le réseau ${c.net}.`,fix)];
 if(Q.n==null)it.push(KO(`Pool ${Q.nm} : network`,'Il manque la ligne network (le réseau à distribuer).',`network ${c.net} ${c.m}`));
 else if(Q.n!==N||Q.p!==p)it.push(KO(`Pool ${Q.nm} : network ${ipS(Q.n)}${Q.p!=null?' '+mS(Q.p):''}`,`Le pool doit correspondre au réseau ${c.net} ${c.m} : sinon le serveur ne répond pas aux clients de ce LAN.`,`network ${c.net} ${c.m}`));
 else it.push(OK(`Pool ${Q.nm} : network ${c.net} ${c.m}`));
 it.push(Q.d===ipN(c.gw)?OK(`default-router ${c.gw}`):KO(Q.d==null?'default-router manquant':`default-router ${ipS(Q.d)}`,`Les clients doivent recevoir leur passerelle, ${c.gw} (option 3) : sinon ils ne sortent pas de leur réseau.`,`default-router ${c.gw}`));
 if(c.dns)it.push(Q.s===ipN(c.dns)?OK(`dns-server ${c.dns}`):KO(Q.s==null?'dns-server manquant':`dns-server ${ipS(Q.s)}`,`Le serveur DNS à donner est ${c.dns} (option 6).`,`dns-server ${c.dns}`));
 return it}
function xExcl(C,c){const ex=fnd(C.g,'ip dhcp excluded-address').filter(L=>L.t[0]==='ip').map(L=>[ipN(L.t[3]),L.t[4]!=null?ipN(L.t[4]):ipN(L.t[3])]).filter(x=>x[0]!=null);
 const a=ipN(c.a),b=ipN(c.b||c.a),miss=[];for(let x=a;x<=b;x++)if(!ex.some(([u,v])=>x>=u&&x<=v))miss.push(x);
 const lab=c.lab||(c.b?`${c.a} à ${c.b} exclues`:`${c.a} exclue`),fix=`ip dhcp excluded-address ${c.a}${c.b?' '+c.b:''}`;
 return !miss.length?OK(lab):KO(lab,(!ex.length?'Aucune commande ip dhcp excluded-address.':`Pas exclue${miss.length>1?'s':''} : ${miss.length>3?`${ipS(miss[0])} … ${ipS(miss[miss.length-1])} (${miss.length} adresses)`:miss.map(ipS).join(', ')}.`)+' '+(c.w||'Le serveur pourrait distribuer ces adresses déjà prises (conflit d’adresse).'),fix)}
function xAcl(C,c){const acl=fnd(C.g,'access-list').filter(L=>L.t[0]==='access-list'&&L.t[1]===String(c.l));const fix=`access-list ${c.l} permit ${c.n} ${c.w}`;
 if(!acl.length)return KO(`access-list ${c.l}`,`Je ne trouve aucune ligne access-list ${c.l}${c.why?' : '+c.why:'.'}`,fix);
 const perm=acl.filter(L=>P(L.t[2],'permit',2)).map(L=>L.t[3]==='any'?{n:0,w:T32-1}:P(L.t[3],'host',2)?{n:ipN(L.t[4]),w:0}:{n:ipN(L.t[3]),w:L.t[4]!=null?ipN(L.t[4]):0});
 if(perm.some(x=>x.w>=HALF&&x.w!==T32-1))return KO(`access-list ${c.l} : masque`,'Une liste de contrôle d’accès prend un masque générique (0.0.0.x), pas le masque de sous-réseau.',fix);
 const S={net:ipN(c.n),p:wp(ipN(c.w))},ok=perm.some(x=>{const p=wp(x.w);return x.n!=null&&p!=null&&p<=S.p&&netOf(S.net,p)===netOf(x.n,p)});
 return ok?OK(`access-list ${c.l} autorise ${c.n}/${S.p}`):KO(`access-list ${c.l} : ${c.n}/${S.p} absent`,'Ces adresses ne sont pas autorisées par la liste : elles ne seront pas traduites.',fix)}
function xPCs(C,c){const L=(c.L||[]).map(([n,ip,m,gw])=>({n,ip:ipN(ip),p:pMask(m),gw:ipN(gw)})),D=(c.dh||[]).map(([n,net,m,gw,dns])=>({n,S:{net:ipN(net),p:pMask(m)},gw:ipN(gw),dns:dns?ipN(dns):null}));
 const pcs=C.pc.filter(p=>p.ip!=null);if(!pcs.length)return[NC('Configuration IP des PC','Je ne trouve aucune adresse : colle la sortie de ipconfig (ou une ligne « IP / masque / passerelle » par PC).',true)];
 const it=[],seen={};
 pcs.forEach(p=>{const lab=`PC ${ipS(p.ip)}`;
  if(ipS(p.ip).startsWith('169.254.')){it.push(KO(lab+' (169.254.x.x)',D.length?'Adresse APIPA : le PC n’a reçu aucune réponse DHCP. Vérifie le pool (network), l’agent de relais (ip helper-address) et que le PC est bien en mode DHCP, puis ipconfig /renew.':'Adresse automatique (APIPA) : le PC n’a pas d’IP fixe. IP Configuration › Static, puis saisis l’adresse.'));return}
  if(seen[p.ip])return;seen[p.ip]=1;const sub=[];
  const e=L.find(x=>x.ip===p.ip),d=!e&&D.find(x=>inS(p.ip,x.S));
  if(e){if(p.mask==null)sub.push('masque non trouvé');else if(mp(p.mask)!==e.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(e.p)}`);
   if(p.gw==null)sub.push(`pas de passerelle (attendu ${ipS(e.gw)})`);else if(p.gw!==e.gw)sub.push(`passerelle ${ipS(p.gw)} au lieu de ${ipS(e.gw)}`);
   it.push(sub.length?KO(`${e.n} (${ipS(p.ip)})`,sub.join(' ; ')+'.','Desktop › IP Configuration › Static'):OK(`${e.n} : ${ipS(p.ip)}, masque et passerelle justes`));return}
  if(d&&d.dns===p.ip){it.push(OK(`${ipS(p.ip)} : le serveur DNS (adresse fixe)`));return}
  if(d){if(p.mask==null||mp(p.mask)!==d.S.p)sub.push(`masque ${p.mask!=null?ipS(p.mask):'?'} au lieu de ${mS(d.S.p)}`);
   if(p.gw!==d.gw)sub.push(p.gw==null?`pas de passerelle (attendu ${ipS(d.gw)}) : vérifie default-router dans le pool`:`passerelle ${ipS(p.gw)} au lieu de ${ipS(d.gw)} : vérifie default-router dans le pool`);
   if(d.dns!=null&&!p.man&&p.dns!==d.dns)sub.push(p.dns==null?`DNS absent (attendu ${ipS(d.dns)}) : utilise ipconfig /all, et vérifie dns-server dans le pool`:`DNS ${ipS(p.dns)} au lieu de ${ipS(d.dns)}`);
   it.push(sub.length?KO(`${d.n} (${ipS(p.ip)})`,sub.join(' ; ')+'.'):OK(`${d.n} : ${ipS(p.ip)} reçue par DHCP, passerelle${d.dns!=null&&!p.man?' et DNS':''} justes`));return}
  const near=L.filter(x=>netOf(x.ip,x.p)===netOf(p.ip,x.p));
  it.push(KO(lab,near.length?`Cette adresse n’est pas dans le plan. Sur ce réseau : ${near.map(x=>`${x.n} = ${ipS(x.ip)}`).join(', ')}.`:'Cette adresse n’est dans aucun réseau de la consigne.','Desktop › IP Configuration'))});
 const want=L.length+D.length;if(c.all!==false&&pcs.length<want)it.push(NC(`${pcs.length} PC vérifié${pcs.length>1?'s':''} sur ${want}`,'Colle aussi ipconfig des autres PC pour tout vérifier.'));
 return it}
function xPing(C,c){const d=ipN(c.d),g=C.ping.filter(x=>x.dst===d&&(c.s==null||x.src==null||x.src===ipN(c.s))),lab=c.lab||`ping ${c.d}`;
 if(!g.length)return NC(lab,c.need?`Ajoute ce test : ping ${c.d} (colle la sortie complète, avec la ligne du début).`:'Pas trouvé dans ce que tu as collé (facultatif).',!!c.need);
 const good=g.some(x=>x.ok>0);
 if(c.x===false)return good?KO(lab+' : répond',c.w||'Ce ping ne devrait pas répondre ici.'):OK(lab+' : échec attendu',c.ok||'');
 return good?OK(lab+' : réponse'):KO(lab+' : pas de réponse',c.w||'Vérifie dans l’ordre : l’adresse, le masque et la passerelle du PC, puis les interfaces et les routes des routeurs. Le 1er paquet peut se perdre (ARP) : relance le ping.')}
function xChk(C,c,dev){switch(c.k){
 case 'host':return[cHost(C,c.v||dev)];case 'base':return cBase(C,c.v||dev,{});case 'saved':return[saveItem(C)];
 case 'vlan':return[xVlan(C,c)];case 'acc':return xPorts(C,c);case 'trunk':return[xTrunk(C,c)];
 case 'ip':return[xIp(C,c)];case 'up':return[xUp(C,c)];case 'sub':return xSub(C,c);case 'line':return[xLine(C,c)];
 case 'cover':return xCover(C,c);case 'route':return[xRoute(C,c)];case 'rt':return[xRt(C,c)];case 'nbr':return[xNbr(C,c)];
 case 'sb':return xSb(C,c);case 'pool':return xPool(C,c);case 'excl':return[xExcl(C,c)];case 'acl':return[xAcl(C,c)];
 case 'pcs':return xPCs(C,c);case 'ping':return[xPing(C,c)];}return[]}
const XK={cfg:[null,null],vb:['la sortie de show vlan brief et de show running-config',H_VB],ib:['la sortie de show ip interface brief',H_IB],
 rt:['la sortie de show ip route','Sur le routeur (#) : <code>show ip route</code>, copie et colle ici (tu peux ajouter show running-config).'],
 sb:['la sortie de show standby brief et de show running-config','Sur le routeur (#) : <code>show standby brief</code> puis <code>show running-config</code>, copie et colle ici.'],
 nat:['la sortie de show ip nat translations (et de show running-config)','Fais d’abord le ping demandé depuis le PC, puis tout de suite sur le routeur (#) : <code>show ip nat translations</code>. Ajoute <code>show running-config</code>.']};
const XS={};
function xSpec(sid,id,vi){const D=(window.ECF_DATA||[]).find(x=>x.id===sid),st=D&&D.steps.find(x=>x.id===id),pv=st&&st.pannes&&st.pannes[vi||0]&&st.pannes[vi||0].v,k=sid+':'+id+(pv?':'+(vi||0):'');if(k in XS)return XS[k];const v=pv||(st&&st.v);if(!v)return XS[k]=null;
 const boxes=(v.b||[]).map(b=>b.t==='pc'?Object.assign(pcb(b.id,b.lab,b.opt),{c:b.c}):Object.assign(cfg(b.id,b.lab||b.dev,b.what||(XK[b.t||'cfg']||[])[0]||undefined,b.help||(XK[b.t||'cfg']||[])[1]||undefined),{c:b.c,dev:b.dev,opt:!!b.opt}));
 return XS[k]={intro:v.intro,quiz:v.quiz,boxes,run:(X,box)=>boxes.forEach(b=>box(b.id,b.dev||(b.lab||'PC'),C=>{
  if(b.dev&&!C.cfg&&!C.vb&&!Object.keys(C.ib).length&&!C.rt.length&&!C.sb.length&&!C.nat.length&&!C.ping.length)return needC(C);
  const seen={},out=[];b.c.forEach(ch=>xChk(C,ch,b.dev).forEach(r=>{if(!seen[r.t]){seen[r.t]=1;out.push(r)}}));return out}))}}
const xHas=(sid,id)=>{const D=(window.ECF_DATA||[]).find(x=>x.id===sid),st=D&&D.steps.find(x=>x.id===id);return !!(st&&(st.v||(st.pannes&&st.pannes.some(p=>p.v))))};
const specOf=(sid,id,vi)=>xHas(sid,id)?xSpec(sid,id,vi):/^l\d/.test(sid)?labSpec(sid,id):specS(sid,id);
const labSpec=(sid,id)=>{const s=(window.ECF_DATA||[]).find(x=>x.id===sid),st=s&&s.steps.find(x=>x.id===id);return st&&st.chk?(st._spec||(st._spec=genSpec(st))):null};
const specS=(sid,id)=>SPEC[(sid==='s2'&&id==='nat')?'nat':id]&&((sid==='s1')===['plan','cab','swbase','vlan','pc','rbase','intervlan','hsrp','verif','p1','p2','p3'].includes(id))?SPEC[id]:null;

/* ---------- labs d'1 heure : vérification générique, décrite dans data_labs.js (champ chk de chaque étape) ----------
   chk = {intro, quiz, dev:[{h, what, help, opt, base, vty, ifs, svi, vlans, acc, trunk, subs, routes, rip, ospf, eigrp,
          dhcp, nat, hsrp, sb, rtNeed, state, save}], pcs:[{n,ip,p,gw}] | dhcp:[{net,p,gw,dns,ex}], pcsLab, pcsOpt, ping, pingWhy} */
const G_=x=>typeof x==='string'?ipN(x):x;
function gIfs(C,ifs){const it=[];(ifs||[]).forEach(([c,ip,p,o])=>{o=o||{};const want=G_(ip),S={net:netOf(want,p),p},a=ifAddr(C,c),lab=`${fIf(c)}${o.lab?' ('+o.lab+')':''}`,fix=`interface ${c} · ip address ${ipS(want)} ${mS(p)}`;
  if(!a)it.push(KO(`${lab} : adresse IP`,'Pas d’adresse IP sur cette interface.',fix));
  else if(a.p!=null&&a.p!==p)it.push(KO(`${lab} : masque ${mS(a.p)}`,`Il doit être ${mS(p)} (/${p}), comme dans la consigne.`,fix));
  else if(a.ip===want)it.push(OK(`${lab} : ${ipS(a.ip)}${a.p!=null?' '+mS(a.p):''}`));
  else it.push(KO(`${lab} : ${ipS(a.ip)}`,`La consigne demande ${ipS(want)}${hostOk(a.ip,S)?' (ton adresse est dans le bon réseau, mais les PC et l’autre routeur attendent celle-là)':' : ton adresse n’est même pas dans le bon réseau'}.`,fix));
  if(o.noup)return;const st=ifState(C,c);
  if(st==='up')it.push(OK(`${fIf(c)} active (up)`));
  else if(st==='down')it.push(KO(`${fIf(c)} : up / down`,c[0]==='s'?'Allumée, mais la liaison ne monte pas : câble série, et clock rate côté DCE.':'Allumée, mais rien au bout : vérifie le câble.'));
  else it.push(KO(`${fIf(c)} éteinte`,st==='shut'?'Elle est en shutdown (administratively down).':'Je ne vois pas no shutdown : les interfaces d’un routeur sont éteintes par défaut.',`interface ${c} · no shutdown`));
  if(o.dce){const b=C.ib[c];it.push(fnd(IFL(C,c),'clock rate').length||(C.ctl[c]&&C.ctl[c].clk)||(b&&b.st==='up'&&b.pr==='up')?OK(`${fIf(c)} : clock rate (côté DCE)`):KO(`${fIf(c)} : clock rate`,'Ce routeur est côté DCE : c’est lui qui donne l’horloge de la liaison série. Sans clock rate, elle reste up / down.',`interface ${c} · clock rate 128000`))}
  if(o.dte&&fnd(IFL(C,c),'clock rate').length)it.push(KO(`${fIf(c)} : clock rate côté DTE`,'Ce routeur est côté DTE : IOS refuse la commande (« This command applies only to DCE interfaces »).'))});return it}
function gVlans(C,vl){return(vl||[]).map(([id,nom])=>{const src=C.vb&&C.vb[id]?C.vb[id]:C.vl[id];
  if(!src)return C.vb?KO(`VLAN ${id} ${nom}`,'Ce VLAN n’existe pas sur ce switch.',`vlan ${id} · name ${nom}`):NC(`VLAN ${id} ${nom}`,'Sur un 2960, les VLAN ne sont pas dans show running-config : colle aussi show vlan brief.',true);
  if(!src.name||/^VLAN0*\d+$/i.test(src.name))return KO(`VLAN ${id} sans nom`,`Donne-lui le nom ${nom}.`,`vlan ${id} · name ${nom}`);
  if(src.name.toUpperCase()!==nom.toUpperCase())return KO(`VLAN ${id} nommé « ${src.name} »`,`La consigne demande ${nom}.`,`vlan ${id} · name ${nom}`);
  return OK(`VLAN ${id} ${nom}`)})}
function gAcc(C,acc){const it=[];Object.keys(acc||{}).forEach(c=>{const v=acc[c],lab=`${fIf(c)} → VLAN ${v}`,pv=portVlan(C,c),mode=last(IFL(C,c),'switchport mode'),fix=`interface ${c} · switchport mode access · switchport access vlan ${v}`;
  if(!pv)it.push(NC(lab,'Je ne vois pas ce port : colle show vlan brief.',true));
  else if(mode&&P(mode.t[2],'trunk',1))it.push(KO(lab,'Ce port est en trunk : un PC se branche sur un port access.',fix));
  else if(pv.v===v)it.push(C.ifs[c]&&C.ifs[c].l.length&&!mode?KO(lab+' : mode access manquant','Bon VLAN, mais sans switchport mode access le port reste « dynamique ».',`interface ${c} · switchport mode access`):OK(lab));
  else if(pv.v===1)it.push(KO(lab,'Le port est encore dans le VLAN 1 (default).',fix));
  else if(pv.v==null)it.push(KO(lab,'Ce port n’apparaît dans aucun VLAN de show vlan brief (trunk ou éteint ?).',fix));
  else it.push(KO(`${fIf(c)} est dans le VLAN ${pv.v}`,`Il doit être dans le VLAN ${v}.`,`interface ${c} · switchport access vlan ${v}`))});return it}
function gTrunk(C,c){const mode=last(IFL(C,c),'switchport mode');
  if(mode&&P(mode.t[2],'trunk',1))return OK(`${fIf(c)} en mode trunk`);
  if(C.vb){for(const id in C.vb)if(C.vb[id].ports.includes(c))return KO(`${fIf(c)} en access (VLAN ${id})`,'Un port access ne transporte qu’un VLAN : ce lien doit être un trunk.',`interface ${c} · switchport mode trunk`);if(!C.cfg)return OK(`${fIf(c)} absent de show vlan brief : c’est un trunk`)}
  return KO(`${fIf(c)} en mode trunk`,`Je ne vois pas switchport mode trunk sur ${fIf(c)}.`,`interface ${c} · switchport mode trunk`)}
function gSvi(C,o){const it=[],c='vlan'+(o.vlan||1),a=ifAddr(C,c),want=G_(o.ip),fix=`interface vlan ${o.vlan||1} · ip address ${ipS(want)} ${mS(o.p)} · no shutdown`;
  it.push(!a?KO(`Interface VLAN ${o.vlan||1} : adresse`,'Le switch n’a pas d’adresse de gestion.',fix):a.ip!==want||(a.p!=null&&a.p!==o.p)?KO(`Interface VLAN ${o.vlan||1} : ${ipS(a.ip)}${a.p!=null?' '+mS(a.p):''}`,`La consigne demande ${ipS(want)} ${mS(o.p)}.`,fix):OK(`Interface VLAN ${o.vlan||1} : ${ipS(want)}`));
  const st=ifState(C,c,false);it.push(st==='up'||(st==null&&C.run)?OK(`Interface VLAN ${o.vlan||1} active`):KO(`Interface VLAN ${o.vlan||1} éteinte`,'L’interface VLAN d’un switch est éteinte par défaut : no shutdown.',`interface vlan ${o.vlan||1} · no shutdown`));
  const g=last(C.g,'ip default-gateway'),gw=G_(o.gw);it.push(g&&ipN(g.t[2])===gw?OK(`ip default-gateway ${ipS(gw)}`):KO('Passerelle du switch',g?`${g.t[2]} au lieu de ${ipS(gw)}.`:'Sans ip default-gateway, le switch ne peut pas répondre à un poste d’un autre réseau.',`ip default-gateway ${ipS(gw)}`));return it}
function gVty(C){const v=C.ln.vty;if(!v)return[KO('Lignes VTY (accès à distance)','Je ne trouve pas line vty.','line vty 0 15 · password cisco · login')];const p=last(v,'password');
  return[p?OK('Mot de passe VTY'):KO('Mot de passe VTY','Dans line vty, il manque password.','password cisco'),v.some(L=>L.t.length===1&&P(L.t[0],'login',3))?OK('login sur les lignes VTY'):KO('login sur les lignes VTY','Sans login, le mot de passe n’est pas demandé (et sans mot de passe, Telnet est refusé).','login')]}
function gSubs(C,o){const par=o.par||'g0/0',it=[],st=ifState(C,par);
  it.push(st==='up'?OK(`${fIf(par)} active`):KO(`${fIf(par)} éteinte`,'Les sous-interfaces suivent l’état de l’interface physique : no shutdown sur elle.',`interface ${par} · no shutdown`));
  o.l.forEach(([id,ip,p])=>{const want=G_(ip),v={id,gw:want,net:netOf(want,p),p};
   const cand=Object.keys(C.ifs).concat(Object.keys(C.ib)).filter(c=>c.startsWith(par+'.'));const c=cand.find(c=>{const e=last(IFL(C,c),'encapsulation dot1q');return e&&+e.t[2]===id})||(C.ifs[par+'.'+id]||C.ib[par+'.'+id]?par+'.'+id:null);
   const fix=`interface ${par}.${id} · encapsulation dot1Q ${id} · ip address ${ipS(want)} ${mS(p)}`;
   if(!c){it.push(KO(`Sous-interface du VLAN ${id}`,`Je ne trouve pas ${fIf(par)}.${id} (ni de sous-interface en dot1Q ${id}).`,fix));return}
   const e=last(IFL(C,c),'encapsulation dot1q');
   if(C.ifs[c])it.push(!e?KO(`${fIf(c)} : encapsulation`,`Il manque encapsulation dot1Q ${id}.`,`encapsulation dot1Q ${id}`):+e.t[2]!==id?KO(`${fIf(c)} : dot1Q ${e.t[2]}`,`Le numéro après dot1Q doit être celui du VLAN (${id}).`,`encapsulation dot1Q ${id}`):OK(`${fIf(c)} : encapsulation dot1Q ${id}`));
   const a=ifAddr(C,c);it.push(!a?KO(`${fIf(c)} : adresse`,`Il manque l’adresse de passerelle du VLAN ${id}.`,`ip address ${ipS(want)} ${mS(p)}`):a.ip!==want||(a.p!=null&&a.p!==p)?KO(`${fIf(c)} : ${ipS(a.ip)}${a.p!=null?' '+mS(a.p):''}`,`Elle doit être ${ipS(want)} ${mS(p)}, la passerelle des PC du VLAN ${id}.`,`ip address ${ipS(want)} ${mS(p)}`):OK(`${fIf(c)} : ${ipS(want)}`))});return it}
function gRoutes(C,list){const rs=routesOf(C),it=[];if(!rs.length&&!C.rt.length)return[KO('Routes statiques','Je ne trouve aucune commande ip route.',list.map(([n,p,nh])=>`ip route ${n} ${mS(p)} ${nh}`).join(' · '))];
  rs.filter(x=>x.p!=null&&x.net!=null&&netOf(x.net,x.p)!==x.net).forEach(x=>it.push(KO(x.raw,`IOS la refuse (« Inconsistent address and mask ») : le réseau est ${ipS(netOf(x.net,x.p))}.`)));
  const good=rs.filter(x=>x.p!=null&&x.net!=null&&netOf(x.net,x.p)===x.net);
  list.forEach(([n,p,nh,o])=>{o=o||{};const D={net:G_(n),p},NH=G_(nh),lab=`Route vers ${cidr(D)}`,fix=o.def?`ip route 0.0.0.0 0.0.0.0 ${nh}`:`ip route ${ipS(D.net)} ${mS(p)} ${nh}`;
   const b=good.filter(x=>x.p<=p&&netOf(D.net,x.p)===x.net).sort((a,c)=>c.p-a.p)[0];
   if(!b){it.push(KO(lab,'Aucune route ne couvre ce réseau : le routeur ne sait pas où envoyer ces paquets.',fix));return}
   if(o.def&&b.p!==0){it.push(KO(`${lab} : route précise`,'La consigne demande une route par défaut (0.0.0.0 0.0.0.0) à la place.',fix));return}
   const via=b.nh!=null?ipS(b.nh):fIf(b.ifc);
   it.push(b.nh===NH||(o.ifc&&b.ifc===o.ifc)?OK(`${lab} : via ${via}${b.p===0?' (route par défaut)':''}`):KO(`${lab} : via ${via}`,`Le prochain saut doit être l’adresse du routeur voisin, de l’autre côté de la liaison : ${nh}.`,fix))});return it}
function gNets(C,kind,nets){const k=Object.keys(C.rtr).find(x=>x.startsWith(kind));const it=[];
  if(!k)return[KO(`router ${kind}`,`Je ne trouve pas router ${kind}.`,kind==='ospf'?'router ospf 1':`router eigrp ${nets.as||1}`)];
  if(kind==='eigrp'&&nets.as&&k.split(' ')[1]!==String(nets.as))it.push(KO(k,`La consigne demande le numéro ${nets.as} : avec des numéros différents, les routeurs ne deviennent pas voisins.`,`router eigrp ${nets.as}`));else it.push(OK(`router ${k}`));
  const st=stmts(C.rtr[k]).map(y=>kind==='eigrp'&&y.w!=null&&y.w>=HALF?{...y,w:T32-1-y.w}:y);
  if(kind==='ospf')st.filter(y=>y.w!=null&&y.w>=HALF).forEach(y=>it.push(KO(y.raw,'OSPF attend un masque générique (0.0.0.x), pas 255.255.255.x.')));
  (nets.l||nets).forEach(([n,p])=>{const N=G_(n),s=st.find(y=>{if(y.n==null)return false;if(y.w==null)return kind!=='ospf'&&netOf(N,24)===netOf(y.n,24);if(y.w>=HALF)return false;const q=wp(y.w);return q!=null&&q<=p&&netOf(N,q)===netOf(y.n,q)}),fix=`network ${ipS(N)} ${wS(p)}${kind==='ospf'?' area 0':''}`,lab=`${ipS(N)}/${p} annoncé`;
   if(!s)it.push(KO(lab,'Aucune ligne network ne couvre ce réseau.',fix));else if(kind==='ospf'&&s.area!=='0'&&s.area!=='0.0.0.0')it.push(KO(`${lab} : area ${s.area||'?'}`,'Tous les routeurs sont dans la zone 0.',fix));else it.push(OK(`${lab} : ${s.raw}`))});
  if(kind==='eigrp'){const L=C.rtr[k];it.push(fnd(L,'no auto-summary').length?OK('no auto-summary'):C.run?NC('no auto-summary','Je ne la vois pas : tape-la quand même.'):KO('no auto-summary manquant','Sans elle, EIGRP peut résumer tes sous-réseaux en un seul réseau de classe.','no auto-summary'))}
  return it}
function gRip(C,nets){const rip=C.rtr.rip;if(!rip)return[KO('router rip','Je ne trouve pas router rip.','router rip · version 2 · network '+nets[0])];const it=[];
  it.push(fnd(rip,'version 2').length?OK('version 2'):KO('version 2 manquante','RIP v1 n’envoie pas les masques.','version 2'));
  const have=fnd(rip,'network').map(L=>ipN(L.t[1])).filter(x=>x!=null);
  nets.forEach(n=>{const N=G_(n),cl=netOf(N,N<HALF?8:N<3221225472?16:24);it.push(have.some(h=>netOf(h,N<HALF?8:N<3221225472?16:24)===cl)?OK(`network ${ipS(cl)}`):KO(`network ${ipS(cl)}`,'RIP annonce les réseaux par classe : ce réseau n’est pas annoncé.',`network ${ipS(cl)}`))});
  const bad=fnd(rip,'passive-interface').map(L=>canonIf(L.t.slice(1).join(''))).filter(c=>c&&c[0]==='s');if(bad.length)it.push(KO(`passive-interface ${fIf(bad[0])}`,'En passive, RIP n’envoie plus rien vers l’autre routeur.',`no passive-interface ${bad[0]}`));
  return it}
function gDhcp(C,list){const it=[],pools=Object.values(C.pool);
  const ex=fnd(C.g,'ip dhcp excluded-address').filter(L=>L.t[0]==='ip').map(L=>[ipN(L.t[3]),L.t[4]!=null?ipN(L.t[4]):ipN(L.t[3])]).filter(x=>x[0]!=null);const isEx=x=>ex.some(([a,b])=>x>=a&&x<=b);
  list.forEach(d=>{const N=G_(d.net),gw=G_(d.gw),dns=d.dns?G_(d.dns):null,S={net:N,p:d.p};
   if(d.ex){const a=G_(d.ex[0]),b=G_(d.ex[1]),miss=[];for(let x=a;x<=b;x++)if(!isEx(x))miss.push(x);it.push(miss.length?KO(`${ipS(a)} à ${ipS(b)} exclues`,`Pas exclues : ${miss.length>3?ipS(miss[0])+' … '+ipS(miss[miss.length-1]):miss.map(ipS).join(', ')}.`,`ip dhcp excluded-address ${ipS(a)} ${ipS(b)}`):OK(`${ipS(a)} à ${ipS(b)} exclues`))}
   const pv=pools.map(pp=>{const n=last(pp.l,'network'),r=last(pp.l,'default-router'),s=last(pp.l,'dns-server');return{nm:pp.name,n:n?ipN(n.t[1]):null,p:n?pMask(n.t[2]):null,r:r?ipN(r.t[1]):null,s:s?ipN(s.t[1]):null}});
   const Q=pv.find(x=>x.n===N)||pv.find(x=>x.n!=null&&inS(x.n,S))||(d.name&&pv.find(x=>x.nm.toUpperCase()===d.name.toUpperCase()));
   const fixAll=`ip dhcp pool ${d.name||'NOM'} · network ${ipS(N)} ${mS(d.p)} · default-router ${ipS(gw)}${dns?' · dns-server '+ipS(dns):''}`;
   if(!Q){it.push(KO(`Pool pour ${cidr(S)}`,pools.length?'Aucun pool ne distribue ce réseau.':'Aucun ip dhcp pool sur ce routeur.',fixAll));return}
   it.push(Q.n===N&&Q.p===d.p?OK(`Pool ${Q.nm} : network ${cidr(S)}`):KO(`Pool ${Q.nm} : network`,`Le pool doit être network ${ipS(N)} ${mS(d.p)} (le réseau de l’interface du routeur).`,`network ${ipS(N)} ${mS(d.p)}`));
   it.push(Q.r===gw?OK(`default-router ${ipS(gw)}`):KO(Q.r==null?`Pool ${Q.nm} : default-router manquant`:`Pool ${Q.nm} : default-router ${ipS(Q.r)}`,`Les clients doivent recevoir leur passerelle : ${ipS(gw)}.`,`default-router ${ipS(gw)}`));
   if(dns)it.push(Q.s===dns?OK(`dns-server ${ipS(dns)}`):KO(Q.s==null?`Pool ${Q.nm} : dns-server manquant`:`Pool ${Q.nm} : dns-server ${ipS(Q.s)}`,`Le serveur DNS demandé est ${ipS(dns)}.`,`dns-server ${ipS(dns)}`))});return it}
function gNat(C,o){const it=[],io=c=>{const L=IFL(C,c).filter(L=>L.t[0]==='ip'&&P(L.t[1],'nat',2)&&L.t.length===3).pop();return L?(P(L.t[2],'inside',2)?'inside':P(L.t[2],'outside',2)?'outside':null):null};
  (o.in||[]).concat(o.out?[o.out]:[]).forEach(c=>{const w=c===o.out?'outside':'inside',v=io(c);it.push(v===w?OK(`${fIf(c)} : ip nat ${w}`):KO(`${fIf(c)} : ip nat ${w}`,v?`Marquée « ${v} » : c’est l’inverse (inside = côté privé, outside = côté Internet).`:w==='inside'?'Le réseau privé arrive par cette interface : marque-la inside.':'L’interface vers le fournisseur doit être marquée outside.',`interface ${c} · ip nat ${w}`))});
  const gl=fnd(C.g,'ip nat inside source').filter(L=>L.t[0]==='ip');
  (o.stat||[]).forEach(([l,g])=>{const L=gl.find(x=>P(x.t[4]||'','static',2)&&ipN(x.t[5])===G_(l)),fix=`ip nat inside source static ${l} ${g}`;
   it.push(!L?KO(`NAT statique ${l} → ${g}`,'Il manque la traduction fixe de ce serveur.',fix):ipN(L.t[6])!==G_(g)?KO(`NAT statique ${l} → ${L.t[6]}`,`L’adresse publique demandée est ${g}.`,fix):OK(`NAT statique ${l} → ${g}`))});
  if(o.pat){const n=gl.find(x=>x.t.some(y=>P(y,'list',2)));let list='1';
   if(!n)it.push(KO('Règle PAT (ip nat inside source list)','Il manque la règle qui traduit les postes.',`ip nat inside source list 1 interface ${o.out} overload`));
   else{const li=n.t.findIndex(x=>P(x,'list',2));list=n.t[li+1];const ii=n.t.findIndex(x=>P(x,'interface',3)),ifc=ii>0?canonIf(n.t.slice(ii+1).filter(x=>!P(x,'overload',2)).join('')):null;
    if(ifc!==o.out)it.push(KO('Traduction vers l’interface publique',`La règle doit utiliser l’adresse de ${fIf(o.out)} (interface ${o.out}).`,`ip nat inside source list ${list} interface ${o.out} overload`));
    it.push(n.t.some(x=>P(x,'overload',2))?OK(`PAT : list ${list} interface ${fIf(o.out)} overload`):KO('overload manquant','Sans overload, une seule adresse privée à la fois : la PAT partage l’adresse publique grâce aux ports.',`ip nat inside source list ${list} interface ${o.out} overload`))}
   const perm=fnd(C.g,'access-list').filter(L=>L.t[0]==='access-list'&&L.t[1]===list&&P(L.t[2],'permit',2)).map(L=>L.t[3]==='any'?{n:0,w:T32-1}:{n:ipN(L.t[3]),w:L.t[4]!=null?ipN(L.t[4]):0});
   o.pat.forEach(([nn,p])=>{const N=G_(nn),ok=perm.some(x=>x.n!=null&&(x.w<HALF||x.w===T32-1)&&wp(x.w)!=null&&wp(x.w)<=p&&netOf(N,wp(x.w))===netOf(x.n,wp(x.w)));
    perm.filter(x=>x.w>=HALF&&x.w!==T32-1).length&&!it.some(i=>i.t==='Masque de l’access-list')&&it.push(KO('Masque de l’access-list','Une access-list prend un masque générique (0.0.0.x), pas le masque de sous-réseau.'));
    it.push(ok?OK(`${ipS(N)}/${p} dans la liste ${list}`):KO(`${ipS(N)}/${p} dans la liste ${list}`,'Ces adresses ne sont pas dans la liste : elles ne sont pas traduites.',`access-list ${list} permit ${ipS(N)} ${wS(p)}`))})}
  return it}
function gHsrp(C,o){const it=[],sb=stby(C,o.c),x=sb[o.g],vip=G_(o.vip);
  if(!x){const g2=Object.keys(sb).find(g=>sb[g].ip===vip);return[KO(`standby ${o.g} sur ${fIf(o.c)}`,g2!=null?`Tu as utilisé le groupe ${g2} : il faut le groupe ${o.g}, le même sur les deux routeurs.`:`Aucune commande standby ${o.g} sur ${fIf(o.c)}.`,`interface ${o.c} · standby ${o.g} ip ${ipS(vip)}${o.act?` · standby ${o.g} priority 150 · standby ${o.g} preempt`:''}`)]}
  it.push(x.ip===vip?OK(`standby ${o.g} ip ${ipS(vip)}`):KO(`standby ${o.g} ip ${x.ip!=null?ipS(x.ip):'?'}`,`L’adresse virtuelle doit être la passerelle des PC : ${ipS(vip)}.`,`standby ${o.g} ip ${ipS(vip)}`));
  const pr=x.pri==null?100:x.pri;
  if(o.act){it.push(pr>100?OK(`priorité ${pr}`):KO(`priorité ${pr}${x.pri==null?' (par défaut)':''}`,'Plus haute que 100 (valeur par défaut de l’autre routeur), pour être le routeur actif.',`standby ${o.g} priority 150`));it.push(x.pre?OK(`standby ${o.g} preempt`):KO('preempt manquant','Sans preempt, ce routeur ne reprend pas le rôle actif quand il revient après une panne.',`standby ${o.g} preempt`))}
  else if(pr>100)it.push(KO(`priorité ${pr}`,'Le routeur de secours doit garder une priorité plus basse que le routeur principal.',`no standby ${o.g} priority`));
  return it}
function gState(C,list){return list.map(([c,w])=>{const st=ifState(C,c,/^(fa|g0\/[12])/.test(c)&&!C.ifs[c]);return st===w||(w==='up'&&st==null&&C.run)?OK(`${fIf(c)} ${w==='up'?'up':'éteinte'}`):KO(`${fIf(c)} : ${st==='shut'?'administratively down':st==='down'?'up / down':'état inconnu'}`,w==='up'?'Elle doit être active.':'Elle doit être éteinte (shutdown).',`interface ${c} · ${w==='up'?'no ':''}shutdown`)})}
function gRt(C,need){if(!C.rt.length)return[NC('show ip route','Colle aussi la sortie de show ip route pour que je vérifie les routes apprises.',true)];
  return need.map(([code,n,p])=>{const N=G_(n),r=C.rt.find(x=>x.code[0]===code[0]&&x.net===N&&(x.p==null||x.p===p));return r?OK(`Route ${code} vers ${ipS(N)}/${p}`):KO(`Route ${code} vers ${ipS(N)}/${p}`,code==='C'?'Réseau directement connecté absent : l’interface est-elle active ?':`Le routeur n’a pas appris ce réseau${code==='O'?' par OSPF':code==='R'?' par RIP':code==='D'?' par EIGRP':''}. Vérifie les lignes network et les voisins.`)})}
function gSb(C,o){const r=C.sb.find(x=>x.grp===o.g);if(!r)return[NC('show standby brief','Colle la sortie de show standby brief.',true)];return[r.st===o.st?OK(`show standby : ${r.st === 'active'?'Active':'Standby'} (groupe ${o.g})`):KO(`show standby : ${r.st}`,`Ce routeur devrait être ${o.st==='active'?'Active':'Standby'}.${o.st==='active'?' Priorité plus haute et preempt ?':''}`)]}
function chkDev(C,d){if(!C.cfg&&!Object.keys(C.ib).length&&!C.vb&&!C.rt.length&&!C.sb.length&&!Object.keys(C.ctl).length)return needC(C);
  let it=[];if(d.base){const b=cBase(C,d.h);it=b.slice(0,b.length-1)}else if(C.host||C.cfg)it.push(cHost(C,d.h));
  if(d.vty)it.push(...gVty(C));
  if(d.ifs)it.push(...gIfs(C,d.ifs));
  if(d.svi)it.push(...gSvi(C,d.svi));
  if(d.vlans)it.push(...gVlans(C,d.vlans));
  if(d.acc)it.push(...gAcc(C,d.acc));
  if(d.trunk)d.trunk.forEach(c=>it.push(gTrunk(C,c)));
  if(d.subs)it.push(...gSubs(C,d.subs));
  if(d.routes)it.push(...gRoutes(C,d.routes));
  if(d.rip)it.push(...gRip(C,d.rip));
  if(d.ospf)it.push(...gNets(C,'ospf',d.ospf));
  if(d.eigrp)it.push(...gNets(C,'eigrp',d.eigrp));
  if(d.dhcp)it.push(...gDhcp(C,d.dhcp));
  if(d.nat)it.push(...gNat(C,d.nat));
  if(d.hsrp)it.push(...gHsrp(C,d.hsrp));
  if(d.state)it.push(...gState(C,d.state));
  if(d.rtNeed)it.push(...gRt(C,d.rtNeed));
  if(d.sb)it.push(...gSb(C,d.sb));
  if(d.save)it.push(saveItem(C));
  return it}
function chkPCs(C,k){const it=[],pcs=C.pc.filter(p=>p.ip);
  if(k.pcs||k.dhcp){if(!pcs.length)it.push(NC('Configuration IP des PC','Colle la sortie de ipconfig (ou une ligne « IP / masque / passerelle » par PC).',!k.pingOnly));
   pcs.forEach(p=>{const lab=`PC ${ipS(p.ip)}`;
    if(ipS(p.ip).startsWith('169.254.')){it.push(KO(lab,k.dhcp?'Adresse 169.254.x.x : le PC n’a reçu aucune réponse DHCP. Vérifie le pool et ip dhcp excluded-address, puis ipconfig /renew.':'Adresse automatique 169.254.x.x : mets une IP fixe (IP Configuration › Static).'));return}
    if(k.dhcp){const d=k.dhcp.find(d=>inS(p.ip,{net:G_(d.net),p:d.p}));if(!d){it.push(KO(lab,'Cette adresse n’est dans aucun réseau distribué par le DHCP : le PC est-il en DHCP ?'));return}
     const sub=[],ex=d.ex?[G_(d.ex[0]),G_(d.ex[1])]:null;if(ex&&p.ip>=ex[0]&&p.ip<=ex[1])sub.push('adresse dans la plage exclue : elle ne vient pas du DHCP (PC encore en IP fixe ?)');
     if(p.mask!=null&&mp(p.mask)!==d.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(d.p)}`);if(p.gw!==G_(d.gw))sub.push(`passerelle ${p.gw!=null?ipS(p.gw):'absente'} au lieu de ${d.gw}`);if(d.dns&&p.dns!=null&&p.dns!==G_(d.dns))sub.push(`DNS ${ipS(p.dns)} au lieu de ${d.dns}`);
     it.push(sub.length?KO(lab,sub.join(' ; ')+'.'):OK(`${lab} : reçue du DHCP, passerelle${d.dns&&p.dns!=null?' et DNS':''} justes`));if(d.dns&&p.dns==null)it.push(NC(`${lab} : DNS`,'Tape ipconfig /all pour voir le serveur DNS.'));return}
    const e=k.pcs.find(x=>G_(x.ip)===p.ip)||k.pcs.find(x=>inS(p.ip,{net:netOf(G_(x.ip),x.p),p:x.p}));
    if(!e){it.push(KO(lab,'Cette adresse n’est dans aucun réseau de la consigne.'));return}
    const sub=[];if(G_(e.ip)!==p.ip)sub.push(`la consigne donne ${e.ip} à ${e.n}`);if(p.mask==null)sub.push('masque non trouvé');else if(mp(p.mask)!==e.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(e.p)}`);
    if(p.gw==null)sub.push(`pas de passerelle (attendu ${e.gw})`);else if(p.gw!==G_(e.gw))sub.push(`passerelle ${ipS(p.gw)} au lieu de ${e.gw}`);
    it.push(sub.length?KO(`${lab} (${e.n})`,sub.join(' ; ')+'.','Desktop › IP Configuration › Static'):OK(`${e.n} ${ipS(p.ip)} : masque et passerelle justes`))});
   const want=(k.pcs||[]).length;if(want&&pcs.length&&pcs.length<want)it.push(NC(`${pcs.length} PC vérifié${pcs.length>1?'s':''} sur ${want}`,'Colle aussi ipconfig des autres PC.'))}
  C.ping.filter(g=>g.dst!=null).forEach(g=>it.push(g.ok>0?OK(`ping ${ipS(g.dst)} : réponse`):KO(`ping ${ipS(g.dst)} : pas de réponse`,k.pingWhy||'Vérifie dans l’ordre : adresse et passerelle du PC, état des interfaces (show ip interface brief), puis les routes. Le 1er paquet peut se perdre (ARP) : relance.')));
  if(k.ping&&!C.ping.length)it.push(NC('Tests ping',`Ajoute ${k.ping} (la sortie complète, avec « Pinging… »).`,true));
  return it}
function genSpec(st){const k=st.chk;if(!k)return null;const boxes=(k.dev||[]).map(d=>Object.assign(cfg('d_'+d.h,d.lab||d.h,d.what,d.help),{opt:!!d.opt}));
  if(k.pcs||k.dhcp||k.ping)boxes.push(pcb('pcs',k.pcsLab||'PC : ipconfig, puis tes ping',k.pcsOpt));
  return{intro:k.intro,quiz:k.quiz,boxes,run:(X,box)=>{(k.dev||[]).forEach(d=>box('d_'+d.h,d.lab||d.h,C=>chkDev(C,d)));if(k.pcs||k.dhcp||k.ping)box('pcs','PC',C=>chkPCs(C,k))}}}

/* ---------- moteur : lit les réponses, lance les contrôles ---------- */
function run(sid,step,vi){const sp=specOf(sid,step.id,vi),A=R.a[sid+':'+step.id]||{},pl=plan(sid),B={},G=[];
 (sp.boxes||[]).forEach(b=>{const t=(A.b||{})[b.id];B[b.id]=t&&t.trim()?parse(t):null});
 const X={B,A,pl,vi:vi||0};let newPlan=null;
 if(sp.form){const r=(sp.form==='p1'?vP1:vP2)(A.f||{});G.push(...r.groups);newPlan=r.plan}
 if(sp.quiz)G.push({h:'Questions de contrôle',items:sp.quiz.map((q,i)=>{const c=(A.q||{})[i];return c==null?NC(q.q,'Pas encore répondu.',true):+c===q.a?OK(q.q,`${q.o[q.a]} : ${q.w}`):KO(q.q,`Tu as choisi « ${q.o[c]} ». Bonne réponse : ${q.o[q.a]} : ${q.w}`)})});
 const box=(id,h,fn)=>{const b=sp.boxes.find(x=>x.id===id),C=B[id];if(!C){if(!b.opt)G.push({h,items:[NC('Case vide',`Colle ici ${b.what||'ta réponse'} pour que je vérifie.`,true)]});return}G.push({h,items:fn(C)})};
 if(sp.run)sp.run(X,box,G);
 const items=G.reduce((a,g)=>a.concat(g.items),[]);
 const ok=items.some(x=>x.s===1)&&!items.some(x=>x.s===0||(x.s===2&&x.req));
 return{groups:G,ok,plan:newPlan,own:!!R.p[sid]}}

/* ---------- exemples de ce qu'il faut coller (autre réseau : ne donne pas la réponse) ---------- */
const EXS={
run:`R-EXEMPLE#show running-config
Building configuration...
!
hostname R-EXEMPLE
!
enable secret 5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0
!
interface GigabitEthernet0/0
 ip address 10.5.5.254 255.255.255.0
 duplex auto
!
interface Serial0/0/0
 ip address 10.9.9.1 255.255.255.252
 clock rate 128000
!
line con 0
 password 7 0822455D0A16
 login
!
end`,
vlan:`SW-EXEMPLE#show vlan brief

VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/3, Fa0/4, Fa0/5, Fa0/6
50   COMPTA                           active    Fa0/1, Fa0/2
1002 fddi-default                     active

SW-EXEMPLE#show running-config
Building configuration...
!
hostname SW-EXEMPLE
!
interface FastEthernet0/1
 switchport access vlan 50
 switchport mode access
!
end`,
ib:`R-EXEMPLE#show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     10.5.5.254      YES manual up                    up
GigabitEthernet0/1     unassigned      YES unset  administratively down down
Serial0/0/0            10.9.9.1        YES manual up                    up`,
route:`R-EXEMPLE#show ip route
Gateway of last resort is not set

     10.0.0.0/8 is variably subnetted, 4 subnets, 3 masks
C       10.5.5.0/24 is directly connected, GigabitEthernet0/0
L       10.5.5.254/32 is directly connected, GigabitEthernet0/0
C       10.9.9.0/30 is directly connected, Serial0/0/0
S       10.6.6.0/24 [1/0] via 10.9.9.2`,
ctl:`R-EXEMPLE#show controllers s0/0/0
Interface Serial0/0/0
Hardware is PowerQUICC MPC860
DCE V.35, clock rate 128000`,
pc:`C:\\>ipconfig

FastEthernet0 Connection:(default port)

   Link-local IPv6 Address.........: FE80::201:42FF:FE5A:1
   IPv4 Address....................: 10.5.5.1
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 10.5.5.254

C:\\>ping 10.5.5.2

Pinging 10.5.5.2 with 32 bytes of data:

Reply from 10.5.5.2: bytes=32 time<1ms TTL=128
Reply from 10.5.5.2: bytes=32 time<1ms TTL=128

(sans copier-coller, une ligne par PC : 10.5.5.1 / 255.255.255.0 / 10.5.5.254)`,
nat:`C:\\>ping 198.51.100.1

Pinging 198.51.100.1 with 32 bytes of data:

Reply from 198.51.100.1: bytes=32 time=2ms TTL=126

R-EXEMPLE#show ip nat translations
Pro  Inside global     Inside local       Outside local      Outside global
icmp 203.0.113.9:1     10.5.5.1:1         198.51.100.1:1     198.51.100.1:1`};
function exKind(b){if(b.id==='tr'||/nat translations/.test(b.what||''))return 'nat';if(/^(pcs?|srv)$/.test(b.id))return 'pc';const w=b.what||'';
 return /vlan brief/.test(w)?'vlan':/interface brief/.test(w)?'ib':/show ip route/.test(w)&&!/running/.test(w)?'route':/controllers/.test(w)?'ctl':'run'}
const exHTML=b=>`<details class="ecf-exm"><summary>Voir un exemple de ce qu’il faut coller</summary><pre>${esc(EXS[exKind(b)])}</pre><p class="ecf-msg">Exemple sur un autre réseau (adresses 10.x) : il montre la forme, ne recopie pas ces valeurs.</p></details>`;

/* ---------- affichage ---------- */
const css=document.createElement('style');
css.textContent=`
#atelier .ecf-vf{border:2px solid var(--fg);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
#atelier .ecf-vf .ecf-lab{margin:0}
#atelier .ecf-vbox{display:flex;flex-direction:column;gap:4px}
#atelier .ecf-vbox b.l{font-size:15px}
#atelier .ecf-vbox .h{font-size:13.5px;color:var(--muted);line-height:1.5}
#atelier .ecf-vbox code,#atelier .ecf-res code{font-family:var(--f-mono);font-size:.92em;background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:0 5px;overflow-wrap:anywhere}
#atelier .ecf-vf textarea{width:100%;box-sizing:border-box;min-height:120px;font:13px/1.45 var(--f-mono);padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--sunk);color:var(--fg);resize:vertical}
#atelier .ecf-fs{border:1px solid var(--line);border-radius:8px;padding:8px 10px 10px;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;min-width:0}
#atelier .ecf-fs legend{font-weight:600;font-size:14px;padding:0 4px}
#atelier .ecf-fs input[type=text]{font-size:15px;padding:8px 9px}
#atelier .ecf-quiz{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:0;min-width:0}
#atelier .ecf-quiz legend{font-weight:600;font-size:14.5px;padding:0 4px}
#atelier .ecf-quiz label{flex-direction:row;align-items:center;gap:8px;font-size:15px;color:var(--fg);padding:4px 0;cursor:pointer}
#atelier .ecf-exm summary{cursor:pointer;font-size:13.5px;color:var(--muted)}
#atelier .ecf-exm pre{margin:6px 0;font:12.5px/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:8px 10px;overflow-x:auto;white-space:pre}
#atelier .ecf-res{display:flex;flex-direction:column;gap:8px}
#atelier .ecf-res h5{margin:6px 0 0;font-size:14.5px}
#atelier .ecf-res ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
#atelier .ecf-res li{display:flex;gap:10px;align-items:flex-start;border-radius:8px;padding:7px 10px;line-height:1.45;font-size:14.5px;overflow-wrap:anywhere}
#atelier .ecf-res li .m{font:700 16px var(--f-mono);flex:none;width:16px;text-align:center}
#atelier .ecf-res li.ok{border:2px solid var(--fg)}
#atelier .ecf-res li.ko{border:2px dashed var(--fg);background:var(--sunk)}
#atelier .ecf-res li.nc{border:1px dotted var(--muted);color:var(--fg)}
#atelier .ecf-res li .fx{display:inline-block;margin-top:3px}
#atelier .ecf-sum{margin:0;font-weight:700;font-size:16px;border-radius:8px;padding:8px 12px}
#atelier .ecf-sum.ok{border:2px solid var(--fg)}
#atelier .ecf-sum.ko{border:2px dashed var(--fg)}
#atelier .vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
#atelier .ecf-res li.ok,#atelier .ecf-sum.ok{border-color:var(--ok);background:var(--okbg)}
#atelier .ecf-res li.ko,#atelier .ecf-sum.ko{border-color:var(--ko)}
`;
document.head.appendChild(css);
function formHTML(kind,f){const inp=(k,lab,ph)=>`<label><span>${lab}</span><input type="text" data-f="${k}" value="${esc(f[k]||'')}" placeholder="${esc(ph||'')}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
 if(kind==='p1')return P1D.v.map(v=>`<fieldset class="ecf-fs"><legend>VLAN ${v.id} · ${cap(v.nom)}</legend>${inp(`v${v.id}net`,'Réseau','172.18.x.x')}${inp(`v${v.id}mask`,'Masque','255.255.x.x ou /xx')}${inp(`v${v.id}gw`,'Passerelle (routeur)')}${inp(`v${v.id}pc1`,PCN[v.id]+'1')}${inp(`v${v.id}pc2`,PCN[v.id]+'2')}</fieldset>`).join('');
 return Object.keys(NEED).map(k=>`<fieldset class="ecf-fs"><legend>${ROWL[k]}${NEED[k]>2?` (${NEED[k]} postes)`:''}</legend>${inp(k+'net','Réseau','192.168.40.x')}${inp(k+'mask','Masque','255.255.255.x ou /xx')}${inp(k+'first','1re utilisable')}${inp(k+'last','Dernière utilisable')}${inp(k+'bc','Broadcast')}</fieldset>`).join('')+
  `<fieldset class="ecf-fs"><legend>Adresses attribuées</legend>${AT2.map(([k,l])=>inp(k,l)).join('')}</fieldset>`}
function quizHTML(key,qs,ans){return qs.map((q,i)=>`<fieldset class="ecf-quiz"><legend>${i+1}. ${esc(q.q)}</legend>${q.o.map((o,j)=>`<label><input type="radio" name="vq-${esc(key)}-${i}" data-q="${i}" value="${j}" ${+ans[i]===j&&ans[i]!=null?'checked':''}> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}
function resHTML(r){const all=r.groups.reduce((a,g)=>a.concat(g.items),[]),n=[0,1,2].map(s=>all.filter(x=>x.s===s).length);
 const lab=['Erreur','Juste','À compléter'],cls=['ko','ok','nc'],mk=['✗','✓','?'];
 return `<div class="ecf-res" role="status"><p class="ecf-sum ${r.ok?'ok':'ko'}">${r.ok?'✓ Tout est juste':'✗ Pas encore'} · ${n[1]} juste${n[1]>1?'s':''}${n[0]?` · ${n[0]} erreur${n[0]>1?'s':''}`:''}${n[2]?` · ${n[2]} à compléter`:''}</p>
 ${r.groups.map(g=>`${g.h?`<h5>${esc(g.h)}</h5>`:''}<ul>${g.items.map(x=>`<li class="${cls[x.s]}"><span class="m" aria-hidden="true">${mk[x.s]}</span><span><span class="vh">${lab[x.s]} : </span><b>${esc(x.t)}</b>${x.w?`<br>${esc(x.w)}`:''}${x.fix?`<br><span class="fx">À taper : <code>${esc(x.fix)}</code></span>`:''}</span></li>`).join('')}</ul>`).join('')}
 ${r.note?`<p class="ecf-msg">${r.note}</p>`:''}</div>`}
function html(sid,step,vi,ex){const sp=specOf(sid,step.id,vi);if(!sp)return'';const key=sid+':'+step.id,A=R.a[key]||{};const r=A.done&&!ex?run(sid,step,vi):null;
 if(r&&sp.form)r.note=r.plan?'Plan enregistré : les étapes suivantes sont vérifiées avec <strong>ton</strong> plan.':(R.p[sid]?'Ce plan a des erreurs : les étapes suivantes restent vérifiées avec ton dernier plan juste.':'Ce plan a des erreurs : en attendant, les étapes suivantes sont vérifiées avec le plan de l’exemple.');
 const usesPlan=!sp.form&&!sp.quiz||sp.boxes;
 const pnote=sid[0]==='s'&&usesPlan&&!sp.form&&step.id!=='cab'&&step.id!=='swbase'?`<p class="ecf-msg">${R.p[sid]?'Vérifié avec ton plan d’adressage (étape 1).':'Vérifié avec le plan de l’exemple corrigé : valide ton plan à l’étape 1 pour que j’utilise le tien.'}</p>`:'';
 return `<div class="ecf-vf"><p class="ecf-lab">Vérifier ma réponse</p><p class="ecf-msg" style="margin:0">${sp.intro||'Colle ce que tu as fait dans Packet Tracer : je te dis ce qui est juste, ce qui est faux, pourquoi, et quoi taper.'}</p>
 ${sp.form?formHTML(sp.form,A.f||{}):''}${sp.quiz?quizHTML(key,sp.quiz,A.q||{}):''}
 ${(sp.boxes||[]).map(b=>`<div class="ecf-vbox"><b class="l">${esc(b.lab)}${b.opt?' <em class="ecf-msg">(facultatif)</em>':''}</b><span class="h">${b.help}</span>${exHTML(b)}<textarea data-box="${b.id}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${esc(b.lab)}" placeholder="Colle ici…">${esc((A.b||{})[b.id]||'')}</textarea></div>`).join('')}
 ${pnote}<div class="ecf-hbtns"><button class="btn primary" data-a="vf">Vérifier ma réponse</button>${A.done||Object.keys(A.b||{}).length||Object.keys(A.f||{}).length?'<button class="btn" data-a="vfclr">Effacer</button>':''}</div>
 ${r?resHTML(r):''}${ex&&A.done?`<p class="ecf-sum" role="status">✓ Réponse enregistrée${A.n>1?` (${A.n} fois)`:''} · mode examen : le corrigé s’affiche quand tu termines l’examen.</p>`:''}</div>`}
function collect(card){const A={b:{},f:{},q:{}};card.querySelectorAll('.ecf-vf [data-box]').forEach(t=>A.b[t.dataset.box]=t.value);card.querySelectorAll('.ecf-vf [data-f]').forEach(t=>A.f[t.dataset.f]=t.value);card.querySelectorAll('.ecf-vf input[data-q]:checked').forEach(x=>A.q[x.dataset.q]=+x.value);return A}
const meta=o=>({n:o.n||0,okAt:o.okAt||0});
function keep(sid,id,card){const k=sid+':'+id,A=Object.assign(collect(card),meta(R.a[k]||{}));A.done=0;R.a[k]=A;save()}
function check(sid,step,vi,card,ex){const k=sid+':'+step.id,A=Object.assign(collect(card),meta(R.a[k]||{}));A.done=1;A.n++;R.a[k]=A;const r=run(sid,step,vi);if(r.ok&&!A.okAt)A.okAt=A.n;if(!ex)try{window.TSSRRes&&TSSRRes(!!r.ok,'lab:'+k)}catch(e){}if(r.plan&&r.ok)R.p[sid]=r.plan;save();if(!ex)toCarnet(sid,step,r);return r}
/* Erreurs vers le Carnet d'erreurs (errAdd du fragment) : une entrée par ✗, regroupée si elle revient. */
function toCarnet(sid,step,r){if(typeof window.TSSRErrAdd!=='function')return;const D=(window.ECF_DATA||[]).find(x=>x.id===sid);if(!D)return;const i=D.steps.findIndex(x=>x.id===step.id);
 r.groups.forEach(g=>g.items.filter(x=>x.s===0).forEach(x=>{try{window.TSSRErrAdd({k:'ecf',lab:sid+':'+step.id,cmd:(g.h&&!x.t.startsWith(g.h)&&!(g.h==='PC'&&/^PC /.test(x.t))?g.h+' · ':'')+x.t,tip:x.w||'',fix:x.fix||'',ln:D.court,lt:`Étape ${i+1} · ${step.titre}`})}catch(e){}}))}
/* Fin d'examen : chaque étape répondue est corrigée, ses erreurs vont au carnet. Renvoie {id: résultat}. */
function grade(sid,steps,pv){const out={};steps.forEach(st=>{const A=R.a[sid+':'+st.id];if(!specOf(sid,st.id,pv[st.id]||0)||!A||!A.done)return;const r=run(sid,st,pv[st.id]||0);out[st.id]=r;toCarnet(sid,st,r)});return out}
const stat=(sid,id)=>{const A=R.a[sid+':'+id]||{};return{n:A.n||0,okAt:A.okAt||0}};
function clear(sid,id){delete R.a[sid+':'+id];save()}
window.ECF_VERIF={has:(sid,id)=>!!specOf(sid,id),html,check,keep,clear,grade,stat,_parse:parse,_run:run,_R:()=>R,_set:(k,A)=>{R.a[k]=A;save()}};
})();
