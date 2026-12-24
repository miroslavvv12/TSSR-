/* 🗄 Serveurs Windows simulés (demande de Dimitri du 15/12/2026 : « un entraînement pour mettre en place des serveurs » ; choix : DHCP, DNS et AD).
   Extension de winsim.js (window.WINSIM_EXT) : Gestionnaire de serveur (nom, IPv4, ajout de rôles, promotion AD DS), console DHCP (étendue,
   exclusions, réservations, baux, options 003 / 006 / 015, activation, autorisation dans AD), Gestionnaire DNS (zones directes et inversées,
   A, CNAME, MX, PTR, redirecteurs), Utilisateurs et ordinateurs Active Directory (UO, utilisateurs, groupes, membres), et le poste CLI-W11
   (Invite de commandes en anglais : ipconfig [/all|/release|/renew|/flushdns], nslookup, ping, hostname ; Propriétés système : jonction au domaine).
   DHCP et DNS : cours DHCP et DNS. Active Directory : hors cours (Microsoft Learn), signalé dans les missions.
   Simplifications : un seul réseau 192.168.10.0/24, pas d'Internet (noms externes non résolus), redémarrages instantanés. */
(function(){
const X=window.WINSIM_EXT;if(!X)return;
const {VIEWS,MISS,EXT_ACTS,openW,close,msg,btn,chk,esc,low,clone,R,val}=X;
const Wany=()=>X.W();
const Wf=()=>X.W();

/* ---------- adresses IP ---------- */
const n=ip=>{const p=String(ip||'').trim().split('.');if(p.length!==4||p.some(x=>!/^\d{1,3}$/.test(x)||+x>255))return null;return p.reduce((a,x)=>a*256+ +x,0)};
const s=x=>[Math.floor(x/16777216)%256,Math.floor(x/65536)%256,Math.floor(x/256)%256,x%256].join('.');
const mlen=m=>{const x=n(m);if(x==null)return -1;const b=x.toString(2).padStart(32,'0');return /^1*0*$/.test(b)?b.indexOf('0')<0?32:b.indexOf('0'):-1};
const lmask=l=>s(l?(2**32-2**(32-l)):0);
const net=(ip,m)=>{const l=mlen(m),x=n(ip);return x==null||l<0?null:Math.floor(x/2**(32-l))*2**(32-l)};
const LAN='192.168.10.0',HOSTS={'192.168.10.20':'SRV-LNX','192.168.10.254':'routeur'};
const macN=m=>String(m||'').toUpperCase().replace(/[^0-9A-F]/g,'');

/* ---------- état ---------- */
function srv0(){return{name:'WIN-K7Q2P9M',ipm:'dhcp',ip:'',mask:'',gw:'',dns:['',''],roles:{},dhcp:{auth:0,sc:[]},dnsd:{z:[],fwd:[]},ad:null}}
function cli0(){return{name:'CLI-W11',mac:'08-00-27-4A-1C-3E',ip:'',mask:'',gw:'',dns:[],sfx:'',dom:'',srvd:'',out:[],fr:'',ok:{}}}
const W0=()=>({srv:srv0(),cli:cli0(),users:{},groups:{},fs:{},disks:[]});
const sIP=S=>S.ipm==='static'&&n(S.ip)!=null?S.ip:'169.254.41.7';
function solS1(W){Object.assign(W.srv,{name:'SRV-DC1',ipm:'static',ip:'192.168.10.10',mask:'255.255.255.0',gw:'192.168.10.254',dns:['127.0.0.1','']});return W}
function solS2(W){W.srv.roles.dhcp=1;W.srv.dhcp.sc=[{n:'LAN',s:'192.168.10.50',e:'192.168.10.200',mask:'255.255.255.0',ex:[['192.168.10.50','192.168.10.59']],res:[],lease:8,opt:{3:'192.168.10.254',6:['192.168.10.10'],15:'tssr.lan'},on:1,bx:[]}];return W}
function solS4(W){const d=W.srv.dnsd;W.srv.roles.dns=1;d.z=[{n:'tssr.lan',rev:0,r:[{n:'srv-dc1',t:'A',v:'192.168.10.10'},{n:'srv-lnx',t:'A',v:'192.168.10.20'},{n:'intranet',t:'CNAME',v:'srv-lnx.tssr.lan'}]},{n:'10.168.192.in-addr.arpa',rev:1,r:[{n:'10',t:'PTR',v:'srv-dc1.tssr.lan'},{n:'20',t:'PTR',v:'srv-lnx.tssr.lan'}]}];return W}
function lease(W){const r=dhcpFor(W);if(r.ok)applyLease(W,r);return W}

/* ---------- DHCP : ce que le serveur répond (cours : DORA, étendue, exclusions, réservation, bail, options) ---------- */
function dhcpFor(W){const S=W.srv,c=W.cli;
 if(!S.roles.dhcp)return{ok:0,why:'Le rôle Serveur DHCP n’est pas installé sur le serveur.'};
 if(S.ipm!=='static')return{ok:0,why:'Le serveur n’a pas d’adresse IP fixe : le service DHCP ne peut pas servir ce réseau.'};
 if(S.ad&&!S.dhcp.auth)return{ok:0,why:'Le serveur est dans un domaine mais n’est pas autorisé dans Active Directory : le service DHCP ne répond pas (hors cours).'};
 const sc=S.dhcp.sc.find(x=>x.on&&net(x.s,x.mask)===net(S.ip,S.mask));
 if(!sc)return{ok:0,why:S.dhcp.sc.some(x=>!x.on)?'L’étendue existe mais elle n’est pas activée.':'Aucune étendue pour le réseau du serveur (192.168.10.0/24).'};
 const m=macN(c.mac),rs=sc.res.find(x=>macN(x.mac)===m);let ip=rs&&rs.ip;
 if(!ip){const old=sc.bx.find(x=>macN(x.mac)===m);if(old)ip=old.ip}
 if(!ip){const busy=new Set([...sc.res.map(x=>x.ip),...sc.bx.map(x=>x.ip),sIP(S),S.gw,...Object.keys(HOSTS)]);
  for(let x=n(sc.s);x<=n(sc.e);x++){const a=s(x);if(busy.has(a)||sc.ex.some(([b,e])=>x>=n(b)&&x<=n(e)))continue;ip=a;break}}
 if(!ip)return{ok:0,why:'Plus aucune adresse libre dans l’étendue (exclusions et réservations comprises).'};
 return{ok:1,sc,ip,rs}}
function applyLease(W,r){const c=W.cli,sc=r.sc;sc.bx=sc.bx.filter(x=>macN(x.mac)!==macN(c.mac));sc.bx.push({ip:r.ip,mac:c.mac,n:c.name+(c.dom?'.'+c.dom:''),res:!!r.rs});
 Object.assign(c,{ip:r.ip,mask:sc.mask,gw:sc.opt[3]||'',dns:(sc.opt[6]||[]).slice(),sfx:sc.opt[15]||'',srvd:sIP(W.srv)})}

/* ---------- DNS (cours : zones, A, CNAME, MX, PTR, résolution inverse, faire autorité) ---------- */
const fq=x=>low(x).replace(/\.$/,'');
function zoneOf(S,name){let best=null;for(const z of S.dnsd.z){const zn=low(z.n);if(name===zn||name.endsWith('.'+zn))if(!best||zn.length>best.n.length)best=z}return best}
function lookup(W,server,q,depth=0){const S=W.srv;
 if(!server)return{err:'noserver'};if(server!==sIP(S)&&server!=='127.0.0.1')return{err:'timeout'};if(!S.roles.dns)return{err:'timeout'};
 let name=fq(q),rev=false;if(n(name)!=null){rev=true;name=name.split('.').reverse().join('.')+'.in-addr.arpa'}
 const z=zoneOf(S,name);if(!z)return{err:'ext',name};
 const lab=name===low(z.n)?'':name.slice(0,-(z.n.length+1));
 const rr=z.r.filter(x=>low(x.n)===lab);
 if(rev){const p=rr.find(x=>x.t==='PTR');return p?{rev:1,name:fq(p.v),q:fq(q)}:{err:'nx',name:q}}
 const a=rr.filter(x=>x.t==='A');if(a.length)return{name,ips:a.map(x=>x.v)};
 const c=rr.find(x=>x.t==='CNAME');if(c&&depth<5){const t=lookup(W,server,c.v,depth+1);if(t.err)return t;return{...t,alias:[name,...(t.alias||[])]}}
 return{err:'nx',name}}
function srvName(W,server){const r=lookup(W,server,server==='127.0.0.1'?sIP(W.srv):server);return r.rev?r.name:'UnKnown'}

/* ---------- invite de commandes du poste (en anglais, comme le reste des simulateurs) ---------- */
const sfxName=(W,q)=>{const c=W.cli,x=fq(q);if(n(x)!=null||x.includes('.'))return x;const suf=c.dom||c.sfx;return suf?x+'.'+suf:x};
function ipcShort(c){return['','Windows IP Configuration','','Ethernet adapter Ethernet:','',`   Connection-specific DNS Suffix  . : ${c.sfx||''}`,
 c.ip.startsWith('169.254')?`   Autoconfiguration IPv4 Address. . : ${c.ip}`:`   IPv4 Address. . . . . . . . . . . : ${c.ip||'0.0.0.0'}`,`   Subnet Mask . . . . . . . . . . . : ${c.ip?c.mask||'255.255.0.0':'0.0.0.0'}`,`   Default Gateway . . . . . . . . . : ${c.gw||''}`]}
function run(W,line){const c=W.cli,o=[`C:\\Users\\eleve>${line}`];let fr='';const t=line.trim(),[cmd,...a]=t.split(/\s+/),arg=a.join(' '),lc=low(cmd);
 if(!t){}
 else if(lc==='cls'){c.out=[];return}
 else if(lc==='hostname')o.push(c.name);
 else if(lc==='ipconfig'){const sw=low(a[0]||'');
  if(!sw){o.push(...ipcShort(c));fr='ipconfig : adresse, masque et passerelle de la carte réseau.'}
  else if(sw==='/all'){o.push('','Windows IP Configuration','',`   Host Name . . . . . . . . . . . . : ${c.name}`,`   Primary Dns Suffix  . . . . . . . : ${c.dom||''}`,'','Ethernet adapter Ethernet:','',`   Connection-specific DNS Suffix  . : ${c.sfx||''}`,`   Physical Address. . . . . . . . . : ${c.mac}`,'   DHCP Enabled. . . . . . . . . . . : Yes',
   c.ip.startsWith('169.254')?`   Autoconfiguration IPv4 Address. . : ${c.ip}(Preferred)`:`   IPv4 Address. . . . . . . . . . . : ${c.ip||'0.0.0.0'}(Preferred)`,`   Subnet Mask . . . . . . . . . . . : ${c.mask||(c.ip?'255.255.0.0':'0.0.0.0')}`,`   Default Gateway . . . . . . . . . : ${c.gw||''}`,...(c.ip&&!c.ip.startsWith('169.254')?[`   DHCP Server . . . . . . . . . . . : ${c.srvd}`]:[]),`   DNS Servers . . . . . . . . . . . : ${(c.dns||[]).join('\n                                       ')}`);
   fr='/all : tout le détail. Regarde « DHCP Server » (qui t’a donné l’adresse) et « DNS Servers » (à qui tu demandes les noms).'}
  else if(sw==='/release'){const sc=W.srv.dhcp.sc.find(x=>x.bx.some(b=>macN(b.mac)===macN(c.mac)));if(sc)sc.bx=sc.bx.filter(b=>macN(b.mac)!==macN(c.mac));Object.assign(c,{ip:'',mask:'',gw:'',dns:[],sfx:'',srvd:''});o.push(...ipcShort(c));fr='/release : le poste rend son bail au serveur DHCP. Il n’a plus d’adresse.'}
  else if(sw==='/renew'){const r=dhcpFor(W);if(r.ok){applyLease(W,r);o.push(...ipcShort(c));c.ok.renew=1;fr=`Échange DHCP réussi (Discover, Offer, Request, Ack) : le serveur ${sIP(W.srv)} a donné ${r.ip}${r.rs?' (réservation)':''}, avec la passerelle et le DNS de ses options.`}
   else{Object.assign(c,{ip:'169.254.88.14',mask:'255.255.0.0',gw:'',dns:[],sfx:'',srvd:''});o.push('','Windows IP Configuration','','An error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.');fr=`Aucun serveur DHCP n’a répondu : le poste prend une adresse APIPA en 169.254. Cause côté serveur : ${r.why}`}}
  else if(sw==='/flushdns'){o.push('','Windows IP Configuration','','Successfully flushed the DNS Resolver Cache.');fr='Le cache DNS du poste est vidé.'}
  else o.push('','Error: unrecognized or incomplete command line.')}
 else if(lc==='nslookup'){if(!arg){o.push('(tape : nslookup nom ou nslookup adresse)')}else{const sv=(c.dns||[])[0],q=sfxName(W,arg);
  if(!sv){o.push('*** Default servers are not available','Server:  UnKnown','Address:  127.0.0.1','',`*** UnKnown can't find ${arg}: No response from server`);fr='Le poste n’a aucun serveur DNS configuré (option 006 du DHCP, ou carte réseau).'}
  else{const r=lookup(W,sv,q);if(r.err==='timeout'){o.push('DNS request timed out.','    timeout was 2 seconds.','Server:  UnKnown',`Address:  ${sv}`,'','DNS request timed out.','    timeout was 2 seconds.','*** Request to UnKnown timed-out');fr=`Le serveur DNS ${sv} ne répond pas : ${sv===sIP(W.srv)?'le rôle Serveur DNS n’est pas installé':'ce n’est pas ton serveur DNS (vérifie l’option 006 ou la carte réseau du poste)'}.`}
   else{const sn=srvName(W,sv);o.push(`Server:  ${sn}`,`Address:  ${sv}`,'');
    if(r.err==='nx'){o.push(`*** ${sn} can't find ${arg}: Non-existent domain`);fr=`Le serveur DNS fait autorité pour la zone mais n’a pas d’enregistrement « ${esc(r.name)} ».`}
    else if(r.err==='ext'){o.push(`*** ${sn} can't find ${arg}: Server failed`);fr='Aucune de tes zones ne contient ce nom. (Le simulateur n’a pas Internet : les noms extérieurs ne sont pas résolus.)'}
    else if(r.rev){o.push(`Name:    ${r.name}`,`Address:  ${arg}`);c.ok['ns:'+fq(arg)]=1;fr='Résolution inverse : l’enregistrement PTR de la zone inversée a donné le nom.'}
    else{o.push(`Name:    ${r.name}`,`${r.ips.length>1?'Addresses':'Address'}:  ${r.ips.join('\n          ')}`,...(r.alias?[`Aliases:  ${r.alias.join('\n          ')}`]:[]));c.ok['ns:'+q]=1;fr=r.alias?'Le nom demandé est un alias (CNAME) : le serveur a suivi l’alias jusqu’à l’enregistrement A.':'Enregistrement A trouvé : le nom est traduit en adresse IP.'}}}}}
 else if(lc==='ping'){if(!arg)o.push('Usage: ping target_name');else{let ip=arg,nm2='';if(n(arg)==null){const sv=(c.dns||[])[0],q=sfxName(W,arg),r=sv?lookup(W,sv,q):{err:1};if(r.err||r.rev){o.push(`Ping request could not find host ${arg}. Please check the name and try again.`);fr='Le nom n’a pas pu être traduit en adresse IP (DNS).';ip=null}else{ip=r.ips[0];nm2=r.name}}
  if(ip){const up=c.ip&&!c.ip.startsWith('169.254')&&net(ip,c.mask)===net(c.ip,c.mask)&&(HOSTS[ip]||ip===sIP(W.srv)||ip===c.ip);
   o.push('',`Pinging ${nm2?nm2+' ['+ip+']':ip} with 32 bytes of data:`);for(let i=0;i<4;i++)o.push(up?`Reply from ${ip}: bytes=32 time<1ms TTL=128`:'Request timed out.');o.push('',`Ping statistics for ${ip}:`,`    Packets: Sent = 4, Received = ${up?4:0}, Lost = ${up?0:4} (${up?0:100}% loss),`);fr=up?'L’hôte répond.':'Pas de réponse : adresse du poste (APIPA ?), réseau différent, ou hôte inexistant.'}}}
 else{o.push(`'${cmd}' is not recognized as an internal or external command,`,'operable program or batch file.');fr='Commandes disponibles ici : ipconfig, ipconfig /all, ipconfig /release, ipconfig /renew, ipconfig /flushdns, nslookup, ping, hostname, cls.'}
 c.out=[...(c.out||[]),...o,''].slice(-300);c.fr=fr}

/* ---------- Active Directory (hors cours) ---------- */
function adNew(dom,pw){return{dom,nb:dom.split('.')[0].toUpperCase().slice(0,15),ous:[],o:[{t:'u',n:'Administrateur',c:'Users',l:'Administrateur'},{t:'u',n:'Invité',c:'Users',l:'Invité',dis:1},{t:'g',n:'Admins du domaine',c:'Users',sc:'Globale',m:['Administrateur']},{t:'g',n:'Utilisateurs du domaine',c:'Users',sc:'Globale',m:['Administrateur']},{t:'g',n:'Ordinateurs du domaine',c:'Users',sc:'Globale',m:[]},{t:'c',n:'SRV-DC1',c:'Domain Controllers'}],pw}}
const CONT=['Builtin','Computers','Domain Controllers','Users'];
function promote(W,dom,pw){const S=W.srv;S.ad=adNew(dom,pw);S.ad.o.find(x=>x.t==='c').n=S.name;S.roles.dns=1;S.dns=['127.0.0.1',''];
 if(!S.dnsd.z.find(z=>low(z.n)===low(dom)))S.dnsd.z.push({n:dom,rev:0,ad:1,r:[{n:'',t:'A',v:sIP(S)},{n:low(S.name),t:'A',v:sIP(S)}]})}

/* AD → comptes et groupes vus par les fenêtres de droits (Sélectionnez des utilisateurs ou des groupes) : mission AGDLP */
function syncAD(W){const A=W.srv.ad;if(!A)return W;for(const k of Object.keys(W.users))if(W.users[k].ad)delete W.users[k];for(const k of Object.keys(W.groups))if(W.groups[k].ad)delete W.groups[k];
 for(const u of A.o.filter(x=>x.t==='u'&&x.l&&!['Administrateur','Invité'].includes(x.n)))W.users[u.l]={fn:u.n,dis:u.dis||0,ad:1};
 for(const g of A.o.filter(x=>x.t==='g'&&!W.groups[x.n]))W.groups[g.n]={d:`Groupe de sécurité du domaine – ${g.sc}`,m:g.m.map(n=>{const u=A.o.find(x=>x.t==='u'&&x.n===n);return u&&u.l?u.l:n}),ad:1};return W}
function solS5(W){W.srv.roles.adds=1;promote(W,'tssr.lan','Azerty123!');W.srv.dhcp.auth=1;const A=W.srv.ad;A.ous.push('Compta');
 A.o.push({t:'u',n:'Julie Martin',c:'Compta',l:'j.martin'},{t:'u',n:'Paul Durand',c:'Users',l:'p.durand'},{t:'g',n:'GG_Compta',c:'Compta',sc:'Globale',m:['Julie Martin']});
 A.o.find(x=>x.n==='Utilisateurs du domaine').m.push('Julie Martin','Paul Durand');W.cli.dom='tssr.lan';return W}

/* ---------- vues ---------- */
const tree=(items,cur)=>`<div class="wd-tree">${items.map(([k,l,ind])=>`<div class="wd-ti${cur===k?' on':''}" style="padding-left:${6+(ind||0)*14}px" data-act="node" data-v="${esc(k)}">${l}</div>`).join('')}</div>`;
const tab=(head,rows)=>`<table class="wd-tab"><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.join('')||`<tr><td colspan="${head.length}"><i>Aucun élément.</i></td></tr>`}</table>`;
const rowSel=(d,k,cells)=>`<tr class="${d.s===k?'sel':''}" data-act="sel" data-v="${esc(k)}">${cells.map(c=>`<td>${c}</td>`).join('')}</tr>`;
const ROLEN={dhcp:'Serveur DHCP',dns:'Serveur DNS',adds:'Services AD DS (hors cours)'};
Object.assign(VIEWS,{
 sm(w){const W=Wf(),S=W.srv,d=w.d,node=d.n||'local';const tools=[S.roles.dhcp&&['dhcp','DHCP'],S.roles.dns&&['dns','DNS'],S.ad&&['aduc','Utilisateurs et ordinateurs Active Directory']].filter(Boolean);
  const body=node==='local'?`<table class="wd-tab"><tr><td>Nom de l’ordinateur</td><td><span class="wd-a" data-act="ren">${esc(S.name)}</span></td></tr><tr><td>${S.ad?'Domaine':'Groupe de travail'}</td><td>${S.ad?esc(S.ad.dom):'WORKGROUP'}</td></tr><tr><td>Ethernet</td><td><span class="wd-a" data-act="ipv4">${S.ipm==='static'?esc(S.ip)+', IPv6 activé':'Adresse IPv4 attribuée par DHCP, IPv6 activé'}</span></td></tr><tr><td>Système d’exploitation</td><td>Microsoft Windows Server 2022 Standard</td></tr></table><p class="wd-tip">Clique sur une valeur bleue pour la modifier.</p>`
   :`<p><b>Rôles installés :</b> ${Object.keys(S.roles).filter(k=>S.roles[k]).map(k=>ROLEN[k]).join(', ')||'aucun'}</p>`;
  return{t:'Gestionnaire de serveur',w:620,b:`<div class="wd-acts">${btn('Gérer ▸ Ajouter des rôles et fonctionnalités','roles')} ${tools.map(([k,l])=>btn('Outils ▸ '+l,'tool',` data-v="${k}"`)).join(' ')}</div>
  ${S.roles.adds&&!S.ad?`<div class="wd-flash">⚠ Configuration post-déploiement requise pour les Services AD DS. ${btn('Promouvoir ce serveur en contrôleur de domaine','promo')}</div>`:''}
  ${S.ad&&S.roles.dhcp&&!S.dhcp.auth?`<div class="wd-flash">⚠ DHCP : le serveur n’est pas autorisé dans Active Directory (console DHCP → clic sur le serveur → Autoriser).</div>`:''}
  <div class="wd-split">${tree([['dash','▦ Tableau de bord'],['local','🖥 Serveur local'],['all','🗄 Tous les serveurs']],node)}<div class="wd-main"><div class="wd-path">${node==='local'?'Serveur local › Propriétés':'Tableau de bord'}</div>${body}</div></div>`}},
 ren(){const S=Wf().srv;return{t:'Modifications du nom ou du domaine de l’ordinateur',w:380,dlg:1,b:`<label>Nom de l’ordinateur :<input data-f="n" value="${esc(S.name)}"></label><p class="wd-tip">Nom complet : ${esc(S.name)}${S.ad?'.'+esc(S.ad.dom):''}</p><div class="wd-acts r">${btn('OK','renok')} ${btn('Annuler','x')}</div>`}},
 ipv4(w){const T=w.d.cli?Wf().cli:Wf().srv;const st=T.ipm==='static';return{t:'Propriétés de : Protocole Internet version 4 (TCP/IPv4)',w:400,dlg:1,b:`<label class="wd-c"><input type="radio" name="im" value="dhcp" data-f="im"${st?'':' checked'}> Obtenir une adresse IP automatiquement</label><label class="wd-c"><input type="radio" name="im" value="static" data-f="im"${st?' checked':''}> Utiliser l’adresse IP suivante :</label>
  <label>Adresse IP :<input data-f="ip" value="${esc(T.ip||'')}"></label><label>Masque de sous-réseau :<input data-f="m" value="${esc(T.mask||'')}"></label><label>Passerelle par défaut :<input data-f="g" value="${esc(T.gw||'')}"></label>
  <p><b>Utiliser l’adresse de serveur DNS suivante :</b></p><label>Serveur DNS préféré :<input data-f="d1" value="${esc((T.dns||[])[0]||'')}"></label><label>Serveur DNS auxiliaire :<input data-f="d2" value="${esc((T.dns||[])[1]||'')}"></label><div class="wd-acts r">${btn('OK','ipok')} ${btn('Annuler','x')}</div>`}},
 roles(){const S=Wf().srv;return{t:'Assistant Ajout de rôles et de fonctionnalités',w:440,dlg:1,b:`<p>Serveur de destination : <b>${esc(S.name)}</b></p><p><b>Rôles de serveurs</b></p>${Object.entries(ROLEN).map(([k,l])=>`<label class="wd-c">${chk(S.roles[k],S.roles[k],'',` data-f="r_${k}"`)} ${l}${S.roles[k]?' (installé)':''}</label>`).join('')}
  ${S.ipm!=='static'?'<p class="wd-flash">⚠ Validation : cet ordinateur n’a pas d’adresse IP statique. Un serveur DHCP, DNS ou contrôleur de domaine doit avoir une adresse fixe.</p>':''}<div class="wd-acts r">${btn('Installer','rolesok')} ${btn('Annuler','x')}</div>`}},
 promo(){return{t:'Assistant Configuration des services de domaine Active Directory',w:440,dlg:1,b:`<p><b>Configuration de déploiement</b> <span class="wd-tip">(hors cours)</span></p><label class="wd-c"><input type="radio" checked disabled> Ajouter une nouvelle forêt</label><label>Nom de domaine racine :<input data-f="dom" placeholder="tssr.lan"></label>
  <p><b>Options du contrôleur de domaine</b> : ☑ Serveur DNS · ☑ Catalogue global</p><label>Mot de passe du mode de restauration des services d’annuaire (DSRM) :<input type="password" data-f="p1"></label><label>Confirmer le mot de passe :<input type="password" data-f="p2"></label><div class="wd-acts r">${btn('Installer','promook')} ${btn('Annuler','x')}</div>`}},
 dhcp(w){const W=Wf(),S=W.srv,d=w.d,node=d.n||'v4';const sn=low(S.name)+(S.ad?'.'+S.ad.dom:'');const it=[['srv',`🗄 ${esc(sn)}${S.ad&&!S.dhcp.auth?' 🔻':''}`,0],['v4','📁 IPv4',1]];
  S.dhcp.sc.forEach((c,i)=>{it.push([`s${i}`,`${c.on?'📂':'⛔'} Étendue [${esc(net(c.s,c.mask)!=null?s(net(c.s,c.mask)):'?')}] ${esc(c.n)}`,2]);for(const [k,l] of [['pool','Pool d’adresses'],['baux','Baux d’adresses'],['res','Réservations'],['opt','Options d’étendue']])it.push([`s${i}:${k}`,'📄 '+l,3])});
  const m=/^s(\d+)(?::(\w+))?$/.exec(node),sc=m&&S.dhcp.sc[+m[1]],sub=m&&m[2];let main='',acts='';
  if(node==='srv'){main=`<p>Serveur DHCP ${esc(sn)}.</p>${S.ad?`<p>État : <b>${S.dhcp.auth?'autorisé':'non autorisé'}</b> dans Active Directory.</p>`:'<p>Serveur hors domaine : pas d’autorisation nécessaire.</p>'}`;if(S.ad&&!S.dhcp.auth)acts=btn('Autoriser','auth')}
  else if(node==='v4'){main=tab(['Étendue','État'],S.dhcp.sc.map((c,i)=>`<tr><td>[${esc(s(net(c.s,c.mask)||0))}] ${esc(c.n)}</td><td>${c.on?'Active':'Inactive'}</td></tr>`));acts=btn('Nouvelle étendue…','newsc')}
  else if(sc&&!sub){main=`<p>Plage : ${esc(sc.s)} → ${esc(sc.e)} · masque ${esc(sc.mask)} · bail ${sc.lease} jour(s) · <b>${sc.on?'Active':'Inactive'}</b></p>`;acts=btn(sc.on?'Désactiver':'Activer','scon')+' '+btn('Propriétés (durée du bail)','scprop')+' '+btn('Supprimer l’étendue','scdel')}
  else if(sub==='pool'){main=tab(['Adresse IP de début','Adresse IP de fin','Description'],[`<tr><td>${esc(sc.s)}</td><td>${esc(sc.e)}</td><td>Plage d’adresses pour la distribution</td></tr>`,...sc.ex.map((x,j)=>rowSel(d,'x'+j,[esc(x[0]),esc(x[1]),'Adresses exclues de la distribution']))]);acts=btn('Nouvelle plage d’exclusion…','newex')+(d.s&&d.s[0]==='x'?' '+btn('Supprimer','exdel'):'')}
  else if(sub==='baux'){main=tab(['Adresse IP du client','Nom','Adresse MAC','Type'],sc.bx.map(b=>`<tr><td>${esc(b.ip)}</td><td>${esc(b.n)}</td><td>${esc(b.mac)}</td><td>${b.res?'Réservation (active)':'DHCP'}</td></tr>`))+'<p class="wd-tip">Un bail apparaît quand un poste a reçu une adresse (ipconfig /renew sur CLI-W11).</p>'}
  else if(sub==='res'){main=tab(['Nom','Adresse IP','Adresse MAC'],sc.res.map((x,j)=>rowSel(d,'r'+j,[esc(x.n),esc(x.ip),esc(x.mac)])));acts=btn('Nouvelle réservation…','newres')+(d.s&&d.s[0]==='r'?' '+btn('Supprimer','resdel'):'')}
  else if(sub==='opt'){main=tab(['Nom de l’option','Valeur'],[[3,'003 Routeur',sc.opt[3]],[6,'006 Serveurs DNS',(sc.opt[6]||[]).join(', ')],[15,'015 Nom de domaine DNS',sc.opt[15]]].filter(x=>x[2]).map(x=>`<tr><td>${x[1]}</td><td>${esc(x[2])}</td></tr>`));acts=btn('Configurer les options…','opts')}
  return{t:'DHCP',w:640,b:`<div class="wd-split">${tree(it,node)}<div class="wd-main"><div class="wd-acts">${acts}</div>${main}</div></div>`}},
 newsc(){return{t:'Assistant Nouvelle étendue',w:460,dlg:1,b:`<label>Nom :<input data-f="n" value="LAN"></label><p><b>Plage d’adresses IP</b></p><label>Adresse IP de début :<input data-f="s"></label><label>Adresse IP de fin :<input data-f="e"></label><label>Longueur :<input type="number" data-f="l" value="24" min="8" max="30"></label>
  <p><b>Ajout d’exclusions</b> (facultatif)</p><label>Adresse IP de début :<input data-f="xs"></label><label>Adresse IP de fin :<input data-f="xe"></label><label>Durée du bail (jours) :<input type="number" data-f="b" value="8" min="0"></label>
  <p><b>Options DHCP</b></p><label>Routeur (passerelle par défaut) :<input data-f="o3"></label><label>Domaine parent :<input data-f="o15"></label><label>Serveurs DNS (séparés par des virgules) :<input data-f="o6"></label>
  <label class="wd-c"><input type="radio" name="act" value="1" data-f="on" checked> Oui, je veux activer cette étendue maintenant</label><label class="wd-c"><input type="radio" name="act" value="0" data-f="on"> Non, j’activerai cette étendue ultérieurement</label><div class="wd-acts r">${btn('Terminer','newscok')} ${btn('Annuler','x')}</div>`}},
 newex(){return{t:'Ajouter une exclusion',w:340,dlg:1,b:`<label>Adresse IP de début :<input data-f="s"></label><label>Adresse IP de fin :<input data-f="e"></label><div class="wd-acts r">${btn('Ajouter','newexok')} ${btn('Fermer','x')}</div>`}},
 newres(){return{t:'Nouvelle réservation',w:360,dlg:1,b:`<label>Nom de réservation :<input data-f="n"></label><label>Adresse IP :<input data-f="ip"></label><label>Adresse MAC :<input data-f="mac" placeholder="08-00-27-…"></label><label>Description :<input data-f="ds"></label><div class="wd-acts r">${btn('Ajouter','newresok')} ${btn('Fermer','x')}</div>`}},
 opts(w){const sc=Wf().srv.dhcp.sc[w.d.i];return{t:'Options d’étendue',w:380,dlg:1,b:`<label>003 Routeur :<input data-f="o3" value="${esc(sc.opt[3]||'')}"></label><label>006 Serveurs DNS (virgules) :<input data-f="o6" value="${esc((sc.opt[6]||[]).join(', '))}"></label><label>015 Nom de domaine DNS :<input data-f="o15" value="${esc(sc.opt[15]||'')}"></label><div class="wd-acts r">${btn('OK','optsok')} ${btn('Annuler','x')}</div>`}},
 scprop(w){const sc=Wf().srv.dhcp.sc[w.d.i];return{t:`Propriétés de l’étendue ${sc.n}`,w:340,dlg:1,b:`<label>Durée du bail (jours) :<input type="number" data-f="b" value="${sc.lease}" min="0"></label><div class="wd-acts r">${btn('OK','scpropok')} ${btn('Annuler','x')}</div>`}},
 dns(w){const W=Wf(),S=W.srv,d=w.d,node=d.n||'fwd';const it=[['srv',`🗄 ${esc(S.name)}`,0],['fwd','📁 Zones de recherche directes',1],...S.dnsd.z.filter(z=>!z.rev).map(z=>['z:'+z.n,'📂 '+esc(z.n),2]),['rev','📁 Zones de recherche inversée',1],...S.dnsd.z.filter(z=>z.rev).map(z=>['z:'+z.n,'📂 '+esc(z.n),2])];
  const z=node.startsWith('z:')&&S.dnsd.z.find(x=>x.n===node.slice(2));let main='',acts='';
  if(node==='srv'){main=`<p>Redirecteurs : ${S.dnsd.fwd.map(esc).join(', ')||'aucun (indications de racine utilisées)'}</p>`;acts=btn('Propriétés ▸ Redirecteurs…','fwdd')}
  else if(node==='fwd'||node==='rev'){main=tab(['Nom','Type'],S.dnsd.z.filter(x=>!!x.rev===(node==='rev')).map(x=>`<tr><td>${esc(x.n)}</td><td>${x.ad?'Intégrée à Active Directory principale':'Principale standard'}</td></tr>`));acts=btn('Nouvelle zone…','newz',` data-v="${node}"`)}
  else if(z){main=tab(['Nom','Type','Données'],[`<tr><td>(identique au dossier parent)</td><td>Source de nom (SOA)</td><td>[1], ${esc(low(S.name))}.${esc(S.ad?S.ad.dom:'')}</td></tr>`,`<tr><td>(identique au dossier parent)</td><td>Serveur de noms (NS)</td><td>${esc(low(S.name))}.</td></tr>`,...z.r.map((r,j)=>rowSel(d,'r'+j,[esc(r.n||'(identique au dossier parent)'),{A:'Hôte (A)',CNAME:'Alias (CNAME)',MX:'Serveur de messagerie (MX)',PTR:'Pointeur (PTR)'}[r.t],esc((r.t==='MX'?`[${r.p||10}] `:'')+r.v)]))]);
   acts=(z.rev?btn('Nouveau pointeur (PTR)…','rec',' data-v="PTR"'):btn('Nouvel hôte (A ou AAAA)…','rec',' data-v="A"')+' '+btn('Nouvel alias (CNAME)…','rec',' data-v="CNAME"')+' '+btn('Nouveau serveur de messagerie (MX)…','rec',' data-v="MX"'))+(d.s?' '+btn('Supprimer l’enregistrement','recdel'):'')+' '+btn('Supprimer la zone','zdel')}
  return{t:'Gestionnaire DNS',w:640,b:`<div class="wd-split">${tree(it,node)}<div class="wd-main"><div class="wd-acts">${acts}</div>${main}</div></div>`}},
 newz(w){const rev=w.d.v==='rev',ad=!!Wf().srv.ad;return{t:'Assistant Nouvelle zone',w:420,dlg:1,b:`<p>Type de zone : <label class="wd-c"><input type="radio" checked disabled> Zone principale</label></p>${ad?`<label class="wd-c">${chk(1,0,'',' data-f="ad"')} Enregistrer la zone dans Active Directory</label>`:''}
  ${rev?`<p>Zone de recherche inversée IPv4.</p><label>ID réseau (premiers octets de l’adresse) :<input data-f="id" placeholder="192.168.10"></label>`:`<label>Nom de la zone :<input data-f="n" placeholder="tssr.lan"></label>`}<div class="wd-acts r">${btn('Terminer','newzok')} ${btn('Annuler','x')}</div>`}},
 rec(w){const t=w.d.t,z=w.d.z;const F={A:`<label>Nom (utilise le domaine parent si ce champ est vide) :<input data-f="n"></label><p class="wd-tip">Nom de domaine pleinement qualifié : …${esc(z)}</p><label>Adresse IP :<input data-f="v"></label><label class="wd-c">${chk(0,0,'',' data-f="ptr"')} Créer un pointeur d’enregistrement PTR associé</label>`,
  CNAME:`<label>Nom de l’alias :<input data-f="n"></label><label>Nom de domaine pleinement qualifié (FQDN) pour l’hôte de destination :<input data-f="v" placeholder="srv-lnx.${esc(z)}"></label>`,
  MX:`<label>Hôte ou domaine enfant (vide = domaine parent) :<input data-f="n"></label><label>FQDN du serveur de messagerie :<input data-f="v"></label><label>Priorité du serveur de messagerie :<input type="number" data-f="p" value="10"></label>`,
  PTR:`<label>Adresse IP de l’hôte (dernier octet) :<input data-f="n" placeholder="20"></label><p class="wd-tip">Zone : ${esc(z)}</p><label>Nom de l’hôte (FQDN) :<input data-f="v" placeholder="srv-lnx.tssr.lan"></label>`}[t];
  return{t:{A:'Nouvel hôte',CNAME:'Nouvel enregistrement de ressource : Alias (CNAME)',MX:'Nouvel enregistrement de ressource : Serveur de messagerie (MX)',PTR:'Nouvel enregistrement de ressource : Pointeur (PTR)'}[t],w:420,dlg:1,b:F+`<div class="wd-acts r">${btn(t==='A'?'Ajouter un hôte':'OK','recok')} ${btn('Fermer','x')}</div>`}},
 fwdd(){const f=Wf().srv.dnsd.fwd;return{t:'Propriétés du serveur DNS : Redirecteurs',w:380,dlg:1,b:`<p>Les redirecteurs sont des serveurs DNS à qui ce serveur transmet les requêtes qu’il ne peut pas résoudre (noms extérieurs).</p><div class="wd-list">${f.map((x,i)=>`<div>${esc(x)} ${btn('✕','fwdrm',` data-v="${i}"`)}</div>`).join('')}</div><label>Adresse IP :<input data-f="ip"></label><div class="wd-acts r">${btn('Ajouter','fwdadd')} ${btn('OK','x')}</div>`}},
 aduc(w){const A=Wf().srv.ad;if(!A)return null;const d=w.d,node=d.n==null?'Users':d.n;const it=[['',`🌐 ${esc(A.dom)}`,0],...CONT.map(c=>[c,'📁 '+c,1]),...A.ous.slice().sort().map(o=>[o,'🗂 '+esc(o.split('/').pop()),o.split('/').length])];
  const objs=A.o.filter(x=>x.c===node);const sub=A.ous.filter(o=>o.split('/').slice(0,-1).join('/')===node&&o!==node);
  const ic={u:'👤',g:'👥',c:'🖥'},ty={u:'Utilisateur',g:x=>`Groupe de sécurité - ${x.sc}`,c:'Ordinateur'};
  const rows=[...sub.map(o=>`<tr><td>🗂 ${esc(o.split('/').pop())}</td><td>Unité d’organisation</td><td></td></tr>`),...objs.map(x=>rowSel(d,x.n,[`${ic[x.t]} ${esc(x.n)}${x.dis?' ⛔':''}`,typeof ty[x.t]==='function'?ty[x.t](x):ty[x.t],esc(x.l||'')]))];
  const canNew=node!=='Builtin'&&node!=='Domain Controllers',canOU=node===''||A.ous.includes(node);const so=d.s&&A.o.find(x=>x.n===d.s&&x.c===node);
  return{t:'Utilisateurs et ordinateurs Active Directory',w:640,b:`<div class="wd-acts">${canNew?btn('Nouveau ▸ Utilisateur','adu')+' '+btn('Nouveau ▸ Groupe','adg'):''} ${canOU?btn('Nouveau ▸ Unité d’organisation','ado'):''} ${so&&so.t==='g'?btn('Propriétés (membres)','adgp'):''} ${so&&so.t!=='c'&&!['Administrateur','Invité','Admins du domaine','Utilisateurs du domaine','Ordinateurs du domaine'].includes(so.n)?btn('Supprimer','addel'):''}</div>
  <div class="wd-split">${tree(it,node)}<div class="wd-main"><div class="wd-path">${esc(A.dom)}${node?' / '+esc(node):''}</div>${tab(['Nom','Type','Nom d’ouverture de session'],rows)}<p class="wd-tip">Hors cours (vérifié sur Microsoft Learn).</p></div></div>`}},
 adu(w){return{t:`Nouvel objet - Utilisateur (dans ${w.d.c||'le domaine'})`,w:400,dlg:1,b:`<label>Prénom :<input data-f="pn"></label><label>Nom :<input data-f="nm"></label><label>Nom d’ouverture de session de l’utilisateur :<input data-f="l" placeholder="j.martin"></label><label>Mot de passe :<input type="password" data-f="p1"></label><label>Confirmer le mot de passe :<input type="password" data-f="p2"></label><label class="wd-c">${chk(1,0,'',' data-f="chg"')} L’utilisateur doit changer le mot de passe à la prochaine ouverture de session</label><label class="wd-c">${chk(0,0,'',' data-f="dis"')} Le compte est désactivé</label><div class="wd-acts r">${btn('Terminer','aduok')} ${btn('Annuler','x')}</div>`}},
 adg(w){return{t:`Nouvel objet - Groupe (dans ${w.d.c||'le domaine'})`,w:380,dlg:1,b:`<label>Nom du groupe :<input data-f="n"></label><p>Étendue du groupe :</p>${['Domaine local','Globale','Universelle'].map((x,i)=>`<label class="wd-c"><input type="radio" name="sc" value="${x}" data-f="sc"${i===1?' checked':''}> ${x}</label>`).join('')}<p>Type de groupe :</p><label class="wd-c"><input type="radio" name="ty" value="sec" data-f="ty" checked> Sécurité</label><label class="wd-c"><input type="radio" name="ty" value="dist" data-f="ty"> Distribution</label><div class="wd-acts r">${btn('OK','adgok')} ${btn('Annuler','x')}</div>`}},
 ado(w){return{t:`Nouvel objet - Unité d’organisation (dans ${w.d.c||'le domaine'})`,w:380,dlg:1,b:`<label>Nom :<input data-f="n"></label><label class="wd-c">${chk(1,0,'',' data-f="pr"')} Protéger le conteneur contre une suppression accidentelle</label><div class="wd-acts r">${btn('OK','adook')} ${btn('Annuler','x')}</div>`}},
 adgp(w){const A=Wf().srv.ad,g=A&&A.o.find(x=>x.t==='g'&&x.n===w.d.g);if(!g)return null;return{t:`Propriétés de : ${g.n}`,w:400,dlg:1,b:`<p>Membres :</p><div class="wd-list">${g.m.map(x=>`<div class="${w.d.s===x?'sel':''}" data-act="sel" data-v="${esc(x)}">👤 ${esc(x)}</div>`).join('')}</div><label>Entrez le nom ou le nom d’ouverture de session :<input data-f="n"></label><div class="wd-acts">${btn('Ajouter','adgadd',' data-enter')} ${btn('Supprimer','adgrm')}</div><div class="wd-acts r">${btn('OK','x')}</div>`}},
 cmd(){const c=Wf().cli;return{t:`Invite de commandes — ${c.name}`,w:600,b:`<pre class="wd-term">${esc((c.out||[]).join('\n'))}C:\\Users\\eleve&gt;</pre><div class="wd-acts"><input data-f="c" class="wd-cmd" placeholder="ex. ipconfig /renew" autocomplete="off" spellcheck="false"> ${btn('Entrée','cmdrun',' data-enter')}</div>${c.fr?`<p class="wd-fr">🇫🇷 ${esc(c.fr)}</p>`:''}<p class="wd-tip">ipconfig · ipconfig /all · ipconfig /release · ipconfig /renew · nslookup nom · ping nom · cls</p>`}},
 sys(){const c=Wf().cli;return{t:`Propriétés système — ${c.name}`,w:400,dlg:1,b:`<p>Nom complet de l’ordinateur : <b>${esc(c.name)}${c.dom?'.'+esc(c.dom):''}</b></p><p>${c.dom?'Domaine : <b>'+esc(c.dom)+'</b>':'Groupe de travail : <b>WORKGROUP</b>'}</p><p>Pour renommer cet ordinateur ou changer son domaine ou son groupe de travail, cliquez sur Modifier.</p><div class="wd-acts">${btn('Modifier…','join')} ${btn('Carte réseau (IPv4)…','cliip')}</div><div class="wd-acts r">${btn('OK','x')}</div>`}},
 join(){const c=Wf().cli;return{t:'Modification du nom ou du domaine de l’ordinateur',w:380,dlg:1,b:`<p>Membre d’un :</p><label class="wd-c"><input type="radio" name="m" value="d" data-f="m"${c.dom?' checked':''}> Domaine :</label><input data-f="dom" value="${esc(c.dom||'')}" style="width:100%"><label class="wd-c"><input type="radio" name="m" value="w" data-f="m"${c.dom?'':' checked'}> Groupe de travail : WORKGROUP</label><div class="wd-acts r">${btn('OK','joinok')} ${btn('Annuler','x')}</div>`}},
 cred(w){return{t:'Sécurité Windows',w:360,dlg:1,b:`<p>Modification du nom ou du domaine de l’ordinateur</p><p>Entrez le nom et le mot de passe d’un compte autorisé à joindre le domaine.</p><label>Nom d’utilisateur :<input data-f="u" value="Administrateur"></label><label>Mot de passe :<input type="password" data-f="p"></label><div class="wd-acts r">${btn('OK','credok')} ${btn('Annuler','x')}</div>`}}});

/* ---------- actions ---------- */
const bad=(t,x)=>{msg(t,x);return true};
const ipOk=x=>n(x)!=null;
const handler=(w,a,el,v,box,d)=>{const W=Wf();if(!W||!W.srv)return false;const S=W.srv,c=W.cli;
 switch(a){
 case 'tool':openW(v);return true;
 case 'ren':openW('ren');return true;
 case 'renok':{const x=val(box,'n').trim();if(!x||x.length>15||!/^[A-Za-z0-9-]+$/.test(x)||/^\d+$/.test(x))return bad('Modifications du nom','Le nom doit faire 15 caractères au plus, avec des lettres, des chiffres et des tirets seulement.');
  if(S.ad)return bad('Modifications du nom','Dans cet exercice, on ne renomme pas un contrôleur de domaine.');S.name=x.toUpperCase();close(w.id);X.flash(`✓ Ordinateur renommé ${S.name} (le serveur a redémarré).`);return true}
 case 'ipv4':openW('ipv4');return true;case 'cliip':openW('ipv4',{cli:1});return true;
 case 'ipok':{const T=d.cli?c:S;const im=val(box,'im');if(im==='dhcp'){if(d.cli){T.ipm='dhcp';close(w.id);X.flash('Le poste est en DHCP : tape ipconfig /renew dans son invite de commandes.');return true}
   Object.assign(T,{ipm:'dhcp',ip:'',mask:'',gw:'',dns:['','']});close(w.id);return true}
  const ip=val(box,'ip').trim(),m=val(box,'m').trim(),g=val(box,'g').trim(),d1=val(box,'d1').trim(),d2=val(box,'d2').trim();
  if(!ipOk(ip))return bad('Erreur TCP/IP',`L’adresse IP « ${esc(ip)} » n’est pas valide.`);if(mlen(m)<1)return bad('Erreur TCP/IP','Le masque de sous-réseau n’est pas valide.');
  if(g&&(!ipOk(g)||net(g,m)!==net(ip,m)))return bad('Erreur TCP/IP','La passerelle par défaut n’est pas sur le même réseau que l’adresse IP.');
  for(const x of [d1,d2])if(x&&!ipOk(x))return bad('Erreur TCP/IP',`L’adresse du serveur DNS « ${esc(x)} » n’est pas valide.`);
  Object.assign(T,{ipm:'static',ip,mask:m,gw:g,dns:[d1,d2].filter(Boolean)});if(!d.cli)T.dns=[d1,d2];close(w.id);return true}
 case 'roles':openW('roles');return true;
 case 'rolesok':{let k=0;for(const r of Object.keys(ROLEN))if(val(box,'r_'+r)&&!S.roles[r]){S.roles[r]=1;k++}close(w.id);X.flash(k?`✓ Installation réussie sur ${S.name}.${S.roles.adds&&!S.ad?' Il reste à promouvoir le serveur en contrôleur de domaine (lien dans le Gestionnaire de serveur).':''}`:'Aucun nouveau rôle choisi.');return true}
 case 'promo':openW('promo');return true;
 case 'promook':{const dom=low(val(box,'dom').trim()),p1=val(box,'p1'),p2=val(box,'p2');
  if(!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dom))return bad('Configuration AD DS','Nom de domaine racine non valide : il faut un nom avec un point, par exemple tssr.lan.');
  if(p1!==p2)return bad('Configuration AD DS','Les mots de passe ne correspondent pas.');if(p1.length<8||!/[A-Z]/.test(p1)||!/[a-z]/.test(p1)||!/[0-9\W]/.test(p1))return bad('Configuration AD DS','Le mot de passe ne répond pas aux exigences de complexité (8 caractères, majuscules, minuscules, chiffres ou symboles).');
  if(S.ipm!=='static')return bad('Configuration AD DS','Vérification de la configuration requise : le serveur doit avoir une adresse IP statique.');
  promote(W,dom,p1);close(w.id);X.flash(`✓ Le serveur est devenu contrôleur du domaine ${dom} (il a redémarré). Le rôle DNS a été ajouté avec la zone ${dom}.`);return true}
 case 'auth':S.dhcp.auth=1;X.flash('✓ Serveur DHCP autorisé dans Active Directory.');return true;
 case 'newsc':openW('newsc');return true;
 case 'newscok':{const st=val(box,'s').trim(),en=val(box,'e').trim(),l=+val(box,'l'),m=lmask(l);
  if(!ipOk(st)||!ipOk(en))return bad('Assistant Nouvelle étendue','L’adresse IP de début ou de fin n’est pas valide.');if(!(l>=8&&l<=30))return bad('Assistant Nouvelle étendue','Longueur de masque non valide.');
  if(n(st)>n(en))return bad('Assistant Nouvelle étendue','L’adresse de début doit être plus petite que l’adresse de fin.');if(net(st,m)!==net(en,m))return bad('Assistant Nouvelle étendue','Les adresses de début et de fin ne sont pas dans le même sous-réseau.');
  const xs=val(box,'xs').trim(),xe=val(box,'xe').trim()||xs,ex=[];if(xs){if(!ipOk(xs)||!ipOk(xe)||n(xs)<n(st)||n(xe)>n(en)||n(xs)>n(xe))return bad('Assistant Nouvelle étendue','La plage d’exclusion doit être dans la plage de l’étendue.');ex.push([xs,xe])}
  const o3=val(box,'o3').trim(),o6=val(box,'o6').split(/[,\s;]+/).filter(Boolean),o15=val(box,'o15').trim();if(o3&&!ipOk(o3))return bad('Assistant Nouvelle étendue','Adresse du routeur non valide.');for(const x of o6)if(!ipOk(x))return bad('Assistant Nouvelle étendue',`Adresse DNS non valide : ${esc(x)}.`);
  if(S.dhcp.sc.some(x=>net(x.s,x.mask)===net(st,m)))return bad('DHCP','Une étendue existe déjà pour ce réseau.');
  S.dhcp.sc.push({n:val(box,'n').trim()||'Étendue',s:st,e:en,mask:m,ex,res:[],lease:+val(box,'b')||8,opt:{3:o3,6:o6,15:o15},on:val(box,'on')==='1'?1:0,bx:[]});close(w.id);X.flash('✓ Étendue créée.');return true}
 case 'scon':{const sc=S.dhcp.sc[+/^s(\d+)/.exec(d.n)[1]];sc.on=sc.on?0:1;return true}
 case 'scdel':S.dhcp.sc.splice(+/^s(\d+)/.exec(d.n)[1],1);d.n='v4';return true;
 case 'scprop':openW('scprop',{i:+/^s(\d+)/.exec(d.n)[1]});return true;
 case 'scpropok':S.dhcp.sc[d.i].lease=+val(box,'b');close(w.id);return true;
 case 'newex':openW('newex',{i:+/^s(\d+)/.exec(d.n)[1]});return true;
 case 'newexok':{const sc=S.dhcp.sc[d.i],a1=val(box,'s').trim(),a2=val(box,'e').trim()||a1;if(!ipOk(a1)||!ipOk(a2)||n(a1)>n(a2)||n(a1)<n(sc.s)||n(a2)>n(sc.e))return bad('Ajouter une exclusion','La plage d’exclusion doit être dans la plage de l’étendue.');sc.ex.push([a1,a2]);box.querySelectorAll('input').forEach(i=>i.value='');X.flash(`✓ Exclusion ${a1} → ${a2} ajoutée.`);return true}
 case 'exdel':{const sc=S.dhcp.sc[+/^s(\d+)/.exec(d.n)[1]];sc.ex.splice(+d.s.slice(1),1);d.s=null;return true}
 case 'newres':openW('newres',{i:+/^s(\d+)/.exec(d.n)[1]});return true;
 case 'newresok':{const sc=S.dhcp.sc[d.i],nm=val(box,'n').trim(),ip=val(box,'ip').trim(),mac=val(box,'mac').trim();
  if(!nm)return bad('Nouvelle réservation','Entre un nom de réservation.');if(!ipOk(ip)||net(ip,sc.mask)!==net(sc.s,sc.mask))return bad('Nouvelle réservation','L’adresse IP n’est pas dans le sous-réseau de l’étendue.');
  if(macN(mac).length!==12)return bad('Nouvelle réservation','L’adresse MAC doit avoir 12 chiffres hexadécimaux (ex. 08-00-27-4A-1C-3E).');if(sc.res.some(x=>x.ip===ip||macN(x.mac)===macN(mac)))return bad('Nouvelle réservation','Cette adresse IP ou cette adresse MAC est déjà réservée.');
  sc.res.push({n:nm,ip,mac:macN(mac).match(/../g).join('-')});close(w.id);X.flash('✓ Réservation ajoutée. Sur le poste : ipconfig /release puis ipconfig /renew.');return true}
 case 'resdel':{const sc=S.dhcp.sc[+/^s(\d+)/.exec(d.n)[1]];sc.res.splice(+d.s.slice(1),1);d.s=null;return true}
 case 'opts':openW('opts',{i:+/^s(\d+)/.exec(d.n)[1]});return true;
 case 'optsok':{const sc=S.dhcp.sc[d.i],o3=val(box,'o3').trim(),o6=val(box,'o6').split(/[,\s;]+/).filter(Boolean),o15=val(box,'o15').trim();if(o3&&!ipOk(o3))return bad('Options','Adresse du routeur non valide.');for(const x of o6)if(!ipOk(x))return bad('Options',`Adresse DNS non valide : ${esc(x)}.`);
  sc.opt={3:o3,6:o6,15:o15};close(w.id);X.flash('✓ Options enregistrées. Les postes les reçoivent à leur prochain bail (ipconfig /renew).');return true}
 case 'newz':openW('newz',{v});return true;
 case 'newzok':{let zn;if(d.v==='rev'){const id=val(box,'id').trim().split('.').filter(Boolean);if(!id.length||id.length>3||id.some(x=>!/^\d{1,3}$/.test(x)||+x>255))return bad('Assistant Nouvelle zone','ID réseau non valide (ex. 192.168.10).');zn=id.reverse().join('.')+'.in-addr.arpa'}
  else{zn=low(val(box,'n').trim()).replace(/\.$/,'');if(!/^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(zn))return bad('Assistant Nouvelle zone','Nom de zone non valide.')}
  if(S.dnsd.z.some(z=>low(z.n)===zn))return bad('Assistant Nouvelle zone','Cette zone existe déjà.');S.dnsd.z.push({n:zn,rev:d.v==='rev'?1:0,ad:val(box,'ad')?1:0,r:[]});close(w.id);X.flash(`✓ Zone ${zn} créée.`);return true}
 case 'rec':openW('rec',{t:v,z:d.n.slice(2)});return true;
 case 'recok':{const z=S.dnsd.z.find(x=>x.n===d.z);if(!z)return true;const nm=low(val(box,'n').trim()),vv=val(box,'v').trim();
  if(d.t==='A'){if(nm&&!/^[a-z0-9-]+$/.test(nm))return bad('Nouvel hôte','Nom non valide (lettres, chiffres, tirets ; pas de point, la zone est ajoutée toute seule).');if(!ipOk(vv))return bad('Nouvel hôte','Adresse IP non valide.');
   z.r.push({n:nm,t:'A',v:vv});let extra='';if(val(box,'ptr')){const p=vv.split('.'),rz=S.dnsd.z.find(x=>x.rev&&low(x.n)===p.slice(0,3).reverse().join('.')+'.in-addr.arpa');if(rz){rz.r.push({n:p[3],t:'PTR',v:(nm?nm+'.':'')+z.n});extra=' et son PTR'}else return bad('Nouvel hôte','L’enregistrement A a été créé, mais pas le pointeur PTR : la zone de recherche inversée n’existe pas encore. Crée-la d’abord.')}
   box.querySelectorAll('input:not([type=checkbox])').forEach(i=>i.value='');X.flash(`✓ L’enregistrement d’hôte ${nm?nm+'.':''}${z.n}${extra} a été créé.`);return true}
  if(d.t==='CNAME'){if(!/^[a-z0-9-]+$/.test(nm))return bad('Alias (CNAME)','Nom de l’alias non valide.');if(!/^[a-z0-9.-]+$/i.test(vv)||!vv.includes('.'))return bad('Alias (CNAME)','Il faut le nom complet (FQDN) de l’hôte de destination, par exemple srv-lnx.tssr.lan.');if(z.r.some(r=>low(r.n)===nm))return bad('Alias (CNAME)','Un enregistrement porte déjà ce nom.');z.r.push({n:nm,t:'CNAME',v:low(vv).replace(/\.$/,'')})}
  if(d.t==='MX'){if(!vv.includes('.'))return bad('Serveur de messagerie (MX)','Il faut le FQDN du serveur de messagerie.');z.r.push({n:nm,t:'MX',v:low(vv),p:+val(box,'p')||10})}
  if(d.t==='PTR'){if(!/^\d{1,3}$/.test(nm)||+nm>255)return bad('Pointeur (PTR)','Indique le dernier octet de l’adresse (ex. 20).');if(!vv.includes('.'))return bad('Pointeur (PTR)','Il faut le nom complet (FQDN) de l’hôte.');z.r.push({n:nm,t:'PTR',v:low(vv).replace(/\.$/,'')})}
  close(w.id);return true}
 case 'recdel':{const z=S.dnsd.z.find(x=>x.n===d.n.slice(2));z.r.splice(+d.s.slice(1),1);d.s=null;return true}
 case 'zdel':S.dnsd.z=S.dnsd.z.filter(x=>x.n!==d.n.slice(2));d.n='fwd';return true;
 case 'fwdd':openW('fwdd');return true;
 case 'fwdadd':{const ip=val(box,'ip').trim();if(!ipOk(ip))return bad('Redirecteurs','Adresse IP non valide.');S.dnsd.fwd.push(ip);return true}
 case 'fwdrm':S.dnsd.fwd.splice(+v,1);return true;
 case 'adu':openW('adu',{c:d.n==null?'Users':d.n});return true;case 'adg':openW('adg',{c:d.n==null?'Users':d.n});return true;case 'ado':openW('ado',{c:d.n||''});return true;
 case 'aduok':{const A=S.ad,pn=val(box,'pn').trim(),nm=val(box,'nm').trim(),l=val(box,'l').trim(),p1=val(box,'p1'),p2=val(box,'p2'),full=(pn+' '+nm).trim();
  if(!full||!l)return bad('Nouvel objet - Utilisateur','Le nom complet et le nom d’ouverture de session sont obligatoires.');if(A.o.some(x=>low(x.l)===low(l)||(x.c===d.c&&low(x.n)===low(full))))return bad('Active Directory','Ce nom d’ouverture de session (ou ce nom) existe déjà.');
  if(p1!==p2)return bad('Active Directory','Les mots de passe ne correspondent pas.');if(p1.length<7||!/[A-Z]/.test(p1)||!/[0-9\W]/.test(p1))return bad('Active Directory','Le mot de passe ne répond pas aux exigences de complexité du domaine.');
  A.o.push({t:'u',n:full,c:d.c,l,dis:val(box,'dis')?1:0});A.o.find(x=>x.n==='Utilisateurs du domaine').m.push(full);close(w.id);X.flash(`✓ Utilisateur ${full} (${l}) créé dans ${d.c||A.dom}.`);return true}
 case 'adgok':{const A=S.ad,nm=val(box,'n').trim();if(!nm)return bad('Nouvel objet - Groupe','Entre un nom de groupe.');if(A.o.some(x=>low(x.n)===low(nm)))return bad('Active Directory','Un objet porte déjà ce nom.');A.o.push({t:'g',n:nm,c:d.c,sc:val(box,'sc')||'Globale',ty:val(box,'ty'),m:[]});close(w.id);return true}
 case 'adook':{const A=S.ad,nm=val(box,'n').trim();if(!nm||/[\/\\,+"<>;=#]/.test(nm))return bad('Nouvel objet - Unité d’organisation','Nom non valide.');const p=(d.c?d.c+'/':'')+nm;if(A.ous.includes(p)||CONT.includes(p))return bad('Active Directory','Cette unité d’organisation existe déjà.');A.ous.push(p);close(w.id);return true}
 case 'adgp':openW('adgp',{g:d.s});return true;
 case 'adgadd':{const A=S.ad,g=A.o.find(x=>x.t==='g'&&x.n===d.g),q=low(val(box,'n').trim());const o=A.o.find(x=>(x.t==='u'||x.t==='g')&&(low(x.n)===q||low(x.l||'')===q));
  if(!o)return bad('Nom introuvable',`Un objet nommé « ${esc(val(box,'n'))} » est introuvable dans le domaine.`);if(o===g)return bad('Active Directory','Un groupe ne peut pas être membre de lui-même.');if(!g.m.includes(o.n))g.m.push(o.n);return true}
 case 'adgrm':{const g=S.ad.o.find(x=>x.t==='g'&&x.n===d.g);g.m=g.m.filter(x=>x!==d.s);d.s=null;return true}
 case 'addel':{const A=S.ad;A.o=A.o.filter(x=>!(x.n===d.s&&x.c===d.n));for(const g of A.o)if(g.m)g.m=g.m.filter(x=>x!==d.s);d.s=null;return true}
 case 'cmdrun':{const line=val(box,'c');run(W,line);setTimeout(()=>{const i=document.querySelector(`.wd-win[data-w="${w.id}"] [data-f="c"]`);if(i){i.focus();const t=document.querySelector(`.wd-win[data-w="${w.id}"] .wd-term`);if(t)t.scrollTop=t.scrollHeight}},0);return true}
 case 'join':openW('join');return true;
 case 'joinok':{if(val(box,'m')==='w'){if(c.dom){c.dom='';X.flash('Le poste a quitté le domaine (redémarrage).')}close(w.id);return true}
  const dom=low(val(box,'dom').trim());if(!dom)return bad('Modification du nom','Entre le nom du domaine.');
  const sv=(c.dns||[])[0],r=sv?lookup(W,sv,dom):{err:1};
  if(!S.ad||low(S.ad.dom)!==dom||r.err)return bad('Modification du nom ou du domaine de l’ordinateur',`Impossible de contacter un contrôleur de domaine Active Directory (AD DC) pour le domaine « ${esc(dom)} ».<br><br><i>Pourquoi : ${!S.ad||low(S.ad.dom)!==dom?'ce domaine n’existe pas (vérifie l’orthographe ou la promotion du serveur).':!sv?'le poste n’a pas de serveur DNS.':'le serveur DNS du poste ('+esc(sv)+') ne connaît pas ce domaine : le poste doit utiliser le DNS du contrôleur de domaine.'}</i>`);
  close(w.id);openW('cred',{dom});return true}
 case 'credok':{const u=low(val(box,'u').trim()).replace(/^.*\\/,''),p=val(box,'p');if(u!=='administrateur'||p!==S.ad.pw)return bad('Sécurité Windows','Le nom d’utilisateur ou le mot de passe est incorrect. (Ici : Administrateur et le mot de passe choisi à la promotion du serveur.)');
  c.dom=S.ad.dom;if(!S.ad.o.some(x=>x.t==='c'&&x.n===c.name))S.ad.o.push({t:'c',n:c.name,c:'Computers'});close(w.id);msg('Modification du nom ou du domaine de l’ordinateur',`Bienvenue dans le domaine ${esc(c.dom)}.<br><br>Vous devez redémarrer cet ordinateur pour que les modifications prennent effet. (Le poste a redémarré.)`);return true}
 }return false};
EXT_ACTS.push((...x)=>{const r=handler(...x);if(r){const W=Wf();if(W&&W.srv&&W.srv.ad&&W.disks.length)syncAD(W)}return r});


/* ---------- ⌨ Invite de commandes (admin) + icacls (15/12/2026, demande de Dimitri : « les droits avec icacls ») ----------
   Sorties en anglais (comme un Windows en anglais : BUILTIN\Administrators…), explication en français dessous.
   Modèle : ACL de winsim (CT M LE AC L E). Codes icacls : F = CT, M = M, RX = LE, R = L, W = E. (OI)(CI) = s'applique aux fichiers et sous-dossiers ;
   drapeaux gardés dans la ligne (fl) : sans (CI) les sous-dossiers n'en héritent pas, sans (OI) les fichiers n'en héritent pas (calculé par aclFull de winsim ; NP et IO non gérés). */
const ENB={'Administrateurs':'BUILTIN\\Administrators','Utilisateurs':'BUILTIN\\Users','Invités':'BUILTIN\\Guests','Système':'NT AUTHORITY\\SYSTEM','Utilisateurs authentifiés':'NT AUTHORITY\\Authenticated Users','Tout le monde':'Everyone'};
const ENR={administrators:'Administrateurs',users:'Utilisateurs',guests:'Invités',system:'Système','authenticated users':'Utilisateurs authentifiés',everyone:'Tout le monde'};
const host=W=>W.srv?W.srv.name:'PC-MDM';
function who(W,n){const x=W.users[n]||W.groups[n];if(ENB[n])return ENB[n];return(x&&x.ad&&W.srv&&W.srv.ad?W.srv.ad.nb:host(W))+'\\'+n}
function pname(W,raw){let n=raw.replace(/^"|"$/g,'').trim();n=n.replace(/^(builtin|nt authority|autorite nt|[a-z0-9-]+)\\/i,'');const l=low(n);
 if(ENR[l])return ENR[l];for(const k of [...Object.keys(W.users),...Object.keys(W.groups),'Système','Utilisateurs authentifiés','Tout le monde'])if(low(k)===l)return k;return null}
function rc(a){if(a.includes('CT'))return'F';if(a.includes('M'))return'M';const p=[];if(a.includes('LE'))p.push('RX');else if(a.includes('L'))p.push('R');else if(a.includes('AC'))p.push('RX');if(a.includes('E'))p.push('W');return p.join(',')}
function normP(W,raw){let p=raw.replace(/^"|"$/g,'').replace(/\//g,'\\').trim();if(/^[a-z]:$/i.test(p))p+='\\';if(!/^[a-z]:\\$/i.test(p))p=p.replace(/\\+$/,'');p=p[0].toUpperCase()+p.slice(1);return X.fold(W,p)||null}
function aclLines(W,p){const f=W.fs[p],dir=!f.file,L=[];
 for(const x of X.aclFull(W,p)){const fl=dir?(x.fl==null?'(OI)(CI)':x.fl):'',pre=(x.h?'(I)':'')+fl,nmx=who(W,x.w);
  if(x.d&&x.d.length)L.push(`${nmx}:${pre}(DENY)(${rc(x.d)})`);if(x.a&&x.a.length)L.push(`${nmx}:${pre}(${rc(x.a)})`)}return L}
function perm(spec){let fl=[],m;const re=/\((OI|CI|IO|NP|I)\)/gi;while((m=re.exec(spec)))fl.push(m[1].toUpperCase());let r=spec.replace(re,'').replace(/[()]/g,'').toUpperCase();if(!r)return null;
 const K={F:'CT',M:'M',RX:'LE',R:'L',W:'E'};let a=[];for(const t of r.split(',')){const k=K[t.trim()];if(!k)return null;a=X.tick(a,k)}return{a,fl:(fl.includes('OI')?'(OI)':'')+(fl.includes('CI')?'(CI)':''),np:fl.includes('NP')||fl.includes('IO')}}
function icacls(W,args,o){const ok1='Successfully processed 1 files; Failed processing 0 files',ko1='Successfully processed 0 files; Failed processing 1 files';
 if(!args.length){o.push('ICACLS name /save aclfile [/T] [/C] [/L] [/Q]','ICACLS name [/grant[:r] Sid:perm[...]] [/deny Sid:perm [...]] [/remove[:g|:d]] Sid[...]] [/inheritance:e|d|r] [/reset]','','    perm is a permission mask: F (full access), M (modify access), RX (read and execute access), R (read-only access), W (write-only access)','    (OI) object inherit, (CI) container inherit');return'Tape icacls suivi d’un dossier, par exemple : icacls D:\\Compta'}
 const p=normP(W,args[0]);if(!p){o.push(`${args[0]}: The system cannot find the file specified.`,ko1);return'Ce dossier n’existe pas. Vérifie le chemin (ex. D:\\Compta). Tu peux le créer avec mkdir D:\\Compta.'}
 const f=W.fs[p];if(!f.acl){o.push(`${p}: The request is not supported.`,ko1);return'Ce volume est en FAT32 : il n’a pas de droits NTFS, icacls ne peut rien y faire. (Message simplifié dans le simulateur.)'}
 if(args.length===1){const L=aclLines(W,p),pad=' '.repeat(p.length+1);o.push(...(L.length?L.map((l,i)=>(i?pad:p+' ')+l):[p+' ']),'',ok1);
  return(L.length?'Chaque ligne = un compte et ses droits. (I) = hérité du dossier parent ; (OI)(CI) = s’applique aussi aux fichiers et sous-dossiers ; F = Contrôle total, M = Modification, RX = Lecture et exécution, R = Lecture, W = Écriture ; (DENY) = Refuser. BUILTIN\\Administrators = Administrateurs, BUILTIN\\Users = Utilisateurs, NT AUTHORITY\\Authenticated Users = Utilisateurs authentifiés, Everyone = Tout le monde.':'Aucune ligne : plus personne n’a accès à ce dossier (même pas les administrateurs).')}
 let i=1,fr=[];const bad=x=>{o.push(`Invalid parameter "${x}"`);return'Paramètre non reconnu. Formes : /grant nom:(OI)(CI)M, /grant:r, /deny, /remove nom, /inheritance:d|r|e, /reset.'};
 while(i<args.length){const sw=low(args[i]);
  if(sw==='/grant'||sw==='/grant:r'||sw==='/deny'){const sp=args[i+1];if(!sp)return bad(args[i]);const c=sp.lastIndexOf(':');if(c<1)return bad(sp);const nm0=sp.slice(0,c),pm=perm(sp.slice(c+1));
    if(!pm){o.push(`Invalid parameter "${sp}"`);return`Droit « ${sp.slice(c+1)} » non reconnu : F, M, RX, R ou W, par exemple ${nm0}:(OI)(CI)M.`}
    const k=pname(W,nm0);if(!k){o.push(`${nm0.replace(/"/g,'')}: No mapping between account names and security IDs was done.`,ko1);return`Le compte ou groupe « ${esc(nm0.replace(/"/g,''))} » n’existe pas. Vérifie l’orthographe (crée-le d’abord dans Gestion de l’ordinateur).`}
    let e=f.acl.find(x=>x.w===k);if(!e){e={w:k,a:[],d:[]};f.acl.push(e)}
    if(sw==='/deny'){for(const x of pm.a)e.d=X.tick(e.d,x);fr.push(`Refuser ${rc(pm.a)} pour ${k}`)}else{e.a=sw==='/grant:r'?pm.a.slice():[...new Set([...e.a,...pm.a])];fr.push(`${sw==='/grant:r'?'Remplacé par':'Ajouté'} ${rc(e.a)} pour ${k}`)}
    if(!f.file){if(pm.fl==='(OI)(CI)')delete e.fl;else{e.fl=pm.fl;fr.push(pm.fl?`⚠ avec seulement ${pm.fl}, le droit passe ${pm.fl==='(CI)'?'aux sous-dossiers mais pas aux fichiers':'aux fichiers mais pas aux sous-dossiers'} : en général, mets (OI)(CI) sur un dossier`:'⚠ sans (OI)(CI), le droit ne vaut que pour le dossier lui-même, pas pour ce qu’il contient : mets toujours (OI)(CI) sur un dossier')}if(pm.np)fr.push('(NP) et (IO) ne sont pas gérés par le simulateur : ignorés')}
    i+=2;continue}
  if(sw.startsWith('/remove')){const nm0=args[i+1];if(!nm0)return bad(args[i]);const k=pname(W,nm0);if(!k){o.push(`${nm0.replace(/"/g,'')}: No mapping between account names and security IDs was done.`,ko1);return'Compte ou groupe introuvable.'}
    const e=f.acl.find(x=>x.w===k);if(e){if(sw==='/remove:g')e.a=[];else if(sw==='/remove:d')e.d=[];else{e.a=[];e.d=[]}if(!e.a.length&&!e.d.length)f.acl=f.acl.filter(x=>x!==e)}
    fr.push(e?`Lignes explicites de ${k} retirées`:`${k} n’avait pas de ligne explicite (une ligne héritée ne se retire pas : coupe d’abord l’héritage)`);i+=2;continue}
  if(sw==='/inheritance:d'){if(f.inh){for(const x of X.aclFull(W,p).filter(x=>x.h)){let e=f.acl.find(y=>y.w===x.w);if(!e){e={w:x.w,a:[],d:[]};f.acl.push(e)}for(const q of x.a)e.a=X.tick(e.a,q);for(const q of x.d)e.d=X.tick(e.d,q)}}f.inh=0;fr.push('Héritage désactivé : les droits hérités ont été copiés en droits explicites (comme « Convertir »)');i++;continue}
  if(sw==='/inheritance:r'){f.inh=0;fr.push('Héritage désactivé et droits hérités supprimés (comme « Supprimer »)');i++;continue}
  if(sw==='/inheritance:e'){f.inh=1;fr.push('Héritage réactivé');i++;continue}
  if(sw==='/reset'){f.acl=[];f.inh=1;fr.push('Droits remis par défaut : plus de droits explicites, héritage réactivé');i++;continue}
  if(sw==='/t'||sw==='/c'||sw==='/q'){i++;continue}
  return bad(args[i])}
 o.push(`processed file: ${p}`,ok1);return fr.join(' · ')+'. Vérifie avec : icacls '+p}
function arun(W,line){const A=W.acmd=W.acmd||{out:[],fr:''},o=[`C:\\Windows\\system32>${line}`];const t=line.trim(),tok=(t.match(/(?:"[^"]*"|\S)+/g)||[]),cmd=low(tok[0]||''),args=tok.slice(1);let fr='';
 if(!t){}else if(cmd==='cls'){A.out=[];A.fr='';return}
 else if(cmd==='hostname')o.push(host(W));
 else if(cmd==='icacls')fr=icacls(W,args,o);
 else if(cmd==='mkdir'||cmd==='md'){const raw=(args[0]||'').replace(/"/g,'').replace(/\//g,'\\').replace(/\\+$/,''),i=raw.lastIndexOf('\\'),par=X.fold(W,i===2?raw.slice(0,3):raw.slice(0,i)),nm=raw.slice(i+1);
  if(!raw||!par||!nm){o.push('The system cannot find the path specified.');fr='Le dossier parent n’existe pas (ex. mkdir D:\\Compta).'}else{const q=(par.endsWith('\\')?par:par+'\\')+nm;if(X.fold(W,q)){o.push(`A subdirectory or file ${raw} already exists.`);fr='Ce dossier existe déjà.'}else{W.fs[q]={acl:W.fs[par].acl?[]:null,inh:1,file:0};fr=`Dossier ${q} créé : il hérite des droits de ${par}. Regarde-les avec icacls ${q}.`}}}
 else{o.push(`'${tok[0]}' is not recognized as an internal or external command,`,'operable program or batch file.');fr='Ici : icacls, mkdir, hostname, cls.'}
 A.out=[...A.out,...o,''].slice(-300);A.fr=fr}
VIEWS.acmd=()=>{const W=Wany(),A=W.acmd||{out:[],fr:''};return{t:`Administrateur : Invite de commandes — ${host(W)}`,w:620,b:`<pre class="wd-term">${esc(A.out.join('\n'))}C:\\Windows\\system32&gt;</pre><div class="wd-acts"><input data-f="c" class="wd-cmd" placeholder="ex. icacls D:\\Compta" autocomplete="off" spellcheck="false"> ${btn('Entrée','acmdrun',' data-enter')}</div>${A.fr?`<p class="wd-fr">🇫🇷 ${esc(A.fr)}</p>`:''}<p class="wd-tip">icacls D:\\Dossier · /grant nom:(OI)(CI)M · /grant:r · /deny nom:(OI)(CI)W · /remove nom · /inheritance:d · /inheritance:r · /reset · mkdir · cls</p>`}};
EXT_ACTS.push((w,a,el,v,box)=>{if(a!=='acmdrun')return false;const W=Wany();arun(W,val(box,'c'));setTimeout(()=>{const i=document.querySelector(`.wd-win[data-w="${w.id}"] [data-f="c"]`);if(i){i.focus();const t=document.querySelector(`.wd-win[data-w="${w.id}"] .wd-term`);if(t)t.scrollTop=t.scrollHeight}},0);return true});

/* ---------- missions ---------- */
const hasZ=(W,z)=>W.srv.dnsd.z.find(x=>low(x.n)===z);
const rec=(W,z,nm,t,v)=>{const Z=hasZ(W,z);return Z&&Z.r.some(r=>low(r.n)===nm&&r.t===t&&(!v||low(r.v).replace(/\.$/,'')===v))};
const scOf=W=>W.srv.dhcp.sc.find(x=>net(x.s,x.mask)===n(LAN));
const B=[['sm','🗄 Gestionnaire de serveur'],['cmd','💻 Invite de commandes (CLI-W11)'],['sys','⚙ Propriétés système (CLI-W11)']];
const T_S1=[
 ['Renomme le serveur <b>SRV-DC1</b>',W=>W.srv.name==='SRV-DC1'?R(1):R(0),'Le nom se change dans Gestionnaire de serveur > Serveur local.','Serveur local → clic sur le nom bleu → tape SRV-DC1 → OK.'],
 ['Adresse IP fixe 192.168.10.10/24, passerelle 192.168.10.254',W=>{const S=W.srv;if(S.ipm!=='static')return R(0,'Le serveur est encore en DHCP : un serveur doit avoir une adresse fixe.');if(S.ip!=='192.168.10.10')return R(0,`Adresse ${esc(S.ip)} au lieu de 192.168.10.10.`);if(mlen(S.mask)!==24)return R(0,'Le masque doit être 255.255.255.0 (/24).');if(S.gw!=='192.168.10.254')return R(0,'La passerelle doit être 192.168.10.254.');return R(1)},'Serveur local > Ethernet : Propriétés IPv4.','Clic sur la ligne Ethernet bleue → « Utiliser l’adresse IP suivante » → 192.168.10.10, 255.255.255.0, 192.168.10.254.'],
 ['DNS préféré : le serveur lui-même (127.0.0.1 ou 192.168.10.10)',W=>['127.0.0.1','192.168.10.10'].includes(W.srv.dns[0])?R(1):R(0,W.srv.dns[0]?`DNS préféré : ${esc(W.srv.dns[0])}.`:''),'Le futur serveur DNS doit s’interroger lui-même.','Même fenêtre IPv4 : Serveur DNS préféré = 127.0.0.1.']];
MISS.push(
 {id:'s1',srv:1,t:'S1 · Préparer le serveur',ctx:'Un Windows Server 2022 vient d’être installé (nom automatique, adresse par DHCP). Avant d’installer des rôles, donne-lui un nom et une adresse fixe. Plan : réseau 192.168.10.0/24, serveur .10, routeur .254.',start:()=>W0(),open:['sm'],btns:B,tasks:T_S1,fin:'Un serveur a toujours une adresse fixe : les postes doivent le retrouver à la même adresse (cours DHCP).'},
 {id:'s2',srv:1,t:'S2 · Serveur DHCP',ctx:'Installe le rôle Serveur DHCP et crée l’étendue « LAN » : de 192.168.10.50 à 192.168.10.200 (/24), en excluant .50 à .59 (imprimantes), bail de 8 jours, options : routeur 192.168.10.254, DNS 192.168.10.10, domaine tssr.lan. Puis teste depuis CLI-W11.',
  start:()=>solS1(W0()),open:['sm','cmd'],btns:B,tasks:[
  ['Installe le rôle <b>Serveur DHCP</b>',W=>W.srv.roles.dhcp?R(1):R(0),'Les rôles s’ajoutent avec l’assistant du Gestionnaire de serveur.','Gérer ▸ Ajouter des rôles et fonctionnalités → coche Serveur DHCP → Installer.'],
  ['Étendue 192.168.10.50 → 192.168.10.200 /24, exclusion .50 à .59, bail 8 jours',W=>{const sc=scOf(W);if(!sc)return R(0,W.srv.dhcp.sc.length?'L’étendue n’est pas sur le réseau 192.168.10.0/24.':'');if(sc.s!=='192.168.10.50'||sc.e!=='192.168.10.200')return R(0,`Plage ${esc(sc.s)} → ${esc(sc.e)} au lieu de .50 → .200.`);if(mlen(sc.mask)!==24)return R(0,'Longueur 24 attendue.');if(!sc.ex.some(([a,b])=>a==='192.168.10.50'&&b==='192.168.10.59'))return R(0,'Il manque l’exclusion 192.168.10.50 → 192.168.10.59 (Pool d’adresses).');if(sc.lease!==8)return R(0,`Bail de ${sc.lease} jour(s) au lieu de 8.`);return R(1)},'Une étendue = la plage d’adresses que le serveur peut distribuer. Une exclusion = des adresses de la plage qu’il ne donne pas.','Outils ▸ DHCP → IPv4 → Nouvelle étendue… → début .50, fin .200, longueur 24, exclusion .50 → .59, bail 8.'],
  ['Options 003 routeur, 006 DNS, 015 domaine',W=>{const sc=scOf(W);if(!sc)return R(0);const o=sc.opt;if(o[3]!=='192.168.10.254')return R(0,'Option 003 (routeur) : 192.168.10.254.');if(!(o[6]||[]).includes('192.168.10.10'))return R(0,'Option 006 (DNS) : 192.168.10.10.');if(low(o[15])!=='tssr.lan')return R(0,'Option 015 (nom de domaine) : tssr.lan.');return R(1)},'Le DHCP envoie aussi la passerelle et le DNS (cours : « d’autres informations sur le réseau »).','Dans l’assistant, ou dans « Options d’étendue » → Configurer les options.'],
  ['L’étendue est <b>active</b>',W=>{const sc=scOf(W);return sc&&sc.on?R(1):R(0,sc?'L’étendue est inactive : clic sur l’étendue → Activer.':'')},'Une étendue inactive ne distribue rien.','Clic sur l’étendue → Activer.'],
  ['Sur CLI-W11 : <code>ipconfig /renew</code> donne une adresse de l’étendue (pas une exclue)',W=>{const c=W.cli,x=n(c.ip);if(!c.ok.renew||x==null||c.ip.startsWith('169.254'))return R(0,c.ip.startsWith('169.254')?'Le poste a une adresse APIPA (169.254) : aucun serveur DHCP n’a répondu.':'');if(x<n('192.168.10.60')||x>n('192.168.10.200'))return R(0,`Le poste a ${esc(c.ip)} : hors de la plage distribuable.`);return R(1)},'Le poste demande une adresse avec Discover, Offer, Request, Ack.','Ouvre l’invite de commandes de CLI-W11 → ipconfig /renew, puis ipconfig /all pour voir le serveur DHCP et le DNS reçus.']],
  fin:'Regarde « Baux d’adresses » dans la console DHCP : le bail de CLI-W11 y apparaît, avec son adresse MAC.'},
 {id:'s3',srv:1,t:'S3 · Réservation DHCP',ctx:'Le poste CLI-W11 doit toujours recevoir 192.168.10.150. Trouve son adresse MAC, crée une réservation, puis vérifie depuis le poste.',
  start:()=>lease(solS2(solS1(W0()))),open:['cmd'],btns:[['dhcp','📋 Console DHCP'],...B],tasks:[
  ['Réservation 192.168.10.150 pour la MAC de CLI-W11',W=>{const sc=scOf(W);const r=sc&&sc.res.find(x=>macN(x.mac)===macN(W.cli.mac));if(!r)return R(0,sc&&sc.res.length?'La réservation n’a pas la bonne adresse MAC (regarde ipconfig /all sur le poste).':'');return r.ip==='192.168.10.150'?R(1):R(0,`La réservation donne ${esc(r.ip)} au lieu de 192.168.10.150.`)},'Une réservation = l’association d’une adresse MAC à une adresse IP (cours). La MAC se lit avec ipconfig /all (Physical Address).','Console DHCP → étendue → Réservations → Nouvelle réservation… → nom CLI-W11, IP 192.168.10.150, MAC du poste.'],
  ['Le poste a reçu 192.168.10.150',W=>W.cli.ip==='192.168.10.150'?R(1):R(0,W.cli.ip?`Le poste a encore ${esc(W.cli.ip)} : il garde son bail tant qu’il ne le redemande pas.`:''),'Le poste doit refaire une demande au serveur.','ipconfig /release puis ipconfig /renew.']],
  fin:'Dans « Baux d’adresses », le bail apparaît comme « Réservation (active) ».'},
 {id:'s4',srv:1,t:'S4 · Serveur DNS',ctx:'Installe le rôle Serveur DNS. Crée la zone directe tssr.lan avec srv-dc1 (.10), srv-lnx (.20) et l’alias intranet → srv-lnx ; puis la zone inversée 192.168.10 avec les PTR. Teste avec nslookup depuis CLI-W11 (il reçoit déjà le DNS .10 par DHCP).',
  start:()=>lease(solS2(solS1(W0()))),open:['sm','cmd'],btns:[['dns','🔤 Gestionnaire DNS'],...B],tasks:[
  ['Installe le rôle <b>Serveur DNS</b>',W=>W.srv.roles.dns?R(1):R(0),'Même assistant que pour DHCP.','Gérer ▸ Ajouter des rôles et fonctionnalités → Serveur DNS → Installer.'],
  ['Zone de recherche directe <b>tssr.lan</b> avec srv-dc1 → .10 et srv-lnx → .20 (A)',W=>{if(!hasZ(W,'tssr.lan'))return R(0);for(const [h,ip] of [['srv-dc1','192.168.10.10'],['srv-lnx','192.168.10.20']])if(!rec(W,'tssr.lan',h,'A',ip))return R(0,`Il manque l’hôte (A) ${h} → ${ip}.`);return R(1)},'Une zone = les noms dont ce serveur fait autorité. L’enregistrement A relie un nom à une adresse IPv4 (cours).','Outils ▸ DNS → Zones de recherche directes → Nouvelle zone… → tssr.lan ; puis clic sur la zone → Nouvel hôte (A).'],
  ['Alias <b>intranet</b> → srv-lnx.tssr.lan (CNAME)',W=>rec(W,'tssr.lan','intranet','CNAME','srv-lnx.tssr.lan')?R(1):R(0),'CNAME = un nom qui est l’alias d’un autre nom.','Zone tssr.lan → Nouvel alias (CNAME)… → intranet → srv-lnx.tssr.lan.'],
  ['Zone inversée 192.168.10 avec les PTR de .10 et .20',W=>{const z='10.168.192.in-addr.arpa';if(!hasZ(W,z))return R(0,W.srv.dnsd.z.some(x=>x.rev)?'La zone inversée doit être 10.168.192.in-addr.arpa (ID réseau 192.168.10).':'');for(const [o,h] of [['10','srv-dc1.tssr.lan'],['20','srv-lnx.tssr.lan']])if(!rec(W,z,o,'PTR',h))return R(0,`Il manque le PTR ${o} → ${h}.`);return R(1)},'PTR = associer une adresse IP à un nom (résolution inverse).','Zones de recherche inversée → Nouvelle zone… → ID réseau 192.168.10 ; puis Nouveau pointeur (PTR) pour 10 et 20. Astuce : la case « Créer un pointeur PTR associé » quand tu crées un hôte.'],
  ['Sur CLI-W11 : <code>nslookup intranet.tssr.lan</code> et <code>nslookup 192.168.10.20</code> réussissent',W=>{const o=W.cli.ok;if(!o['ns:intranet.tssr.lan'])return R(0,o['ns:192.168.10.20']?'Reste nslookup intranet.tssr.lan.':'');if(!o['ns:192.168.10.20'])return R(0,'Reste nslookup 192.168.10.20 (résolution inverse).');return R(1)},'Teste depuis le poste, comme un utilisateur.','Invite de commandes de CLI-W11 → nslookup intranet.tssr.lan puis nslookup 192.168.10.20.']],
  fin:'nslookup montre « Aliases » pour intranet : le serveur a suivi le CNAME jusqu’à l’enregistrement A de srv-lnx.'},
 {id:'s5',srv:1,later:1,t:'S5 · Active Directory (hors cours)',ctx:'Hors cours (vérifié sur Microsoft Learn). Crée le domaine tssr.lan sur SRV-DC1, une unité d’organisation Compta avec l’utilisatrice Julie Martin (j.martin) et le groupe global GG_Compta, puis joins CLI-W11 au domaine.',
  start:()=>lease(solS2(solS1(W0()))),open:['sm'],btns:[['aduc','👥 Utilisateurs et ordinateurs AD'],['dhcp','📋 Console DHCP'],...B],tasks:[
  ['Installe <b>Services AD DS</b> et promeus le serveur : nouvelle forêt <b>tssr.lan</b>',W=>W.srv.ad&&W.srv.ad.dom==='tssr.lan'?R(1):R(0,W.srv.ad?`Le domaine s’appelle ${esc(W.srv.ad.dom)}.`:W.srv.roles.adds?'Le rôle est installé : il reste à promouvoir le serveur (lien jaune dans le Gestionnaire de serveur).':''),'Un contrôleur de domaine = un serveur qui héberge Active Directory. Il faut d’abord le rôle, puis la promotion.','Gérer ▸ Ajouter des rôles → Services AD DS → Installer ; puis « Promouvoir ce serveur… » → Ajouter une nouvelle forêt → tssr.lan → mot de passe DSRM complexe.'],
  ['Le serveur DHCP est autorisé dans AD',W=>W.srv.ad&&W.srv.dhcp.auth?R(1):R(0,W.srv.ad?'Depuis la promotion, le DHCP doit être autorisé, sinon il ne distribue plus rien.':''),'Dans un domaine, un serveur DHCP non autorisé ne répond pas (protection contre les serveurs DHCP pirates).','Console DHCP → clic sur le nom du serveur → Autoriser.'],
  ['Unité d’organisation <b>Compta</b> à la racine du domaine',W=>W.srv.ad&&W.srv.ad.ous.includes('Compta')?R(1):R(0),'Une UO range les objets pour leur appliquer des GPO et déléguer leur gestion.','Utilisateurs et ordinateurs AD → clic sur tssr.lan → Nouveau ▸ Unité d’organisation → Compta.'],
  ['Utilisatrice <b>Julie Martin</b> (j.martin) dans Compta',W=>{const A=W.srv.ad;const u=A&&A.o.find(x=>x.t==='u'&&low(x.l)==='j.martin');if(!u)return R(0);return u.c==='Compta'?R(1):R(0,`j.martin est dans ${esc(u.c||'la racine')} au lieu de Compta.`)},'Crée l’utilisateur dans l’UO, pas dans Users.','Clic sur Compta → Nouveau ▸ Utilisateur → Julie / Martin / j.martin → mot de passe complexe.'],
  ['Groupe global <b>GG_Compta</b> dans Compta, avec Julie Martin',W=>{const A=W.srv.ad;const g=A&&A.o.find(x=>x.t==='g'&&low(x.n)==='gg_compta');if(!g)return R(0);if(g.sc!=='Globale')return R(0,`Étendue ${esc(g.sc)} : il faut Globale (méthode AGDLP : les comptes vont dans des groupes globaux).`);if(g.c!=='Compta')return R(0,'Le groupe doit être dans l’UO Compta.');return g.m.includes('Julie Martin')?R(1):R(0,'Julie Martin n’est pas membre de GG_Compta.')},'AGDLP : comptes → groupes Globaux → groupes Domaine Local → autorisations.','Compta → Nouveau ▸ Groupe → GG_Compta, Globale, Sécurité ; puis Propriétés (membres) → j.martin → Ajouter.'],
  ['CLI-W11 est membre du domaine tssr.lan',W=>W.cli.dom==='tssr.lan'?R(1):R(0),'Pour trouver le contrôleur de domaine, le poste utilise le DNS : son DNS doit être SRV-DC1.','Propriétés système (CLI-W11) → Modifier… → Domaine : tssr.lan → Administrateur + mot de passe choisi à la promotion. Si « impossible de contacter un contrôleur » : ipconfig /all, regarde DNS Servers.']],
  fin:'Le poste apparaît dans le conteneur Computers. Les droits NTFS se donneront maintenant à GG_Compta (via un groupe domaine local, AGDLP).'},
 {id:'s6',srv:1,t:'S6 · Dépannage : « je n’arrive pas sur l’intranet »',ctx:'Ticket de CLI-W11 : « Je n’arrive pas à ouvrir intranet.tssr.lan ». Diagnostique depuis le poste (ipconfig /all, nslookup), trouve la cause sur le serveur, répare, puis reteste.',
  start:()=>{const W=lease(solS4(solS2(solS1(W0()))));const f=Math.floor(Math.random()*4);const sc=W.srv.dhcp.sc[0];W.cli.ok={};
   if(f===0){sc.on=0;Object.assign(W.cli,{ip:'169.254.88.14',mask:'255.255.0.0',gw:'',dns:[],sfx:''});sc.bx=[]}
   else if(f===1){sc.opt[6]=['192.168.10.1'];lease(W)}
   else if(f===2){W.srv.dnsd.z[0].r=W.srv.dnsd.z[0].r.filter(r=>r.n!=='srv-lnx')}
   else{sc.ex=[['192.168.10.50','192.168.10.200']];sc.bx=[];Object.assign(W.cli,{ip:'169.254.88.14',mask:'255.255.0.0',gw:'',dns:[],sfx:''})}
   return W},open:['cmd'],btns:[['dhcp','📋 Console DHCP'],['dns','🔤 Gestionnaire DNS'],...B],tasks:[
  ['Le poste reçoit une adresse DHCP valide (<code>ipconfig /renew</code>)',W=>{const c=W.cli;if(c.ip.startsWith('169.254')||!c.ip)return R(0,'Le poste n’a pas d’adresse valide.');return R(1)},'169.254.x.x = APIPA : aucun serveur DHCP n’a répondu. Regarde l’état de l’étendue et ses exclusions.','Console DHCP : étendue active ? Pool d’adresses : une exclusion couvre-t-elle toute la plage ? Répare puis ipconfig /renew.'],
  ['Le poste utilise le bon DNS (192.168.10.10)',W=>(W.cli.dns||[])[0]==='192.168.10.10'?R(1):R(0,W.cli.dns&&W.cli.dns[0]?`Le poste interroge ${esc(W.cli.dns[0])}.`:''),'Le serveur DNS du poste vient de l’option 006 du DHCP.','Options d’étendue → 006 = 192.168.10.10, puis ipconfig /renew sur le poste.'],
  ['<code>nslookup intranet.tssr.lan</code> réussit depuis le poste',W=>{const r=lookup(W,(W.cli.dns||[])[0],'intranet.tssr.lan');if(r.err)return R(0,'Le nom ne se résout toujours pas.');return W.cli.ok['ns:intranet.tssr.lan']?R(1):R(0,'Côté serveur c’est réparé : reteste avec nslookup sur le poste.')},'intranet est un alias de srv-lnx : il faut aussi l’enregistrement A de srv-lnx.','Gestionnaire DNS → tssr.lan : srv-lnx (A) → 192.168.10.20 existe-t-il ?']],
  fin:'Méthode : symptôme → tests sur le poste (ipconfig /all, nslookup) → cause sur le serveur → correction → nouveau test. Écris-le dans ta fiche d’intervention.'});
const X2=X;
/* S8 « Journée de technicien » (15/12/2026, demande de Dimitri) : un ticket qui enchaîne serveur, DHCP, DNS, comptes et groupes locaux, NTFS, partage, test depuis le poste.
   Sans Active Directory (pas encore vu en cours) : comptes et groupe locaux du serveur. Valeurs différentes de S1 à S4 pour ne pas refaire de mémoire. */
function s8start(){const W=W0(),b=X2.base();Object.assign(W,{users:b.users,groups:b.groups,disks:b.disks,fs:b.fs});X2.addDisk(W);
 W.users.stagiaire={fn:'Stagiaire',dis:0};W.groups.Utilisateurs.m.push('stagiaire');return W}
const P8='D:\\Compta',fd8=W=>X2.fold(W,P8),G8=W=>W.groups[Object.keys(W.groups).find(k=>low(k)==='g_compta')],U8=W=>Object.keys(W.users).find(k=>low(k)==='compta1');
MISS.push({id:'s8',srv:1,t:'S8 · Journée de technicien (tout enchaîné)',ctx:'Ticket : « Le service Compta arrive lundi. Prépare le serveur : nom SRV-DC1, adresse 192.168.10.10/24, passerelle .254, DNS lui-même. DHCP : étendue « Compta » de 192.168.10.100 à 192.168.10.199, bail 4 jours, options routeur .254, DNS .10, domaine tssr.lan. DNS : zone tssr.lan avec srv-dc1 (.10) et l’alias fichiers → srv-dc1. Crée le compte compta1 et le groupe G_Compta. Dossier D:\\Compta modifiable par G_Compta seulement (stagiaire ne doit rien voir), partagé sous le nom Compta. Vérifie depuis CLI-W11. » Conseil : fais-la en 🎓 mode examen (45 min), comme à l’ECF.',
 start:s8start,open:['sm'],btns:[['sm','🗄 Gestionnaire de serveur'],['cm','🖥 Gestion de l’ordinateur'],['ex','📁 Explorateur'],['acmd','⌨ Invite de commandes (admin, SRV-DC1)'],['cmd','💻 Invite de commandes (CLI-W11)']],tasks:[
 ...T_S1,
 ['DHCP : étendue 192.168.10.100 → .199 /24, bail 4 jours, active',W=>{if(!W.srv.roles.dhcp)return R(0,'Le rôle Serveur DHCP n’est pas installé.');const sc=scOf(W);if(!sc)return R(0);if(sc.s!=='192.168.10.100'||sc.e!=='192.168.10.199')return R(0,`Plage ${esc(sc.s)} → ${esc(sc.e)} au lieu de .100 → .199.`);if(mlen(sc.mask)!==24)return R(0,'Longueur 24 attendue.');if(sc.lease!==4)return R(0,`Bail de ${sc.lease} jour(s) au lieu de 4.`);return sc.on?R(1):R(0,'L’étendue est inactive.')},'Rôle DHCP, puis une étendue = la plage distribuée.','Gérer ▸ Ajouter des rôles → Serveur DHCP ; Outils ▸ DHCP → IPv4 → Nouvelle étendue… → .100, .199, 24, bail 4, active.'],
 ['DHCP : options 003 routeur, 006 DNS, 015 domaine',W=>{const sc=scOf(W);if(!sc)return R(0);const o=sc.opt;if(o[3]!=='192.168.10.254')return R(0,'003 = 192.168.10.254.');if(!(o[6]||[]).includes('192.168.10.10'))return R(0,'006 = 192.168.10.10.');return low(o[15])==='tssr.lan'?R(1):R(0,'015 = tssr.lan.')},'Les options donnent aux postes la passerelle, le DNS et le domaine.','Dans l’assistant, ou Options d’étendue → Configurer les options.'],
 ['DNS : zone tssr.lan, srv-dc1 → .10 (A) et alias <b>fichiers</b> → srv-dc1 (CNAME)',W=>{if(!W.srv.roles.dns)return R(0,'Le rôle Serveur DNS n’est pas installé.');if(!hasZ(W,'tssr.lan'))return R(0,'Il manque la zone de recherche directe tssr.lan.');if(!rec(W,'tssr.lan','srv-dc1','A','192.168.10.10'))return R(0,'Il manque l’hôte (A) srv-dc1 → 192.168.10.10.');return rec(W,'tssr.lan','fichiers','CNAME','srv-dc1.tssr.lan')?R(1):R(0,'Il manque l’alias (CNAME) fichiers → srv-dc1.tssr.lan.')},'A = nom → adresse ; CNAME = un nom qui en désigne un autre.','Rôle Serveur DNS ; Outils ▸ DNS → Nouvelle zone tssr.lan → Nouvel hôte srv-dc1 → Nouvel alias fichiers → srv-dc1.tssr.lan.'],
 ['Compte <b>compta1</b> (actif) membre du groupe <b>G_Compta</b>',W=>{const u=U8(W),g=G8(W);if(!u)return R(0);if(W.users[u].dis)return R(0,'Le compte compta1 est désactivé.');if(!g)return R(0,'Le groupe G_Compta n’existe pas.');return g.m.includes(u)?R(1):R(0,'compta1 n’est pas membre de G_Compta.')},'Comptes et groupes locaux : Gestion de l’ordinateur.','Gestion de l’ordinateur → Utilisateurs → Nouvel utilisateur compta1 ; Groupes → Nouveau groupe G_Compta → Ajouter compta1.'],
 ['NTFS de D:\\Compta : G_Compta en Modification, stagiaire sans accès',W=>{const p=fd8(W);if(!p)return R(0,'Le dossier D:\\Compta n’existe pas encore.');const u=U8(W);if(!u||!G8(W))return R(0,'Crée d’abord compta1 et G_Compta.');
   const a=(W.fs[p].acl||[]).find(x=>low(x.w)==='g_compta');if(!a||!a.a.includes('M')||a.a.includes('CT'))return R(0,'G_Compta doit avoir Modification (pas Contrôle total).');
   if(!X2.can(W,u,p,'ecrire'))return R(0,'compta1 ne peut pas écrire : '+X2.why(W,u,p,'ecrire')+'.');if(X2.can(W,'stagiaire',p,'lire'))return R(0,'stagiaire peut encore lire : '+X2.why(W,'stagiaire',p,'lire')+'.');return R(1)},
  'Le dossier hérite de D:\\ (Utilisateurs authentifiés, Utilisateurs) : il faut couper l’héritage et retirer ces lignes.','Explorateur → D: → Nouveau dossier Compta → Propriétés → Sécurité → Avancé → Désactiver l’héritage → Convertir ; retire Utilisateurs et Utilisateurs authentifiés ; Modifier… → Ajouter G_Compta → Modification. En ligne de commande (invite admin) : icacls D:\\Compta /inheritance:d, puis /remove Users, /remove "Authenticated Users", puis /grant G_Compta:(OI)(CI)M.'],
 ['Partage <b>Compta</b> : Tout le monde retiré, G_Compta en Modifier',W=>{const p=fd8(W),u=U8(W);if(!p||!W.fs[p].sh)return R(0);const sh=W.fs[p].sh;if(low(sh.name)!=='compta')return R(0,`Le partage s’appelle « ${esc(sh.name)} » au lieu de Compta.`);if(sh.acl.some(a=>a.w==='Tout le monde'))return R(0,'Tout le monde est encore dans les autorisations du partage.');
   if(!u||!X2.canNet(W,u,p,'ecrire'))return R(0,'Par le réseau, compta1 ne peut pas modifier : G_Compta doit avoir Modifier sur le partage.');return R(1)},'Par le réseau : partage ET NTFS, le plus restrictif gagne.','Propriétés → Partage → Partage avancé → Partager ce dossier → Autorisations → retire Tout le monde → Ajouter G_Compta → Modifier.'],
 ['Sur CLI-W11 : <code>ipconfig /renew</code> donne une adresse .100 à .199, puis <code>nslookup fichiers.tssr.lan</code> réussit',W=>{const c=W.cli,x=n(c.ip);if(!c.ok.renew||x==null||c.ip.startsWith('169.254')||x<n('192.168.10.100')||x>n('192.168.10.199'))return R(0,c.ip&&c.ip.startsWith('169.254')?'Le poste a une adresse APIPA (169.254) : aucun serveur DHCP n’a répondu.':'');return c.ok['ns:fichiers.tssr.lan']?R(1):R(0,'Adresse reçue : reste nslookup fichiers.tssr.lan.')},'On termine toujours par un test côté utilisateur.','Invite de commandes de CLI-W11 → ipconfig /renew → ipconfig /all (regarde DHCP Server et DNS Servers) → nslookup fichiers.tssr.lan.']],
 fin:'Tout le ticket est fait. Note dans ta fiche d’intervention : demande, actions (rôles, étendue, zone, comptes, droits, partage), tests réalisés et leurs résultats.'});
window.SRVSIM={arun,icacls,s8start,syncAD,solS5,dhcpFor,lookup,run,promote,W0,solS1,solS2,solS4,lease};
const st=document.createElement('style');st.textContent=`.wd-term{background:#0c0c0c;color:#ccc;font:12px/1.35 Consolas,monospace;padding:8px;height:260px;overflow:auto;margin:0;white-space:pre-wrap}.wd-cmd{flex:1;min-width:200px;font:13px Consolas,monospace;padding:4px;color:light-dark(#0b5fc4,#0b5fc4);font-weight:700}.wd-fr{border-left:4px solid #0067c0;padding:4px 8px;background:#fff}.wd-a{color:#0067c0;text-decoration:underline;cursor:pointer}`;document.head.appendChild(st);
})();
