/*CISCOLIB_FIN*/
return L})();
const g=id=>document.getElementById(id);
const MODES={
 ue:{n:'Mode utilisateur (User EXEC)',p:'Switch>',e:'connexion console, Telnet ou SSH',from:null},
 pe:{n:'Mode privilégié (Privileged EXEC)',p:'Switch#',e:'enable',from:'ue'},
 gc:{n:'Configuration globale',p:'Switch(config)#',e:'configure terminal',from:'pe'},
 if:{n:'Configuration d\'interface',p:'(config-if)#',e:'interface g0/1  (ou interface vlan 10)',from:'gc'},
 ifr:{n:'Plage d\'interfaces',p:'(config-if-range)#',e:'interface range f0/1 - 24',from:'gc'},
 sif:{n:'Sous-interface',p:'(config-subif)#',e:'interface g0/0.10',from:'gc'},
 line:{n:'Configuration de ligne',p:'(config-line)#',e:'line console 0  ou  line vty 0 15',from:'gc'},
 vlan:{n:'Configuration de VLAN',p:'(config-vlan)#',e:'vlan 10',from:'gc'},
 rtr:{n:'Protocole de routage',p:'(config-router)#',e:'router ospf 1 / router eigrp 100 / router rip',from:'gc'},
 rtr6:{n:'OSPFv3',p:'(config-rtr)#',e:'ipv6 router ospf 10',from:'gc'},
 dhcp:{n:'Pool DHCP',p:'(dhcp-config)#',e:'ip dhcp pool NOM',from:'gc'},
 dhcp6:{n:'Pool DHCPv6',p:'(config-dhcpv6)#',e:'ipv6 dhcp pool NOM',from:'gc'},
 nacl:{n:'ACL nommée',p:'(config-std-nacl)# / (config-ext-nacl)#',e:'ip access-list standard|extended NOM',from:'gc'},
 acl6:{n:'ACL IPv6',p:'(config-ipv6-acl)#',e:'ipv6 access-list NOM',from:'gc'},
 radius:{n:'Serveur RADIUS',p:'(config-radius-server)#',e:'radius server NOM',from:'gc'},
 rommon:{n:'ROMMON / chargeur de démarrage',p:'rommon 1 >  ou  switch:',e:'interrompre le démarrage (Ctrl+Pause, ou bouton Mode sur un switch)',from:null},
 af:{n:'Address-family EIGRP nommé',p:'(config-router-af)#',e:'address-family ipv4 unicast autonomous-system 100',from:'rtr'},
 mst:{n:'Région MST',p:'(config-mst)#',e:'spanning-tree mst configuration',from:'gc'},
 ipsla:{n:'Sonde IP SLA',p:'(config-ip-sla)#',e:'ip sla 1',from:'gc'},
 cmap:{n:'Class-map (QoS)',p:'(config-cmap)#',e:'class-map match-any NOM',from:'gc'},
 pmap:{n:'Policy-map',p:'(config-pmap)#',e:'policy-map NOM',from:'gc'},
 pmapc:{n:'Classe d\'une policy-map',p:'(config-pmap-c)#',e:'class NOM',from:'pmap'},
 asa:{n:'ASA : configuration globale',p:'ciscoasa(config)#',e:'enable puis configure terminal (sur l\'ASA)',from:null},
 asaif:{n:'ASA : interface',p:'ciscoasa(config-if)#',e:'interface g1/1',from:'asa'},
 asaobj:{n:'ASA : objet réseau',p:'(config-network-object)#',e:'object network NOM',from:'asa'},
 wlc:{n:'Contrôleur AireOS',p:'(Cisco Controller) >',e:'connexion console ou SSH au contrôleur',from:null},
 wlan9800:{n:'WLAN (Catalyst 9800)',p:'(config-wlan)#',e:'wlan PROFIL 1 SSID',from:'gc'}
};
const DEV={sw:'Commutateur',r:'Routeur',both:'Routeur et commutateur',asa:'Pare-feu ASA',wlc:'Contrôleur Wi-Fi'};
const CATS=[['modes','Modes CLI'],['base','Config de base'],['securite-acces','SSH & comptes'],['sauvegarde','Sauvegarde'],['interfaces','Interfaces'],['vlan','VLAN'],['trunk','Trunk, DTP, VTP'],['etherchannel','EtherChannel'],['stp','Spanning Tree'],['securite-ports','Sécurité des ports'],['intervlan','Inter-VLAN'],['routage','Routage statique'],['ospf','OSPF'],['eigrp','EIGRP'],['rip','RIP'],['bgp','BGP'],['dhcp','DHCP'],['nat','NAT / PAT'],['acl','ACL'],['fhrp','HSRP / GLBP / VRRP'],['ipv6','IPv6'],['qos','QoS'],['aaa','AAA / RADIUS'],['supervision','CDP, NTP, Syslog, SNMP'],['verification','Vérif. & dépannage'],['maintenance','IOS & récupération'],['wan','WAN'],['asa','Pare-feu ASA'],['wlc','Wi-Fi (WLC)']];
const CN=Object.fromEntries(CATS),BY=Object.fromEntries(FI.map(f=>[f.id,f]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>' '+String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9.:/#*+]+/g,' ').replace(/\s+/g,' ').trim()+' ';
const ABBR=[['int','interface'],['conf t','configure terminal'],['sh','show'],['run','running config'],['start','startup config'],['br','brief'],['wr','write memory'],['no shut','no shutdown'],['g0','gigabitethernet 0'],['f0','fastethernet 0']];
const expand=n=>{let x=n;for(const[a,b]of ABBR)x=x.split(' '+a+' ').join(' '+b+' ');return x};
const SYN=[['commutateur','switch','sw','catalyst'],['routeur','router','rtr'],['motdepasse','mot de passe','mots de passe','password','secret','mdp'],['sauvegarder','sauvegarde','enregistrer','save','backup','copy run','write','wr'],['adresse','address','adressage','ip'],['passerelle','gateway','default gateway'],['interface','port','int','ports','interfaces'],['nommer','nom','hostname','renommer'],['chiffrer','crypter','chiffrement','encryption','encrypt','chiffre'],['banniere','banner','motd'],['distance','ssh','telnet','vty','distant'],['vlan','vlans','reseau virtuel'],['trunk','tronc','802.1q','dot1q','trunks'],['agregation','etherchannel','port channel','lacp','pagp','bonding','agreger'],['spanning','stp','rstp','boucle','boucles','spanning tree'],['securite','securiser','security','protection','proteger','durcir'],['nat','pat','translation','traduction','overload'],['acl','access list','liste d acces','filtrage','filtrer','pare feu','firewall','access group'],['routage','routing','route','routes'],['defaut','default'],['statique','static'],['dhcp','attribution automatique','bail'],['relais','relay','helper'],['redondance','fhrp','hsrp','glbp','vrrp','passerelle virtuelle','haute disponibilite'],['voisin','voisins','neighbor','neighbors','cdp','lldp'],['heure','horloge','ntp','clock','date'],['journal','logs','log','syslog','logging','journalisation'],['supervision','snmp','monitoring'],['verifier','verification','show','afficher','controler','voir'],['depannage','troubleshooting','debug','diagnostic','probleme','panne','depanner'],['effacer','supprimer','reset','erase','delete','reinitialiser','usine','remise a zero'],['recuperation','perdu','oublie','recovery','rommon','recuperer'],['demarrage','boot','ios','firmware','image'],['utilisateur','user','username','compte','comptes'],['cle','key','rsa','crypto'],['desactiver','eteindre','shutdown','couper'],['allumer','no shutdown','activer interface'],['ipv6','v6'],['ipv4','v4'],['gestion','management','administration','administrer'],['ospf','open shortest path first'],['eigrp','enhanced interior'],['autoconfiguration','slaac','autoconfig'],['racine','root'],['inter vlan','intervlan','router on a stick','roas','sous interface','subinterface'],['parefeu','asa','pare feu','firewall'],['wifi','wi fi','sans fil','wlc','wlan','ssid','borne'],['qos','qualite de service','priorite','prioriser'],['bgp','fai','isp'],['basculement','failover','secours','backup']];
const SMAP=new Map();for(const gr of SYN)for(const w of gr)SMAP.set(w,gr);
const STOP=new Set('le la les l de du des d un une en et ou a au aux pour sur par avec dans comment faire je j veux on est ce cet cette quel quelle quelles quels commande commandes cisco qui que son sa ses mon ma mes the to how of'.split(' '));
const WEAK=new Set('configurer configuration config conf parametrer parametrage mettre place creer ajouter definir activer utiliser installer lancer'.split(' '));
const PHRASES=[['mots de passe','motdepasse'],['mot de passe','motdepasse'],['liste d acces','acl'],['par defaut','defaut'],['pont racine','racine'],['router on a stick','roas'],['spanning tree','stp'],['port channel','etherchannel'],['access list','acl']];
const IDX=FI.map(f=>{const cmds=(f.s||[]).map(x=>x[1]).concat(f.v||[],[f.no||'']).join(' | ');
 return {f,T:norm(f.t),C:norm(cmds),S:'|'+(f.s||[]).map(x=>norm(x[1].replace(/<[^>]*>|\[[^\]]*\]/g,' '))).join('|')+'|',N:norm(CN[f.c]),E:norm(f.ex),K:norm(f.k+' '+(CN[f.c]||'')),B:norm([f.b,(f.pg||[]).join(' '),(f.s||[]).map(x=>x[2]).join(' '),(f.p||[]).map(x=>x.join(' ')).join(' '),f.ex].join(' '))}});
function tokens(q){let n=' '+norm(q)+' ';for(const[a,b]of PHRASES)n=n.split(' '+a+' ').join(' '+b+' ');return n.split(/[\s,;!?()"]+/).filter(t=>t&&!STOP.has(t))}
function alts(t){const s=new Set([t]);const gr=SMAP.get(t)||(t.length>4&&t.endsWith('s')?SMAP.get(t.slice(0,-1)):null);if(gr)gr.forEach(x=>s.add(x));if(t.length>4&&t.endsWith('s'))s.add(t.slice(0,-1));return[...s].filter(x=>x!=='motdepasse')}
function search(q){const toks=tokens(q);if(!toks.length)return{res:[],loose:false};
 const strong=toks.filter(t=>!WEAK.has(t)),req=strong.length?strong:toks,qn=norm(q).trim(),qe=expand(norm(q)).trim();
 const has=(h,a)=>a.length<=3?h.includes(' '+a):h.includes(a);
 const sc=IDX.map(x=>{let s=0,hit=0;
  for(const t of toks){let best=0;for(const a of alts(t)){const w=(has(x.T,a)?10:0)||(has(x.C,a)?8:0)||(has(x.K,a)?6:0)||(has(x.B,a)?2:0);const bo=(x.T.includes(' '+a)?1:0)+(x.N.includes(' '+a)?5:0);best=Math.max(best,w?w+bo:0)}
   s+=WEAK.has(t)?best*.2:best;if(best&&req.includes(t))hit++}
  for(const p of new Set([qn,qe])){if(p.length<3)continue;if(x.C.includes(p))s+=30;if(x.T.includes(p))s+=20;if(x.E.includes(p))s+=6;if(x.K.includes(p))s+=6;if(x.S.includes('| '+p+' |'))s+=25;s+=3*x.S.split('|').filter(c=>c.trim().startsWith(p+' ')).length}
  return{f:x.f,sc:s,all:hit===req.length}}).filter(r=>r.sc>0);
 let res=sc.filter(r=>r.all),loose=false;if(!res.length){res=sc;loose=true}
 res.sort((a,b)=>b.sc-a.sc);return{res:res.slice(0,60).map(r=>r.f),loose}}
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let FAV=load('tssr2-ciscolib-fav',[]);addEventListener('storage',e=>{if(e.key==='tssr2-ciscolib-fav'&&e.newValue){FAV=load(e.key,FAV);renderCats();renderList()}});const st={cat:'all',q:'',cur:null};
/* ----- Bibliothèque ----- */
const EXS=['configurer un commutateur','adresse IP interface commutateur','configurer OSPF','ip address','service password-encryption','mot de passe console','trunk','NAT overload','HSRP'];
g('clEx').innerHTML=EXS.map(e=>`<button class="chip" data-q="${esc(e)}">${esc(e)}</button>`).join('');
g('clCount').textContent=FI.length+' fiches';
function renderCats(){const cnt={};FI.forEach(f=>cnt[f.c]=(cnt[f.c]||0)+1);
 g('clCat').innerHTML=`<option value="all">Toutes les catégories (${FI.length})</option><option value="fav">Mes favoris (${FAV.length})</option>`+CATS.filter(c=>cnt[c[0]]).map(c=>`<option value="${c[0]}">${esc(c[1])} (${cnt[c[0]]})</option>`).join('');
 g('clCat').value=st.cat}
const item=f=>{const c1=f.s&&f.s[0]?f.s[0][1]:'';return `<button class="cl-it" data-f="${f.id}"><b>${FAV.includes(f.id)?'<span class="cl-fv">'+svgI('star')+'</span>':''}${esc(f.t)}</b><code>${esc(c1)}</code></button>`};
const grp=L=>`<div class="cl-g">${L.map(item).join('')}</div>`;
function renderList(){let h='';
 if(st.q.trim()){const{res,loose}=search(st.q);
  h+=`<p class="cl-info">${res.length?(loose?'Pas de correspondance complète : résultats approchants.':res.length+' résultat'+(res.length>1?'s':'')):'Aucun résultat. Essaie un autre mot (le nom de la commande, ou « vlan », « ssh », « dhcp »).'}</p>`+grp(res)}
 else if(st.cat==='fav'){const l=FAV.map(id=>BY[id]).filter(Boolean);h+=l.length?grp(l):'<p class="cl-info">Aucun favori. Ouvre une fiche, puis clique sur l\'étoile pour l\'ajouter (gardé sur cet appareil).</p>'}
 else for(const[k,l]of CATS){if(st.cat!=='all'&&st.cat!==k)continue;const fs=FI.filter(f=>f.c===k);if(!fs.length)continue;h+=`<div class="cl-gr"><h3 class="labh">${typo(esc(l))}<small>${fs.length} fiche${fs.length>1?'s':''}</small></h3>${grp(fs)}</div>`}
 g('clList').innerHTML=h}
function modeBlock(f){const ms=f.m||[];const chain=k=>{const a=[];let m=k;while(m&&MODES[m]){a.unshift(m);m=MODES[m].from}return a};
 return `<div class="cl-mode"><b>Mode${ms.length>1?'s':''} requis</b>`+ms.map(k=>{const M=MODES[k];if(!M)return'';const path=chain(k).filter(x=>x!=='ue').map(x=>`<kbd>${esc(MODES[x].e)}</kbd>`).join(' → ');
  return `<div class="cl-mrow"><code>${esc(M.p)}</code><span>${esc(M.n)}${path?' · y entrer : '+path:' · '+esc(M.e)}</span></div>`}).join('')+'</div>'}
const PROMPT=/^(\s*)((?:[A-Za-z][\w.\-]*(?:\([\w\-]+\))?[#>])|rommon \d+ >|switch:|\(Cisco Controller\) >)\s?(.*)$/;
const exHTML=ex=>String(ex||'').split('\n').map(l=>{const m=l.match(PROMPT);return m?`<span class="pr">${esc(m[1]+m[2])} </span><span class="cmd">${esc(m[3])}</span>`:`<span class="out">${esc(l)}</span>`}).join('\n');
const exCopy=ex=>{const out=[];for(const l of String(ex||'').split('\n')){const m=l.match(PROMPT);if(m&&m[3].trim())out.push(m[3])}return out.length?out.join('\n'):ex};
const link=(id,req)=>BY[id]?`<button class="${req?'req':''}" data-f="${id}">${req?'↳ ':''}${esc(BY[id].t)}</button>`:'';
function renderDet(){const f=BY[st.cur];if(!f)return;const fav=FAV.includes(f.id);
 const prac=f.ex&&!['asa','wlc'].includes(f.c)&&!['asa','wlc'].includes(f.d),cp=(k,t)=>`<button class="btn mini cl-cp" data-cp="${k}">${t||'Copier'}</button>`;
 let A='',C='';
 if(WHY[f.id])A+=`<div class="card"><h3>Avant les commandes : pourquoi ?</h3><div id="clWhyF"></div></div>`;
 if(f.id==='modes-cli')A+=`<div class="card"><h3>Tous les modes</h3><div>`+Object.values(MODES).map(M=>`<div class="cl-sl"><div class="cm">${esc(M.p)}</div><div class="ds">${esc(M.n)} · ${esc(M.e)}</div></div>`).join('')+'</div></div>';
 if(f.s&&f.s.length)A+=`<div class="card"><h3>Syntaxe</h3><div>`+f.s.map((x,i)=>`<div class="cl-sl"><div class="cm"><span class="pm">${esc(MODES[x[0]]?.p||'')}</span>${esc(x[1])}</div>${cp('s'+i)}<div class="ds">${esc(x[2])}</div></div>`).join('')+'</div>'+(f.p&&f.p.length?`<h4>Paramètres</h4><div class="tabw"><table class="tabl">${f.p.map(r=>`<tr><td><code>${esc(r[0])}</code></td><td>${typo(esc(r[1]))}</td></tr>`).join('')}</table></div>`:'')+'</div>';
 if(f.ex)A+=`<div class="card"><div class="bar"><h3>Exemple</h3>${cp('ex','Copier les commandes')}</div><pre class="cl-pre">${exHTML(f.ex)}</pre></div>`;
 if(f.v&&f.v.length)A+=`<div class="card"><h3>Vérifier</h3><div>${f.v.map((v,i)=>`<div class="cl-sl"><div class="cm">${esc(v)}</div>${cp('v'+i)}</div>`).join('')}</div></div>`;
 C+=`<div class="card">${modeBlock(f)}${f.pr&&f.pr.length?`<h4>À faire avant</h4><div class="cl-links">${f.pr.map(id=>link(id)+(f.prw&&f.prw[id]?`<p>${typo(esc(f.prw[id]))}</p>`:'')).join('')}</div>`:''}${f.no?`<h4>Pour annuler</h4><p><code>${esc(f.no)}</code></p>`:''}</div>`;
 if(f.pg&&f.pg.length)C+=`<div class="card"><h3>Pièges fréquents</h3><ul class="cl-pg">${f.pg.map(p=>`<li>${typo(esc(p))}</li>`).join('')}</ul></div>`;
 const see=(f.see||[]).filter(id=>BY[id]),used=FI.filter(x=>(x.pr||[]).includes(f.id)&&!see.includes(x.id)).map(x=>x.id);
 if(see.length||used.length)C+=`<div class="card"><h3>Voir aussi</h3><div class="cl-links">${see.concat(used).map(id=>link(id)).join('')}</div></div>`;
 g('clDet').innerHTML=`<div class="bar"><button class="btn mini" data-back="1">${svgI('left')}Toutes les fiches</button><div class="actions">${prac?`<button class="btn mini" data-prac="1">${svgI('term')}Pratiquer dans le terminal</button>`:''}<button class="btn mini cl-star" data-fav="${f.id}" aria-pressed="${fav}">${svgI('star')}${fav?'Dans mes favoris':'Ajouter aux favoris'}</button></div></div>
<div class="cl-dh"><span class="eyebrow">${esc(CN[f.c]||'')} · ${esc(DEV[f.d]||DEV.both)}</span><h2 class="ptitle">${typo(esc(f.t))}</h2><p>${typo(esc(f.b))}</p></div>
<div class="cl-dg"><div class="exo">${A}</div><div class="exo">${C}</div></div>
<p class="src">Syntaxe IOS 15 (Catalyst 2960/3560, ISR 1900/4000) ; elle peut varier selon le modèle et la version. Ces fiches sont des notions générales (hors cours), à comparer avec tes cours.</p>`;
 if(WHY[f.id]){const L=WHY[f.id],go=k=>whyBox(g('clWhyF'),L[k],k+1<L.length?()=>go(k+1):null,'Question suivante');go(0)}}
function open(id){if(!BY[id])return;setView('lib');st.cur=id;renderDet();g('clListV').hidden=true;g('clDet').hidden=false;vHaut()}
function back(){g('clDet').hidden=true;g('clListV').hidden=false;const a=g('clList').querySelector(`[data-f="${st.cur}"]`);if(a)a.scrollIntoView({block:'center'})}
function cpText(k){const f=BY[st.cur];if(!f)return'';if(k==='ex')return exCopy(f.ex);if(k[0]==='s')return f.s[+k.slice(1)][1];if(k[0]==='v')return f.v[+k.slice(1)].replace(/\s{2,}\(.*\)$/,'');return''}
async function copy(b,txt){let ok=false;try{await navigator.clipboard.writeText(txt);ok=true}catch(e){try{const t=document.createElement('textarea');t.value=txt;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();ok=document.execCommand('copy');t.remove()}catch(e2){}}
 const o=b.textContent;b.textContent=ok?'Copié':'Échec';b.classList.add('ok');setTimeout(()=>{b.textContent=o;b.classList.remove('ok')},1300)}
let tm;g('clQ').addEventListener('input',e=>{clearTimeout(tm);tm=setTimeout(()=>{st.q=e.target.value;if(st.q){st.cat='all';g('clCat').value='all'}back();renderList()},90)});
g('clQ').addEventListener('keydown',e=>{if(e.key==='Enter'){const fst=g('clList').querySelector('.cl-it');if(fst)open(fst.dataset.f);e.target.blur()}});
g('clCat').onchange=e=>{st.cat=e.target.value;st.q='';g('clQ').value='';renderList()};
g('clib').addEventListener('click',e=>{const t=e.target.closest('button');if(!t||!g('clib').contains(t))return;
 if(t.dataset.q){g('clQ').value=t.dataset.q;st.q=t.dataset.q;st.cat='all';g('clCat').value='all';renderList();return}
 if(t.dataset.f){open(t.dataset.f);return}
 if(t.dataset.fav){const id=t.dataset.fav;FAV=FAV.includes(id)?FAV.filter(x=>x!==id):FAV.concat(id);store('tssr2-ciscolib-fav',FAV);renderCats();renderList();renderDet();return}
 if(t.dataset.cp){copy(t,cpText(t.dataset.cp));return}
 if(t.dataset.back){back();return}
 if(t.dataset.prac){practice(BY[st.cur]);return}
 if(t.dataset.v&&t.parentElement.id==='clView'){setView(t.dataset.v);return}});
/* ----- Cartes mémoire et quiz ----- */
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const LINES=[];FI.forEach(f=>(f.s||[]).forEach((s,i)=>{if(!/^[(?]|Ctrl|^</.test(s[1]))LINES.push({id:f.id+'#'+i,f,c:s[1],d:s[2],m:s[0]})}));
function closeAt(s,i,o,c){let n=0;for(let j=i;j<s.length;j++){if(s[j]===o)n++;else if(s[j]===c&&!--n)return j}return -1}
function splitTop(s){const out=[];let n=0,cur='';for(const ch of s){if('{['.includes(ch))n++;if('}]'.includes(ch))n--;if(ch==='|'&&!n){out.push(cur);cur=''}else cur+=ch}out.push(cur);return out}
function kw(w,first){if(!/^[a-z][a-z\-]*$/i.test(w)||w.length<=2)return reEsc(w);const k=first?2:1;let r='';for(let i=w.length-1;i>=k;i--)r='(?:'+reEsc(w[i])+r+')?';return reEsc(w.slice(0,k))+r}
function seqRe(s,top){const U=[];let i=0;s=s.trim();
 while(i<s.length){const ch=s[i];if(ch===' '){i++;continue}
  if(ch==='{'){const j=closeAt(s,i,'{','}');if(j<0)throw 0;U.push({re:'(?:'+splitTop(s.slice(i+1,j)).map(a=>seqRe(a)).join('|')+')'});i=j+1;continue}
  if(ch==='['){const j=closeAt(s,i,'[',']');if(j<0)throw 0;U.push({re:'(?:'+splitTop(s.slice(i+1,j)).map(a=>seqRe(a)).join('|')+')',opt:true});i=j+1;continue}
  let j=i,inPh=false;while(j<s.length&&(inPh||!' {['.includes(s[j]))){if(s[j]==='<')inPh=true;else if(s[j]==='>')inPh=false;j++}
  const w=s.slice(i,j);if(w==='|')throw 0;
  if(/^<[^>]+>$/.test(w))U.push({re:'\\S+',ph:w.slice(1,-1)});
  else if(w.includes('<'))U.push({re:w.split(/(<[^>]+>)/).map(p=>p.startsWith('<')?(/texte/.test(p)?'.+?':'\\S+?'):reEsc(p)).join('')});
  else U.push({re:kw(w,top&&!U.length)});i=j}
 const last=U[U.length-1];if(top&&last&&last.ph&&/texte|description|délimiteur|commande/.test(last.ph))last.re='.+';
 let r='';for(const u of U){if(u.opt)r+=r?'(?:\\s+'+u.re+')?':'(?:'+u.re+'\\s+)?';else r+=(r&&!r.endsWith('\\s+)?')?'\\s+':'')+u.re}return r}
const QZ=[];for(const L of LINES){if(/…|\.\.\.|\/ | \/|\bpuis\b|\bou\b|\+|\(|,/.test(L.c))continue;if(/\|/.test(L.c.replace(/\{[^}]*\}|\[[^\]]*\]/g,'')))continue;
 try{L.rx=new RegExp('^\\s*'+seqRe(L.c,true)+'\\s*$','i');QZ.push(L)}catch(e){}}
/* ----- Lien avec le simulateur Cisco ----- */
// Fiche la plus proche d'une commande tapée (même début de mots, abréviations comprises), pour le lien « Revoir la fiche » des labs.
// App : 'r' (routeur) ou 'sw' (switch) écarte les fiches de l'autre appareil.
function match(raw,app){const va=f=>!app||!f.d||f.d==='both'||f.d===app,w=String(raw||'').trim().replace(/^(do|no)\s+/i,'').split(/\s+/).filter(Boolean);if(!w.length)return null;const juste=QZ.find(L=>va(L.f)&&L.rx.test(w.join(' ')));if(juste)return{id:juste.f.id,t:juste.f.t,c:juste.c};let best=null,bs=0;
 for(const L of LINES){if(!va(L.f))continue;const lw=L.c.replace(/^no\s+/,'').split(/\s+/);let k=0;
  while(k<w.length&&k<lw.length&&/^[a-z][\w\-]*$/i.test(lw[k])&&w[k].length>=(k?1:2)&&lw[k].toLowerCase().startsWith(w[k].toLowerCase()))k++;
  let pc=0;if(k<w.length&&k<lw.length){const a=w[k].toLowerCase(),b=lw[k].toLowerCase();while(pc<a.length&&a[pc]===b[pc])pc++}
  const sc=k*100+pc*10-lw.length;if(k&&sc>bs){bs=sc;best={L,k,pc}}}
 return best&&(best.k>=Math.min(2,w.length)||best.pc>=3)?{id:best.L.f.id,t:best.L.f.t,c:best.L.c}:null}
function practice(f){if(!f)return;if(!window.CiscoUI)return Mod.quand('labs',()=>practice(f));const cmds=exCopy(f.ex).split('\n').slice(0,10).join('\n');
 const nav=document.querySelector('#sideNav button[data-tab="cisco"]');if(nav)nav.click();
 CiscoUI.practice(`Fiche « ${f.t} ». Essaie ces commandes ici (bac à sable vierge, adapte les noms d'interfaces) :\n${cmds}`,f.d==='sw'?'SW1':'R1')}
/* ----- Scénarios : refaire l'exemple d'une fiche commande par commande ----- */
const normIf=s=>s.replace(/\b(gigabitethernet|gigabit|gig|gi|g)\s*(?=\d)/ig,'g').replace(/\b(fastethernet|fast|fa|f)\s*(?=\d)/ig,'f').replace(/\b(serial|ser|se|s)\s*(?=\d)/ig,'s');
const NAV=[[/^en(a(b(le?)?)?)?$/i,'Passe en mode privilégié.'],[/^conf(i(g(u(re?)?)?)?)?\s+t(e(r(m(i(n(al?)?)?)?)?)?)?$/i,'Entre en configuration globale.'],[/^end$/i,'Reviens directement en mode privilégié.'],[/^exit$/i,"Quitte le mode actuel (remonte d'un niveau)."],[/^(wr(i(te?)?)?(\s+mem(o(ry?)?)?)?|copy\s+run\S*\s+start\S*)$/i,'Enregistre la configuration (running → startup).']];
const rxOf=c=>{try{return new RegExp('^\\s*'+seqRe(c,true)+'\\s*$','i')}catch(e){return null}};
function stepOf(f,p,c){const lit=rxOf(normIf(c)),acc=[],own=LINES.filter(l=>l.f===f);
 const cand=own.concat(LINES.filter(l=>l.f!==f));let d='',lid=null,m;
 if(m=/^int(?:e(?:r(?:f(?:a(?:ce?)?)?)?)?)?\s+(range\s+)?(.+)$/i.exec(c))d=(m[1]?"Sélectionne la plage d'interfaces ":"Entre dans l'interface ")+m[2]+'.';
 else if(m=/^line\s+(con\S*|vty)\s+(.+)$/i.exec(c))d='Entre dans la ligne '+m[1]+' '+m[2]+'.';
 if(d)for(const L of own)if((L.rx===undefined?(L.rx=rxOf(L.c)):L.rx)&&L.rx.test(c)){lid=L.id;acc.push(L.rx);break}
 if(!d)for(const L of cand){if(L.rx===undefined)L.rx=rxOf(L.c);if(L.rx&&L.rx.test(c)){d=L.d;lid=L.id;acc.push(L.rx);break}}
 if(!d)for(const v of f.v||[]){const m=/^(.*?)(?:\s{2,}\((.*)\))?$/.exec(v),r=rxOf(m[1]);if(r&&r.test(c)){d=m[2]?'Vérifie : '+m[2]+'.':'Vérifie le résultat.';acc.push(r);break}}
 if(!d)for(const[r,t]of NAV)if(r.test(c)){d=t;break}
 if(d&&acc.length&&!/^Entre dans/.test(d)){if(d.length<30||/^Ex\./.test(d))d=d.replace(/\.?$/,'')+` (commande qui commence par « ${c.split(' ')[0]} »).`;
  const vals=c.split(/\s+/).slice(1).filter(w=>/\d/.test(w)||/^[A-Z][A-Z0-9_\-]+$/.test(w)||/^".*"$/.test(w)).filter(w=>!d.includes(w));
  if(vals.length)d+=' Valeurs de l\'exemple : '+vals.join(', ')+'.'}
 return{p,c,d,lid,acc,lit}}
const SC=[];for(const f of FI){if(!f.ex||/\.\.\.|…|Ctrl|\?\s*$/m.test(f.ex))continue;const st=[];let ok=true;
 for(const l of f.ex.split('\n')){const m=l.match(PROMPT);if(!m||!m[3].trim())continue;if(/^(C:|PC)/i.test(m[2])){ok=false;break}const s=stepOf(f,m[2],m[3].trim());if(!s.d||!s.lit){ok=false;break}st.push(s)}
 if(ok&&st.length>=3&&st.length<=14)SC.push({f,st})}
let scCur=null,scI=0,scMiss=false,scHint=0,scHelp=0;
function scPick(){const c=g('clScCat').value,pool=SC.filter(x=>!c||x.f.c===c);let n=pool[Math.floor(Math.random()*pool.length)];if(pool.length>1)while(n===scCur)n=pool[Math.floor(Math.random()*pool.length)];
 scCur=n;scI=0;scHelp=0;g('clScLog').innerHTML='';g('clScT').textContent=n.f.t;g('clScB').textContent='Objectif : '+n.f.b;
 const W=WHY[n.f.id];if(W){g('clScForm').hidden=true;g('clScP').textContent='';g('clScFb').textContent='';g('clScStep').textContent='0/'+n.st.length;whyBox(g('clScD'),W[Math.floor(Math.random()*W.length)],scStep,'Je passe aux commandes →')}else scStep()}
function scStep(){const S=scCur.st[scI];g('clScStep').textContent=scI+'/'+scCur.st.length;g('clScDone').textContent=QS.sc||0;scMiss=false;scHint=0;g('clScFb').className='cl-fb';g('clScFb').textContent='';g('clScIn').value='';
 if(!S){g('clScD').innerHTML='';g('clScP').textContent='';g('clScForm').hidden=true;if(!scHelp){QS.sc=(QS.sc||0)+1;qzScore()}g('clScDone').textContent=QS.sc||0;
  g('clScFb').className='cl-fb good';g('clScFb').innerHTML=(scHelp?`Scénario terminé, avec la réponse à ${scHelp} étape${scHelp>1?'s':''}. Refais-le plus tard sans aide pour qu'il compte. `:'Scénario réussi sans aide. ')+`<button class="link" data-f="${scCur.f.id}">Revoir la fiche</button>`;return}
 g('clScForm').hidden=false;g('clScD').innerHTML=`<b>Étape ${scI+1}.</b> ${esc(S.d)}`;g('clScP').textContent=S.p}
function scLog(c,ok){g('clScLog').innerHTML+=`<span class="pr">${esc(scCur.st[scI].p)} </span><span class="${ok?'ok':''}">${esc(c)}</span>\n`}
g('clScForm').addEventListener('submit',e=>{e.preventDefault();if(!scCur)return;const S=scCur.st[scI],v=g('clScIn').value.trim();if(!S||!v)return;
 if(S.acc.some(r=>r.test(v))||S.lit.test(normIf(v))){if(!scMiss&&S.lid)errOk(S.lid);scLog(v,true);scI++;scStep();return}
 if(!scMiss){scMiss=true;if(S.lid)errAdd(S.lid)}g('clScFb').className='cl-fb bad';g('clScFb').textContent='✗ Pas encore. Regarde le mode dans l\'invite, puis réessaie (ou demande un indice).'});
g('clScHint').onclick=()=>{const S=scCur&&scCur.st[scI];if(!S)return;scHint++;const w=S.c.split(' ');g('clScFb').className='cl-fb';g('clScFb').innerHTML=scHint<2?`Commence par <code>${esc(w[0])}</code>, ${w.length} élément${w.length>1?'s':''}.`:`Début : <code>${esc(w.slice(0,Math.ceil(w.length/2)).join(' '))} …</code>`};
g('clScShow').onclick=()=>{const S=scCur&&scCur.st[scI];if(!S)return;scHelp++;if(!scMiss&&S.lid)errAdd(S.lid);scLog(S.c,false);scI++;scStep();if(scCur.st[scI]){g('clScFb').className='cl-fb';g('clScFb').innerHTML=`Commande de l'exemple : <code>${esc(S.c)}</code>`}};
g('clScNext').onclick=()=>{scPick();g('clScIn').focus({preventScroll:true})};
g('clScCat').onchange=scPick;
/* ----- Mélange : 8 questions de thèmes différents à la suite (pratique entrelacée) ----- */
const MIXC=['vlan','trunk','stp','etherchannel','securite-ports','intervlan','routage','ospf','eigrp','dhcp','nat','acl','fhrp','base','securite-acces'];
let MX=null;
function mixNew(){const cats=shuffle(MIXC.filter(c=>QZ.some(l=>l.f.c===c)||FI.some(f=>f.c===c&&WHY[f.id]))),items=[];
 for(const c of cats){if(items.length>=8)break;const wf=FI.filter(f=>f.c===c&&WHY[f.id]),ql=QZ.filter(l=>l.f.c===c),er=ql.filter(l=>ERR[l.id]);
  if(wf.length&&(!ql.length||Math.random()<.45)){const f=wf[Math.floor(Math.random()*wf.length)],W=WHY[f.id];items.push({c,t:'why',it:W[Math.floor(Math.random()*W.length)]})}
  else if(ql.length){const p=er.length&&Math.random()<.6?er:ql;items.push({c,t:'cmd',L:p[Math.floor(Math.random()*p.length)]})}}
 MX={items,i:0,ok:0};mixShow()}
function mixShow(){const n=MX.items.length,box=g('clMxBox');g('clMxN').textContent=Math.min(MX.i,n)+'/'+n;g('clMxOk').textContent=MX.ok;g('clMxBar').style.width=(MX.i/n*100)+'%';
 if(MX.i>=n){g('clMxInfo').textContent='';box.innerHTML=`<div class="cl-term"><div class="qq">Série terminée : ${MX.ok} sur ${n}</div><div class="qd">Refais une série demain : avec le mélange, les progrès se voient au bout de quelques jours.</div><div class="actions"><button class="btn primary" type="button" id="clMxAgain">Nouvelle série</button></div></div>`;g('clMxAgain').onclick=mixNew;return}
 const x=MX.items[MX.i],next=()=>{MX.i++;if(typeof planCount==='function')planCount('mix');mixShow()};
 g('clMxInfo').textContent='Thème : '+(CN[x.c]||x.c);
 if(x.t==='why'){whyBox(box,x.it,next,'Suivante',ok=>{if(ok)MX.ok++;g('clMxOk').textContent=MX.ok});return}
 const L=x.L,p=MODES[L.m]?.p||'#';let miss=false,done=false;
 box.innerHTML=`<div class="cl-term"><div class="qq">${typo(esc(L.d))}</div><div class="qd">Fiche : ${esc(L.f.t)}</div><form class="cl-tline"><span>${esc(/^\(/.test(p)&&!/Cisco/.test(p)?'R1'+p:p)}</span><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Tape la commande"></form><div class="cl-fb" aria-live="polite"></div><div class="actions"><button class="btn" type="button" data-a="show">Voir la réponse</button><button class="btn primary" type="button" data-a="next" hidden>Suivante →</button></div></div>`;
 const inp=box.querySelector('input'),fb=box.querySelector('.cl-fb'),nb=box.querySelector('[data-a=next]'),sb=box.querySelector('[data-a=show]'),fin=()=>{done=true;nb.hidden=false;sb.hidden=true;nb.focus({preventScroll:true})};
 box.querySelector('form').onsubmit=e=>{e.preventDefault();if(done){next();return}const v=inp.value.trim();if(!v)return;
  if(L.rx.test(v)){if(!miss){MX.ok++;errOk(L.id)}fb.className='cl-fb good';fb.innerHTML=`✓ Juste : <code>${esc(L.c)}</code>`;fin()}
  else{if(!miss){miss=true;errAdd(L.id)}fb.className='cl-fb bad';fb.textContent='✗ Pas encore. Réessaie, ou regarde la réponse.'}g('clMxOk').textContent=MX.ok};
 sb.onclick=()=>{if(!miss){miss=true;errAdd(L.id)}fb.className='cl-fb';fb.innerHTML=`Réponse : <code>${esc(L.c)}</code>`;fin()};
 nb.onclick=next;if(matchMedia('(pointer:fine)').matches)inp.focus({preventScroll:true})}
function catOpts(sel,list){const cnt={};list.forEach(x=>cnt[x.f.c]=(cnt[x.f.c]||0)+1);
 sel.innerHTML=`<option value="">Tous les thèmes (${list.length})</option><option value="err">Mes erreurs (${list.filter(x=>ERR[x.id]).length})</option>`+CATS.filter(c=>cnt[c[0]]).map(c=>`<option value="${c[0]}">${esc(c[1])} (${cnt[c[0]]})</option>`).join('')}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* Question « Pourquoi ? » (QCM à 4 choix) avant de taper les commandes. it = [question, bonne, fausse, fausse, fausse, explication] */
function whyBox(el,it,done,label,onAns){const opts=shuffle(it.slice(1,5));let answered=false;
 el.className=el.className.replace(/\b(good|bad)\b/g,'').trim();
 el.innerHTML=`<div class="cl-why"><div class="lab">Pourquoi ?</div><b>${typo(esc(it[0]))}</b>${opts.map((o,k)=>`<button class="cl-opt" type="button" data-k="${k}">${esc(o)}</button>`).join('')}<div class="cl-wfb" aria-live="polite"></div></div>`;
 el.querySelectorAll('.cl-opt').forEach(b=>b.onclick=()=>{if(answered)return;answered=true;const ok=opts[+b.dataset.k]===it[1];
  el.querySelectorAll('.cl-opt').forEach(x=>{if(opts[+x.dataset.k]===it[1])x.classList.add('good')});if(!ok)b.classList.add('bad');
  if(onAns)onAns(ok);QS.wok=(QS.wok||0)+(ok?1:0);QS.wno=(QS.wno||0)+(ok?0:1);qzScore();
  const fb=el.querySelector('.cl-wfb');fb.innerHTML=`${ok?'✓ Juste.':'✗ Faux.'} ${esc(it[5])}`+(done?`<div><button class="btn primary" type="button">${esc(label||'Continuer →')}</button></div>`:'');
  if(done)fb.querySelector('button').onclick=done})}/* Répétition espacée : chaque carte a un niveau b (0 à 5) et une date de retour d. « Je sais » la fait monter d'un niveau
   (retour dans 1, 3, 7, 21 puis 60 jours), « À revoir » la remet au niveau 0 et la fait revenir dans quelques cartes. */
const IV=[1,3,7,21,60],DAY=864e5,MAXB=IV.length;
let SR=(()=>{const v=load('tssr2-ciscolib-cartes',{});if(Array.isArray(v)){const o={},d=Date.now()+DAY;v.forEach(id=>o[id]={b:1,d});return o}return v&&typeof v==='object'?v:{}})(),fcQ=[],fcBack=false;
let ERR=load('tssr2-ciscolib-erreurs',{});PROG.partage('tssr2-ciscolib-cartes',SR);PROG.partage('tssr2-ciscolib-erreurs',ERR,[],()=>{setTimeout(refreshErr,0)});
const errN=()=>Object.keys(ERR).length;
function errAdd(id){ERR[id]=Math.min((ERR[id]||0)+1,2);store('tssr2-ciscolib-erreurs',ERR);refreshErr()}
function errOk(id){if(!ERR[id])return;if(--ERR[id]<=0)delete ERR[id];store('tssr2-ciscolib-erreurs',ERR);refreshErr()}
const due=l=>{const r=SR[l.id];return !r||r.d<=Date.now()};
const fcDeck=()=>{const c=g('clFcCat').value;return LINES.filter(l=>c==='err'?ERR[l.id]:(!c||l.f.c===c))};
const inDays=t=>{const n=Math.max(1,Math.round((t-Date.now())/DAY));return n===1?'demain':'dans '+n+' jours'};
function fcBuild(){const d=fcDeck().filter(due);fcQ=shuffle(d.filter(l=>SR[l.id])).concat(shuffle(d.filter(l=>!SR[l.id])));fcBack=false;fcShow()}
function fcShow(){const deck=fcDeck(),mast=deck.filter(l=>SR[l.id]&&SR[l.id].b>=3).length;
 g('clFcKnown').textContent=mast;g('clFcLeft').textContent=fcQ.length;g('clFcBar').style.width=(deck.length?mast/deck.length*100:0)+'%';
 const L=fcQ[0],card=g('clCard');card.classList.toggle('back',fcBack);
 if(!L){const nx=deck.map(l=>SR[l.id]?.d).filter(Boolean).sort((a,b)=>a-b)[0];
  card.innerHTML=deck.length?`<div class="big">Rien à revoir pour l'instant</div><div class="sm">${nx?'Prochaine carte de ce thème '+inDays(nx)+'.':''} Les cartes reviennent quand tu commences à les oublier : c'est ce qui aide à les retenir.</div>`:'<div class="big">Aucune carte ici</div><div class="sm">Pas encore d\'erreur enregistrée au quiz. Choisis un autre thème.</div>';return}
 const r=SR[L.id],mode=esc(MODES[L.m]?.p||''),dir=g('clFcDir').value,cmd=`<div class="big mono">${esc(L.c)}</div>`,role=`<div class="big">${esc(L.d)}</div>`;
 const lvl=r?`Niveau ${r.b}/${MAXB}`:'Nouvelle carte';
 card.innerHTML=`<div class="lab">${esc(L.f.t)} · ${lvl}</div>`+(fcBack?(dir==='tc'?cmd:role)+`<div class="sm">Mode : ${mode} · « Je sais » : retour ${inDays(Date.now()+IV[Math.min(r?r.b:0,MAXB-1)]*DAY)}</div>`:(dir==='tc'?role:cmd)+'<div class="sm">Touche pour retourner</div>')}
const fcFlip=()=>{fcBack=!fcBack;fcShow()};
g('clCard').addEventListener('click',fcFlip);g('clCard').addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();fcFlip()}});
g('clFcFlip').onclick=fcFlip;
g('clFcAgain').onclick=()=>{if(!fcQ.length)return;const L=fcQ.shift();SR[L.id]={b:0,d:Date.now()};store('tssr2-ciscolib-cartes',SR);errAdd(L.id);fcQ.splice(Math.min(3,fcQ.length),0,L);fcBack=false;fcShow()};
g('clFcGot').onclick=()=>{if(!fcQ.length)return;const L=fcQ.shift(),b=Math.min((SR[L.id]?.b||0)+1,MAXB);SR[L.id]={b,d:Date.now()+IV[b-1]*DAY};store('tssr2-ciscolib-cartes',SR);errOk(L.id);fcBack=false;fcShow()};
g('clFcReset').onclick=()=>{fcDeck().forEach(l=>delete SR[l.id]);store('tssr2-ciscolib-cartes',SR);fcBuild()};
g('clFcCat').onchange=fcBuild;g('clFcDir').onchange=()=>{fcBack=false;fcShow()};
let QS=load('tssr2-ciscolib-quiz',{ok:0,no:0,st:0}),qzCur=null,qzDone=false,qzMiss=false;PROG.partage('tssr2-ciscolib-quiz',QS);
function qzScore(){g('clQzOk').textContent=QS.ok;g('clQzNo').textContent=QS.no;store('tssr2-ciscolib-quiz',QS)}
function qzNext(){g('clQzForm').hidden=false;const c=g('clQzCat').value,pool=QZ.filter(l=>c==='err'?ERR[l.id]:(!c||l.f.c===c));qzMiss=false;
 if(!pool.length){qzCur=null;g('clQzQ').textContent='Aucune erreur à revoir';g('clQzD').textContent='Les commandes ratées au quiz ou marquées « À revoir » en cartes arrivent ici. Une bonne réponse du premier coup les retire.';g('clQzIn').value='';g('clQzFb').textContent='';qzScore();return}
 let n=pool[Math.floor(Math.random()*pool.length)];
 if(pool.length>1)while(n===qzCur)n=pool[Math.floor(Math.random()*pool.length)];
 qzCur=n;qzDone=false;g('clQzQ').textContent=n.d;g('clQzD').textContent='Fiche : '+n.f.t;
 const p=MODES[n.m]?.p||'#';g('clQzP').textContent=/^\(/.test(p)&&!/Cisco/.test(p)?'R1'+p:p;
 g('clQzIn').value='';g('clQzFb').className='cl-fb';g('clQzFb').textContent='';qzScore();
 const W=WHY[n.f.id];if(W&&Math.random()<.35){g('clQzForm').hidden=true;whyBox(g('clQzFb'),W[Math.floor(Math.random()*W.length)],()=>{g('clQzForm').hidden=false;g('clQzFb').innerHTML='';g('clQzIn').focus({preventScroll:true})},'Je tape la commande →')}}
g('clQzForm').addEventListener('submit',e=>{e.preventDefault();if(!qzCur)return;const v=g('clQzIn').value.trim();if(!v)return;
 if(qzDone){qzNext();return}const fb=g('clQzFb');
 if(qzCur.rx.test(v)){QS.ok++;QS.st++;qzDone=true;if(!qzMiss)errOk(qzCur.id);fb.className='cl-fb good';fb.innerHTML=`✓ Juste. Syntaxe : <code>${esc(qzCur.c)}</code>. Entrée pour la suivante.`}
 else{QS.no++;QS.st=0;if(!qzMiss){qzMiss=true;errAdd(qzCur.id)}fb.className='cl-fb bad';fb.innerHTML='✗ Pas encore. Réessaie, ou demande un indice.'}qzScore()});
g('clQzHint').onclick=()=>{if(!qzCur)return;const w=qzCur.c.split(' ');g('clQzFb').className='cl-fb';g('clQzFb').innerHTML=`Commence par <code>${esc(w[0])}</code>, ${w.length} élément${w.length>1?'s':''}.`};
g('clQzShow').onclick=()=>{if(!qzCur)return;if(!qzDone){QS.st=0;qzScore();if(!qzMiss){qzMiss=true;errAdd(qzCur.id)}}qzDone=true;g('clQzFb').className='cl-fb';g('clQzFb').innerHTML=`Réponse : <code>${esc(qzCur.c)}</code> · <button class="link" data-f="${qzCur.f.id}">ouvrir la fiche</button>`};
g('clQzNext').onclick=()=>{qzNext();g('clQzIn').focus({preventScroll:true})};
g('clQzCat').onchange=qzNext;
function refreshErr(){for(const[id,l]of[['clFcCat',LINES],['clQzCat',QZ]]){const s=g(id),v=s.value;catOpts(s,l);s.value=v}}
refreshErr();
{const cnt={};SC.forEach(x=>cnt[x.f.c]=(cnt[x.f.c]||0)+1);g('clScCat').innerHTML=`<option value="">Tous les thèmes (${SC.length})</option>`+CATS.filter(c=>cnt[c[0]]).map(c=>`<option value="${c[0]}">${esc(c[1])} (${cnt[c[0]]})</option>`).join('')}
function setView(v){document.querySelectorAll('#clView button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));
 g('clLib').hidden=v!=='lib';g('clCartes').hidden=v!=='cartes';g('clQuiz').hidden=v!=='quiz';g('clScen').hidden=v!=='scen';g('clMix').hidden=v!=='mix';if(v==='mix'&&!MX)mixNew();if(v==='scen'&&!scCur)scPick();
 if(v==='cartes'&&!fcQ.length)fcBuild();if(v==='quiz'&&!qzCur)qzNext()}
renderCats();renderList();
return{get ouverte(){return g('clDet').hidden||g('clLib').hidden?'':st.cur},F:FI,CN,BY,WHY,MODES,open,match,view:setView,search:q=>search(q).res,sur:q=>{const r=search(q);return r.loose?[]:r.res},count:FI.length,scen:SC.length,why:Object.keys(WHY).length,whyBad:Object.keys(WHY).filter(id=>!BY[id])};
})();
