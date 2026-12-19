/* Aides pour décrire la correction automatique de la partie Packet Tracer des examens blancs (window.EXB_K).
   Un contrôle = {d: appareil, re: expression cherchée, h: en-tête de section de la running-config (facultatif), neg: doit être absent,
   lbl: ce qu'on vérifie, fix: ce qu'il fallait taper}. Le texte vérifié est ce que Dimitri colle pour cet appareil. */
(()=>{
const e=x=>String(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const K={e,
 h:(d,re,lbl,fix)=>({d,re,lbl,fix}),
 s:(d,h,re,lbl,fix)=>({d,h,re,lbl,fix}),
 sn:(d,h,re,lbl,fix)=>({d,h,re,lbl,fix,neg:1}),
 lit:(d,line,lbl)=>({d,re:'^'+e(line)+'\\s*$',lbl:lbl||line,fix:line}),
 sl:(d,h,line,lbl)=>({d,h,re:'^\\s*'+e(line)+'\\s*$',lbl:lbl||(h+' → '+line),fix:h+'  puis  '+line}),
 base:(d,host,secret,con)=>[
  {d,re:'^hostname '+e(host)+'\\s*$',lbl:'Nom d\'hôte '+host,fix:'hostname '+host},
  {d,re:'^enable secret ',lbl:'Mot de passe privilégié chiffré (enable secret)',fix:'enable secret '+secret},
  {d,re:'^no ip domain-lookup\\s*$',lbl:'Pas de traduction des commandes mal tapées',fix:'no ip domain-lookup'},
  {d,h:'line con 0',re:'^\\s*password '+e(con)+'\\s*$',lbl:'Mot de passe console '+con,fix:'line console 0  puis  password '+con},
  {d,h:'line con 0',re:'^\\s*login\\s*$',lbl:'Mot de passe console demandé (login)',fix:'line console 0  puis  login'}],
 acc:(d,a,b,v)=>{const r=[];for(let i=a;i<=b;i++)r.push({d,h:'interface FastEthernet0/'+i,re:'^\\s*switchport access vlan '+v+'\\s*$',lbl:'Fa0/'+i+' dans le VLAN '+v,fix:'interface FastEthernet0/'+i+'  puis  switchport mode access + switchport access vlan '+v});return r},
 vlan:(d,id,name)=>({d,re:'^'+id+'\\s+'+e(name)+'\\s+active',lbl:'VLAN '+id+' nommé '+name+' (show vlan brief)',fix:'vlan '+id+'  puis  name '+name}),
 trunk:(d,ifc)=>({d,h:'interface '+ifc,re:'^\\s*switchport mode trunk\\s*$',lbl:ifc+' en trunk',fix:'interface '+ifc+'  puis  switchport mode trunk'}),
 up:(d,ifc)=>({d,h:'interface '+ifc,re:'^\\s*shutdown\\s*$',neg:1,lbl:ifc+' activée (pas de shutdown)',fix:'interface '+ifc+'  puis  no shutdown'}),
 sub:(d,ifc,v,ip,mask)=>[
  {d,h:'interface '+ifc,re:'^\\s*encapsulation dot1Q '+v+'\\b',lbl:ifc+' : encapsulation dot1Q '+v,fix:'interface '+ifc+'  puis  encapsulation dot1Q '+v},
  {d,h:'interface '+ifc,re:'^\\s*ip address '+e(ip)+' '+e(mask)+'\\s*$',lbl:ifc+' : adresse '+ip,fix:'ip address '+ip+' '+mask}],
 ip:(d,ifc,ip,mask)=>({d,h:'interface '+ifc,re:'^\\s*ip address '+e(ip)+' '+e(mask)+'\\s*$',lbl:ifc+' : adresse '+ip,fix:'interface '+ifc+'  puis  ip address '+ip+' '+mask}),
 /* PC : ipconfig /all. reIp = expression de l'adresse attendue (ex. '192\\.168\\.10\\.(1[0-4]\\d)'). */
 pc:(d,reIp,lblIp,gw,dns,srv)=>{const r=[{d,re:'IP(?:v4)? Address[ .]*:\\s*'+reIp+'\\b',lbl:d+' : adresse '+lblIp,fix:d+' → IP Configuration'}];
  if(gw)r.push({d,re:'Default Gateway[ .]*:[\\s:]*'+e(gw)+'\\b',lbl:d+' : passerelle '+gw,fix:'passerelle '+gw});
  if(dns)r.push({d,re:'DNS Servers?[ .]*:[\\s:]*'+e(dns)+'\\b',lbl:d+' : DNS '+dns,fix:'DNS '+dns});
  if(srv)r.push({d,re:'DHCP Servers?[ .]*:\\s*'+e(srv)+'\\b',lbl:d+' : adresse reçue du serveur DHCP '+srv,fix:'PC en DHCP + serveur '+srv+' (Services → DHCP : On, pool correct)'});
  return r},
 ping:(d,reIp,lbl)=>({d,re:'Reply from '+reIp+'\\b',lbl:'ping réussi : '+lbl,fix:'le ping doit répondre « Reply from … »'}),
 ns:(d,name,ip)=>({d,re:'Name:\\s*'+e(name)+'\\s*[\\r\\n]+\\s*Address:\\s*'+e(ip),lbl:'nslookup '+name+' → '+ip,fix:'enregistrement A '+name+' → '+ip+' sur le serveur DNS, et DNS du poste correct'})
};
window.EXB_K=K;
})();
