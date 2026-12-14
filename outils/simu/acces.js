/* Simulateur réseau — étape 13 : accès à distance (Telnet, SSH) et port-security. Code original.
   Hors cours (sauf Telnet et la ligne vty, vus dans les fiches switch / routeur) : commandes et messages vérifiés sur la documentation Cisco
   (Security Command Reference « crypto key generate rsa », guides Port Security) et recoupés avec des sources reconnues.
   - IOS : ip domain-name, crypto key generate rsa [general-keys] [modulus N], crypto key zeroize rsa, ip ssh version / time-out /
     authentication-retries, username … [privilege N] secret|password, line vty : login local, transport input, access-class N in ;
     show ip ssh, show ssh ; switch : switchport port-security [maximum | mac-address [sticky] | violation], show port-security [interface | address].
   - PC : telnet A.B.C.D, ssh -l utilisateur A.B.C.D (ou ssh utilisateur@A.B.C.D) → vraie session : les commandes tapées partent vers l'appareil distant.
   - Écoute TCP : 23 (Telnet) et 22 (SSH) sur routeurs et switchs, selon transport input, access-class et les clés RSA. */
(function(G){
const S=G.SIMU;if(!S||!S.IOS||!S.IOS._||!S.TCP)return;
const {ip,ROLES,L3,BC}=S;const SW=ROLES.switch,RTR=ROLES.router;const IOS=S.IOS,{K,A,graft,srt,run,enter,changed,lineCfg,eachIf,TREESET,KIND,ensure,IFSEL}=IOS._;
const ACL=S.ACL;

/* ---------- configuration : stockage ---------- */
/* run.dom = nom de domaine ; run.users = {nom:{pw, sec, priv}} ; run.ssh = {key: bits, v, to, rt} ; vty : login 'local', tin (transport input), acl */
const ssh=R=>R.ssh||(R.ssh={key:0});
const dflt=R=>/^(Router|Switch)$/i.test(R.host);
const tin=V=>V.tin||'all';
const allows=(V,p)=>{const t=tin(V);return t==='all'||t.split(' ').includes(p)};
const sshOn=R=>!!(R.ssh&&R.ssh.key>=360);
const sshVer=R=>R.ssh&&R.ssh.v===2?'2.0':R.ssh&&R.ssh.v===1?'1.5':'1.99';

/* ---------- écoute TCP ---------- */
function listen(net,d,dp,P){if(dp!==23&&dp!==22)return false;const R=d.cfg.run,V=R.vty||{};
 if(V.acl&&ACL&&!ACL.ok(d,V.acl,{src:P.src,dst:P.dst,pr:'tcp',sp:P.tcp&&P.tcp.sp,dp}))return false;
 if(dp===23)return allows(V,'telnet');return allows(V,'ssh')&&sshOn(R)}
for(const r of [SW,RTR]){const o=r.listen;r.listen=function(net,d,dp,P){return listen(net,d,dp,P)||(o?o.call(this,net,d,dp,P):false)}}

/* ---------- session distante depuis un PC ---------- */
const owner=(n,a)=>{for(const d of Object.values(n.devs)){if(d.role===ROLES.host)continue;if(L3.mine(n,d,a))return d}return null};
function withCli(D,s,fn){const keep=D.cli;D.cli=s.cli;try{return fn()}finally{s.cli=D.cli;D.cli=keep}}
const REM={
 on:d=>!!d.rs,
 prompt(n,d){const s=d.rs;if(!s)return null;if(s.ask)return s.ask.p;const D=n.devs[s.id];if(!D)return'';return withCli(D,s,()=>IOS.prompt(D))},
 pw:d=>!!(d.rs&&d.rs.ask&&d.rs.ask.pw),
 close(n,d,out,msg){const s=d.rs;d.rs=null;if(out)out(msg||(s&&s.kind==='ssh'?`Connection to ${s.dst} closed.`:'\nConnection to host lost.'))},
 open(n,d,kind,args,out,end){const fin=()=>end&&end();let user=null,host=null;
  if(kind==='ssh'){for(let i=0;i<args.length;i++){if(args[i]==='-l'){user=args[++i];continue}if(/^-/.test(args[i]))continue;host=args[i]}
   if(host&&host.includes('@')){[user,host]=host.split('@')}
   if(!host){out('usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-l login_name] [-p port] destination [command]');fin();return}}
  else{host=args[0];if(!host){out('Usage: telnet [-a][-e escape char][-f log file][-l user][-t term][host [port]]');fin();return}}
  const dst=ip.n(host);if(dst==null){out(kind==='ssh'?`ssh: Could not resolve hostname ${host.toLowerCase()}: No such host is known.`:`Connecting To ${host}...Could not open connection to the host, on port 23: Connect failed`);fin();return}
  const port=kind==='ssh'?22:23;if(kind==='telnet')out(`Connecting To ${host}...`);
  S.TCP.connect(n,d,dst,port,r=>{
   if(!r||!r.ok){out(kind==='ssh'?`ssh: connect to host ${host} port 22: ${r&&r.rst?'Connection refused':'Connection timed out'}`:`Could not open connection to the host, on port 23: Connect failed`);fin();return}
   const D=owner(n,dst);if(!D){out(kind==='ssh'?`ssh: connect to host ${host} port 22: Connection refused`:'Could not open connection to the host, on port 23: Connect failed');fin();return}
   const s=d.rs={id:D.id,kind,dst:host,user:user||'user',cli:{mode:'off',h:[]},ask:null,o:out};
   s.ctx={net:n,d:D,vty:1,out:x=>s.o(String(x)),ask:(p,cb,o)=>{s.ask={p,cb,pw:o&&o.pw}},busy:b=>{s.busy=b;if(!b&&s.end){const e=s.end;s.end=null;e()}},changed:()=>{}};
   this.auth(n,d,D,s,out);fin()})},
 auth(n,d,D,s,out){const R=D.cfg.run,V=R.vty||{},ok=()=>{(d.remOk=d.remOk||{})[s.dst+'|'+s.kind]=n.t;withCli(D,s,()=>{ensure(D);enter(s.ctx,'user')});if(R.motd&&s.kind==='ssh')out(R.motd)};
  if(s.kind==='telnet'){out('');if(R.motd)out(R.motd);
   if(V.login==='local'){out('');out('User Access Verification');out('');let k=0;const q=()=>{s.ask={p:'Username: ',cb:u=>{s.ask={p:'Password: ',pw:1,cb:pw=>{const U=(R.users||{})[u];if(U&&U.pw===pw){ok();return}out('% Login invalid');out('');if(++k<3)q();else this.close(n,d,out)}}}}};q();return}
   if(V.login){if(!V.pw){out('');out('Password required, but none set');this.close(n,d,out);return}
    out('');out('User Access Verification');out('');let k=0;const q=()=>{s.ask={p:'Password: ',pw:1,cb:pw=>{if(pw===V.pw){ok();return}if(++k<3)q();else{out('% Bad passwords');this.close(n,d,out)}}}};q();return}
   ok();return}
  /* SSH : demande de confiance la 1re fois, puis mot de passe du compte local */
  const go=()=>{let k=0;const tries=R.ssh&&R.ssh.rt!=null?R.ssh.rt:3;const q=()=>{s.ask={p:'Password: ',pw:1,cb:pw=>{const U=(R.users||{})[s.user];if(V.login==='local'&&U&&U.pw===pw){ok();return}
    if(++k<Math.max(1,tries))q();else{this.close(n,d,out,`${s.user}@${s.dst}: Permission denied (password).`)}}}};q()};
  d.known=d.known||{};if(d.known[s.dst+'|'+D.id]){go();return}
  out(`The authenticity of host '${s.dst} (${s.dst})' can't be established.`);out(`RSA key fingerprint is SHA256:${fp(D)}.`);
  s.ask={p:'Are you sure you want to continue connecting (yes/no/[fingerprint])? ',cb:v=>{if(/^yes$/i.test(v.trim())){d.known[s.dst+'|'+D.id]=1;out(`Warning: Permanently added '${s.dst}' (RSA) to the list of known hosts.`);go()}else{this.close(n,d,out,'Host key verification failed.')}}}},
 /* une ligne tapée dans la session */
 line(n,d,line,out,end){const s=d.rs,D=n.devs[s.id];s.o=out;const fin=()=>end&&end();
  if(!D){this.close(n,d,out);fin();return}
  if(s.ask){const a=s.ask;s.ask=null;withCli(D,s,()=>a.cb(line));this.after(n,d,s,D,out);fin();return}
  s.busy=false;withCli(D,s,()=>{IOS.exec(s.ctx,line)});
  this.after(n,d,s,D,out);if(s.busy&&d.rs){s.end=fin;return}fin()},
 after(n,d,s,D,out){if(!d.rs)return;if(s.cli.mode==='off'&&!s.ask)this.close(n,d,out)}
};
const fp=D=>{let h=0;for(const ch of D.id+D.name)h=(h*31+ch.charCodeAt(0))>>>0;let x='';for(let i=0;i<43;i++){h=(h*1103515245+12345)>>>0;x+='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'[h>>>26]}return x};
S.REMOTE=REM;

/* ---------- port-security (switchs) ---------- */
/* config : run.ifs[p].ps = {on, max, viol:'shutdown'|'restrict'|'protect', sticky, macs:[{m, v, sk}]} ; mémoire : d.psd[p] (apprises), d.psv[p] (violations), d.psl[p] (dernière adresse) */
const psOf=(d,p,mk)=>{const R=d.cfg.run.ifs;if(!R[p]){if(!mk)return null;R[p]={}}const o=R[p];if(!o.ps){if(!mk)return null;o.ps={on:false,max:1,viol:'shutdown',sticky:false,macs:[]}}return o.ps};
function psCheck(net,d,inp,f,v){const c=psOf(d,inp);if(!c||!c.on||f.src===BC)return true;const m=f.src;d.psd=d.psd||{};const dyn=d.psd[inp]||(d.psd[inp]=[]);
 const all=c.macs.concat(dyn);if(all.some(x=>x.m===m))return true;
 if(all.length<(c.max||1)){if(c.sticky){c.macs.push({m,v,sk:1});if(c.sticky)net.log('mac',d.id,`${d.name} ${inp} : adresse ${m} retenue (sticky) par port-security`)}else dyn.push({m,v});return true}
 d.psv=d.psv||{};d.psv[inp]=(d.psv[inp]||0)+1;d.psl=d.psl||{};d.psl[inp]=m+':'+v;
 if(c.viol==='protect'){net.log('mac',d.id,`${d.name} ${inp} : trame de ${m} jetée (port-security protect)`);return false}
 if(c.viol==='restrict'){net.con(d.id,`%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ${m} on port ${S.portLong(inp)}.`);net.log('mac',d.id,`${d.name} ${inp} : trame de ${m} jetée (port-security restrict)`);return false}
 (d.errd=d.errd||{})[inp]='psecure-violation';
 net.con(d.id,`%PM-4-ERR_DISABLE: psecure-violation error detected on ${inp}, putting ${inp} in err-disable state`);
 net.con(d.id,`%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ${m} on port ${S.portLong(inp)}.`);
 net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${S.portLong(inp)}, changed state to down`);net.con(d.id,`%LINK-3-UPDOWN: Interface ${S.portLong(inp)}, changed state to down`);
 net.log('mac',d.id,`${d.name} coupe ${inp} : port-security a vu une adresse MAC de trop (${m})`);net.sch.at(1,()=>net.refresh());return false}
{const f0=SW.fwd;SW.fwd=function(net,d,inp,f,v){if(inp!=='CPU'&&!psCheck(net,d,inp,f,v))return;return f0.call(this,net,d,inp,f,v)};
 const l0=SW.linkChange;SW.linkChange=function(net,d,p,up){if(!up&&d.psd)delete d.psd[p];return l0?l0.call(this,net,d,p,up):undefined};
 const r0=SW.reload;SW.reload=function(net,d){d.psd={};d.psv={};d.psl={};return r0.call(this,net,d)}}
S.PSEC={check:psCheck,of:psOf};

/* ---------- running-config ---------- */
IOS.H.glob.push(R=>{const L=[];for(const[u,U]of Object.entries(R.users||{}))L.push(`username ${u}${U.priv!=null?' privilege '+U.priv:''} ${U.sec?'secret 5 $1$mERr$'+hash(U.pw):'password '+(R.spe?'7 '+t7(U.pw):U.pw)}`);if(L.length)L.push('!');
 const X=[];if(R.ssh&&R.ssh.v)X.push('ip ssh version '+R.ssh.v);if(R.ssh&&R.ssh.to)X.push('ip ssh time-out '+R.ssh.to);if(R.ssh&&R.ssh.rt!=null)X.push('ip ssh authentication-retries '+R.ssh.rt);if(R.dom)X.push('ip domain-name '+R.dom);if(X.length)X.push('!');return L.concat(X)});
IOS.H.line0.push(o=>o.acl?[' access-class '+o.acl+' in']:[]);
IOS.H.line.push(o=>o.tin&&o.tin!=='all'?[' transport input '+o.tin]:[]);
IOS.H.swif.push(c=>{const P=c.ps;if(!P)return[];const L=[];if(P.on)L.push(' switchport port-security');if((P.max||1)!==1)L.push(' switchport port-security maximum '+P.max);if(P.viol&&P.viol!=='shutdown')L.push(' switchport port-security violation '+P.viol);
 if(P.sticky)L.push(' switchport port-security mac-address sticky');P.macs.forEach(x=>L.push(' switchport port-security mac-address '+(x.sk?'sticky ':'')+x.m));return L});
const hash=s=>{let h=5381;for(const ch of String(s))h=((h*33)^ch.charCodeAt(0))>>>0;return h.toString(36).padStart(7,'0').slice(0,7)+'/'+(h%97).toString(36)};
const t7=s=>{const k='dsfd;kfoA,.iyewrkldJKD';let o='08';for(let i=0;i<s.length;i++)o+=((s.charCodeAt(i)^k.charCodeAt((8+i)%k.length))&255).toString(16).toUpperCase().padStart(2,'0');return o};

/* ---------- commandes IOS ---------- */
const askYN=(c,p,fn)=>{const q=()=>c.ask(p,v=>{if(/^y(es?)?$/i.test(v.trim()))fn(true);else if(/^no?$/i.test(v.trim()))fn(false);else{c.out("% Please answer 'yes' or 'no'.");q()}});q()};
function genKey(c,bits){const R=run(c);if(dflt(R)){c.out(`% Please define a hostname other than ${R.host}.`);c.err='Il faut d’abord donner un nom à l’appareil (<code>hostname R1</code>) : il sert à nommer la clé.';return}
 if(!R.dom){c.out('% Please define a domain-name first.');c.err='Il faut d’abord un nom de domaine : <code>ip domain-name tssr.lan</code>. Il sert, avec le hostname, à nommer la clé RSA.';return}
 const name=`${R.host}.${R.dom}`;
 const make=b=>{if(!(b>=360&&b<=4096)){c.out('% Key modulus size must be between 360 and 4096 bits');return}const had=sshOn(R);ssh(R).key=b;
  c.out(`% Generating ${b} bit RSA keys, keys will be non-exportable...`);c.out('[OK] (elapsed time was 1 seconds)');c.out('');if(!had)c.out(`%SSH-5-ENABLED: SSH ${sshVer(R)} has been enabled`);
  if(b<768&&R.ssh.v===2)c.out('% SSH version 2 requires a key of at least 768 bits.');changed(c)};
 const ask=()=>{c.out(`The name for the keys will be: ${name}`);if(bits){make(bits);return}c.out('Choose the size of the key modulus in the range of 360 to 4096 for your');c.out('  General Purpose Keys. Choosing a key modulus greater than 512 may take');c.out('  a few minutes.');c.out('');
  c.ask('How many bits in the modulus [512]: ',v=>{v=v.trim();make(v===''?512:+v)})};
 if(sshOn(R)){c.out(`% You already have RSA keys defined named ${name}.`);askYN(c,'% Do you really want to replace them? [yes/no]: ',y=>{if(y)ask()});return}ask()}
const MOD=g=>[K('modulus','Provide number of modulus bits on the command line','Taille de la clé en bits (1024 ou plus conseillé ; 768 minimum pour SSH version 2).',{ch:[A('num','size of the key modulus [360-4096]','Ex. 1024.',{r:[360,4096],run:(c,a)=>genKey(c,+a[a.length-1])})]})];
const CRYPTO=K('crypto','Encryption module','Chiffrement : génère les clés RSA nécessaires à SSH.',{ch:[K('key','Long term key operations','Clés.',{ch:[
 K('generate','Generate new keys','Crée une paire de clés.',{ch:[K('rsa','Generate RSA keys','Clé RSA : sans elle, pas de serveur SSH.',{run:c=>genKey(c),ch:[...MOD(),K('general-keys','Generate a general purpose RSA key pair for signing and encryption','Clé à usage général (celle par défaut).',{run:c=>genKey(c),ch:MOD()})]})]}),
 K('zeroize','Remove keys','Efface les clés.',{ch:[K('rsa','Remove RSA keys','Efface les clés RSA : SSH s’arrête.',{run:c=>{const R=run(c);if(!sshOn(R)){c.out('% No Signature RSA Keys found in configuration.');return}c.out('% All RSA keys will be removed.');c.out('% All router certs issued using these keys will also be removed.');
  askYN(c,'Do you really want to remove these keys? [yes/no]: ',y=>{if(y){R.ssh.key=0;c.out(`%SSH-5-DISABLED: SSH ${sshVer(R)} has been disabled`);changed(c)}})}})]})]})]});
const IPSSH=K('ssh','Configure ssh options','Réglages du serveur SSH.',{ch:[
 K('version','Specify protocol version supported','Version de SSH acceptée (2 = la sûre).',{ch:[A('num','Protocol version','1 ou 2.',{r:[1,2],run:(c,a)=>{const R=run(c),v=+a[a.length-1];if(!sshOn(R))c.out('Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).');else if(v===2&&R.ssh.key<768){c.out('Please create RSA keys (of atleast 768 bits size) to enable SSH v2.');return}ssh(R).v=v;changed(c)}})]}),
 K('time-out','Specify SSH time-out interval','Temps laissé pour se connecter (secondes).',{ch:[A('num','SSH time-out interval (secs)','1 à 120.',{r:[1,120],run:(c,a)=>{ssh(run(c)).to=+a[a.length-1]}})]}),
 K('authentication-retries','Specify number of authentication retries','Nombre d’essais de mot de passe.',{ch:[A('num','Number of authentication retries','0 à 5.',{r:[0,5],run:(c,a)=>{ssh(run(c)).rt=+a[a.length-1]}})]})]});
const NOIPSSH=K('ssh','Configure ssh options','Réglages SSH.',{ch:[K('version','Specify protocol version supported','Revient aux versions 1 et 2 (1.99).',{run:c=>{const R=run(c);if(R.ssh)delete R.ssh.v}}),K('time-out','Specify SSH time-out interval','Délai par défaut (120 s).',{run:c=>{const R=run(c);if(R.ssh)delete R.ssh.to}}),K('authentication-retries','Specify number of authentication retries','Essais par défaut (3).',{run:c=>{const R=run(c);if(R.ssh)delete R.ssh.rt}})]});
const DOMAIN=K('domain-name','Define the default domain name','Nom de domaine de l’appareil (ex. tssr.lan) : obligatoire pour créer la clé RSA de SSH.',{ch:[A('word','Default domain name','Le nom.',{run:(c,a)=>{run(c).dom=a[a.length-1];changed(c)}})]});
const DOMAIN2=K('domain','IP DNS Resolver','Nom de domaine.',{ch:[K('name','Define the default domain name','Nom de domaine (même chose que ip domain-name).',{ch:[A('word','Default domain name','Le nom.',{run:(c,a)=>{run(c).dom=a[a.length-1];changed(c)}})]})]});
const NODOMAIN=K('domain-name','Define the default domain name','Retire le nom de domaine.',{run:c=>{delete run(c).dom;changed(c)},ch:[A('word','Default domain name','Le nom.',{run:c=>{delete run(c).dom;changed(c)}})]});
const USERPW=(pre)=>[K('secret','Specify the secret for the user','Mot de passe chiffré (recommandé).',{ch:[A('line','The UNENCRYPTED (cleartext) user secret','Le mot de passe.',{run:(c,a)=>setUser(c,a,pre,true)})]}),
 K('password','Specify the password for the user','Mot de passe en clair (moins sûr).',{ch:[A('line','The UNENCRYPTED (cleartext) user password','Le mot de passe.',{run:(c,a)=>setUser(c,a,pre,false)})]})];
function setUser(c,a,pre,sec){const R=run(c),u=a[1],pv=pre?+a[3]:null,pw=a[a.length-1];R.users=R.users||{};R.users[u]={pw,sec};if(pv!=null)R.users[u].priv=pv;changed(c)}
const USERNAME=K('username','Establish User Name Authentication','Crée un compte local (nom + mot de passe) : utilisé par « login local » (Telnet / SSH).',{ch:[A('word','User name','Nom du compte.',{ch:[...USERPW(false),
 K('privilege','Set user privilege level','Niveau de droits (15 = arrive directement en mode privilégié #).',{ch:[A('num','User privilege level','0 à 15.',{r:[0,15],ch:USERPW(true)})]})]})]});
const NOUSER=K('username','Establish User Name Authentication','Supprime un compte local.',{ch:[A('word','User name','Nom.',{run:(c,a)=>{const R=run(c);if(R.users)delete R.users[a[2]];changed(c)}})]});
/* ligne vty */
const TIN=['all','none','ssh','telnet'];
const tinGo=(c,a)=>{const w=a.slice(2).map(x=>String(x).toLowerCase());let v=w.includes('all')?'all':w.includes('none')?'none':[...new Set(w)].sort((x,y)=>x==='telnet'?-1:1).join(' ');lineCfg(c).tin=v==='telnet ssh'||v==='ssh telnet'?'telnet ssh':v;changed(c)};
const tinNode=(k,fr,rest)=>K(k,{all:'All protocols',none:'No protocols',ssh:'TCP/IP SSH protocol',telnet:'TCP/IP Telnet protocol'}[k],fr,{run:tinGo,ch:rest});
const TRANSPORT=K('transport','Define transport protocols for line','Protocoles acceptés pour se connecter à distance.',{ch:[K('input','Define which protocols to use when connecting to the terminal server','Ce qui est accepté en entrée.',{ch:[
 tinNode('all','Telnet et SSH.'),tinNode('none','Aucun accès à distance.'),tinNode('ssh','SSH seulement (chiffré : le bon choix).',[tinNode('telnet','Et Telnet.')]),tinNode('telnet','Telnet seulement (en clair).',[tinNode('ssh','Et SSH.')])]})]});
const LOGINL=K('local','Local password checking','Vérifie avec les comptes « username » de l’appareil (obligatoire pour SSH).',{run:c=>{lineCfg(c).login='local';changed(c)}});
const ACLASS=K('access-class','Filter connections based on an IP access list','Applique une ACL standard aux connexions à distance (qui a le droit de se connecter).',{ch:[A('num','IP access list','Numéro de l’ACL.',{r:[1,2699],ch:[K('in','Filter incoming connections','Connexions entrantes.',{run:(c,a)=>{lineCfg(c).acl=String(a[1]);changed(c)}}),K('out','Filter outgoing connections','Connexions sortantes (depuis l’appareil).',{run:()=>{}})]})]});
const NOLINE=[K('transport','Define transport protocols for line','Revient au défaut (tout accepté).',{ch:[K('input','Define which protocols to use when connecting to the terminal server','Entrée.',{run:c=>{delete lineCfg(c).tin;changed(c)}})]}),
 K('access-class','Filter connections based on an IP access list','Retire le filtre.',{run:c=>{delete lineCfg(c).acl},ch:[A('num','IP access list','Numéro.',{r:[1,2699],run:c=>{delete lineCfg(c).acl},ch:[K('in','Filter incoming connections','Entrée.',{run:c=>{delete lineCfg(c).acl}})]})]})];
/* port-security */
const psDo=(c,fn)=>{let bad=false;eachIf(c,p=>{const md=SW.ifc(c.d,p).mode;if(md!=='access'&&md!=='trunk'){if(!bad)c.out(`Command rejected: ${S.portLong(p)} is a dynamic port.`);bad=true;c.err='Port-security ne marche que sur un port fixé : tape d’abord <code>switchport mode access</code>.';return}fn(psOf(c.d,p,true),p)});if(!bad)changed(c)};
const PSEC=K('port-security','Security related command','Port-security : limite les adresses MAC autorisées sur le port.',{run:c=>psDo(c,P=>{P.on=true}),ch:[
 K('maximum','Max secure addresses','Nombre maximum d’adresses MAC sur le port.',{ch:[A('num','Maximum addresses','1 à 132.',{r:[1,132],run:(c,a)=>psDo(c,P=>{P.max=+a[a.length-1]})})]}),
 K('mac-address','Secure mac address','Adresse MAC autorisée, ou apprentissage « sticky ».',{ch:[K('sticky','Configure dynamic secure addresses as sticky','Retient les adresses apprises dans la configuration.',{run:c=>psDo(c,P=>{P.sticky=true}),ch:[A('word','48 bit mac address','Adresse MAC (H.H.H).',{run:(c,a)=>psMac(c,a[a.length-1],1)})]}),
  A('word','48 bit mac address','Adresse MAC autorisée (H.H.H, ex. 0001.6377.1234).',{run:(c,a)=>psMac(c,a[a.length-1],0)})]}),
 K('violation','Security violation mode','Que faire quand une adresse en trop arrive.',{ch:[K('protect','Security violation protect mode','Jette les trames en trop, sans rien signaler.',{run:c=>psDo(c,P=>{P.viol='protect'})}),K('restrict','Security violation restrict mode','Jette, compte et signale (message).',{run:c=>psDo(c,P=>{P.viol='restrict'})}),K('shutdown','Security violation shutdown mode','Coupe le port (err-disabled) : défaut.',{run:c=>psDo(c,P=>{P.viol='shutdown'})})]})]});
function psMac(c,m,sk){if(!/^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(m)){c.out("% Invalid input detected at '^' marker.");c.err='Adresse MAC au format Cisco : trois groupes de 4 chiffres hexadécimaux séparés par des points (ex. 0001.6377.1234).';return}
 psDo(c,(P,p)=>{m=m.toLowerCase();if(!P.macs.some(x=>x.m===m))P.macs.push({m,v:SW.ifc(c.d,p).av,sk:sk?1:0})})}
const NOPSEC=K('port-security','Security related command','Désactive ou annule un réglage de port-security.',{run:c=>psDo(c,P=>{P.on=false}),ch:[
 K('maximum','Max secure addresses','Revient à 1.',{run:c=>psDo(c,P=>{P.max=1}),ch:[A('num','Maximum addresses','Valeur.',{r:[1,132],run:c=>psDo(c,P=>{P.max=1})})]}),
 K('mac-address','Secure mac address','Retire une adresse ou le mode sticky.',{ch:[K('sticky','Configure dynamic secure addresses as sticky','Arrête sticky (les adresses retenues deviennent dynamiques).',{run:c=>psDo(c,P=>{P.sticky=false;P.macs=P.macs.filter(x=>!x.sk)}),ch:[A('word','48 bit mac address','Adresse.',{run:(c,a)=>psDo(c,P=>{P.macs=P.macs.filter(x=>x.m!==String(a[a.length-1]).toLowerCase())})})]}),
  A('word','48 bit mac address','Adresse.',{run:(c,a)=>psDo(c,P=>{P.macs=P.macs.filter(x=>x.m!==String(a[a.length-1]).toLowerCase())})})]}),
 K('violation','Security violation mode','Revient à shutdown.',{run:c=>psDo(c,P=>{P.viol='shutdown'})})]});
/* show */
const portSt=(n,d,p,P)=>!P.on?'Secure-down':d.errd&&d.errd[p]?'Secure-shutdown':n.portUp(d.id,p)?'Secure-up':'Secure-down';
const pad=(s,n)=>String(s).padEnd(n),lp=(s,n)=>String(s).padStart(n);
const VNAME={shutdown:'Shutdown',restrict:'Restrict',protect:'Protect'};
function showPS(c,what,p){const d=c.d,n=c.net,R=d.cfg.run;
 const L=Object.keys(d.ports).map(x=>[x,psOf(d,x)]).filter(([,P])=>P&&P.on);const cnt=(x,P)=>P.macs.length+((d.psd||{})[x]||[]).length;
 if(what==='if'){const P=psOf(d,p)||{on:false,max:1,viol:'shutdown',macs:[]};const dyn=((d.psd||{})[p]||[]);
  ['Port Security              : '+(P.on?'Enabled':'Disabled'),'Port Status                : '+portSt(n,d,p,P),'Violation Mode             : '+VNAME[P.viol||'shutdown'],'Aging Time                 : 0 mins','Aging Type                 : Absolute','SecureStatic Address Aging : Disabled',
   'Maximum MAC Addresses      : '+(P.max||1),'Total MAC Addresses        : '+(P.macs.length+dyn.length),'Configured MAC Addresses   : '+P.macs.filter(x=>!x.sk).length,'Sticky MAC Addresses       : '+P.macs.filter(x=>x.sk).length,
   'Last Source Address:Vlan   : '+((d.psl||{})[p]||(P.macs.concat(dyn).slice(-1).map(x=>x.m+':'+x.v)[0])||'0000.0000.0000:0'),'Security Violation Count   : '+((d.psv||{})[p]||0)].forEach(x=>c.out(x));return}
 const tot=L.reduce((a,[x,P])=>a+Math.max(0,cnt(x,P)-1),0),foot=['Total Addresses in System (excluding one mac per port)     : '+tot,'Max Addresses limit in System (excluding one mac per port) : 8192'];
 if(what==='addr'){c.out('               Secure Mac Address Table');c.out('-----------------------------------------------------------------------------');c.out('Vlan    Mac Address       Type                          Ports   Remaining Age');c.out('                                                                   (mins)');c.out('----    -----------       ----                          -----   -------------');
  for(const[x,P]of L){for(const m of P.macs)c.out(lp(m.v,4)+'    '+pad(m.m,18)+pad(m.sk?'SecureSticky':'SecureConfigured',30)+pad(x,8)+'    -');for(const m of(d.psd||{})[x]||[])c.out(lp(m.v,4)+'    '+pad(m.m,18)+pad('SecureDynamic',30)+pad(x,8)+'    -')}
  c.out('-----------------------------------------------------------------------------');foot.forEach(x=>c.out(x));return}
 c.out('Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action');c.out('                (Count)       (Count)          (Count)');c.out('---------------------------------------------------------------------------');
 for(const[x,P]of L)c.out(lp(x,11)+lp(P.max||1,15)+lp(cnt(x,P),13)+lp((d.psv||{})[x]||0,19)+'         '+VNAME[P.viol||'shutdown']);
 c.out('---------------------------------------------------------------------------');foot.forEach(x=>c.out(x))}
const SHOWPS=K('port-security','Show secure port information','Ports protégés par port-security : maximum, adresses, violations, action.',{run:c=>showPS(c),ch:[K('address','Show secure address','Les adresses MAC autorisées et leur type (sticky, dynamique, configurée).',{run:c=>showPS(c,'addr')}),
 K('interface','Show secure interface','Le détail d’un port (état Secure-up / Secure-shutdown, dernière adresse, nombre de violations).',{ch:IFSEL((c,a)=>showPS(c,'if',a[a.length-1])).filter(n=>/Fast|Gigabit/.test(n.k))})]});
const SHOWSSH=[K('ssh','Status of SSH server connections','Sessions SSH ouvertes sur l’appareil.',{run:c=>{c.out(sshOn(run(c))?'%No SSHv2 server connections running.':'%No SSHv2 server connections running.')}})];
const SHOWIPSSH=K('ssh','Information on SSH','État du serveur SSH (activé ? quelle version ?).',{run:c=>{const R=run(c);if(!sshOn(R)){c.out('SSH Disabled - version 1.99');c.out('%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).');return}
 c.out(`SSH Enabled - version ${sshVer(R)}`);c.out(`Authentication timeout: ${(R.ssh&&R.ssh.to)||120} secs; Authentication retries: ${R.ssh&&R.ssh.rt!=null?R.ssh.rt:3}`)}});
/* greffes sur les arbres */
for(const k of ['sw','mls','r']){const T=TREESET[k];
 T.config=srt(graft(graft(graft(graft(T.config.concat([CRYPTO,USERNAME]),['ip'],[IPSSH,DOMAIN,DOMAIN2]),['no'],[NOUSER]),['no','ip'],[NOIPSSH,NODOMAIN]),[],[]));
 T.line=srt(graft(graft(T.line.concat([TRANSPORT,ACLASS]),['login'],[LOGINL]),['no'],NOLINE));
 for(const m of ['priv','user'])T[m]=srt(graft(graft(T[m],['show'],m==='priv'&&k!=='r'?[...SHOWSSH,SHOWPS]:SHOWSSH),['show','ip'],[SHOWIPSSH]));
 if(k!=='r')for(const m of ['if','range'])T[m]=srt(graft(graft(T[m],['switchport'],[PSEC]),['no','switchport'],[NOPSEC]))}
})(typeof window!=='undefined'?window:globalThis);
