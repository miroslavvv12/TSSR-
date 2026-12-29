/* ---------- Décodeur de commande (PC, demande du 07/12/2026) : explique une commande Cisco (fiches de la Bibliothèque : CLIB.match, CLIB.MODES)
   ou Linux (aide du terminal simulé : LinuxSim.HELP) mot par mot, avec le mode, le chemin pour y aller, la forme « no » et les pièges.
   DEC_W : sens des mots-clés Cisco courants (traductions, notion générale). */
const DEC_W={enable:'passer en mode privilégié (#)',configure:'configurer',terminal:'depuis ce terminal (configure terminal = entrer en configuration globale)',
 interface:'une interface (une prise réseau du routeur ou du switch)',range:'une plage d\'interfaces (plusieurs d\'un coup)',hostname:'nom de l\'appareil',
 ip:'protocole IP (adresse, routage…)',ipv6:'protocole IPv6',address:'adresse',shutdown:'éteindre (no shutdown = allumer)',no:'annule ou désactive la commande qui suit',
 description:'texte libre pour documenter',switchport:'réglage d\'un port de switch',mode:'mode de fonctionnement',access:'port d\'accès : un seul VLAN, pour un PC',
 trunk:'port trunk : plusieurs VLAN, entre switchs ou vers un routeur',allowed:'autorisés',vlan:'réseau local virtuel (VLAN)',native:'VLAN natif (trames sans étiquette sur le trunk)',
 add:'ajouter à la liste',remove:'retirer de la liste',name:'nom',show:'afficher (commande de vérification)','running-config':'configuration en cours (en mémoire vive)',
 'startup-config':'configuration de démarrage (gardée après redémarrage)',copy:'copier',write:'enregistrer',memory:'mémoire',brief:'version résumée',route:'route (chemin vers un réseau)',
 router:'protocole de routage (ou le routeur)',ospf:'protocole OSPF (routage dynamique à état de liens)',eigrp:'protocole EIGRP (routage dynamique Cisco)',rip:'protocole RIP (routage dynamique à vecteur de distance)',
 version:'version',network:'réseau à annoncer dans le protocole',area:'zone OSPF',wildcard:'masque inversé',passive:'passive : n\'envoie pas de messages de routage',
 'passive-interface':'interface qui n\'envoie pas de messages de routage','default-information':'information de route par défaut',originate:'annoncer aux voisins',
 'auto-summary':'résumé automatique des réseaux','router-id':'identifiant du routeur',
 'access-list':'liste de contrôle d\'accès (ACL : filtre)','access-group':'appliquer une ACL sur l\'interface',permit:'autoriser',deny:'refuser',any:'n\'importe quelle adresse',host:'une seule machine',
 eq:'égal à (numéro de port)',tcp:'protocole TCP',udp:'protocole UDP',icmp:'protocole ICMP (ping)',in:'trafic entrant',out:'trafic sortant',standard:'ACL standard (filtre sur la source)',extended:'ACL étendue (source, destination, port)',
 nat:'traduction d\'adresses (NAT)',inside:'côté intérieur (réseau privé)',outside:'côté extérieur (Internet)',source:'source',list:'liste',overload:'surcharge = PAT (plusieurs PC derrière une seule adresse publique)',pool:'réserve d\'adresses',static:'statique (fixe)',
 dhcp:'attribution automatique d\'adresses (DHCP)','excluded-address':'adresses exclues (que le DHCP ne donnera pas)','default-router':'passerelle par défaut donnée aux clients','dns-server':'serveur DNS donné aux clients',
 'helper-address':'relais DHCP : transmet les demandes au serveur',lease:'durée du bail',
 standby:'HSRP (passerelle de secours)',priority:'priorité (le plus grand gagne)',preempt:'reprendre la main quand il revient',glbp:'GLBP (secours + partage de charge)',track:'surveiller',
 secret:'mot de passe chiffré',password:'mot de passe',line:'ligne d\'accès (console ou à distance)',console:'port console (câble direct)',vty:'lignes à distance (Telnet/SSH)',login:'demander l\'identification',local:'avec les comptes créés sur l\'appareil',
 transport:'protocole d\'accès',input:'en entrée',ssh:'accès à distance chiffré (SSH)',telnet:'accès à distance non chiffré',crypto:'chiffrement',key:'clé',generate:'générer',rsa:'algorithme de clés RSA',modulus:'taille de la clé',
 username:'nom d\'utilisateur',privilege:'niveau de droits',service:'service',  'password-encryption':'chiffre les mots de passe dans la configuration',banner:'message affiché',motd:'message du jour (à la connexion)',
 'domain-name':'nom de domaine','domain-lookup':'résolution des noms (DNS) des commandes mal tapées',encapsulation:'encapsulation (étiquetage)',dot1q:'802.1Q : étiquette VLAN',duplex:'mode duplex (half / full)',speed:'vitesse',
 clock:'horloge',rate:'débit (clock rate : côté DCE d\'un câble série)',bandwidth:'bande passante','spanning-tree':'protocole anti-boucle (STP)',portfast:'port passe tout de suite en transmission (pour un PC)',
 'port-security':'sécurité de port (limite les adresses MAC)',maximum:'nombre maximum',violation:'action en cas de violation','mac-address':'adresse MAC',sticky:'retient les adresses MAC apprises',
 ping:'tester la connexion',traceroute:'voir le chemin des paquets',reload:'redémarrer',erase:'effacer',vtp:'protocole de diffusion des VLAN (VTP)',cdp:'découverte des voisins Cisco (CDP)',neighbors:'voisins',
 protocols:'protocoles',database:'base de données',table:'table',arp:'table ARP (IP ↔ MAC)',history:'historique',exit:'remonter d\'un niveau',end:'revenir au mode privilégié',do:'lancer une commande du mode privilégié depuis la configuration',
 'default-gateway':'passerelle par défaut (sur un switch)',unicast:'envoi à une seule machine','autonomous-system':'numéro de système autonome',summary:'résumé',ipv4:'IPv4',all:'tout',detail:'en détail',counters:'compteurs',status:'état',
 trunks:'les trunks',channel:'agrégation de liens',group:'groupe','channel-group':'groupe d\'agrégation (EtherChannel)',lacp:'LACP (agrégation standard)',active:'actif',
 g:'GigabitEthernet (port 1 Gbit/s)',f:'FastEthernet (port 100 Mbit/s)',s:'Serial (lien série)',int:'interface',br:'brief : résumé',run:'running-config',start:'startup-config'};
let decK='auto';
const DEC_EX=['conf t','int g0/0','ip address 192.168.1.1 255.255.255.0','switchport mode trunk','switchport trunk allowed vlan 10,20','router ospf 1','network 10.0.0.0 0.0.0.255 area 0','ip nat inside source list 1 interface g0/1 overload','sh ip int br','ls -la /home','chmod 750 rapport.txt','sudo useradd -m alice','ps -ef | grep ssh'];
function decCisco(raw){if(!window.CLIB)return null;let w=raw.trim().split(/\s+/),neg=false,dp=false;
  if(/^do$/i.test(w[0])){dp=true;w=w.slice(1)}if(/^no$/i.test(w[0])){neg=true;w=w.slice(1)}
  const m=decMatch(w);let f=m&&m.f,ln=m&&m.s;
  if(w.length===2&&/^int(e(r(f(a(ce?)?)?)?)?)?$/i.test(w[0])&&w[1].includes('.')){ln=['gc','interface <type><numéro>.<sous-interface>',`Entre dans la sous-interface ${w[1]} : un port virtuel sur le port physique. Le nombre après le point est, par convention, le numéro du VLAN (router-on-a-stick).`]}
  else if(w.length===2&&/^int(e(r(f(a(ce?)?)?)?)?)?$/i.test(w[0])&&!w[1].includes('.')){f=CLIB.F.find(x=>(x.s||[]).some(y=>y[1]==='interface <type> <num>'))||f;ln=['gc','interface <type><numéro>',`Entre dans la configuration de l'interface ${w[1]} : les commandes suivantes s'appliqueront à ce port.`]}
  const syn=ln?ln[1].replace(/^no\s+/,'').split(/\s+/):[],rows=[];
  if(dp)rows.push(['do',DEC_W.do]);if(neg)rows.push(['no',DEC_W.no]);
  const ifn=/^(g|gi|gig|gigabitethernet|f|fa|fastethernet|s|se|serial)(\d.*)$/i;
  w.forEach((x,i)=>{const t=syn[i]||'',lx=x.toLowerCase();let full='',mean='';
    if(t&&/^[a-z][\w\-]*$/i.test(t)&&t.toLowerCase().startsWith(lx)){full=t;mean=DEC_W[t.toLowerCase()]||''}
    else if(t&&/^[<\[]/.test(t))mean='ta valeur : '+t.replace(/></g,' + ').replace(/[<>\[\]]/g,'');
    const im=ifn.exec(x);if(im){const k=im[1][0].toLowerCase();mean=(mean?mean+' · ':'')+`${DEC_W[k]}, numéro ${im[2]}`}
    if(!mean&&DEC_W[lx])mean=DEC_W[lx];
    if(!mean&&/^\d+\.\d+\.\d+\.\d+$/.test(x))mean=/^255\.|^0\.0|\.255$/.test(x)&&!/^255\.255\.255\.255$/.test(x)?(x.startsWith('0.')?'masque inversé (wildcard) : les 0 doivent correspondre':'masque de sous-réseau'):'adresse IP';
    if(!mean&&/^\d+([,\-]\d+)+$/.test(x))mean='liste de numéros (virgule = et, tiret = de… à)';
    if(!mean&&/^\d+$/.test(x))mean='un numéro (identifiant, VLAN, processus, priorité…)';
    rows.push([x+(full&&full.toLowerCase()!==lx?` → ${full}`:''),mean||'valeur ou mot non reconnu'])});
  return{k:'cisco',f,ln,neg,rows}}
/* Cherche la ligne de syntaxe des fiches qui colle le mieux : mot-clé (abrégé accepté) = 10 points, valeur <…> = 4, [optionnel] sautable ; bonus si toute la commande colle. */
function decMatch(w){let best=null,bs=0;const lw=w.map(x=>x.toLowerCase());
  for(const f of CLIB.F)for(const sx of f.s||[]){if(/^[(?]|Ctrl|^</.test(sx[1]))continue;const t=sx[1].replace(/^no\s+/,'').split(/\s+/);let i=0,j=0,sc=0;
    while(i<lw.length&&j<t.length){const k=t[j];
      if(/^</.test(k)){sc+=4;i++;j++;continue}
      if(/^\[/.test(k)){const kk=k.replace(/[\[\]]/g,'').toLowerCase();if(/^[a-z]/.test(kk)&&kk.startsWith(lw[i])){sc+=8;i++}j++;continue}
      if(/^[a-z][\w\-|]*$/i.test(k)&&k.toLowerCase().split('|').some(o=>o.startsWith(lw[i]))&&lw[i].length>=(i?1:2)){sc+=10;i++;j++;continue}
      break}
    if(!i)continue;if(i===lw.length)sc+=6;if(i===lw.length&&t.slice(j).every(x=>/^\[/.test(x)))sc+=10;sc-=Math.max(0,t.length-j);
    if(sc>bs){bs=sc;best={f,s:sx,i}}}
  return best&&(best.i>=Math.min(2,w.length))?best:null}
function decLinux(raw){const L=typeof LinuxSim!=='undefined'?LinuxSim.HELP:{},parts=raw.split(/\s*(\||>>|>)\s*/),rows=[];let main=null;
  parts.forEach(p=>{if(p==='|'){rows.push(['|','tube : envoie le résultat de la commande à la suivante']);return}if(p==='>'){rows.push(['>','redirection : écrit le résultat dans un fichier (remplace)']);return}if(p==='>>'){rows.push(['>>','redirection : ajoute le résultat à la fin du fichier']);return}
    let w=p.trim().split(/\s+/).filter(Boolean);if(!w.length)return;
    if(w[0]==='sudo'){rows.push(['sudo','exécute la commande suivante avec les droits administrateur (root)']);w=w.slice(1)}if(!w.length)return;
    const c=w[0],h=L[c]||'';if(!main)main=c;rows.push([c,h||'commande inconnue du terminal de l\'appli']);
    w.slice(1).forEach(x=>{
      if(/^--?\w/.test(x)){const fl=x.startsWith('--')?[x]:x.slice(1).split('').map(l=>'-'+l);
        rows.push([x,fl.map(o=>{const r=new RegExp(o.replace('-','\\-')+'\\b\\s*:?\\s*([^,;()]+)').exec(h);return `${o} : ${r?r[1].trim():'option (voir man '+c+')'}`}).join(' · ')]);return}
      if(c==='chmod'&&/^[0-7]{3}$/.test(x)){const R=d=>['---','--x','-w-','-wx','r--','r-x','rw-','rwx'][+d];rows.push([x,`droits en chiffres : propriétaire ${x[0]} (${R(x[0])}), groupe ${x[1]} (${R(x[1])}), autres ${x[2]} (${R(x[2])}). r=4 lire, w=2 écrire, x=1 exécuter`]);return}
      if(c==='chmod'&&/^[ugoa]*[+\-=][rwx]+$/.test(x)){rows.push([x,'droits en lettres : u propriétaire, g groupe, o autres ; + ajoute, - retire ; r lire, w écrire, x exécuter']);return}
      if((c==='chown')&&/:/.test(x)){const[a,b]=x.split(':');rows.push([x,`nouveau propriétaire ${a}, nouveau groupe ${b}`]);return}
      if(/^[\/~.]/.test(x)||x.includes('/'))rows.push([x,x==='..'?'le dossier parent':x==='.'?'le dossier courant':x==='~'?'ton dossier personnel':'un chemin (fichier ou dossier). Commence par / = chemin absolu, sinon relatif à là où tu es']);
      else if(/^\d+$/.test(x))rows.push([x,c==='kill'?'numéro du processus (PID)':'un nombre']);
      else rows.push([x,'argument : nom de fichier, d\'utilisateur, de groupe ou motif à chercher'])})});
  return{k:'linux',main,rows}}
function decGuess(raw){const w0=raw.trim().split(/\s+/)[0].toLowerCase().replace(/^sudo$/,'');const L=typeof LinuxSim!=='undefined'?LinuxSim.HELP:{};
  if(!w0||L[w0]||/^sudo\s/.test(raw.trim()))return'linux';return'cisco'}
/* Ce que « Noter » met dans le carnet */
let decNote={};$('#decOut').addEventListener('click',e=>{if(e.target.closest('[data-nt]'))CARNET.neuf(decNote)});
function decShow(){if(!Mod.pret(PMOD.dec))return;const raw=$('#decIn').value.trim(),O=$('#decOut');O.hidden=!raw;if(!raw){O.innerHTML='';return}
  const k=decK==='auto'?decGuess(raw):decK,r=k==='linux'?decLinux(raw):decCisco(raw),lin=r.k==='linux';
  const rows=`<dl class="dec-w">${r.rows.map(([a,b])=>`<div><dt>${typo(esc(a))}</dt><dd>${typo(esc(b))}</dd></div>`).join('')}</dl>`,tete=`<div class="bar"><div class="dec-line">${esc(raw)}</div><span class="tag">${svgI(lin?'linux':'router')}${lin?'Linux':'Cisco'}</span><button class="btn mini" data-nt>Noter</button></div>`;decNote={k:'c',t:raw,x:lin?(r.rows.find(x=>x[0]===r.main)||['',''])[1]:r.ln?r.ln[2]:'',q:!lin&&r.ln&&CLIB.MODES[r.ln[0]]?`En ${CLIB.MODES[r.ln[0]].n.toLowerCase()} : ${CLIB.MODES[r.ln[0]].p}`:''};
  if(lin){O.innerHTML=`<div class="card">${tete}${rows}
    <p class="empty">Forme générale : commande -options cible. Dans le terminal de l'appli, « man ${esc(r.main||'')} » rappelle l'aide de la commande.</p></div>`;return}
  const M=CLIB.MODES,f=r.f,ln=r.ln,mk=ln&&M[ln[0]];
  const chain=k=>{const a=[];let m=k;while(m&&M[m]){a.unshift(m);m=M[m].from}return a};
  O.innerHTML=`<div class="card">${tete}
    <p class="dec-r ${ln?'ok':'ko'}">${ln?`${r.neg?'<b>Avec « no » : annule.</b> ':''}${esc(ln[2])}`:'Je ne retrouve pas cette commande dans les fiches Cisco. Les mots connus sont quand même expliqués ci-dessous.'}</p>
    ${rows}
    <div class="dec-d">${mk?`<div><h4>Où la taper</h4><p>${typo(esc(mk.n))} <code>${esc(mk.p)}</code></p><p class="empty">Pour y aller : ${chain(ln[0]).filter(x=>x!=='ue').map(x=>`<kbd>${esc(M[x].e)}</kbd>`).join(' puis ')||'tu y es dès la connexion'}</p></div>`:''}
    ${f&&f.no&&!r.neg?`<div><h4>Pour l'annuler</h4><p>${typo(esc(f.no))}</p></div>`:''}
    ${f&&f.pg&&f.pg.length?`<div><h4>Pièges</h4><ul>${f.pg.slice(0,3).map(x=>`<li>${typo(esc(x))}</li>`).join('')}</ul></div>`:''}
    ${f?`<div><h4>La fiche</h4><p>${typo(esc(f.b||''))}</p><button class="btn mini" id="decFiche">${svgI('lib')}${esc(f.t)}</button></div>`:''}</div></div>`;
  const b=$('#decFiche');if(b)b.onclick=()=>{$('#sideNav button[data-tab="clib"]').click();CLIB.open(f.id)}}
function decModes(){if(!window.CLIB)return'';const M=CLIB.MODES,box=k=>`<div class="dec-box"><b>${typo(esc(M[k].p))}</b><span>${esc(M[k].n)}</span></div>`,arr=t=>`<div class="dec-arr"><kbd>${esc(t)}</kbd>${svgI('right')}</div>`;
  const subs=Object.keys(M).filter(k=>M[k].from==='gc');
  return`<div class="dec-row">${box('ue')}${arr('enable')}${box('pe')}${arr('configure terminal')}${box('gc')}</div>
   <h4>Depuis la configuration globale, selon la commande que tu tapes</h4>
   <div class="dec-subs">${subs.map(k=>`<div class="dec-box"><b>${typo(esc(M[k].p))}</b><span>${esc(M[k].n)}</span><kbd>${esc(M[k].e)}</kbd></div>`).join('')}</div>
   <p class="empty">Pour redescendre : <kbd>exit</kbd> remonte d'un niveau, <kbd>end</kbd> (ou Ctrl+Z) revient directement à <b>#</b>. Les <kbd>show</kbd> se tapent en <b>#</b> ; depuis la configuration, ajoute <kbd>do</kbd> devant.</p>`}
function decRender(){const ex=$('#decEx');if(!ex.dataset.ok){ex.dataset.ok=1;ex.innerHTML='<span class="lout">Exemples</span>'+DEC_EX.map(x=>`<button class="chip mono" data-x="${esc(x)}">${esc(x)}</button>`).join('');
    $$('#decEx [data-x]').forEach(b=>b.onclick=()=>{$('#decIn').value=b.dataset.x;decShow()});$('#decIn').addEventListener('input',decShow)}
  chips('decK',decK,v=>{decK=v;decShow()});$('#decModesB').innerHTML=decModes();decShow()}
function decOpen(cmd,k){decK=k||'auto';$('#sideNav button[data-tab="dec"]').click();$('#decIn').value=cmd;decRender()}
