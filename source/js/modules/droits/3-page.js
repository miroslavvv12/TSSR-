/* 🔐 Utilisateurs, groupes, droits NTFS, partages et disques — exercices générés (demande de Dimitri du 15/12/2026).
   Règles tirées uniquement des cours « Droits NTFS et partage » (fiche et fiches de révision) et « Le partitionnement ».
   5 types : droit effectif NTFS (cumul, refus, explicite/hérité, aucune ACE), partage + NTFS (réseau / local), copier / déplacer,
   construire les droits d'un dossier (groupes, moindre privilège), disques (MBR / GPT, BIOS / UEFI, FAT32).
   Chaque question : ✓ juste ou ✗ faux, la bonne réponse et le raisonnement pas à pas.
   Rendu dans <section id="drt"> par tab('drt') → DROITS_RENDER(). État : localStorage 'tssr2-droits' = {ty: type ouvert, s:{type:{ok,n}}}.
   window.DROITS = {gen, eff} pour les tests. */
(function(){
const KEY='tssr2-droits';
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}ST.s=ST.s||{};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};PROG.partage(KEY,ST,['ty']);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=a=>a[Math.floor(Math.random()*a.length)],RI=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const USERS=['Julie','Karim','Sophie','Lucas','Emma','Hugo','Inès','Thomas'];
const GRPS=['GRP_Compta','GRP_RH','GRP_Direction','GRP_Commerciaux','GRP_Projets','GRP_Stagiaires'];
const DOSS=['Compta','RH','Projets','Commun','Direction','Ventes'];

/* autorisations NTFS standard et ce qu'elles permettent (cours : 6 autorisations standard ; Contrôle total = Modifier + changer les
   autorisations + prendre possession) */
const ACT={lire:'lire (ouvrir) les fichiers',ecrire:'créer ou modifier des fichiers',suppr:'supprimer des fichiers',perm:'changer les autorisations'};
const LV={'Lecture':['lire'],'Écriture':['ecrire'],'Lecture et exécution':['lire'],'Modification':['lire','ecrire','suppr'],'Contrôle total':['lire','ecrire','suppr','perm']};
/* partage : 3 niveaux (cours) */
const SH={'Lecture':['lire'],'Modification':['lire','ecrire','suppr'],'Contrôle total':['lire','ecrire','suppr','perm']};
const ON='Oui',NO='Non';

/* droit effectif d'un utilisateur pour une action : ordre du cours = le refus l'emporte sur l'autorisation, l'explicite sur l'hérité.
   ACE : {w: compte ou groupe, d: 1 = Refuser, l: niveau, h: 1 = hérité} ; mem = comptes qui représentent l'utilisateur */
function eff(acl,mem,a){const A=acl.filter(e=>mem.includes(e.w)&&LV[e.l].includes(a));
 const f=(d,h)=>A.find(e=>!!e.d===d&&!!e.h===h);
 const r=f(true,false)||f(false,false)||f(true,true)||f(false,true);
 return r?{ok:!r.d,by:r}:{ok:false,by:null}}
const aceTxt=e=>`${e.d?'<b class="dr-no">Refuser</b>':'Autoriser'} ${esc(e.l)} pour <b>${esc(e.w)}</b>${e.h?' <i>(hérité du dossier parent)</i>':' <i>(explicite)</i>'}`;

/* ---------- 1. Droit effectif NTFS ---------- */
function gEff(){const u=R(USERS),G=shuf(GRPS),g1=G[0],g2=G[1],other=G[2],mem=[u,g1,g2],d=R(DOSS);
 const mode=R(['cumul','refus','aucune','herit','cumul','refus']);const acl=[];
 const lvA=['Lecture','Lecture et exécution','Modification','Écriture'];
 if(mode==='cumul'){acl.push({w:g1,l:R(['Lecture','Lecture et exécution'])},{w:g2,l:'Écriture'});if(Math.random()<.5)acl.push({w:other,l:'Contrôle total'})}
 else if(mode==='refus'){acl.push({w:g1,l:'Modification'},{w:g2,d:1,l:R(['Écriture','Modification'])});if(Math.random()<.5)acl.push({w:u,l:'Lecture'})}
 else if(mode==='aucune'){acl.push({w:other,l:R(lvA)},{w:G[3],l:'Contrôle total'})}
 else{acl.push({w:g1,d:1,l:'Écriture',h:1},{w:u,l:'Modification'},{w:g2,l:'Lecture',h:1})}
 const acts=['lire','ecrire','suppr'];
 const qs=acts.map(a=>{const r=eff(acl,mem,a);return{q:`Est-ce que ${u} peut ${ACT[a]} dans ${d} ?`,o:[ON,NO],a:r.ok?0:1,
  why:r.by?`Pour « ${ACT[a]} », la ligne qui décide est : ${aceTxt(r.by)}. ${r.by.d?'Un refus l’emporte sur les autorisations.':''}${!r.by.d&&acl.some(e=>e.d&&e.h&&mem.includes(e.w)&&LV[e.l].includes(a))?' Le refus hérité ne compte pas : l’explicite l’emporte sur l’hérité.':''}`
   :`Aucune ligne de l’ACL ne donne ce droit à ${u} ni à ses groupes${acl.some(e=>!mem.includes(e.w))?' (les autres lignes concernent des groupes dont il n’est pas membre)':''}. Sans ACE, Windows refuse l’accès : absence de droit = interdiction.`}});
 return{ty:'eff',t:'Droit effectif NTFS',ctx:`<p><b>${u}</b> est membre de <b>${g1}</b> et de <b>${g2}</b>.</p><p>Onglet Sécurité du dossier <b>D:\\${d}</b> (ACL) :</p><ul class="dr-acl">${shuf(acl).map(e=>`<li>${aceTxt(e)}</li>`).join('')}</ul>`,qs,
  rule:'Règle du cumul : droits du compte + droits de ses groupes. Exception : un Refuser l’emporte sur tout. L’explicite l’emporte sur l’hérité. Aucune ACE = accès refusé.'}}

/* ---------- 2. Partage + NTFS ---------- */
function gShare(){const u=R(USERS),g=R(GRPS),d=R(DOSS),srv=R(['SRV-FIC','SRV01','SRV-DATA']);
 const nt=R(['Lecture','Modification','Contrôle total','Lecture et exécution']),sh=R(['Lecture','Modification','Contrôle total']);
 const qs=[];
 for(const a of shuf(['lire','ecrire','suppr']).slice(0,2)){const okN=LV[nt].includes(a),okS=SH[sh].includes(a),ok=okN&&okS;
  qs.push({q:`Par le réseau (<code>\\\\${srv}\\${d}</code>) : est-ce que ${u} peut ${ACT[a]} ?`,o:[ON,NO],a:ok?0:1,why:`Par le réseau, il faut les DEUX : partage ${sh} → ${okS?'oui':'non'} ; NTFS ${nt} → ${okN?'oui':'non'}. C’est le plus restrictif qui s’applique, donc ${ok?'oui':'non'}.`})}
 const a='ecrire',okN=LV[nt].includes(a);
 qs.push({q:`Connecté directement sur ${srv} (en local), est-ce que ${u} peut ${ACT[a]} dans D:\\${d} ?`,o:[ON,NO],a:okN?0:1,why:`En local, le partage ne compte pas : seules les permissions NTFS s’appliquent. NTFS ${nt} → ${okN?'oui':'non'}.`});
 const lvs=['Lecture','Modification','Contrôle total'],rank=l=>l==='Lecture'||l==='Lecture et exécution'?0:l==='Modification'?1:2,m=Math.min(rank(nt),rank(sh));
 qs.push({q:`Quel droit effectif ${u} a-t-il par le réseau ?`,o:lvs,a:m,why:`Le plus restrictif entre partage (${sh}) et NTFS (${nt}) : <b>${lvs[m]}</b>.`});
 return{ty:'share',t:'Partage + NTFS',ctx:`<p><b>${u}</b> est membre de <b>${g}</b>. Le dossier <b>D:\\${d}</b> de ${srv} est partagé.</p><ul class="dr-acl"><li>Partage : <b>${g}</b> → ${sh}</li><li>NTFS : <b>${g}</b> → ${nt}</li></ul>`,qs,
  rule:'Par le réseau : le droit le plus restrictif entre le partage et NTFS. En local : seulement NTFS. Partage : 3 niveaux (Lecture, Modification, Contrôle total).'}}

/* ---------- 3. Copier / déplacer ---------- */
function gMove(){const u=R(USERS),[d1,d2]=shuf(DOSS),f=R(['Rapport.docx','Budget.xlsx','Planning.pdf','Contrat.docx']);
 const [lv1,lv2]=shuf(['Lecture','Modification','Contrôle total']).slice(0,2);
 const op=R([['déplace',`D:\\${d2}`,'même partition NTFS','keep'],['copie',`D:\\${d2}`,'même partition NTFS','dest'],['déplace',`E:\\${d2}`,'autre partition NTFS','dest'],['copie',`E:\\${d2}`,'autre partition NTFS','dest'],['copie','F:\\ (clé USB en FAT32)','partition FAT32','none']]);
 const O=['Il garde ses droits d’origine','Il prend les droits du dossier de destination','Il perd ses droits NTFS (FAT32 n’en a pas)'],k={keep:0,dest:1,none:2}[op[3]];
 const qs=[{q:`Que deviennent les droits NTFS de ${f} ?`,o:O,a:k,why:{keep:'Seul un déplacement dans la même partition NTFS conserve les droits.',dest:'Toute copie, et tout déplacement vers une autre partition NTFS, fait hériter le fichier des droits du dossier de destination.',none:'Vers une partition non NTFS (FAT32), les autorisations NTFS sont supprimées.'}[op[3]]}];
 if(op[3]!=='none'){const lv=op[3]==='keep'?lv1:lv2,ok=LV[lv].includes('ecrire');
  qs.push({q:`Ensuite, est-ce que ${u} peut modifier ${f} ?`,o:[ON,NO],a:ok?0:1,why:`Le fichier a maintenant les droits ${op[3]==='keep'?'d’origine':'de la destination'} : ${u} y a ${lv}, ${ok?'qui permet de modifier':'qui ne permet pas de modifier'}.`})}
 return{ty:'move',t:'Copier / déplacer',ctx:`<p><b>${f}</b> est dans <b>D:\\${d1}</b> (NTFS), où <b>${u}</b> a <b>${lv1}</b> (droit explicite sur le fichier, venu de ${d1}).</p>${op[3]==='none'?`<p><b>${op[1]}</b> : FAT32 n’a pas d’onglet Sécurité.</p>`:`<p>Dans <b>${op[1]}</b>, ${u} a <b>${lv2}</b>.</p>`}<p>On ${op[0]} le fichier vers <b>${op[1]}</b> (${op[2]}).</p>`,qs,
  rule:'Déplacer dans la même partition NTFS : droits conservés. Copier, ou déplacer vers une autre partition NTFS : droits du dossier de destination. Vers FAT32 : droits NTFS supprimés.'}}

/* ---------- 4. Construire les droits d'un dossier (groupes, moindre privilège) ---------- */
function gBuild(){const d=R(['Compta','RH','Ventes','Projets']),[gw,gr,gn]=shuf(GRPS.filter(g=>!g.endsWith(d))).slice(0,3);const own='GRP_'+d;
 const O=['Pas de ligne','Lecture','Modification','Contrôle total','Refuser'];
 const qs=[
  {q:`<b>${own}</b> doit créer, modifier et supprimer ses fichiers.`,o:O,a:2,why:'Modification : lire, créer, modifier, supprimer. Pas Contrôle total : ils n’ont pas à changer les autorisations (moindre privilège).'},
  {q:`<b>${gr}</b> doit seulement consulter les fichiers.`,o:O,a:1,why:'Lecture : ne donner que ce qui est strictement nécessaire (moindre privilège).'},
  {q:`<b>${gn}</b> ne doit pas accéder au dossier.`,o:O,a:0,why:'Pas de ligne : sans ACE, Windows refuse déjà l’accès. On évite les « Refuser » (bonne pratique : peu de refus explicites).'},
  {q:'<b>Administrateurs</b>',o:O,a:3,why:'Les administrateurs gardent toujours le contrôle total sur les données (bonne pratique du cours).'},
  {q:'<b>Tout le monde</b> (ligne présente par défaut)',o:O,a:0,why:'On retire Tout le monde. Surtout pas « Refuser » : Tout le monde contient aussi les administrateurs, ils seraient bloqués.'},
  {q:'Niveau de <b>partage</b> à mettre pour ces groupes',o:['Lecture','Modification','Contrôle total'],a:1,why:'En général : Modification sur le partage, puis les droits fins se règlent en NTFS (c’est le plus restrictif qui s’applique par le réseau).'}];
 return{ty:'build',t:'Construire les droits d’un dossier',ctx:`<p>Tu crées le dossier partagé <b>D:\\${d}</b>. Choisis la ligne NTFS de chaque groupe. Les droits se donnent à des <b>groupes</b>, jamais à des comptes un par un.</p>`,qs,
  rule:'Donner les droits à des groupes, puis gérer leurs membres. Moindre privilège. Peu de refus explicites, jamais Refuser à Tout le monde. Administrateurs en contrôle total.'}}

/* ---------- 5. Disques et partitions ---------- */
function gDisk(){const k=R(['prim','size','fat','gpt','boot','active']);let ctx,qs;
 if(k==='prim'){const n=R([3,4]),ext=n===3&&Math.random()<.5;
  ctx=`<p>Un disque <b>MBR</b> a déjà <b>${n}</b> partitions${ext?' : 2 primaires et 1 étendue':' primaires'}. Tu veux une partition de plus.</p>`;
  const O=['Créer une partition primaire de plus','Créer un lecteur logique dans la partition étendue','Impossible sans changer de schéma de partition (ou supprimer une partition)'];
  const a=n===4?2:ext?1:0;
  qs=[{q:'Que peux-tu faire ?',o:O,a,why:a===2?'MBR : 4 primaires maximum (ou 3 primaires + 1 étendue). Avec 4 primaires, plus de place : il faut supprimer une partition ou passer en GPT.':a===1?'Une partition étendue contient des lecteurs logiques, en nombre non limité.':'Avec 3 partitions primaires, il reste une place : 4 primaires au maximum en MBR.'}]}
 else if(k==='size'){const to=R([1,2,3,4,6]),fw=R(['BIOS traditionnel','UEFI']);
  ctx=`<p>Un PC avec un <b>${fw}</b> reçoit un disque système neuf de <b>${to} To</b>.</p>`;
  const big=to>2.2,uefi=fw==='UEFI';
  qs=[{q:'Quel schéma de partition choisir ?',o:['MBR','GPT'],a:uefi?1:0,why:uefi?'Un système UEFI ne démarre que sur un disque GPT.':'Un BIOS traditionnel ne démarre pas sur un disque GPT (GPT = standard UEFI) : MBR.'},
   {q:`Tout l’espace (${to} To) sera-t-il utilisable ?`,o:[ON,NO],a:(uefi||!big)?0:1,why:uefi?'GPT gère plus de 2 To.':big?'MBR gère des disques jusqu’à 2,2 To : le reste est perdu. Le GPT lèverait la limite, mais un BIOS ne démarre pas dessus.':'Le disque fait moins de 2,2 To : le MBR suffit.'}]}
 else if(k==='fat'){const go=R([2,3,5,6,8]),fs=R(['FAT32','NTFS']);
  ctx=`<p>Tu copies une image ISO de <b>${go} Go</b> sur une clé USB formatée en <b>${fs}</b>.</p>`;
  const ok=fs==='NTFS'||go<4;
  qs=[{q:'La copie réussit-elle ?',o:[ON,NO],a:ok?0:1,why:fs==='NTFS'?'NTFS n’a pas la limite de 4 Go par fichier.':go<4?'Le fichier fait moins de 4 Go : FAT32 l’accepte.':'FAT32 limite la taille d’un fichier à 4 Go : il faut formater autrement (NTFS par exemple).'}]}
 else if(k==='gpt'){const n=R([5,8,12,20,130]);
  ctx=`<p>Sur un disque de données <b>GPT</b> sous Windows, tu veux <b>${n}</b> partitions.</p>`;
  qs=[{q:'Est-ce possible ?',o:[ON,NO],a:n<=128?0:1,why:`GPT sous Windows : jusqu’à 128 partitions. ${n<=128?'':'130 dépasse la limite.'}`},
   {q:'Quel avantage de sécurité le GPT a-t-il sur le MBR ?',o:['Sa table est répliquée et protégée par un contrôle CRC','Il chiffre le disque','Il empêche les virus de démarrer'],a:0,why:'Avec le MBR, si la table de partitions est corrompue, rien ne peut être fait.'}]}
 else if(k==='boot'){ctx=`<p>Ton disque contient <b>C:</b> (Windows) et <b>D:</b> (données) sur le même disque physique. Le disque tombe en panne.</p>`;
  qs=[{q:'Que deviennent C: et D: ?',o:['Toutes les deux sont perdues','Seule C: est perdue','Seule D: est perdue'],a:0,why:'Une panne de disque fait perdre toutes ses partitions. Mieux : système et données sur des disques physiques distincts.'},
   {q:'Pourquoi sépare-t-on quand même système et données ?',o:['Les logiciels se réinstallent, les données perdues le sont à jamais','Pour aller plus vite','Parce que Windows l’exige'],a:0,why:'On peut réinstaller Windows sans toucher à D:.'}]}
 else{ctx='<p>Un disque MBR contient trois partitions primaires avec chacune un système d’exploitation.</p>';
  qs=[{q:'Combien de partitions actives peut-il y avoir ?',o:['1','2','3'],a:0,why:'Un disque ne peut contenir qu’une seule partition active : celle du système chargé par défaut au démarrage.'},
   {q:'Combien d’octets fait le MBR ?',o:['512 octets','4 Ko','1 Mo'],a:0,why:'Le MBR est le premier secteur du disque (512 octets) : table des partitions + routine d’amorçage.'}]}
 return{ty:'disk',t:'Disques et partitions',ctx,qs,rule:'MBR : 4 primaires (ou 3 + 1 étendue avec des lecteurs logiques), 2,2 To max, BIOS. GPT : 128 partitions sous Windows, plus de 2 To, CRC, UEFI. FAT32 : 4 Go max par fichier.'}}


/* ---------- 6. Ton TP MDM-GA (demande du 15/12/2026 : « prends exemple sur le TP MDM-GA ») ----------
   Poste du TP : comptes technicien (Administrateurs), professeur (Utilisateurs + GRP_Professeurs), eleve (Utilisateurs + GRP_Eleves) ;
   disque 0 = C: (système), disque 1 = D: data + E: sauvegarde ; matrice des droits NTFS de l'annexe B du livrable. */
const MX={'D:\\Commun':{P:'Modification',E:'Lecture'},'D:\\Professeurs':{P:'Modification',E:null},'D:\\Eleves':{P:'Modification',E:'Modification'},'E:\\ (sauvegarde)':{P:null,E:null}};
const MXC=`<table class="dr-mx"><tr><th>Dossier</th><th>Administrateurs</th><th>GRP_Professeurs</th><th>GRP_Eleves</th></tr>${Object.entries(MX).map(([d,r])=>`<tr><td><b>${esc(d)}</b></td><td>Contrôle total</td><td>${r.P||'—'}</td><td>${r.E||'—'}</td></tr>`).join('')}</table><p class="muted">— = pas de ligne (aucun accès).</p>`;
const MDMQ=[
 ()=>{const who=R(['professeur','eleve']),k=who==='professeur'?'P':'E',d=R(Object.keys(MX)),a=R(['lire','ecrire','suppr']),lv=MX[d][k],ok=!!lv&&LV[lv].includes(a);
  return{q:`Le compte <b>${who}</b> peut-il ${ACT[a]} dans <b>${esc(d)}</b> ?`,o:[ON,NO],a:ok?0:1,why:lv?`${who} est membre de GRP_${who==='eleve'?'Eleves':'Professeurs'}, qui a <b>${lv}</b> sur ${esc(d)} : ${ok?'ce droit le permet':'ce droit ne le permet pas'}.`:`GRP_${who==='eleve'?'Eleves':'Professeurs'} n’a aucune ligne sur ${esc(d)} : sans ACE, Windows refuse l’accès.`}},
 ()=>({q:'Pour que <b>eleve</b> n’ait « aucun accès » à D:\\Professeurs, que mets-tu pour GRP_Eleves ?',o:['Pas de ligne','Refuser Contrôle total','Refuser Lecture'],a:0,why:'Sans ligne, l’accès est déjà refusé. On évite les Refuser (bonne pratique : peu de refus explicites).'}),
 ()=>({q:'Le lecteur E: est masqué dans l’Explorateur. eleve tape <code>E:\\</code> dans la barre d’adresse. Que se passe-t-il ?',o:['« Accès refusé » grâce aux droits NTFS','Rien : le masquage suffit à protéger E:','Il voit les sauvegardes, car le masquage ne protège pas et les droits non plus'],a:0,why:'Masquer n’est pas protéger : le masquage évite seulement la curiosité. C’est NTFS (héritage supprimé, seuls Administrateurs et Système) qui refuse l’accès.'}),
 ()=>({q:'Sur E:, tu as supprimé l’héritage et retiré Utilisateurs et Utilisateurs authentifiés. Pourquoi professeur n’y a-t-il plus accès ?',o:['Plus aucune ligne ne le concerne : sans ACE, accès refusé','Un Refuser a été ajouté automatiquement','Parce que E: est masqué'],a:0,why:'professeur est membre d’Utilisateurs : en retirant ce groupe, il ne reste que Administrateurs et Système. Aucune ACE pour lui = accès refusé.'}),
 ()=>({q:'Comment vérifier ce que <b>eleve</b> peut vraiment faire sur un dossier, sans se connecter avec son compte ?',o:['Sécurité > Avancé > onglet Accès effectif','Propriétés > Général','Gestion des disques'],a:0,why:'L’onglet Accès effectif calcule le droit final d’un compte (ses droits + ceux de ses groupes).'}),
 ()=>({q:'Un nouveau professeur arrive. Comment lui donner les bons droits sur D: ?',o:['L’ajouter au groupe GRP_Professeurs','Ajouter son compte dans l’onglet Sécurité de chaque dossier','Le mettre dans Administrateurs'],a:0,why:'Les droits sont donnés aux groupes, puis on gère les membres : un seul geste, et rien à oublier dans les dossiers.'}),
 ()=>{const c=R([['copie','D:\\Professeurs','D:\\Eleves','dest',true],['déplace','D:\\Professeurs','D:\\Eleves','keep',false],['déplace','D:\\Eleves','E:\\ (sauvegarde)','dest',false],['copie','D:\\Commun','D:\\Eleves','dest',true]]);
  const why=c[3]==='keep'?`Déplacement dans la même partition (D:) : le fichier garde ses droits d’origine (ceux de ${esc(c[1])}), où GRP_Eleves ${MX[c[1]].E?'a '+MX[c[1]].E:'n’a aucune ligne'}.`
   :`${c[0]==='copie'?'Une copie':'Un déplacement vers une autre partition (E: est une autre partition, même si elle est sur le même disque 1)'} : le fichier prend les droits de ${esc(c[2])}, où GRP_Eleves ${MX[c[2]].E?'a '+MX[c[2]].E:'n’a aucune ligne'}.`;
  return{q:`technicien ${c[0]} <b>Planning.odt</b> de <b>${esc(c[1])}</b> vers <b>${esc(c[2])}</b>. Ensuite, eleve peut-il modifier ce fichier ?`,o:[ON,NO],a:c[4]?0:1,why}},
 ()=>({q:'Le <b>disque 1</b> tombe en panne. Que perds-tu ?',o:['D: (les données) et E: (les sauvegardes)','Seulement D:','Seulement E:'],a:0,why:'Une panne de disque fait perdre toutes ses partitions. Données et sauvegardes sur le même disque : c’est la limite du TP (règle 3-2-1 : 3 copies, 2 supports, 1 hors du site).'}),
 ()=>({q:'Sur le disque 0, Windows a créé des petites partitions sans lettre (EFI, réservée, récupération). Peut-on les supprimer pour gagner de la place ?',o:['Non : elles sont indispensables au démarrage','Oui, elles ne servent à rien','Oui, si on les formate en FAT32'],a:0,why:'Elles servent au démarrage UEFI et à la récupération. C: reste la seule partition visible du disque système.'}),
 ()=>({q:'Le poste démarre en UEFI. Quel schéma de partition a le disque 0 ?',o:['GPT','MBR'],a:0,why:'Un système UEFI démarre sur un disque GPT (la partition EFI le montre).'}),
 ()=>({q:'Pourquoi le compte <b>Administrateur</b> intégré est-il désactivé ?',o:['Son nom est connu de tous, donc attaqué en priorité','Il ne peut pas installer de logiciels','Il n’a pas accès à D:'],a:0,why:'On utilise un compte d’administration au nom personnalisé (technicien) et on désactive Administrateur et Invité.'}),
 ()=>({q:'Verrouillage après 3 essais pendant 120 min. Un élève se trompe 3 fois sur le compte partagé <b>eleve</b>. Conséquence ?',o:['Tous les élèves sont bloqués 2 heures','Seul cet élève est bloqué','Rien, le compteur repart à zéro'],a:0,why:'Le compte est partagé : le bloquer bloque tout le monde (déni de service). D’où la recommandation de comptes individuels.'}),
 ()=>({q:'professeur et eleve sont des comptes de quel type ?',o:['Standard','Administrateur','Invité'],a:0,why:'Moindre privilège : seuls les comptes de maintenance sont administrateurs (technicien).'})];
function gMdm(){const qs=shuf(MDMQ).slice(0,4).map(f=>f());
 if(Math.random()<.6)qs.unshift(MDMQ[0]());
 return{ty:'mdm',t:'Ton TP MDM-GA',ctx:`<p>Poste <b>MDM-GA</b> (Windows 11 Pro, comptes locaux).</p><ul class="dr-acl"><li><b>technicien</b> : Administrateurs</li><li><b>professeur</b> : Utilisateurs + GRP_Professeurs (standard)</li><li><b>eleve</b> : Utilisateurs + GRP_Eleves (standard, compte partagé)</li><li>Disque 0 : C: système · Disque 1 : D: data + E: sauvegarde (masqué)</li></ul>${MXC}`,qs,
  rule:'Droits aux groupes, moindre privilège, aucun accès = pas de ligne. Masquer n’est pas protéger : c’est NTFS qui protège. Copier ou changer de partition = droits de la destination. Panne d’un disque = toutes ses partitions perdues.'}}
const GEN={eff:gEff,share:gShare,move:gMove,build:gBuild,disk:gDisk,mdm:gMdm};
const TY=[['win','En vrai : fenêtres Windows','Créer des comptes, des groupes, donner ou retirer des droits, créer des volumes'],['eff','Droit effectif NTFS','Utilisateur, groupes, refus, hérité'],['share','Partage + NTFS','Réseau ou local'],['move','Copier / déplacer','Que deviennent les droits ?'],['build','Construire les droits','Groupes et moindre privilège'],['disk','Disques','MBR, GPT, FAT32'],['mdm','Ton TP MDM-GA','Les comptes, groupes et disques de ton poste'],['mix','Mélange','Un peu de tout']];
const NOT={
 eff:[['ACL','La liste des accès d’un dossier ou d’un fichier (onglet Sécurité).'],['ACE','Une ligne de l’ACL : un utilisateur, un groupe ou un ordinateur, avec Autoriser ou Refuser.'],['Hérité','Un droit qui vient du dossier parent. Par défaut, sous-dossiers et fichiers héritent du parent.'],['Droit effectif','Ce que l’utilisateur peut vraiment faire, une fois tout additionné (onglet Accès effectif dans Sécurité > Avancé).']],
 share:[['Partage','Rend un dossier accessible par le réseau, avec 3 niveaux : Lecture, Modification, Contrôle total.'],['UNC','Le chemin réseau : \\\\SERVEUR\\PARTAGE.'],['NTFS','Le système de fichiers de Windows, qui porte les droits fins sur chaque dossier et fichier.']],
 move:[['Partition','Une séparation logique dans un disque (C:, D:…). Deux lettres peuvent être sur le même disque.'],['FAT32','Un ancien système de fichiers, sans droits NTFS, limité à 4 Go par fichier.']],
 build:[['Moindre privilège','Ne donner que les droits strictement nécessaires au travail.'],['Groupe','Un ensemble de comptes. On donne les droits au groupe, puis on gère ses membres (ex. GRP_Compta).'],['Tout le monde','Groupe qui contient tous les comptes, administrateurs compris.']],
 mdm:[['Accès effectif','Onglet de Sécurité > Avancé qui calcule le droit final d’un compte.'],['Héritage','Les droits qui descendent du dossier parent. Le supprimer permet de repartir d’une liste propre.'],['Compte standard','Compte sans droits d’administration : il ne peut pas installer ni changer les réglages du poste.']],
 disk:[['MBR','Premier secteur du disque (512 octets) : table des partitions + amorçage. Va avec le BIOS.'],['GPT','Table de partitions du standard UEFI : 128 partitions sous Windows, plus de 2 To.'],['Partition étendue','Partition MBR qui contient des lecteurs logiques (nombre non limité).']]};

let cur=null,ans={},done=false;
function stat(ty){return ST.s[ty]||(ST.s[ty]={ok:0,n:0})}
function next(){const ty=ST.ty||'eff';if(ty==='win'){cur=null;draw();return}const t=ty==='mix'?R(Object.keys(GEN)):ty;cur=GEN[t]();
 /* réponses mélangées pour les QCM en phrases (sinon la bonne serait toujours en 1er) */
 cur.qs.forEach(q=>{if((cur.ty==='disk'||cur.ty==='mdm')&&q.o.length>=2&&q.o[0]!==ON&&!/^Créer une partition primaire/.test(q.o[0])){const good=q.o[q.a];q.o=shuf(q.o);q.a=q.o.indexOf(good)}});
 ans={};done=false;draw()}
function draw(){const E=document.getElementById('drt');if(!E)return;const ty=ST.ty||'eff',tt=cur?cur.ty:ty;
 const tot=Object.values(ST.s).reduce((a,s)=>[a[0]+s.ok,a[1]+s.n],[0,0]);
 const HEAD=ty==='win'?`<div class="card dr-slim"><div class="dr-ty">${TY.map(([k,l,s])=>`<button class="chip${k===ty?' on':''}" data-ty="${k}" title="${esc(s)}">${l}</button>`).join('')}</div></div>`:`<div class="card"><h2>Utilisateurs, groupes, droits et disques</h2><p class="muted">Exercices tirés au hasard à partir de tes cours « Droits NTFS et partage » et « Le partitionnement ». Chaque réponse est corrigée : ✓ juste ou ✗ faux, avec la règle.${tot[1]?` · Exercices réussis : ${tot[0]}/${tot[1]}`:''}</p>
  <div class="dr-ty">${TY.map(([k,l,s])=>{const st=ST.s[k];return`<button class="chip${k===ty?' on':''}" data-ty="${k}" title="${esc(s)}">${l}${st&&st.n?` <small>${+st.ok}/${+st.n}</small>`:''}</button>`}).join('')}</div></div>`;
 if(ty==='win'){E.innerHTML=HEAD+'<div id="drtWin"></div>';if(window.WINSIM)WINSIM.mount(document.getElementById('drtWin'))}else E.innerHTML=HEAD+`
 <details class="card dr-not"><summary>📘 Les mots et les règles</summary><dl>${(NOT[tt]||[]).map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl><p><b>Règle :</b> ${cur?esc(cur.rule):''}</p></details>
 <div class="card dr-ex"><span class="eyebrow">${esc(cur.t)}</span>${cur.ctx}
  <ol class="dr-qs">${cur.qs.map((q,i)=>{const g=ans[i],ok=g===q.a;return`<li class="${done?(ok?'ok':'ko'):''}"><p>${q.q}</p><div class="dr-o">${q.o.map((o,j)=>`<button class="chip${g===j?' on':''}${done&&j===q.a?' good':''}" data-q="${i}" data-o="${j}"${done?' disabled':''}>${esc(o)}</button>`).join('')}</div>
   ${done?`<p class="dr-v ${ok?'ok':'ko'}"><b class="dr-b ${ok?'ok':'ko'}">${ok?'✓ Juste':'✗ Faux'}</b> ${ok?'':`Bonne réponse : <b>${esc(q.o[q.a])}</b>. `}${q.why}</p>`:''}</li>`}).join('')}</ol>
  <div class="actions">${done?`<button class="btn primary" data-nx>Exercice suivant →</button>`:`<button class="btn primary" data-ck${Object.keys(ans).length<cur.qs.length?' disabled':''}>Valider</button><span class="muted">${Object.keys(ans).length}/${cur.qs.length} réponses</span>`}</div>
  ${done?`<p class="dr-sum">${cur.qs.every((q,i)=>ans[i]===q.a)?'✓ Tout est juste.':`${cur.qs.filter((q,i)=>ans[i]===q.a).length}/${cur.qs.length} juste(s). Relis la règle :`} <i>${esc(cur.rule)}</i></p>`:''}</div>`;
 Traits(E);E.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ty){ST.ty=b.dataset.ty;save();next();return}
  if(b.dataset.q!=null&&!done){ans[+b.dataset.q]=+b.dataset.o;draw();return}
  if(b.hasAttribute('data-ck')){done=true;const ok=cur.qs.every((q,i)=>ans[i]===q.a);const s=stat(cur.ty);s.n++;if(ok)s.ok++;save();
   try{if(typeof tally==='function')tally('drt',ok);SERIE('droits',cur.ty,ok)}catch(_){}draw();return}
  if(b.hasAttribute('data-nx')){next();window.scrollTo({top:E.offsetTop-10,behavior:'smooth'})}}}
function css(){if(document.getElementById('drtCss'))return;const s=document.createElement('style');s.id='drtCss';s.textContent=`
#drt .dr-ty{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}#drt .dr-slim{padding:8px 10px}#drt .dr-slim .dr-ty{margin:0}#drt .dr-slim .chip{padding:3px 9px;font-size:.88em}#drt .chip.on{border-color:var(--accent);background:var(--sel);color:var(--selfg);font-weight:600}
#drt .dr-acl{margin:0;padding-left:20px;font:var(--t-3)/1.6 var(--f-mono)}#drt .dr-acl li{margin:3px 0}#drt .dr-no{text-decoration:underline}
#drt .dr-qs{padding-left:20px}#drt .dr-qs>li{margin:12px 0;padding:8px 10px;border-radius:var(--r-l);border:1.5px solid var(--line)}#drt .dr-qs>li.ok{border:2px solid var(--ok);background:var(--okbg)}#drt .dr-qs>li.ko{border:2px dashed var(--ko);background:var(--kobg)}
#drt .dr-o{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#drt .chip.good{border:2px solid var(--ok);background:var(--okbg)}
#drt .dr-b{display:inline-block;padding:1px 8px;border-radius:var(--r-s);font-weight:700;margin-right:4px}#drt .dr-b.ok{color:var(--ok)}#drt .dr-b.ko{color:var(--ko)}
#drt .dr-v{margin:6px 0 0}#drt .dr-sum{margin-top:10px}#drt .dr-mx{border-collapse:collapse;margin:6px 0;font-size:.92em}#drt .dr-mx th,#drt .dr-mx td{border:1px solid var(--line);padding:3px 7px;text-align:left}#drt .dr-not dt{font-weight:700;margin-top:6px}#drt .dr-not dd{margin:0 0 4px 0}`;document.head.appendChild(s)}
window.DROITS_RENDER=()=>{css();if(!cur)next();else draw()};
window.DROITS={gen:GEN,eff,LV,SH};
})();
