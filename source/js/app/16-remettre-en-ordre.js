/* =========================================================
   4. REMETTRE EN ORDRE
   ========================================================= */
const SEQS={
 osi:['Modèle OSI, de la couche 1 à la couche 7',[['Physique','bits, câbles, hub'],['Liaison de données','trames, MAC, switch'],['Réseau','paquets, IP, routeur'],['Transport','segments, TCP/UDP, ports'],['Session',''],['Présentation','chiffrement, encodage'],['Application','HTTP, DNS, SMTP…']],'OSI'],
 tcpip:['Modèle TCP/IP, de bas en haut',[['Accès réseau','Ethernet, Wi-Fi'],['Internet','IP, ICMP'],['Transport','TCP, UDP'],['Application','HTTP, DNS…']],'TCP/IP'],
 dora:['Obtention d\'une adresse par DHCP',[['Discover','client → broadcast'],['Offer','serveur → client'],['Request','client → broadcast'],['Acknowledge','serveur → client']],'DHCP (DORA)'],
 tcp:['Ouverture d\'une connexion TCP (3-way handshake)',[['SYN','client → serveur'],['SYN-ACK','serveur → client'],['ACK','client → serveur']],'TCP'],
 gpo:['Ordre d\'application des GPO (la dernière l\'emporte)',[['Local',''],['Site',''],['Domaine',''],['Unité d\'organisation','OU']],'GPO (LSDOU)'],
 dns:['Résolution DNS récursive de www.exemple.fr',[['Cache local du poste',''],['Serveur DNS du poste (résolveur)',''],['Serveur racine','« . »'],['Serveur du TLD .fr',''],['Serveur faisant autorité pour exemple.fr','renvoie l\'IP']],'DNS'],
};
let oKey=S.pref.oKey||'osi', oPlaced=[], oDone=false;
$('#oSeq').innerHTML=Object.entries(SEQS).map(([k,v])=>`<button class="chip" data-v="${k}">${v[2]}</button>`).join('');
chips('oSeq',oKey,v=>{oKey=S.pref.oKey=v;save();oNew()});
function oNew(){oPlaced=[];oDone=false;$('#oQ').textContent=SEQS[oKey][0];oRender()}
function oRender(){
  const items=SEQS[oKey][1], rest=shuffle(items.map((x,i)=>i).filter(i=>!oPlaced.includes(i)));
  $('#oPlaced').innerHTML=oPlaced.length?oPlaced.map((i,pos)=>`<div class="${oDone?(i===pos?'ok':'ko'):''}">${esc(items[i][0])}${oDone&&items[i][1]?`<small>${typo(esc(items[i][1]))}</small>`:''}</div>`).join(''):'<span class="empty">Commence par l\'élément qui vient en premier.</span>';
  $('#oTiles').innerHTML=rest.map(i=>`<button class="tile" data-i="${i}">${esc(items[i][0])}</button>`).join('');
  $$('#oTiles .tile').forEach(b=>b.onclick=()=>{oPlaced.push(+b.dataset.i);if(oPlaced.length===items.length)oFinish();else oRender()});
  $('#oFb').hidden=!oDone;$('#oUndo').disabled=oDone||!oPlaced.length;
}
function oFinish(){
  oDone=true;const items=SEQS[oKey][1];const ok=oPlaced.every((v,i)=>v===i);tally('ordre',ok);if(oKey==='osi'||oKey==='tcpip')SERIE('jeux','ordre',ok);oRender();
  const fb=$('#oFb');fb.className='fb '+(ok?'ok':'ko');
  fb.innerHTML=`<span class="verdict ${ok?'ok':'ko'}">${ok?'Ordre correct.':'Pas dans le bon ordre.'}</span>${ok?'':`<div>Bon ordre : ${items.map(x=>esc(x[0])).join(' → ')}</div>`}`;
}
$('#oUndo').onclick=()=>{oPlaced.pop();oRender()};$('#oNext').onclick=oNew;
oNew();

