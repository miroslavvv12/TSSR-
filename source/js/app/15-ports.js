/* =========================================================
   3. PORTS
   ========================================================= */
const PORTS=[
 ['FTP',[20,21],'TCP','Transfert de fichiers (21 commandes, 20 données)'],['SSH',[22],'TCP','Administration à distance chiffrée, SCP/SFTP'],
 ['Telnet',[23],'TCP','Administration à distance en clair (à éviter)'],['SMTP',[25],'TCP','Envoi de mails entre serveurs'],
 ['DNS',[53],'UDP/TCP','Résolution de noms (TCP pour les transferts de zone)'],['DHCP',[67,68],'UDP','Attribution d\'adresses (67 serveur, 68 client)'],
 ['TFTP',[69],'UDP','Transfert simple (sauvegarde de config Cisco, PXE)'],['HTTP',[80],'TCP','Web non chiffré'],
 ['Kerberos',[88],'TCP/UDP','Authentification Active Directory'],['POP3',[110],'TCP','Relève de mails (téléchargement)'],
 ['NTP',[123],'UDP','Synchronisation de l\'heure'],['IMAP',[143],'TCP','Consultation de mails sur le serveur'],
 ['SNMP',[161,162],'UDP','Supervision (161 requêtes, 162 traps)'],['LDAP',[389],'TCP/UDP','Annuaire (Active Directory)'],
 ['HTTPS',[443],'TCP','Web chiffré TLS'],['SMB',[445],'TCP','Partages de fichiers Windows'],
 ['Syslog',[514],'UDP','Centralisation de journaux'],['LDAPS',[636],'TCP','LDAP chiffré TLS'],
 ['IMAPS',[993],'TCP','IMAP chiffré'],['POP3S',[995],'TCP','POP3 chiffré'],
 ['SQL Server',[1433],'TCP','Base de données Microsoft'],['MySQL / MariaDB',[3306],'TCP','Base de données'],
 ['RDP',[3389],'TCP','Bureau à distance Windows'],['SMTP soumission',[587],'TCP','Envoi de mails par un client, avec authentification'],
];
let pCur=null,pDone=false;
function pNew(){
  pDone=false;$('#pFb').hidden=true;$('#pGive').hidden=false;const e=pick(PORTS);
  if(Math.random()<.5){
    pCur={type:'num',e};$('#pQ').innerHTML=`Quel est le port de <strong>${typo(esc(e[0]))}</strong> ?`;
    $('#pBody').innerHTML=`<div class="console" id="pCon"><span class="ps">port</span><input type="text" id="pIn" inputmode="numeric" autocomplete="off" aria-label="Numéro de port"></div>`;
    $('#pIn').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();pDone?pNew():pCheck()}};
    if(matchMedia('(pointer:fine)').matches&&$('#pIn').offsetParent)$('#pIn').focus();$('#pCheck').hidden=false;
  }else{
    const p=pick(e[1]);const others=shuffle(PORTS.filter(x=>x!==e&&!x[1].includes(p))).slice(0,3);
    pCur={type:'qcm',e,p};$('#pQ').innerHTML=`Quel service utilise le port <span class="ip">${p}</span> ?`;
    $('#pBody').innerHTML=`<div class="opts">${shuffle([e,...others]).map((x,k)=>`<button class="opt" data-n="${esc(x[0])}"><kbd class="k">${k+1}</kbd>${esc(x[0])}</button>`).join('')}</div>`;
    $$('#pBody .opt').forEach(b=>b.onclick=()=>pCheck(b));$('#pCheck').hidden=true;
  }
}
function pCheck(btn,give){
  if(pDone)return;const e=pCur.e;let ok;
  if(give){ok=false;if(pCur.type==='num')$('#pIn').readOnly=true;else $$('#pBody .opt').forEach(b=>{if(b.dataset.n===e[0])b.classList.add('ok')})}
  else if(pCur.type==='num'){const v=$('#pIn').value;const nums=(v.match(/\d+/g)||[]).map(Number);if(!nums.length)return;ok=nums.every(n=>e[1].includes(n));$('#pCon').className='console '+(ok?'ok':'ko')}
  else{ok=btn.dataset.n===e[0];$$('#pBody .opt').forEach(b=>{if(b.dataset.n===e[0])b.classList.add('ok');else if(b===btn)b.classList.add('ko')})}
  pDone=true;tally('ports',ok);SERIE('jeux','ports',ok);$('#pGive').hidden=true;
  const fb=$('#pFb');fb.className='fb '+(ok?'ok':give?'':'ko');fb.hidden=false;
  fb.innerHTML=`<span class="verdict ${ok?'ok':give?'':'ko'}">${ok?'Correct.':give?'Voici la réponse.':'Raté.'}</span><div><strong>${typo(esc(e[0]))}</strong> : ${e[2]} <code>${e[1].join(' / ')}</code>. ${esc(e[3])}.</div>`;
}
$('#pCheck').onclick=()=>pCheck();$('#pGive').onclick=()=>pCheck(null,true);$('#pNext').onclick=pNew;
pNew();

