/* ---------- OSI : ranger dans les couches (glisser-déposer) ----------
   [étiquette, couche OSI, explication tirée du cours « Le modèle OSI »] */
const OSI_L={7:'Application',6:'Présentation',5:'Session',4:'Transport',3:'Réseau',2:'Liaison de données',1:'Physique'};
const TCP_L={4:'Application',3:'Transport',2:'Internet',1:'Accès réseau'};
const toTcp=l=>l<=2?1:l===3?2:l===4?3:4;
const OSI_ITEMS=[
 ['Bit',1,"Unité de données de la couche physique : la couche 1 transmet les bits sur le support."],
 ['Câble à paires torsadées',1,"Support de transmission en cuivre : couche physique."],
 ['Fibre optique',1,"Support de transmission optique : couche physique."],
 ['Concentrateur (hub)',1,"Il régénère le signal et le diffuse sur tous ses ports sans analyser les données : couche 1."],
 ['Répéteur',1,"Il régénère le signal pour qu'il aille plus loin : couche 1. Le hub est un répéteur multiports."],
 ['Modem',1,"Ton cours le range avec les équipements de niveau 1, qui transmettent le signal sans l'analyser."],
 ['Multiplexage',1,"Faire passer plusieurs informations sur un seul support : un service de la couche physique dans ton cours."],
 ['Trame',2,"Unité de données de la couche liaison de données (en Ethernet : 64 à 1518 octets ; le cours dit 100 à 1000)."],
 ['Adresse MAC',2,"Adresse de 6 octets de la carte réseau, gérée par la sous-couche MAC de la couche 2."],
 ['Commutateur (switch)',2,"Il envoie les trames seulement vers le bon destinataire grâce aux adresses MAC : couche 2."],
 ['Ethernet',2,"Protocole de la couche liaison de données (norme 802.3)."],
 ['Wi-Fi (802.11)',2,"Variante sans fil d'Ethernet : couche 2."],
 ['CSMA/CD',2,"Contrôle l'accès au support partagé, dans la sous-couche MAC de la couche 2."],
 ['PPP / HDLC',2,"Protocoles de la couche liaison de données cités dans ton cours (liaisons série entre routeurs)."],
 ['Paquet',3,"Unité de données de la couche réseau ; il contient les adresses IP."],
 ['Adresse IP',3,"Adresse utilisée par la couche réseau pour le routage."],
 ['Routeur',3,"Il fait passer les paquets d'un réseau à l'autre grâce à sa table de routage : couche 3."],
 ['ICMP (ping)',3,"Protocole de couche 3 qui aide IP avec des messages de contrôle et d'erreur."],
 ['Routage',3,"Choisir le chemin des paquets de la source à la destination : rôle de la couche 3."],
 ['QoS',3,"Ton cours range la qualité de service (trafic, congestion) dans la couche réseau."],
 ['Segment',4,"Unité de données de la couche transport quand on utilise TCP."],
 ['TCP',4,"Protocole de transport orienté connexion, avec accusés de réception."],
 ['UDP',4,"Protocole de transport sans connexion, sans accusé de réception."],
 ['Numéro de port',4,"Il distingue les programmes qui communiquent sur une machine : couche transport."],
 ['Communication de bout en bout',4,"La couche transport de la source parle directement avec celle de la destination ; les couches 1 à 3 ne parlent qu'aux voisins."],
 ['Ouverture des sessions',5,"La couche session établit les sessions entre utilisateurs de machines différentes."],
 ['Synchronisation après un crash',5,"La couche session permet de reprendre là où l'échange s'était arrêté."],
 ['Jetons (tokens)',5,"Leur gestion est un rôle de la couche session dans ton cours."],
 ['ASCII',6,"Exemple de représentation des données donné par ton cours pour la couche présentation."],
 ['JPEG',6,"Exemple de format de données donné par ton cours pour la couche présentation."],
 ['Syntaxe et sens des données',6,"C'est la définition de la couche présentation : on manipule des représentations, plus des bits."],
 ['HTTP',7,"Protocole de couche 7 pour les pages web."],
 ['DNS',7,"Protocole de couche 7 pour la résolution de noms."],
 ['FTP',7,"Protocole de couche 7 pour le transfert de fichiers."],
 ['SMTP',7,"Protocole de couche 7 pour l'envoi de mails."],
 ['POP',7,"Protocole de couche 7 pour récupérer ses mails."],
 ['SSH',7,"Protocole de couche 7 pour ouvrir une session à distance."],
 ['Telnet',7,"Protocole de couche 7 de session à distance (non chiffré)."],
 ['SNMP',7,"Protocole de couche 7 pour superviser le réseau."],
];
S.osiBest=S.osiBest||{};
let oMode=S.pref.oMode||'osi', osiModel=S.pref.osiModel||'7', osiLvl=S.pref.osiLvl||'noms', osi=null, osiSel=null, osiSkipClick=false, drag=null;
const osiT=i=>osiModel==='7'?OSI_ITEMS[i][1]:toTcp(OSI_ITEMS[i][1]);
const osiNames=()=>osiModel==='7'?OSI_L:TCP_L;
const osiKey=()=>osiModel+'-'+osiLvl;
function osiNew(){
  const cnt={},chosen=[],max=osiModel==='7'?2:3;
  for(const i of shuffle(OSI_ITEMS.map((x,k)=>k))){const l=osiT(i);if((cnt[l]||0)>=max)continue;cnt[l]=(cnt[l]||0)+1;chosen.push(i);if(chosen.length===8)break}
  osi={items:chosen,place:{},done:false,t0:Date.now(),t1:0};osiSel=null;$('#osiFb').hidden=true;osiRender();osiClock();
}
function osiClock(){if(!osi)return;const b=S.osiBest[osiKey()],s=Math.round(((osi.done?osi.t1:Date.now())-osi.t0)/1000);
  $('#osiInfo').textContent=mmss(s*1000)+(b!=null?` · record ${mmss(b*1000)}`:'')}
setInterval(()=>{if(osi&&!osi.done&&!$('#ordre').hidden&&oMode==='osi')osiClock()},1000);
function osiChip(i){
  const right=osi.place[i]===osiT(i),c=osi.done?(right?'ok':'ko'):(osiSel===i?'sel':'');
  return `<button class="dchip ${c}" data-i="${i}">${esc(OSI_ITEMS[i][0])}${osi.done&&!right?`<small>→ couche ${osiT(i)}</small>`:''}</button>`;
}
function osiRender(){
  const L=osiNames(),nums=Object.keys(L).map(Number).sort((a,b)=>b-a);
  $('#osiPool').innerHTML=osi.items.filter(i=>osi.place[i]==null).map(osiChip).join('');
  $('#osiLayers').innerHTML=nums.map(n=>`<div class="layer" data-l="${n}"><div class="lh"><b>${n}</b><span>${osiLvl==='noms'?L[n]:''}</span></div><div class="lz">${osi.items.filter(i=>osi.place[i]===n).map(osiChip).join('')}</div></div>`).join('');
  $('#osiLayers').classList.toggle('armed',osiSel!=null&&!osi.done);
  $('#osiCheck').disabled=osi.done||osi.items.some(i=>osi.place[i]==null);
  $$('#osiWrap .dchip').forEach(el=>el.addEventListener('pointerdown',osiDown));
}
function osiOff(){document.removeEventListener('pointermove',osiMove);document.removeEventListener('pointerup',osiUp);document.removeEventListener('pointercancel',osiCancel)}
function osiDown(e){
  if(!osi||osi.done||e.button>0)return;
  e.preventDefault();
  drag={i:+e.currentTarget.dataset.i,el:e.currentTarget,x:e.clientX,y:e.clientY,ghost:null,hot:null};
  document.addEventListener('pointermove',osiMove);document.addEventListener('pointerup',osiUp);document.addEventListener('pointercancel',osiCancel);
}
function osiMove(e){
  if(!drag)return;
  if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    const g=drag.el.cloneNode(true);g.classList.remove('sel');g.classList.add('ghost');document.body.appendChild(g);
    drag.ghost=g;drag.el.classList.add('dragging');osiSel=null;$('#osiLayers').classList.remove('armed');
  }
  drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
  const t=document.elementFromPoint(e.clientX,e.clientY),z=t&&t.closest('.layer');
  if(z!==drag.hot){if(drag.hot)drag.hot.classList.remove('hot');if(z)z.classList.add('hot');drag.hot=z}
  if(e.clientY<170)vPar(-10);else if(e.clientY>innerHeight-60)vPar(10);
}
function osiCancel(){osiOff();if(drag&&drag.ghost)drag.ghost.remove();drag=null;osiRender()}
function osiUp(e){
  osiOff();const d=drag;drag=null;if(!d)return;
  osiSkipClick=true;setTimeout(()=>{osiSkipClick=false},0);
  if(d.ghost){
    d.ghost.remove();
    const t=document.elementFromPoint(e.clientX,e.clientY),z=t&&t.closest('.layer');
    if(z)osi.place[d.i]=+z.dataset.l;else if(t&&t.closest('#osiPool'))delete osi.place[d.i];
  }else if(osi.place[d.i]!=null){delete osi.place[d.i];osiSel=null}
  else osiSel=osiSel===d.i?null:d.i;
  osiRender();
}
$('#osiLayers').addEventListener('click',e=>{
  if(osiSkipClick||!osi||osi.done||osiSel==null||e.target.closest('.dchip'))return;
  const z=e.target.closest('.layer');if(!z)return;
  osi.place[osiSel]=+z.dataset.l;osiSel=null;osiRender();
});
function osiCheck(){
  if(!osi||osi.done)return;
  osi.done=true;osi.t1=Date.now();osiSel=null;
  const L=osiNames(),bad=osi.items.filter(i=>osi.place[i]!==osiT(i)),ok=!bad.length;
  tally('ordre',ok);SERIE('jeux','ordre',ok);
  const sec=Math.round((osi.t1-osi.t0)/1000),k=osiKey(),prev=S.osiBest[k];let rec=false;
  if(ok&&(prev==null||sec<prev)){S.osiBest[k]=sec;rec=true;save()}
  osiRender();osiClock();
  const osiNote=i=>osiModel==='4'?` (couche ${OSI_ITEMS[i][1]} ${OSI_L[OSI_ITEMS[i][1]]} du modèle OSI)`:'';
  const fb=$('#osiFb');fb.hidden=false;fb.className='fb '+(ok?'ok':'ko');
  fb.innerHTML=`<span class="verdict ${ok?'ok':'ko'}">${ok?`Tout est bien rangé, en ${mmss(sec*1000)}.`:`${osi.items.length-bad.length}/${osi.items.length} étiquettes bien placées.`}</span>
   ${rec?`<div class="record">Nouveau record${prev!=null?` (ancien : ${mmss(prev*1000)})`:''}.</div>`:''}
   ${bad.length?`<ul class="review">${bad.map(i=>`<li class="ko" data-m="✗"><b>${typo(esc(OSI_ITEMS[i][0]))}</b> → couche ${osiT(i)}, ${L[osiT(i)]}${osiNote(i)}. ${esc(OSI_ITEMS[i][2])}</li>`).join('')}</ul>`:''}
   ${osiModel==='7'?'<div class="empty">Astuce hors cours pour retenir l\'ordre de 1 à 7 : « Pour Le Réseau, Tout Se Passe Automatiquement » (Physique, Liaison, Réseau, Transport, Session, Présentation, Application).</div>':'<div class="empty">TCP/IP regroupe les couches OSI : 1 et 2 → Accès réseau, 3 → Internet, 4 → Transport, 5 à 7 → Application.</div>'}`;
}
function oApply(){$('#osiWrap').hidden=oMode!=='osi';$('#seqWrap').hidden=oMode!=='seq'}
chips('oMode',oMode,v=>{oMode=S.pref.oMode=v;save();oApply()});
chips('osiModel',osiModel,v=>{osiModel=S.pref.osiModel=v;save();osiNew()});
chips('osiLvl',osiLvl,v=>{osiLvl=S.pref.osiLvl=v;save();osiNew()});
$('#osiCheck').onclick=osiCheck;$('#osiNew').onclick=osiNew;
oApply();osiNew();

