/* 🪟 Windows simulé pour s'entraîner « en vrai » (demande de Dimitri du 15/12/2026 : « des fenêtres qui s'ouvrent pour créer des
   utilisateurs, leur donner ou enlever les droits »). Dessiné pour l'appli (aucune image Microsoft) ; textes proches de Windows 11 en français.
   Fenêtres : Gestion de l'ordinateur (Utilisateurs et groupes locaux), Explorateur (Propriétés > Sécurité, Modifier, Avancé : héritage et
   Accès effectif ; Partage avancé), Gestion des disques (initialiser MBR / GPT, nouveau volume simple, supprimer).
   Règles NTFS du cours : cumul, refus prioritaire, explicite avant hérité, aucune ACE = refus ; réseau = le plus restrictif.
   Simplifications : les modifications s'appliquent tout de suite (pas de bouton Appliquer), pas de CRÉATEUR PROPRIÉTAIRE, pas de fichiers.
   Missions (TP MDM-GA) vérifiées en direct. État : localStorage 'tssr2-drt-win' = {m: mission, W: poste, ok:{mission:1}, h:{tâche:niveau}}.
   window.WINSIM = {mount, eff, M (missions), base} */
(function(){
const KEY='tssr2-drt-win';
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}ST.ok=ST.ok||{};ST.h=ST.h||{};
/* ST.h : indices ouverts par tâche dans ce passage. ST.vu[mission] : ce passage a déjà donné sa preuve (ou date d'avant le journal). */
if(!ST.vu){ST.vu={};for(const k in ST.ok)ST.vu[k]=1}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};PROG.partage(KEY,ST,['m','W','ex']);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const low=s=>String(s||'').trim().toLowerCase();

/* ---------- autorisations NTFS ---------- */
const P=['CT','M','LE','AC','L','E'];
const PN={CT:'Contrôle total',M:'Modification',LE:'Lecture et exécution',AC:'Affichage du contenu du dossier',L:'Lecture',E:'Écriture'};
const IMP={CT:['M','LE','AC','L','E'],M:['LE','AC','L','E'],LE:['AC','L'],AC:[],L:[],E:[]};
const tick=(s,p)=>[...new Set([...s,p,...IMP[p]])];
const untick=(s,p)=>s.filter(x=>x!==p&&!IMP[x].includes(p));
const lvl=s=>!s||!s.length?'':s.includes('CT')?'Contrôle total':s.includes('M')?'Modification':s.includes('LE')&&s.includes('E')?'Lecture et exécution, Écriture':s.includes('LE')?'Lecture et exécution':s.includes('L')&&s.includes('E')?'Lecture, Écriture':s.includes('E')?'Écriture':s.includes('L')?'Lecture':'Spéciales';
const SP=['CT','M','L'],SPN={CT:'Contrôle total',M:'Modifier',L:'Lecture'},SIMP={CT:['M','L'],M:['L'],L:[]};
const SPEC=['Système','Utilisateurs authentifiés','Tout le monde'];
const ACT={lire:'L',ecrire:'E',suppr:'M',perm:'CT'},ACTN={lire:'lire',ecrire:'écrire',suppr:'supprimer',perm:'changer les autorisations'};

/* ---------- le poste ---------- */
function base(){return{
 users:{technicien:{fn:'Technicien',dis:0},Administrateur:{fn:'',dis:1,b:1},'Invité':{fn:'',dis:1,b:1}},
 groups:{Administrateurs:{d:'Les membres du groupe Administrateurs disposent d’un accès complet',m:['Administrateur','technicien'],b:1},Utilisateurs:{d:'Les utilisateurs ne peuvent pas effectuer de modifications à l’échelle du système',m:['technicien'],b:1},'Invités':{d:'Accès limité, comme les utilisateurs',m:['Invité'],b:1}},
 disks:[{n:0,size:60,st:'GPT',parts:[{hid:'Partition du système EFI',size:0.1},{l:'C',name:'system',fs:'NTFS',size:59,sys:1},{hid:'Partition de récupération',size:0.9}]},{n:1,size:200,st:null,parts:[]}],
 fs:{'C:\\':{vol:1,sys:1,acl:[],inh:0}}}}
const rootAcl=()=>[{w:'Administrateurs',a:tick([],'CT'),d:[]},{w:'Système',a:tick([],'CT'),d:[]},{w:'Utilisateurs authentifiés',a:tick([],'M'),d:[]},{w:'Utilisateurs',a:tick([],'LE'),d:[]}];
function addUsers(W){for(const u of ['professeur','eleve'])W.users[u]={fn:'',dis:0};W.groups.Utilisateurs.m.push('professeur','eleve');
 W.groups.GRP_Professeurs={d:'',m:['professeur']};W.groups.GRP_Eleves={d:'',m:['eleve']};return W}
function addVol(W,dn,l,name,size,fs){const d=W.disks[dn];d.parts.push({l,name,fs,size});W.fs[l+':\\']={vol:1,fs,acl:fs==='NTFS'?rootAcl():null,inh:0};return W}
function addDisk(W){W.disks[1].st='GPT';addVol(W,1,'D','data',100,'NTFS');addVol(W,1,'E','sauvegarde',100,'NTFS');return W}
const MXE={Commun:{P:'M',E:'L'},Professeurs:{P:'M',E:null},Eleves:{P:'M',E:'M'}};
function addMatrix(W){for(const [f,r] of Object.entries(MXE)){const acl=[{w:'Administrateurs',a:tick([],'CT'),d:[]},{w:'Système',a:tick([],'CT'),d:[]},{w:'GRP_Professeurs',a:tick([],r.P),d:[]}];
  if(r.E)acl.push({w:'GRP_Eleves',a:tick([],r.E==='L'?'LE':r.E),d:[]});W.fs['D:\\'+f]={acl,inh:0}}
 W.fs['E:\\'].acl=[{w:'Administrateurs',a:tick([],'CT'),d:[]},{w:'Système',a:tick([],'CT'),d:[]}];return W}

const par=p=>{if(/^[A-Z]:\\$/.test(p))return null;const i=p.lastIndexOf('\\');const q=p.slice(0,i);return /^[A-Z]:$/.test(q)?q+'\\':q};
const nm=p=>/^[A-Z]:\\$/.test(p)?p:p.slice(p.lastIndexOf('\\')+1);
/* ACL complète d'un objet : lignes explicites (g = 0) puis lignes héritées, génération par génération (g = 1 parent, 2 grand-parent…).
   fl = drapeaux d'héritage (icacls) : absent = (OI)(CI) ; un dossier hérite d'une ligne qui a (CI), un fichier d'une ligne qui a (OI) ;
   '' = « ce dossier seulement » (pas transmis). Les dossiers intermédiaires transmettent toujours (pas de NP dans le simulateur). */
function chainAcl(W,p,g){const f=W.fs[p];if(!f||!f.acl)return[];let r=f.acl.map(a=>({...a,g,from:g?p:null}));
 if(f.inh&&par(p))r=r.concat(chainAcl(W,par(p),g+1));return r}
const flOk=(fl,file)=>fl==null||(file?/\(OI\)/.test(fl):/\(CI\)/.test(fl));
function aclFull(W,p){const f=W.fs[p];if(!f||!f.acl)return[];return chainAcl(W,p,0).filter(a=>a.g===0||flOk(a.fl,f.file)).map(a=>({...a,h:a.g?1:0}))}
function princ(W,u){const r=[u,'Tout le monde','Utilisateurs authentifiés'];let ch=1;while(ch){ch=0;for(const [g,o] of Object.entries(W.groups))if(!r.includes(g)&&o.m.some(x=>r.includes(x))){r.push(g);ch=1}}return r} /* groupes imbriqués (AGDLP) */
/* droit effectif d'un compte : pour chaque autorisation, refus explicite > autorisation explicite > refus hérité > autorisation héritée */
/* ordre de Windows : lignes explicites (refus puis autorisation), puis héritées du parent (refus puis autorisation), puis du grand-parent… */
function decide(W,u,p,perm){const pr=princ(W,u),A=aclFull(W,p).filter(a=>pr.includes(a.w)),G=[...new Set(A.map(a=>a.g))].sort((x,y)=>x-y);
 for(const g of G)for(const k of ['d','a']){const a=A.find(x=>x.g===g&&x[k].includes(perm));if(a)return{ok:k==='a',a}}return{ok:false,a:null}}
function eff(W,u,p){const o={};for(const x of P)o[x]=decide(W,u,p,x).ok;return o}
function effSh(W,u,p){const s=W.fs[p]&&W.fs[p].sh;if(!s)return null;const pr=princ(W,u),A=s.acl.filter(a=>pr.includes(a.w)),o={};
 for(const x of SP){o[x]=!A.some(a=>a.d.includes(x))&&A.some(a=>a.a.includes(x))}return o}
const can=(W,u,p,act)=>{const f=W.fs[p];if(!f)return false;if(!f.acl)return act!=='perm';return decide(W,u,p,ACT[act]).ok};
const canNet=(W,u,p,act)=>{const s=effSh(W,u,p);if(!s)return false;const need={lire:'L',ecrire:'M',suppr:'M',perm:'CT'}[act];return s[need]&&can(W,u,p,act)};
const aceTxt=a=>`${a.k==='d'?'Refuser':'Autoriser'} pour <b>${esc(a.w)}</b> ${a.h?`(hérité de ${esc(a.from)})`:'(explicite)'}`;
function why(W,u,p,act){const r=decide(W,u,p,ACT[act]);if(!r.a)return'aucune ligne ne lui donne ce droit';
 return`la ligne qui décide : ${r.ok?'Autoriser':'Refuser'} ${esc(lvl(r.ok?r.a.a:r.a.d))} pour <b>${esc(r.a.w)}</b> ${r.a.h?`(héritée de ${esc(r.a.from)})`:'(explicite)'}`}

/* ---------- missions ---------- */
const U=(W,n)=>W.users[Object.keys(W.users).find(k=>low(k)===low(n))];
const Un=(W,n)=>Object.keys(W.users).find(k=>low(k)===low(n));
const G=(W,n)=>W.groups[Object.keys(W.groups).find(k=>low(k)===low(n))];
const inG=(W,u,g)=>{const x=G(W,g),k=Un(W,u);return !!(x&&k&&x.m.includes(k))};
const vol=(W,l)=>{for(const d of W.disks)for(const p of d.parts)if(p.l===l)return{...p,disk:d.n};return null};
const fold=(W,p)=>Object.keys(W.fs).find(k=>low(k)===low(p));
const R=(ok,msg)=>({ok,msg});
function chkFolder(W,f){const p=fold(W,'D:\\'+f);if(!p)return R(0,`Le dossier D:\\${f} n’existe pas encore.`);const r=MXE[f];
 const direct=W.fs[p].acl.find(a=>['professeur','eleve'].includes(low(a.w)));if(direct)return R(0,`Tu as donné un droit directement au compte <b>${esc(direct.w)}</b> : donne-le à son groupe.`);
 if(!can(W,'technicien',p,'perm'))return R(0,'Administrateurs doit garder le contrôle total.');
 const exp={professeur:r.P,eleve:r.E};
 for(const u of ['professeur','eleve'])for(const act of ['lire','ecrire','suppr']){const want=exp[u]==='M'||(exp[u]==='L'&&act==='lire');const got=can(W,u,p,act);
  if(want!==got)return R(0,`<b>${u}</b> ${got?'peut':'ne peut pas'} ${ACTN[act]} dans ${esc(p)} alors qu’il ${want?'devrait':'ne devrait pas'} : ${why(W,u,p,act)}.`)}
 return R(1,'')}
const fullW=()=>addMatrix(addDisk(addUsers(base())));
const MISS=[
 {id:'m1',t:'1 · Les comptes et les groupes',ctx:'Le poste MDM-GA vient d’être installé. Seul le compte technicien existe. Crée les comptes des professeurs et des élèves, puis range-les dans des groupes.',
  start:()=>base(),open:['cm'],
  tasks:[
   ['Crée le compte <b>professeur</b> (compte actif)',W=>U(W,'professeur')&&!U(W,'professeur').dis?R(1):R(0,U(W,'professeur')?'Le compte est désactivé : décoche « Le compte est désactivé » dans ses propriétés.':''),'Les comptes se créent dans Gestion de l’ordinateur > Utilisateurs et groupes locaux > Utilisateurs.','Clique « Nouvel utilisateur… », tape professeur dans « Nom d’utilisateur », un mot de passe deux fois, puis Créer.'],
   ['Crée le compte <b>eleve</b> (compte actif)',W=>U(W,'eleve')&&!U(W,'eleve').dis?R(1):R(0,U(W,'eleve')?'Le compte est désactivé.':''),'Même méthode que pour professeur.','Nouvel utilisateur… → eleve → mot de passe → Créer.'],
   ['Crée les groupes <b>GRP_Professeurs</b> et <b>GRP_Eleves</b>',W=>G(W,'GRP_Professeurs')&&G(W,'GRP_Eleves')?R(1):R(0),'Les groupes se créent dans le dossier Groupes, à gauche.','Groupes → « Nouveau groupe… » → nom du groupe → Créer (deux fois).'],
   ['Mets professeur dans GRP_Professeurs et eleve dans GRP_Eleves',W=>{if(!inG(W,'professeur','GRP_Professeurs'))return R(0,'professeur n’est pas encore membre de GRP_Professeurs.');if(!inG(W,'eleve','GRP_Eleves'))return R(0,'eleve n’est pas encore membre de GRP_Eleves.');if(inG(W,'eleve','GRP_Professeurs')||inG(W,'professeur','GRP_Eleves'))return R(0,'Un compte est dans le groupe de l’autre : retire-le (moindre privilège).');return R(1)},'Un groupe a une liste de membres. On peut l’ouvrir (double-clic) ou passer par l’onglet « Membre de » du compte.','Double-clic sur GRP_Professeurs → Ajouter… → tape professeur → Vérifier les noms → OK. Pareil pour eleve et GRP_Eleves.'],
   ['Aucun des deux n’est administrateur',W=>inG(W,'professeur','Administrateurs')||inG(W,'eleve','Administrateurs')?R(0,'Retire-le du groupe Administrateurs : ce sont des comptes standard.'):(U(W,'professeur')&&U(W,'eleve')?R(1):R(0)),'Un compte standard est seulement dans Utilisateurs.','Ouvre le groupe Administrateurs : il ne doit contenir que Administrateur et technicien.']],
  fin:'Les droits se donneront aux groupes : pour un nouveau professeur, il suffira de l’ajouter à GRP_Professeurs.'},
 {id:'m2',t:'2 · Le disque de données',ctx:'Un 2e disque de 200 Go a été ajouté au poste. Prépare-le comme dans le TP : une partition « data » (D:) pour les données et une partition « sauvegarde » (E:).',
  start:()=>addUsers(base()),open:['dk'],
  tasks:[
   ['Initialise le disque 1 en <b>GPT</b>',W=>W.disks[1].st==='GPT'?R(1):R(0,W.disks[1].st==='MBR'?'Il est en MBR. Le poste démarre en UEFI : on choisit GPT (supprime les volumes, puis clic sur le disque → Convertir en disque GPT).':''),'Un disque neuf doit d’abord être initialisé : on choisit le schéma de partition.','Gestion des disques → clic sur « Disque 1 » → Initialiser le disque → GPT → OK.'],
   ['Crée <b>D:</b> nommé « data », NTFS, 100 Go',W=>{const v=vol(W,'D');if(!v)return R(0);if(v.disk!==1)return R(0,'D: doit être sur le disque 1.');if(v.fs!=='NTFS')return R(0,`D: est en ${v.fs} : il faut NTFS pour les droits.`);if(low(v.name)!=='data')return R(0,'Le nom de volume doit être « data ».');if(Math.abs(v.size-100)>1)return R(0,`D: fait ${v.size} Go au lieu de 100.`);return R(1)},'L’espace « Non alloué » du disque sert à créer des volumes.','Clic sur « Non alloué » → Nouveau volume simple… → 100 Go, lettre D, NTFS, nom data → Terminer.'],
   ['Crée <b>E:</b> nommé « sauvegarde », NTFS, 100 Go',W=>{const v=vol(W,'E');if(!v)return R(0);if(v.disk!==1)return R(0,'E: doit être sur le disque 1.');if(v.fs!=='NTFS')return R(0,`E: est en ${v.fs}.`);if(low(v.name)!=='sauvegarde')return R(0,'Le nom de volume doit être « sauvegarde ».');if(Math.abs(v.size-100)>1)return R(0,`E: fait ${v.size} Go au lieu de 100.`);return R(1)},'Même méthode avec le reste de l’espace.','Non alloué → Nouveau volume simple… → 100 Go, lettre E, NTFS, sauvegarde.']],
  fin:'Attention : D: et E: sont sur le même disque. Si le disque 1 tombe en panne, tu perds les données ET les sauvegardes (règle 3-2-1).'},
 {id:'m3',t:'3 · Les droits NTFS (matrice du TP)',ctx:'Sur D:, crée les dossiers Commun, Professeurs et Eleves, puis règle les droits : Commun (profs Modification, élèves Lecture), Professeurs (profs Modification, élèves aucun accès), Eleves (profs et élèves Modification). Administrateurs garde le contrôle total.',
  start:()=>addDisk(addUsers(base())),open:['ex'],
  tasks:[
   ['D:\\Commun : profs Modification, élèves Lecture',W=>chkFolder(W,'Commun'),'Un nouveau dossier hérite des droits de D:\\ : Utilisateurs authentifiés y a Modification, donc les élèves pourraient écrire partout.','Propriétés de Commun → Sécurité → Avancé → Désactiver l’héritage → Convertir. Puis Modifier… : supprime Utilisateurs et Utilisateurs authentifiés, ajoute GRP_Professeurs (coche Modification) et GRP_Eleves (Lecture et exécution).'],
   ['D:\\Professeurs : profs Modification, élèves aucun accès',W=>chkFolder(W,'Professeurs'),'« Aucun accès » = aucune ligne pour les élèves (pas de Refuser).','Comme Commun, mais sans ajouter GRP_Eleves.'],
   ['D:\\Eleves : profs et élèves Modification',W=>chkFolder(W,'Eleves'),'Les deux groupes ont besoin de créer et de supprimer.','Comme Commun, avec Modification pour GRP_Professeurs et pour GRP_Eleves.']],
  fin:'Vérifie avec Avancé > Accès effectif : c’est ce que le jury demande pour prouver que les droits sont bons.'},
 {id:'m4',t:'4 · Protéger E: (sauvegardes)',ctx:'Seuls les administrateurs et le Système doivent accéder aux sauvegardes. professeur et eleve ne doivent même pas pouvoir lire E:\\.',
  start:()=>{const W=addMatrix(addDisk(addUsers(base())));W.fs['E:\\'].acl=rootAcl();return W},open:['ex'],
  tasks:[
   ['professeur et eleve n’ont aucun accès à E:\\',W=>{for(const u of ['professeur','eleve'])if(can(W,u,'E:\\','lire'))return R(0,`<b>${u}</b> peut encore lire E:\\ : ${why(W,u,'E:\\','lire')}.`);return R(1)},'Sur la racine d’un volume, les droits sont explicites (pas d’héritage). Quels groupes contiennent professeur et eleve ?','E: → Propriétés → Sécurité → Modifier… → supprime Utilisateurs et Utilisateurs authentifiés.'],
   ['Administrateurs et Système gardent le contrôle total',W=>{const a=(W.fs['E:\\'].acl||[]);return a.some(x=>x.w==='Administrateurs'&&x.a.includes('CT')&&!x.d.length)&&a.some(x=>x.w==='Système'&&x.a.includes('CT')&&!x.d.length)?R(1):R(0,'Il manque Administrateurs ou Système en Contrôle total (Système fait les sauvegardes).')},'Ne supprime pas les lignes des administrateurs.','Les lignes Administrateurs et Système doivent rester en Contrôle total.'],
   ['Sans aucun Refuser',W=>(W.fs['E:\\'].acl||[]).some(x=>x.d.length)?R(0,'Retire les Refuser : sans ligne, l’accès est déjà refusé. Un Refuser sur Utilisateurs bloquerait aussi technicien (il est dans Utilisateurs).'):R(1),'Aucune ligne = accès refusé.','Décoche toutes les cases de la colonne Refuser.']],
  fin:'Masquer E: dans l’Explorateur ne protège rien : ce sont ces droits NTFS qui protègent.'},
 {id:'m5',t:'5 · Dépannage : « les élèves ne peuvent pas enregistrer »',ctx:'Ticket : « Depuis ce matin, les élèves ne peuvent plus enregistrer leurs fichiers dans D:\\Eleves. » Trouve la cause avec Accès effectif et répare, sans donner plus de droits que la matrice.',
  start:()=>{const W=addMatrix(addDisk(addUsers(base())));const f=Math.floor(Math.random()*3);ST.fault=f;
   if(f===0)W.fs['D:\\Eleves'].acl.push({w:'Utilisateurs',a:[],d:['E']});
   else if(f===1)W.groups.GRP_Eleves.m=[];
   else W.fs['D:\\Eleves'].acl.find(a=>a.w==='GRP_Eleves').a=tick([],'LE');return W},open:['ex'],
  tasks:[['eleve peut lire, écrire et supprimer dans D:\\Eleves',W=>{for(const act of ['lire','ecrire','suppr'])if(!can(W,'eleve','D:\\Eleves',act))return R(0,`eleve ne peut toujours pas ${ACTN[act]} : ${why(W,'eleve','D:\\Eleves',act)}.`);return R(1)},'Commence par Avancé > Accès effectif pour eleve : quelle case manque ? Puis regarde les lignes de l’ACL et les groupes du compte.','Cause possible : un Refuser Écriture sur Utilisateurs, eleve sorti de GRP_Eleves, ou GRP_Eleves en lecture seule.'],
   ['La matrice reste respectée partout',W=>{for(const f of Object.keys(MXE)){const r=chkFolder(W,f);if(!r.ok)return r}return R(1)},'Ne répare pas en donnant Contrôle total ou des droits à Tout le monde.','Les 3 dossiers doivent rester comme dans la matrice.']],
  fin:'Méthode : symptôme → Accès effectif → ligne qui décide → correction → nouveau test. Note-le dans ta fiche d’intervention.'},
 {id:'m6',t:'6 · Partager Commun sur le réseau',ctx:'Partage D:\\Commun sous le nom « Commun ». Sur le partage : Tout le monde retiré, GRP_Professeurs et GRP_Eleves en Modifier. Par le réseau, c’est le plus restrictif entre partage et NTFS qui s’applique.',
  start:()=>addMatrix(addDisk(addUsers(base()))),open:['ex'],
  tasks:[
   ['D:\\Commun est partagé sous le nom « Commun »',W=>{const s=W.fs['D:\\Commun'].sh;return s&&s.name==='Commun'?R(1):R(0,s?'Le nom du partage doit être « Commun ».':'')},'Le partage se règle dans Propriétés > onglet Partage.','Propriétés de Commun → Partage → Partage avancé… → coche « Partager ce dossier », nom Commun.'],
   ['Partage : Tout le monde retiré, les deux groupes en Modifier',W=>{const s=W.fs['D:\\Commun'].sh;if(!s)return R(0);if(s.acl.some(a=>a.w==='Tout le monde'))return R(0,'Tout le monde est encore dans les autorisations du partage.');for(const g of ['GRP_Professeurs','GRP_Eleves']){const a=s.acl.find(x=>x.w===g);if(!a||!a.a.includes('M')||a.d.length)return R(0,`${g} doit avoir Modifier (Autoriser) sur le partage.`)}return R(1)},'Partage avancé… → Autorisations.','Supprime Tout le monde, Ajouter… GRP_Professeurs et GRP_Eleves, coche Modifier.'],
   ['Résultat réseau : professeur écrit, eleve lit seulement',W=>{if(!W.fs['D:\\Commun'].sh)return R(0);if(!canNet(W,'professeur','D:\\Commun','ecrire'))return R(0,'professeur ne peut pas écrire par le réseau.');if(!canNet(W,'eleve','D:\\Commun','lire'))return R(0,'eleve ne peut pas lire par le réseau.');if(canNet(W,'eleve','D:\\Commun','ecrire'))return R(0,'eleve peut écrire par le réseau : vérifie ses droits NTFS (Lecture).');return R(1)},'Partage Modifier + NTFS Lecture = Lecture pour les élèves.','Rien à faire de plus si les droits NTFS de la mission 3 sont en place.']],
  fin:'Les élèves ont Modifier sur le partage mais Lecture en NTFS : par le réseau, ils n’ont que Lecture (le plus restrictif).'},
 {id:'m7',t:'7 · Copier ou déplacer : que deviennent les droits ?',ctx:'Fais les manipulations dans l’Explorateur (Copier / Couper puis Coller) et observe les droits avec Avancé > Accès effectif. Règle du cours : déplacer dans la même partition = droits gardés ; copier, ou changer de partition = droits du dossier de destination.',
  start:()=>{const W=fullW();W.fs['D:\\Professeurs\\Sujet_controle.txt']={file:1,acl:[],inh:1};W.fs['D:\\Eleves\\Expose.txt']={file:1,acl:[],inh:1};return W},open:['ex'],
  tasks:[
   ['<b>Copie</b> D:\\Professeurs\\Sujet_controle.txt dans D:\\Eleves',W=>{const c=fold(W,'D:\\Eleves\\Sujet_controle.txt');if(!c)return R(0);if(!fold(W,'D:\\Professeurs\\Sujet_controle.txt'))return R(0,'L’original a disparu : il fallait Copier, pas Couper.');return can(W,'eleve',c,'ecrire')?R(1):R(0,'La copie devrait hériter de D:\\Eleves (élèves en Modification).')},'Copier = un nouveau fichier est créé dans la destination.','Sélectionne Sujet_controle.txt → 📋 Copier → ouvre D:\\Eleves → 📌 Coller. Puis Accès effectif de eleve sur la copie : il peut la modifier (droits de D:\\Eleves).'],
   ['<b>Déplace</b> D:\\Eleves\\Expose.txt dans D:\\Commun (même partition)',W=>{const c=fold(W,'D:\\Commun\\Expose.txt');if(!c)return R(0);if(fold(W,'D:\\Eleves\\Expose.txt'))return R(0,'Il est encore dans D:\\Eleves : il fallait Couper.');return can(W,'eleve',c,'ecrire')||W.ok7?(W.ok7=1,R(1)):R(0,'Après un déplacement dans la même partition, eleve devait garder Modification.')},'Déplacer dans la même partition : le fichier garde ses droits d’origine.','Sélectionne Expose.txt → ✂ Couper → ouvre D:\\Commun → 📌 Coller. Accès effectif de eleve : il peut encore le modifier, alors que Commun ne donne que Lecture aux élèves !'],
   ['Copie D:\\Commun\\Expose.txt sur <b>E:\\</b> (autre partition)',W=>{const c=fold(W,'E:\\Expose.txt');if(!c)return R(0);return can(W,'eleve',c,'lire')?R(0,'eleve ne devrait rien pouvoir faire sur E:.'):R(1)},'Autre partition : le fichier prend les droits de la destination.','Copier → ouvre E:\\ → Coller. Sur E:, seuls Administrateurs et Système ont accès.'],
   ['Remets D:\\Commun\\Expose.txt aux droits de Commun (eleve : lecture seule)',W=>{const c=fold(W,'D:\\Commun\\Expose.txt');if(!c)return R(0);if(can(W,'eleve',c,'ecrire'))return R(0,`eleve peut encore le modifier : ${why(W,'eleve',c,'ecrire')}.`);if(!can(W,'eleve',c,'lire'))return R(0,'eleve doit pouvoir le lire.');if(!can(W,'professeur',c,'ecrire'))return R(0,'professeur doit pouvoir le modifier.');return R(1)},'Le fichier déplacé a gardé ses anciens droits. Il faut qu’il hérite de nouveau de Commun.','Propriétés du fichier → Sécurité → Avancé → Activer l’héritage, puis Modifier… et supprime ses lignes explicites. Ou, sur Commun : Avancé → « Remplacer toutes les entrées d’autorisation des objets enfants… ».']],
  fin:'Copier ou changer de partition = droits de la destination. Déplacer dans la même partition = droits gardés : c’est un piège classique.'},
 {id:'m8',t:'8 · Un droit sur un fichier',ctx:'Dans D:\\Eleves, le fichier Consignes.txt doit être en lecture seule pour les élèves (les profs le modifient). Le reste de D:\\Eleves ne change pas.',
  start:()=>{const W=fullW();W.fs['D:\\Eleves\\Consignes.txt']={file:1,acl:[],inh:1};W.fs['D:\\Eleves\\Travail.txt']={file:1,acl:[],inh:1};return W},open:['ex'],
  tasks:[
   ['eleve peut lire Consignes.txt mais pas le modifier',W=>{const c='D:\\Eleves\\Consignes.txt';if(!W.fs[c])return R(0,'Consignes.txt a été supprimé.');if(!can(W,'eleve',c,'lire'))return R(0,'eleve doit pouvoir le lire.');if(can(W,'eleve',c,'ecrire'))return R(0,`eleve peut encore le modifier : ${why(W,'eleve',c,'ecrire')}.`);return R(1)},'Un droit explicite sur le fichier l’emporte sur le droit hérité du dossier.','Propriétés de Consignes.txt → Sécurité → Modifier… → GRP_Eleves → coche Refuser Écriture (explicite, sur ce seul fichier). Autre solution : Avancé → Désactiver l’héritage → Convertir, puis GRP_Eleves en Lecture et exécution.'],
   ['professeur peut toujours le modifier',W=>can(W,'professeur','D:\\Eleves\\Consignes.txt','ecrire')?R(1):R(0,`professeur ne peut plus le modifier : ${why(W,'professeur','D:\\Eleves\\Consignes.txt','ecrire')}.`),'Ne touche pas à GRP_Professeurs.','Si tu as mis Refuser sur un groupe dont professeur fait partie (Utilisateurs…), il est bloqué aussi.'],
   ['Le dossier D:\\Eleves et Travail.txt ne changent pas',W=>{const r=chkFolder(W,'Eleves');if(!r.ok)return r;return can(W,'eleve','D:\\Eleves\\Travail.txt','ecrire')?R(1):R(0,'eleve doit pouvoir modifier Travail.txt.')},'Agis seulement sur le fichier, pas sur le dossier.','Les droits du dossier restent Modification pour les deux groupes.']],
  fin:'Le droit explicite sur le fichier l’emporte sur celui hérité du dossier. Ici, un Refuser ciblé sur un seul fichier est acceptable.'},
 {id:'m9',t:'9 · Sous-dossier et propriétaire',ctx:'Un stagiaire a « bricolé » D:\\Commun\\Archives : héritage coupé, GRP_Eleves en Contrôle total, et eleve est devenu propriétaire. Remets Archives comme Commun.',
  start:()=>{const W=fullW();W.fs['D:\\Commun\\Archives']={acl:[{w:'Administrateurs',a:tick([],'CT'),d:[]},{w:'GRP_Eleves',a:tick([],'CT'),d:[]}],inh:0,own:'eleve'};W.fs['D:\\Commun\\Archives\\2025.txt']={file:1,acl:[],inh:1};return W},open:['ex'],
  tasks:[
   ['Archives hérite de nouveau de Commun : eleve en lecture seule',W=>{const c='D:\\Commun\\Archives';if(!W.fs[c])return R(0,'Archives a été supprimé.');if(can(W,'eleve',c,'ecrire'))return R(0,`eleve peut encore écrire : ${why(W,'eleve',c,'ecrire')}.`);if(!can(W,'eleve',c,'lire'))return R(0,'eleve doit pouvoir lire.');if(!W.fs[c].inh)return R(0,'L’héritage est encore désactivé sur Archives.');return can(W,'professeur',c,'ecrire')?R(1):R(0,'professeur doit pouvoir écrire.')},'Deux choses : réactiver l’héritage et retirer les droits explicites.','Archives → Propriétés → Sécurité → Avancé → Activer l’héritage ; puis Modifier… → supprime GRP_Eleves. Ou sur Commun → Avancé → « Remplacer toutes les entrées… des objets enfants ».'],
   ['Le propriétaire d’Archives est Administrateurs',W=>{const o=W.fs['D:\\Commun\\Archives'];return o&&(o.own||'Administrateurs')==='Administrateurs'?R(1):R(0,o?`Le propriétaire est ${esc(o.own)} : il pourrait toujours changer les autorisations.`:'')},'Le propriétaire d’un objet peut toujours modifier ses autorisations.','Archives → Propriétés → Sécurité → Avancé → Propriétaire : Modifier → Administrateurs → OK.']],
  fin:'Héritage réactivé, droits explicites retirés, propriétaire remis : Archives suit de nouveau Commun.'},
 {id:'sb',t:'Bac à sable',ctx:'Poste avec professeur, eleve, leurs groupes, D: et E:. Fais ce que tu veux, rien n’est vérifié. Utilise Accès effectif pour voir le résultat.',start:()=>addDisk(addUsers(base())),open:['cm','ex'],tasks:[],fin:''}];

/* ---------- interface ---------- */
const EXT_ACTS=[];let CB=null,W=null,M=null,wins=[],zc=10,root=null,flash='';
/* mission enregistrée mais retirée depuis : on repart de la première, sans garder son bureau */
const mis=()=>{const m=MISS.find(x=>x.id===ST.m);if(m)return m;ST.m=MISS[0].id;ST.W=null;ST.ex=null;return MISS[0]};
function load(){M=mis();if(!ST.W){ST.vu[M.id]=0;M.tasks.forEach((t,i)=>delete ST.h[M.id+i])}W=ST.W||M.start();ST.W=W}
let bq=null;/* ce qui bloque : {m: mission, i: tâche, h: message} */
function preuve(){if(ST.vu[M.id])return;ST.vu[M.id]=1;const h=Math.min(2,Math.max(0,...M.tasks.map((t,i)=>ST.h[M.id+i]||0)));ST.pt=ST.pt||{};ST.pt[M.id]=PREUVE('fenetres',M.id,h);bq={m:M.id,i:-1,h:BLOQUE.fin('fenetres',M.id)}}
function reset(){M=mis();ST.vu[M.id]=0;M.tasks.forEach((t,i)=>delete ST.h[M.id+i]);ST.W=W=M.start();wins=[];for(const k of M.open)openW(k);save()}
function openW(k,data={}){const ex=wins.find(w=>w.k===k&&JSON.stringify(w.d)===JSON.stringify(data));if(ex){ex.z=++zc;return ex}
 const n=wins.length,w={id:'w'+Date.now()+Math.random().toString(36).slice(2,6),k,d:data,x:20+n*26,y:16+n*22,z:++zc};wins.push(w);return w}
const close=id=>{wins=wins.filter(w=>w.id!==id)};
function msg(t,x){openW('msg',{t,x})}
function changed(){save();render()}

const chk=(on,dis,act,extra='')=>`<input type="checkbox"${on?' checked':''}${dis?' disabled':''}${act?` data-act="${act}"`:''}${extra}>`;
const btn=(l,act,extra='')=>`<button class="wd-b" data-act="${act}"${extra}>${l}</button>`;
function merged(p){const m={};for(const a of aclFull(W,p)){const o=m[a.w]||(m[a.w]={ea:[],ed:[],ia:[],id:[],h:0,ex:0});if(a.h){o.ia.push(...a.a);o.id.push(...a.d);o.h=1}else{o.ea.push(...a.a);o.ed.push(...a.d);o.ex=1}}return m}
const icon=w=>W.users[w]?'👤':SPEC.includes(w)?'👥':'👥';

const VIEWS={
 cm(w){const node=w.d.n||'u',sel=w.d.s;const rows=node==='u'?Object.entries(W.users).map(([k,o])=>`<tr class="${sel===k?'sel':''}" data-act="sel" data-v="${esc(k)}"><td>${o.dis?'⛔':'👤'} ${esc(k)}</td><td>${esc(o.fn)}</td><td>${o.b?(k==='Administrateur'?'Compte d’utilisateur d’administration':'Compte d’utilisateur invité'):''}</td></tr>`).join('')
  :Object.entries(W.groups).map(([k,o])=>`<tr class="${sel===k?'sel':''}" data-act="sel" data-v="${esc(k)}"><td>👥 ${esc(k)}</td><td>${esc(o.d)}</td><td></td></tr>`).join('');
  return{t:'Gestion de l’ordinateur',w:600,b:`<div class="wd-path">Gestion de l’ordinateur (local) › Outils système › Utilisateurs et groupes locaux › <b>${node==='u'?'Utilisateurs':'Groupes'}</b></div>
  <div class="wd-split"><div class="wd-tree"><div>🖥 Utilisateurs et groupes locaux</div><div class="wd-ti${node==='u'?' on':''}" data-act="node" data-v="u">📁 Utilisateurs</div><div class="wd-ti${node==='g'?' on':''}" data-act="node" data-v="g">📁 Groupes</div></div>
  <div class="wd-main"><table class="wd-tab"><tr><th>Nom</th><th>${node==='u'?'Nom complet':'Description'}</th><th>${node==='u'?'Description':''}</th></tr>${rows}</table>
  <div class="wd-acts">${node==='u'?btn('Nouvel utilisateur…','newu'):btn('Nouveau groupe…','newg')} ${sel?btn('Propriétés','prop')+' '+btn('Supprimer','del'):''}</div><p class="wd-tip">Double-clic sur une ligne = Propriétés.</p></div></div>`}},
 newu(){return{t:'Nouvel utilisateur',w:380,dlg:1,b:`<label>Nom d’utilisateur :<input data-f="n"></label><label>Nom complet :<input data-f="fn"></label><label>Description :<input data-f="ds"></label><label>Mot de passe :<input type="password" data-f="p1"></label><label>Confirmer le mot de passe :<input type="password" data-f="p2"></label>
  <label class="wd-c">${chk(1,0,'','data-f="chg"')} L’utilisateur doit changer le mot de passe à la prochaine ouverture de session</label><label class="wd-c">${chk(0,0,'','data-f="dis"')} Le compte est désactivé</label><div class="wd-acts r">${btn('Créer','mku')} ${btn('Fermer','x')}</div>`}},
 newg(w){const m=w.d.m||[];return{t:'Nouveau groupe',w:380,dlg:1,b:`<label>Nom du groupe :<input data-f="n" value="${esc(w.d.n||'')}"></label><label>Description :<input data-f="ds" value="${esc(w.d.ds||'')}"></label><div>Membres :</div><div class="wd-list">${m.map(x=>`<div class="${w.d.s===x?'sel':''}" data-act="sel" data-v="${esc(x)}">👤 ${esc(x)}</div>`).join('')}</div>
  <div class="wd-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmm')}</div><div class="wd-acts r">${btn('Créer','mkg')} ${btn('Fermer','x')}</div>`}},
 uprop(w){const u=w.d.u,o=W.users[u];if(!o)return null;const tab=w.d.tab||'gen';const gs=Object.keys(W.groups).filter(g=>W.groups[g].m.includes(u));
  return{t:`Propriétés de : ${u}`,w:400,dlg:1,b:`<div class="wd-tabs"><span class="${tab==='gen'?'on':''}" data-act="tab" data-v="gen">Général</span><span class="${tab==='mem'?'on':''}" data-act="tab" data-v="mem">Membre de</span></div>
  ${tab==='gen'?`<p><b>👤 ${esc(u)}</b></p><label>Nom complet :<input data-f="fn" value="${esc(o.fn)}" data-act="fn"></label><label class="wd-c">${chk(o.dis,0,'dis')} Le compte est désactivé</label>`
   :`<div>Membre de :</div><div class="wd-list">${gs.map(g=>`<div class="${w.d.s===g?'sel':''}" data-act="sel" data-v="${esc(g)}">👥 ${esc(g)}</div>`).join('')}</div><div class="wd-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmg')}</div>`}
  <div class="wd-acts r">${btn('OK','x')}</div>`}},
 gprop(w){const g=w.d.g,o=W.groups[g];if(!o)return null;return{t:`Propriétés de : ${g}`,w:400,dlg:1,b:`<p><b>👥 ${esc(g)}</b></p><label>Description :<input value="${esc(o.d)}" data-act="gd"></label><div>Membres :</div>
  <div class="wd-list">${o.m.map(x=>`<div class="${w.d.s===x?'sel':''}" data-act="sel" data-v="${esc(x)}">👤 ${esc(x)}</div>`).join('')}</div><div class="wd-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmm')}</div><div class="wd-acts r">${btn('OK','x')}</div>`}},
 pick(w){return{t:w.d.g?'Sélectionnez des groupes':'Sélectionnez des utilisateurs ou des groupes',w:420,dlg:1,b:`<div>Sélectionnez le type de cet objet :</div><div class="wd-ro">${w.d.g?'Groupes':w.d.u?'Utilisateurs':'Utilisateurs, Groupes ou Principaux de sécurité intégrés'}</div><div>À partir de cet emplacement :</div><div class="wd-ro">MDM-GA</div>
  <label>Entrez les noms des objets à sélectionner :<input data-f="n" value="${esc(w.d.v||'')}"${w.d.okn?' class="ok"':''}></label><div class="wd-acts r">${btn('Vérifier les noms','chkn')} ${btn('OK','pickok')} ${btn('Annuler','x')}</div>`}},
 ex(w){const p=w.d.p||'';const sel=w.d.s;let items;
  if(!p)items=W.disks.flatMap(d=>d.parts.filter(x=>x.l)).map(v=>({k:v.l+':\\',l:`💽 ${v.name||'Disque local'} (${v.l}:)`,s:`${v.size} Go · ${v.fs}`}));
  else items=Object.keys(W.fs).filter(k=>par(k)===p).sort().map(k=>({k,l:(W.fs[k].file?'📄 ':'📁 ')+nm(k),s:W.fs[k].file?'Document texte':'Dossier de fichiers'}));
  return{t:p?nm(p)==p?p:nm(p):'Ce PC',w:520,b:`<div class="wd-path">${p?btn('↑','up')+' ':''}${esc(p?'Ce PC › '+p:'Ce PC')}</div>
  <div class="wd-acts">${p&&!(W.fs[p]&&W.fs[p].sys)?btn('📁 Nouveau dossier','newf')+' '+btn('📄 Nouveau fichier texte','newfile'):''} ${sel&&W.fs[sel]&&!W.fs[sel].file&&!W.fs[sel].sys?btn('📂 Ouvrir','open')+' ':''}${sel?btn('Propriétés','fprop'):''} ${sel&&p?btn('📋 Copier','copy')+' '+btn('✂ Couper','cut')+' '+btn('🗑 Supprimer','delf'):''} ${CB&&p&&!(W.fs[p]&&W.fs[p].sys)?btn(`📌 Coller (${esc(nm(CB.p))})`,'paste'):''} ${p?btn('Propriétés de ce dossier','fpropcur'):''}</div>
  <div class="wd-grid">${items.map(i=>`<div class="wd-it${sel===i.k?' sel':''}" data-act="sel" data-v="${esc(i.k)}"><div>${esc(i.l)}</div><small>${esc(i.s)}</small></div>`).join('')||'<p class="wd-tip">Ce dossier est vide.</p>'}</div><p class="wd-tip">Clic = sélectionner · double-clic (ou 📂 Ouvrir) = ouvrir.</p>`}},
 newf(w){return{t:w.d.f?'Nouveau document texte':'Nouveau dossier',w:320,dlg:1,b:`<label>Nom ${w.d.f?'du fichier':'du dossier'} :<input data-f="n" value="${w.d.f?'Nouveau document texte.txt':'Nouveau dossier'}"></label><div class="wd-acts r">${btn('OK','mkf')} ${btn('Annuler','x')}</div>`}},
 fprop(w){const p=w.d.p,f=W.fs[p];if(!f)return null;const tab=w.d.tab||'sec';const m=merged(p),sel=w.d.s&&m[w.d.s]?w.d.s:Object.keys(m)[0];
  const sec=!f.acl?`<p>Ce volume est en <b>${esc(f.fs)}</b> : il n’y a pas d’onglet Sécurité (pas de droits NTFS).</p>`:f.sys?`<p>Disque système : non modifiable dans cet exercice.</p>`
   :`<div>Nom de l’objet : ${esc(p)}</div><div>Noms de groupes ou d’utilisateurs :</div><div class="wd-list">${Object.keys(m).map(x=>`<div class="${sel===x?'sel':''}" data-act="sel" data-v="${esc(x)}">${icon(x)} ${esc(x)}</div>`).join('')}</div>
   <div class="wd-acts">Pour modifier les autorisations, cliquez sur Modifier. ${btn('Modifier…','fedit')}</div>${sel?permTab(m[sel],sel,true):''}
   <div class="wd-acts">Pour les autorisations spéciales et les paramètres avancés, cliquez sur Avancé. ${btn('Avancé','adv')}</div>`;
  const sh=f.sh;const part=`<p><b>Partage de fichiers et de dossiers en réseau</b></p><p>📁 ${esc(nm(p))} — ${sh?`Partagé · Chemin réseau : \\\\MDM-GA\\${esc(sh.name)}`:'Non partagé'}</p><div class="wd-acts">${btn('Partage avancé…','share')}</div>`;
  return{t:`Propriétés de : ${nm(p)}`,w:420,dlg:1,b:`<div class="wd-tabs"><span>Général</span><span class="${tab==='part'?'on':''}" data-act="tab" data-v="part">Partage</span><span class="${tab==='sec'?'on':''}" data-act="tab" data-v="sec">Sécurité</span></div>${tab==='sec'?sec:part}<div class="wd-acts r">${btn('OK','x')}</div>`}},
 fedit(w){const p=w.d.p,m=merged(p),sel=w.d.s&&m[w.d.s]?w.d.s:Object.keys(m)[0];
  return{t:`Autorisations pour ${nm(p)}`,w:420,dlg:1,b:`<div>Nom de l’objet : ${esc(p)}</div><div>Noms de groupes ou d’utilisateurs :</div><div class="wd-list">${Object.keys(m).map(x=>`<div class="${sel===x?'sel':''}" data-act="sel" data-v="${esc(x)}">${icon(x)} ${esc(x)}</div>`).join('')}</div>
  <div class="wd-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmace')}</div>${sel?permTab(m[sel],sel,false):''}<div class="wd-acts r">${btn('OK','x')}</div>`}},
 adv(w){const p=w.d.p,f=W.fs[p],tab=w.d.tab||'perm';const A=aclFull(W,p);const rows=[];for(const a of A){if(a.d.length)rows.push(['Refuser',a,a.d]);if(a.a.length)rows.push(['Autoriser',a,a.a])}
  let body;if(tab==='perm')body=`<div class="wd-acts">Propriétaire : <b>${esc(f.own||'Administrateurs')}</b> ${btn('Modifier','own')}</div><p class="wd-tip">Le propriétaire peut toujours changer les autorisations. « Contrôle total » permet de prendre possession.</p><table class="wd-tab"><tr><th>Type</th><th>Principal</th><th>Accès</th><th>Hérité de</th><th>S’applique à</th></tr>${rows.map(([t,a,s])=>`<tr><td>${t}</td><td>${icon(a.w)} ${esc(a.w)}</td><td>${esc(lvl(s))}</td><td>${a.h?esc(a.from):'Aucun'}</td><td>${f.file?'Ce fichier seulement':a.fl==null?'Ce dossier, les sous-dossiers et les fichiers':a.fl==='(CI)'?'Ce dossier et les sous-dossiers':a.fl==='(OI)'?'Ce dossier et les fichiers':'Ce dossier seulement'}</td></tr>`).join('')}</table>
   <div class="wd-acts">${par(p)?(f.inh?btn('Désactiver l’héritage','noinh'):btn('Activer l’héritage','inh')):'<span class="wd-tip">Racine d’un volume : pas de dossier parent, donc pas d’héritage.</span>'}</div>${f.file?'':`<div class="wd-acts">${btn('☐ Remplacer toutes les entrées d’autorisation des objets enfants par des entrées d’autorisation pouvant être héritées de cet objet','repl')}</div>`}`;
  else{const u=w.d.u;const e=u?eff(W,u,p):null;body=`<p>L’accès effectif indique ce qu’un compte peut réellement faire, en additionnant ses droits et ceux de ses groupes.</p><label>Utilisateur/groupe : <select data-f="u"><option value="">— choisir —</option>${Object.keys(W.users).map(x=>`<option${x===u?' selected':''}>${esc(x)}</option>`).join('')}</select></label> ${btn('Afficher l’accès effectif','showeff')}
   ${e?`<table class="wd-tab"><tr><th>Accès effectif</th><th>Autorisation</th><th>Accès limité par</th></tr>${P.map(x=>{const r=decide(W,u,p,x);return`<tr><td class="${e[x]?'y':'n'}">${e[x]?'✔':'✖'}</td><td>${PN[x]}</td><td>${e[x]?'':r.a?`Refuser pour ${esc(r.a.w)}`:'Aucune autorisation'}</td></tr>`}).join('')}</table>`:''}`}
  return{t:`Paramètres de sécurité avancés pour ${nm(p)}`,w:600,dlg:1,b:`<div>Nom : ${esc(p)}</div><div class="wd-tabs"><span class="${tab==='perm'?'on':''}" data-act="tab" data-v="perm">Autorisations</span><span class="${tab==='eff'?'on':''}" data-act="tab" data-v="eff">Accès effectif</span></div>${body}<div class="wd-acts r">${btn('OK','x')}</div>`}},
 noinh(w){return{t:'Bloquer l’héritage',w:440,dlg:1,b:`<p>Que voulez-vous faire des autorisations héritées actuelles ?</p><p>Vous êtes sur le point de bloquer les autorisations pouvant être héritées sur cet objet, ce qui signifie que les autorisations pouvant être héritées d’un objet parent ne seront plus appliquées à cet objet.</p>
  <div class="wd-acts col">${btn('→ Convertir les autorisations héritées en autorisations explicites sur cet objet.','inhconv')}${btn('→ Supprimer toutes les autorisations héritées de cet objet.','inhdel')}</div><div class="wd-acts r">${btn('Annuler','x')}</div>`}},
 share(w){const p=w.d.p,f=W.fs[p];return{t:'Partage avancé',w:380,dlg:1,b:`<label class="wd-c">${chk(!!f.sh,0,'shon')} Partager ce dossier</label>${f.sh?`<label>Nom du partage :<input value="${esc(f.sh.name)}" data-act="shname"></label><div class="wd-acts">${btn('Autorisations','shperm')}</div>`:''}<div class="wd-acts r">${btn('OK','x')}</div>`}},
 shperm(w){const p=w.d.p,s=W.fs[p].sh;if(!s)return null;const sel=w.d.s&&s.acl.find(a=>a.w===w.d.s)?w.d.s:(s.acl[0]||{}).w;const a=s.acl.find(x=>x.w===sel);
  return{t:`Autorisations pour ${s.name}`,w:380,dlg:1,b:`<div>Autorisations du partage</div><div>Noms de groupes ou d’utilisateurs :</div><div class="wd-list">${s.acl.map(x=>`<div class="${sel===x.w?'sel':''}" data-act="sel" data-v="${esc(x.w)}">${icon(x.w)} ${esc(x.w)}</div>`).join('')}</div><div class="wd-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmsh')}</div>
  ${a?`<table class="wd-tab"><tr><th>Autorisations pour ${esc(sel)}</th><th>Autoriser</th><th>Refuser</th></tr>${SP.map(x=>`<tr><td>${SPN[x]}</td><td>${chk(a.a.includes(x),0,'shck',` data-p="${x}" data-k="a"`)}</td><td>${chk(a.d.includes(x),0,'shck',` data-p="${x}" data-k="d"`)}</td></tr>`).join('')}</table>`:''}<div class="wd-acts r">${btn('OK','x')}</div>`}},
 dk(w){const sel=w.d.s||'';const used=d=>d.parts.reduce((a,x)=>a+x.size,0);
  const rows=W.disks.map(d=>{const free=+(d.size-used(d)).toFixed(1);return`<div class="wd-disk"><div class="wd-dl${sel==='d'+d.n?' sel':''}" data-act="sel" data-v="d${d.n}"><b>Disque ${d.n}</b><br>${d.st?'De base':'Inconnu'}<br>${d.size} Go<br>${d.st?'En ligne':'Non initialisé'}${d.st?'<br>'+d.st:''}</div>
   <div class="wd-parts">${d.parts.map((x,i)=>`<div class="wd-p${x.hid?' hid':''}${sel===`p${d.n}:${i}`?' sel':''}" style="flex:${Math.max(x.size,18)}" data-act="sel" data-v="p${d.n}:${i}">${x.hid?esc(x.hid):`<b>${esc(x.name||'')} (${x.l}:)</b><br>${x.size} Go ${esc(x.fs)}<br>Sain${x.sys?' (Démarrer)':''}`}</div>`).join('')}${d.st&&free>0.05?`<div class="wd-p un${sel==='u'+d.n?' sel':''}" style="flex:${Math.max(free,18)}" data-act="sel" data-v="u${d.n}">${free} Go<br>Non alloué</div>`:''}${!d.st?`<div class="wd-p un" style="flex:1">${d.size} Go<br>Non alloué</div>`:''}</div></div>`}).join('');
  let acts='';if(sel[0]==='d'){const d=W.disks[+sel.slice(1)];acts=!d.st?btn('Initialiser le disque','init'):(!d.parts.length?btn(d.st==='GPT'?'Convertir en disque MBR':'Convertir en disque GPT','conv'):'<span class="wd-tip">Pour convertir le disque, supprime d’abord ses volumes.</span>')}
  else if(sel[0]==='u')acts=btn('Nouveau volume simple…','vol');else if(sel[0]==='p'){const [dn,i]=sel.slice(1).split(':').map(Number),x=W.disks[dn].parts[i];acts=x.sys||x.hid?'<span class="wd-tip">Partition du système : on n’y touche pas.</span>':btn('Supprimer le volume…','delvol')}
  return{t:'Gestion des disques',w:640,b:`<div class="wd-acts">${acts||'<span class="wd-tip">Clique sur un disque (à gauche) ou sur une zone.</span>'}</div>${rows}`}},
 init(w){return{t:'Initialiser le disque',w:380,dlg:1,b:`<p>Vous devez initialiser un disque avant que le Gestionnaire de disques logiques puisse y accéder.</p><p>Sélectionner des disques : ☑ Disque ${w.d.n}</p><p>Utiliser le style de partition suivant pour les disques sélectionnés :</p><label class="wd-c"><input type="radio" name="st" value="MBR" data-f="st"> MBR (Master Boot Record)</label><label class="wd-c"><input type="radio" name="st" value="GPT" data-f="st" checked> GPT (GUID Partition Table)</label><div class="wd-acts r">${btn('OK','initok')} ${btn('Annuler','x')}</div>`}},
 vol(w){const d=W.disks[w.d.n],free=+(d.size-d.parts.reduce((a,x)=>a+x.size,0)).toFixed(1);const used=Object.keys(W.fs).filter(k=>/^[A-Z]:\\$/.test(k)).map(k=>k[0]);const L='DEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(x=>!used.includes(x));
  return{t:'Assistant Création d’un volume simple',w:420,dlg:1,b:`<label>Taille du volume simple (Go) : <small>max ${free}</small><input type="number" data-f="s" value="${free}" min="1" max="${free}" step="1"></label><label>Attribuer la lettre de lecteur suivante :<select data-f="l">${L.map(x=>`<option>${x}</option>`).join('')}</select></label>
  <label>Système de fichiers :<select data-f="fs"><option>NTFS</option><option>FAT32</option><option>exFAT</option></select></label><label>Nom de volume :<input data-f="n" value="Nouveau nom"></label><label class="wd-c">${chk(1,0,'','data-f="q"')} Effectuer un formatage rapide</label><div class="wd-acts r">${btn('Terminer','volok')} ${btn('Annuler','x')}</div>`}},
 msg(w){return{t:w.d.t,w:380,dlg:1,b:`<p>${w.d.x}</p><div class="wd-acts r">${btn('OK','x')}</div>`}}};
function permTab(o,who,ro){const row=x=>{const ia=o.ia.includes(x),id=o.id.includes(x),ea=o.ea.includes(x),ed=o.ed.includes(x);
  return`<tr><td>${PN[x]}</td><td>${chk(ea||ia,ro||(ia&&!ea),ro?'':'ace',` data-p="${x}" data-k="a"`)}</td><td>${chk(ed||id,ro||(id&&!ed),ro?'':'ace',` data-p="${x}" data-k="d"`)}</td></tr>`};
 return`<table class="wd-tab"><tr><th>Autorisations pour ${esc(who)}</th><th>Autoriser</th><th>Refuser</th></tr>${P.map(row).join('')}</table>${o.h&&!ro?'<p class="wd-tip">Cases grisées = héritées du dossier parent.</p>':''}`}

/* ---------- copier / déplacer (cours : même partition = droits gardés ; copie ou autre partition = droits de la destination ; FAT32 = plus de droits) ---------- */
function paste(dst){if(!CB)return;const src=CB.p;if(!W.fs[src]){CB=null;return msg('Coller','L’élément n’existe plus.')}
 const base=/\\$/.test(dst)?dst:dst+'\\',top=base+nm(src);
 if(dst===src||dst.startsWith(src+'\\'))return msg('Interrompre l’action','Le dossier de destination est un sous-dossier du dossier source.');
 if(fold(W,top))return msg('Remplacer ou ignorer les fichiers',`La destination contient déjà un élément nommé « ${esc(nm(src))} ».`);
 const keys=Object.keys(W.fs).filter(x=>x===src||x.startsWith(src+'\\')),same=src[0]===dst[0],ntfs=!!W.fs[dst[0]+':\\'].acl,move=CB.cut&&same;
 const snap=move&&ntfs?(()=>{const m={};for(const a of aclFull(W,src)){const e=m[a.w]||(m[a.w]={w:a.w,a:[],d:[]});for(const x of a.a)e.a=tick(e.a,x);for(const x of a.d)e.d=tick(e.d,x)}return Object.values(m)})():null;
 const add={};for(const k of keys){const o=W.fs[k],nk=top+k.slice(src.length);
  add[nk]=move?{...clone(o)}:{file:o.file,acl:ntfs?[]:null,inh:1};if(move&&k===src){add[nk].acl=snap;add[nk].inh=0}}
 if(CB.cut)for(const k of keys)delete W.fs[k];Object.assign(W.fs,add);
 flash=!ntfs?`${CB.cut?'Déplacé':'Copié'} vers un volume FAT32 : il n’a plus aucun droit NTFS.`:move?'Déplacé dans le même volume : il garde ses autorisations d’origine (ici elles apparaissent comme explicites).':`${CB.cut?'Déplacé vers un autre volume (= copie puis suppression)':'Copié'} : il prend les autorisations du dossier de destination (héritage).`;
 if(CB.cut)CB=null}

/* ---------- actions ---------- */
const val=(el,f)=>{const i=el.querySelector(`[data-f="${f}"]`);return !i?'':i.type==='checkbox'?i.checked:i.type==='radio'?(el.querySelector(`[data-f="${f}"]:checked`)||{}).value:i.value};
const nameOk=n=>/^[^"\/\\\[\]:;|=,+*?<>@]+$/.test(n);
function resolve(n){n=low(n);for(const k of [...Object.keys(W.users),...Object.keys(W.groups),...SPEC])if(low(k)===n)return k;return null}
function pickDone(w,name){const t=wins.find(x=>x.id===w.d.t);if(!t)return;const k=t.k,d=t.d;
 if(k==='newg'){if(!W.users[name])return msg('Groupes locaux','Seuls des comptes d’utilisateurs peuvent être ajoutés ici.'),0;d.m=[...new Set([...(d.m||[]),name])]}
 else if(k==='gprop'){if(!W.users[name])return msg('Groupes locaux','Un groupe local ne peut contenir ici que des comptes d’utilisateurs.'),0;const g=W.groups[d.g];if(g.m.includes(name))return msg('Groupes locaux',`${esc(name)} est déjà membre de ${esc(d.g)}.`),0;g.m.push(name)}
 else if(k==='uprop'){if(!W.groups[name])return msg('Sélectionnez des groupes','Choisis un groupe.'),0;const g=W.groups[name];if(!g.m.includes(d.u))g.m.push(d.u)}
 else if(k==='fedit'){const f=W.fs[d.p];if(!f.acl.find(a=>a.w===name))f.acl.push({w:name,a:tick([],'LE'),d:[]});d.s=name}
 else if(k==='adv'){W.fs[d.p].own=name;flash=`Propriétaire de ${nm(d.p)} : ${name}.`}
 else if(k==='shperm'){const s=W.fs[d.p].sh;if(!s.acl.find(a=>a.w===name))s.acl.push({w:name,a:['L'],d:[]});d.s=name}
 return 1}
function act(w,a,el,v,box){act0(w,a,el,v,box);changed()}
function act0(w,a,el,v,box){const d=w.d;
 switch(a){
 case 'x':close(w.id);break;
 case 'node':d.n=v;d.s=null;break;
 case 'tab':d.tab=v;break;
 case 'sel':{const now=Date.now(),dbl=d.s===v&&w.lastSel&&now-w.lastSel<500&&(w.k==='cm'||w.k==='ex');d.s=v;w.lastSel=dbl?0:now;if(dbl)return act(w,'open',el,v,box);break}
 case 'open':if(w.k==='cm'&&d.s){if(d.n==='g')openW('gprop',{g:d.s});else openW('uprop',{u:d.s})}
  else if(w.k==='ex'&&d.s){if(W.fs[d.s]&&!W.fs[d.s].sys&&!W.fs[d.s].file){d.p=d.s;d.s=null}}break;
 case 'prop':if(d.n==='g')openW('gprop',{g:d.s});else openW('uprop',{u:d.s});break;
 case 'del':{const k=d.s;if(d.n!=='g'){if(W.users[k].b||k==='technicien')return msg('Utilisateurs et groupes locaux','Dans cet exercice, on ne supprime pas ce compte.');delete W.users[k];for(const g of Object.values(W.groups))g.m=g.m.filter(x=>x!==k)}else{if(W.groups[k].b)return msg('Utilisateurs et groupes locaux','On ne supprime pas un groupe intégré.');delete W.groups[k]}d.s=null;break}
 case 'newu':openW('newu');break;case 'newg':openW('newg',{m:[]});break;
 case 'mku':{const n=val(box,'n').trim(),p1=val(box,'p1'),p2=val(box,'p2');
  if(!n)return msg('Nouvel utilisateur','Entre un nom d’utilisateur.');if(!nameOk(n))return msg('Nouvel utilisateur',`Le nom ${esc(n)} contient des caractères interdits.`);
  if(resolve(n))return msg('Utilisateurs et groupes locaux',`Le compte ${esc(n)} existe déjà.`);if(p1!==p2)return msg('Utilisateurs et groupes locaux','Les mots de passe ne correspondent pas.');
  W.users[n]={fn:val(box,'fn'),dis:val(box,'dis')?1:0};W.groups.Utilisateurs.m.push(n);flash=`✓ Compte ${n} créé. Il est automatiquement membre de Utilisateurs.`;box.querySelectorAll('input:not([type=checkbox])').forEach(i=>i.value='');break}
 case 'mkg':{const n=val(box,'n').trim();if(!n)return msg('Nouveau groupe','Entre un nom de groupe.');if(!nameOk(n))return msg('Nouveau groupe','Le nom contient des caractères interdits.');if(resolve(n))return msg('Utilisateurs et groupes locaux',`Le groupe ${esc(n)} existe déjà.`);
  W.groups[n]={d:val(box,'ds'),m:d.m||[]};close(w.id);flash=`✓ Groupe ${n} créé.`;break}
 case 'pick':openW('pick',{t:w.id,g:w.k==='uprop',u:w.k==='gprop'||w.k==='newg'});break;
 case 'chkn':case 'pickok':{const n=val(box,'n').trim(),k=resolve(n);d.v=k||n;if(!k){d.okn=0;return msg('Nom introuvable',`Un objet (Utilisateur, Groupe ou Principal de sécurité intégré) nommé « ${esc(n)} » est introuvable. Vérifie l’orthographe.`)}
  d.okn=1;if(a==='pickok'){if(pickDone(w,k))close(w.id)}break}
 case 'rmm':{if(!d.s)break;if(w.k==='newg')d.m=d.m.filter(x=>x!==d.s);else W.groups[d.g].m=W.groups[d.g].m.filter(x=>x!==d.s);d.s=null;break}
 case 'rmg':{if(!d.s)break;W.groups[d.s].m=W.groups[d.s].m.filter(x=>x!==d.u);d.s=null;break}
 case 'dis':W.users[d.u].dis=el.checked?1:0;break;
 case 'fn':W.users[d.u].fn=el.value;break;case 'gd':W.groups[d.g].d=el.value;break;
 case 'up':d.p=par(d.p)||'';d.s=null;break;
 case 'newf':openW('newf',{p:d.p});break;
 case 'mkf':{const n=val(box,'n').trim();if(!n||/[\\/:*?"<>|]/.test(n))return msg('Nouveau dossier','Un nom de fichier ne peut pas contenir les caractères suivants : \\ / : * ? " < > |');
  const p=(/\\$/.test(d.p)?d.p:d.p+'\\')+n;if(fold(W,p))return msg('Nouveau dossier','Ce dossier existe déjà.');W.fs[p]={acl:W.fs[d.p].acl?[]:null,inh:1,file:d.f?1:0};close(w.id);break}
 case 'newfile':openW('newf',{p:d.p,f:1});break;
 case 'copy':case 'cut':CB={p:d.s,cut:a==='cut'};flash=`${a==='cut'?'✂ Coupé':'📋 Copié'} : ${nm(d.s)}. Ouvre le dossier de destination puis « Coller ».`;break;
 case 'paste':paste(d.p);break;
 case 'delf':{const k=d.s;for(const x of Object.keys(W.fs))if(x===k||x.startsWith(k+'\\'))delete W.fs[x];d.s=null;break}
 case 'own':openW('pick',{t:w.id});break;
 case 'repl':{const kids=Object.keys(W.fs).filter(x=>x.startsWith(/\\$/.test(d.p)?d.p:d.p+'\\')&&x!==d.p);for(const x of kids){W.fs[x].acl=W.fs[x].acl?[]:null;W.fs[x].inh=1}flash=`✓ ${kids.length} sous-dossier(s) ou fichier(s) : droits explicites retirés, ils héritent de nouveau de ${d.p}.`;break}
 case 'fprop':openW('fprop',{p:d.s});break;case 'fpropcur':openW('fprop',{p:d.p});break;
 case 'fedit':openW('fedit',{p:d.p,s:d.s});break;case 'adv':openW('adv',{p:d.p});break;
 case 'ace':{const f=W.fs[d.p],m=merged(d.p),who=d.s&&m[d.s]?d.s:Object.keys(m)[0],p=el.dataset.p,k=el.dataset.k,o=k==='a'?'d':'a';
  let e=f.acl.find(x=>x.w===who);if(!e){e={w:who,a:[],d:[]};f.acl.push(e)}
  if(el.checked){e[k]=tick(e[k],p);e[o]=e[o].filter(x=>!e[k].includes(x))}else e[k]=untick(e[k],p);
  if(!e.a.length&&!e.d.length)f.acl=f.acl.filter(x=>x!==e);
  if(k==='d'&&el.checked&&who==='Tout le monde')flash='⚠ Refuser pour Tout le monde bloque aussi les administrateurs : à éviter (cours).';
  else if(k==='d'&&el.checked)flash='ℹ Un Refuser l’emporte sur toutes les autorisations. Souvent, il suffit de ne pas donner le droit.';break}
 case 'rmace':{const f=W.fs[d.p],m=merged(d.p),who=d.s&&m[d.s]?d.s:Object.keys(m)[0];if(!who)break;
  if(m[who].h)return msg('Sécurité de Windows',`Vous ne pouvez pas supprimer ${esc(who)}, car cet objet hérite des autorisations de son parent. Pour supprimer ${esc(who)}, vous devez empêcher cet objet d’hériter des autorisations. Désactivez l’option d’héritage des autorisations, puis réessayez de supprimer ${esc(who)}.`);
  f.acl=f.acl.filter(x=>x.w!==who);d.s=null;break}
 case 'noinh':openW('noinh',{p:d.p});break;
 case 'inh':W.fs[d.p].inh=1;break;
 case 'inhconv':case 'inhdel':{const f=W.fs[d.p];if(a==='inhconv'){const inh=aclFull(W,d.p).filter(x=>x.h);for(const i of inh){let e=f.acl.find(x=>x.w===i.w);if(!e){e={w:i.w,a:[],d:[]};f.acl.push(e)}for(const p of i.a)e.a=tick(e.a,p);for(const p of i.d)e.d=tick(e.d,p)}}
  f.inh=0;close(w.id);flash=a==='inhconv'?'✓ Héritage désactivé : les droits hérités sont devenus explicites, tu peux maintenant les modifier ou les supprimer.':'✓ Héritage désactivé et droits hérités supprimés. Attention : s’il ne reste aucune ligne, plus personne n’a accès.';break}
 case 'showeff':d.u=val(box,'u');break;
 case 'share':openW('share',{p:d.p});break;
 case 'shon':{const f=W.fs[d.p];f.sh=el.checked?{name:nm(d.p),acl:[{w:'Tout le monde',a:['L'],d:[]}]}:null;break}
 case 'shname':W.fs[d.p].sh.name=el.value.trim();break;
 case 'shperm':openW('shperm',{p:d.p});break;
 case 'shck':{const s=W.fs[d.p].sh,a2=s.acl.find(x=>x.w===(d.s||s.acl[0].w)),p=el.dataset.p,k=el.dataset.k,o=k==='a'?'d':'a';
  if(el.checked){a2[k]=[...new Set([...a2[k],p,...SIMP[p]])];a2[o]=a2[o].filter(x=>!a2[k].includes(x))}else a2[k]=a2[k].filter(x=>x!==p&&!SIMP[x].includes(p));break}
 case 'rmsh':{const s=W.fs[d.p].sh;s.acl=s.acl.filter(x=>x.w!==(d.s||(s.acl[0]||{}).w));d.s=null;break}
 case 'init':openW('init',{n:+d.s.slice(1)});break;
 case 'initok':W.disks[d.n].st=val(box,'st')||'GPT';close(w.id);break;
 case 'conv':{const x=W.disks[+d.s.slice(1)];x.st=x.st==='GPT'?'MBR':'GPT';break}
 case 'vol':openW('vol',{n:+d.s.slice(1)});break;
 case 'volok':{const dk=W.disks[d.n],free=dk.size-dk.parts.reduce((s,x)=>s+x.size,0),s=+val(box,'s'),l=val(box,'l'),fs=val(box,'fs'),n=val(box,'n').trim();
  if(!(s>0)||s>free+0.05)return msg('Assistant Création d’un volume simple',`La taille doit être comprise entre 1 et ${+free.toFixed(1)} Go.`);
  if(fs==='FAT32'&&s>32)return msg('Assistant Création d’un volume simple','Gestion des disques ne propose pas FAT32 au-delà de 32 Go. Choisis NTFS (et FAT32 limite chaque fichier à 4 Go).');
  if(dk.st==='MBR'&&dk.parts.length>=4)return msg('Gestion des disques','MBR : 4 partitions principales au maximum (ou 3 + 1 étendue).');
  addVol(W,d.n,l,n,+s.toFixed(1),fs);close(w.id);for(const x of wins)if(x.k==='dk')x.d.s='';flash=`✓ Volume ${l}: créé (${fs}).`;break}
 default:for(const f of EXT_ACTS)if(f(w,a,el,v,box,d))break;break;
 case 'delvol':{const [dn,i]=d.s.slice(1).split(':').map(Number),x=W.disks[dn].parts[i];W.disks[dn].parts.splice(i,1);for(const k of Object.keys(W.fs))if(k.startsWith(x.l+':'))delete W.fs[k];d.s=null;flash=`Volume ${x.l}: supprimé (toutes ses données sont perdues).`;break}
 }
}

/* ---------- rendu ---------- */
const strip=x=>String(x).replace(/<[^>]+>/g,'');
function errLog(i,why){try{const t=M.tasks[i];window.TSSRErrAdd&&window.TSSRErrAdd({k:'win',lab:M.id,cmd:strip(t[0]),tip:(why?strip(why)+' ':'')+t[2],fix:t[3],lt:M.t})}catch(_){}}
function exEnd(){const res=M.tasks.map(t=>t[1](W)),ok=res.filter(r=>r.ok).length,min=Math.max(1,Math.round((Date.now()-ST.ex.t0)/60000));
 ST.exr=ST.exr||{};ST.exr[M.id]={ok,n:res.length,min,fresh:1,d:Date.now()};ST.ex=null;res.forEach((r,i)=>{if(!r.ok){errLog(i,r.msg);ST.h[M.id+i]=2;AIDE('fenetres',M.id);const k=BLOQUE.sav('fenetres',M.id,i);if(k)BLOQUE.note('fenetres',M.id,[k])}});
 if(ok===res.length){ST.ok[M.id]=1;preuve()}save();try{if(typeof tally==='function')tally('drt',ok===res.length)}catch(_){}
 flash=`Examen terminé : ${ok}/${res.length} tâches justes en ${min} min.${ok<res.length?' Les tâches fausses sont dans ton Carnet d’erreurs, avec la solution ci-dessous.':''}`}
let exArm=0;
/* 📝 Fiche d'intervention (15/12/2026, demande de Dimitri) : rédigée après la mission (traçabilité de l'ECF), comparée à une fiche modèle.
   ST.fi[mission] = texte, ST.fic[mission] = 1 quand comparée. Points cherchés par mots-clés (minuscules, sans accents). */
const fold2=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const FIP=[['La demande (qui demande quoi)',['demande','ticket','besoin','service','utilisateur','souhait']],
 ['Ce que tu as fait (les actions)',['install','configur','cree','ajout','modifi','attribu','renomm','active','retire','desactiv','partag','donne']],
 ['Les tests réalisés',['ping','ipconfig','nslookup','test','verifi','acces effectif','icacls','connect']],
 ['Le résultat des tests',['reussi','ok','fonctionne','repond','recu','obtenu','succes','conforme','marche']],
 ['La clôture (utilisateur prévenu, ticket fermé)',['inform','prevenu','clotur','clos','ferme','resolu','valide']]];
const FIC=['La cause trouvée',['cause','origine','parce que','car ','du a','venait','probleme','panne']];
const isDep=()=>/panne|D[ée]pannage|ticket de CLI/i.test(M.t+M.ctx);
function fiKeys(){const k=new Set();for(const t of M.tasks)for(const m of String(t[0]).matchAll(/<b>([^<]+)<\/b>/g))k.add(m[1].trim());return[...k].slice(0,8)}
function fiModel(){const L=M.tasks.map((t,i)=>`${i+1}. ${strip(t[0])}`);
 return`Demande : ${strip(M.ctx).split(/(?<=\.)\s/)[0]}\n${isDep()?'Cause : (ce que tu as trouvé sur le serveur ou le poste, ex. « étendue DHCP désactivée »).\n':''}Actions réalisées :\n${L.join('\n')}\nTests : vérification après chaque étape (ex. ipconfig /all, nslookup, Accès effectif ou icacls), puis test final depuis le poste de l’utilisateur.\nRésultat : tous les tests sont réussis, le besoin est couvert.\nClôture : utilisateur informé, ticket clos.\n${M.fin?'À retenir : '+strip(M.fin):''}`}
function fiHtml(){ST.fi=ST.fi||{};ST.fic=ST.fic||{};const txt=ST.fi[M.id]||'',cmp=ST.fic[M.id];let res='';
 if(cmp){const f=fold2(txt),P=isDep()?[FIP[0],FIC,...FIP.slice(1)]:FIP,K=fiKeys(),kok=K.filter(k=>f.includes(fold2(k)));
  const rows=P.map(([l,ws])=>{const ok=ws.some(w=>f.includes(w));return`<li class="${ok?'ok':'ko'}"><b class="wd-st">${ok?'✓':'✗'}</b> ${esc(l)}${ok?'':' : manque'}</li>`}).join('');
  res=`<ol class="wd-tasks">${rows}</ol>${K.length?`<p class="wd-tip">Mots de la mission que tu as cités : <b>${kok.length}/${K.length}</b>${K.length>kok.length?` (il manque : ${K.filter(k=>!kok.includes(k)).map(esc).join(', ')})`:''}</p>`:''}
  <details><summary>📄 Fiche modèle</summary><pre class="wd-fim">${esc(fiModel())}</pre></details>`}
 return`<div class="wd-fi"><b>📝 Ta fiche d’intervention</b> <span class="wd-tip">(la traçabilité demandée à l’ECF)</span>
 <p class="wd-tip">Écris comme pour clôturer le ticket : la demande${isDep()?', la cause':''}, ce que tu as fait, les tests et leurs résultats, la clôture.</p>
 <textarea data-fi rows="7" placeholder="Demande : …&#10;Actions : …&#10;Tests : …&#10;Résultat : …&#10;Clôture : …">${esc(txt)}</textarea>
 <div class="wd-acts"><button class="btn" data-fic>${cmp?'Recomparer':'Comparer avec la fiche modèle'}</button></div>${res}</div>`}
function missionHtml(){const ex=ST.ex&&ST.ex.id===M.id;const res=M.tasks.map(t=>t[1](W));const done=!ex&&M.tasks.length&&res.every(r=>r.ok);const xr=ST.exr&&ST.exr[M.id];
 if(ex)return`<div class="card wd-mis"><p class="wd-exb">🎓 <b>Mode examen</b> · ${esc(M.t)} · ⏱ ${Math.round((Date.now()-ST.ex.t0)/60000)} min · ni indice, ni coche : tout est corrigé à la fin.</p>
 <p>${esc(M.ctx)}</p><ol class="wd-tasks">${M.tasks.map(t=>`<li class="ko"><b class="wd-st">•</b> ${t[0]}</li>`).join('')}</ol>
 <div class="wd-acts"><button class="btn" data-exend>✅ Terminer et corriger</button></div>${flash?`<p class="wd-flash">${esc(flash)}</p>`:''}
 </div>`;
 if(done&&!ST.vu[M.id]){preuve();save()}
 if(done&&!ST.ok[M.id]){ST.ok[M.id]=1;save();try{if(typeof tally==='function')tally('drt',true)}catch(_){}}
 const cur=res.findIndex(r=>!r.ok);
 return`<div class="card wd-mis"><div class="wd-mtop"><select data-mis>${[['Poste MDM-GA (droits, disques)',MISS.filter(m=>!m.srv)],['Serveurs (DHCP, DNS)',MISS.filter(m=>m.srv&&!m.later)],['Plus tard : Active Directory (pas encore vu en cours)',MISS.filter(m=>m.later)]].filter(g=>g[1].length).map(([g,L])=>`<optgroup label="${g}">${L.map(m=>`<option value="${m.id}"${m.id===M.id?' selected':''}>${ST.ok[m.id]?'✓ ':''}${esc(m.t)}</option>`).join('')}</optgroup>`).join('')}</select> <button class="btn" data-reset>↺ Recommencer</button> <button class="btn" data-exgo>${exArm?'Confirmer : la mission repart de zéro':'🎓 Mode examen'}</button></div>
 ${xr?`<p class="wd-tip">Dernier examen sur cette mission : <b>${xr.ok}/${xr.n}</b> en ${xr.min} min.</p>`:''}
 <p>${esc(M.ctx)}</p>${M.tasks.length?`<ol class="wd-tasks">${M.tasks.map((t,i)=>{const r=res[i],h=ST.h[M.id+i]||0;return`<li class="${r.ok?'ok':'ko'}"><b class="wd-st">${r.ok?'✓':'○'}</b> ${t[0]}${!r.ok&&r.msg?`<div class="wd-why">✗ ${r.msg}</div>`:''}
  ${!r.ok&&xr&&xr.fresh?`<div class="wd-hint"><p>🔑 ${esc(t[3])}</p></div>`:''}${!r.ok&&i===cur&&!(xr&&xr.fresh)?`<div class="wd-hint">${h>=1?`<p>💡 ${esc(t[2])}</p>`:''}${h>=2?`<p>🔑 ${esc(t[3])}</p>`:''}${h<2?`<button class="btn" data-hint="${i}">${h?'Montre-moi comment':'Indice'}</button>`:''}</div>${bq&&bq.m===M.id&&bq.i===i?bq.h:''}`:''}</li>`}).join('')}</ol>${done&&bq&&bq.m===M.id&&bq.i<0?bq.h:''}`:''}
 ${done?`<p class="wd-done">✓ <b>Mission validée.</b> ${esc(M.fin)} ${esc((ST.pt||{})[M.id]||'')}</p>`:''}${M.tasks.length&&(done||xr&&xr.fresh)?fiHtml():''}${flash?`<p class="wd-flash">${esc(flash)}</p>`:''}
 ${vmHtml()}</div>`}
/* « Fais-le en vrai » : mission → lab sur VM (VMLABS, onglet 🖥️ Labs sur VM) */
const VMMAP={s1:['srv'],s2:['dhcp'],s3:['dhcp'],s6:['dhcp'],s5:['ad','client'],s7:['ou','share']};
function vmHtml(){const L=(VMMAP[M.id]||[]).map(id=>{const V=window.VM_LABS?VM_LABS():[],i=V.findIndex(x=>x.id===id);return i<0?null:[id,`Lab ${i+1} : ${V[i].titre}`]}).filter(Boolean);if(!L.length||!window.VM_OPEN)return'';
 return`<div class="wd-vm"><b>🖥 Fais-le en vrai</b> sur tes machines virtuelles (VirtualBox), même plan d’adresses : ${L.map(([id,t])=>`<button class="btn" data-vmgo="${id}">${esc(t)}</button>`).join(' ')}
 ${(VMMAP[M.id]||[]).includes('dhcp')?'<p class="wd-tip">Ce lab est écrit pour un serveur déjà dans un domaine : tant que tu n’as pas vu Active Directory, saute l’étape « Autoriser le serveur DHCP dans Active Directory » (sans domaine, un serveur DHCP n’a pas besoin d’être autorisé) avec « je confirme que c’est fait ».</p>':''}
 <p class="wd-tip">Pas encore de VM ? Commence par <a href="#" data-vmgo="prep">Lab 1 : préparer ton labo</a>.</p></div>`}
function render(){if(!root)return;const sc=root.querySelector('.wd-desk');const top=sc?sc.scrollTop:0;
 const ws=wins.map(w=>{const v=VIEWS[w.k](w);if(!v){close(w.id);return''}return`<div class="wd-win${v.dlg?' dlg':''}" data-w="${w.id}" style="left:${w.x}px;top:${w.y}px;z-index:${w.z};width:${v.w}px"><div class="wd-tb"><span>${esc(v.t)}</span><button class="wd-cl" data-act="x" aria-label="Fermer">✕</button></div><div class="wd-body">${v.b}</div></div>`}).join('');
 const res=M.tasks.map(t=>t[1](W)),ci=res.findIndex(r=>!r.ok),exm=ST.ex&&ST.ex.id===M.id,full=document.body.classList.contains('wdplein');
 const bar=`<div class="wd-bar">${exm||ci<0?'':`<div class="wd-cur">▶ <b>Tâche ${ci+1}/${M.tasks.length}</b> : ${M.tasks[ci][0]}</div>`}<div class="wd-open">${(M.btns||[['cm','🖥 Gestion de l’ordinateur'],['ex','📁 Explorateur'],['dk','💽 Gestion des disques'],['acmd','⌨ Invite de commandes (admin)']]).map(([k,l])=>`<button class="btn" data-o="${k}">${l}</button>`).join('')}<span class="wd-sp"></span><button class="btn" data-arr title="Remettre les fenêtres en cascade">🗗 Ranger</button><button class="btn" data-full>${full?'✕ Quitter le plein écran':'⛶ Plein écran'}</button></div></div>`;
 root.innerHTML=`<div class="wd-lay"><aside class="wd-side">${missionHtml()}</aside><div class="wd-main2">${bar}<div class="wd-desk">${ws||'<p class="wd-empty">Ouvre une fenêtre avec les boutons au-dessus.</p>'}</div></div></div>`;
 Traits(root);const d2=root.querySelector('.wd-desk');if(d2)d2.scrollTop=top;flash=''}
function wire(){root.onclick=e=>{const t=e.target;
  if(t.closest('[data-o]')){const w=openW(t.closest('[data-o]').dataset.o);w.z=++zc;render();return}
  const vg=t.closest('[data-vmgo]');if(vg){e.preventDefault();window.VM_OPEN&&VM_OPEN(vg.dataset.vmgo);return}
  if(t.closest('[data-fic]')){ST.fic=ST.fic||{};ST.fic[M.id]=1;save();render();return}
  if(t.closest('[data-full]')){wsFull(!document.body.classList.contains('wdplein'));return}
  if(t.closest('[data-arr]')){wins.sort((a,b)=>a.z-b.z).forEach((w,i)=>{w.x=12+i*26;w.y=10+i*24});render();return}
  if(t.closest('[data-reset]')){reset();if(ST.exr&&ST.exr[M.id])ST.exr[M.id].fresh=0;save();render();return}
  if(t.closest('[data-exgo]')){if(!exArm){exArm=1;render();return}exArm=0;reset();ST.ex={id:M.id,t0:Date.now()};save();render();return}
  if(t.closest('[data-exend]')){exEnd();render();return}
  const hb=t.closest('[data-hint]');if(hb){const k=M.id+hb.dataset.hint;ST.h[k]=(ST.h[k]||0)+1;AIDE('fenetres',M.id);if(ST.h[k]===2)bq={m:M.id,i:+hb.dataset.hint,h:BLOQUE.aide('fenetres',M.id,+hb.dataset.hint,M.tasks.map(t=>t[1](W).ok))};if(ST.h[k]===2)errLog(+hb.dataset.hint,(M.tasks[+hb.dataset.hint][1](W)||{}).msg);save();render();return}
  const winEl=t.closest('.wd-win');if(!winEl)return;const w=wins.find(x=>x.id===winEl.dataset.w);if(!w)return;
  if(w.z!==zc){w.z=++zc;winEl.style.zIndex=w.z}
  const a=t.closest('[data-act]');if(!a||a.tagName==='INPUT'&&a.type!=='checkbox'||a.tagName==='SELECT')return;
  act(w,a.dataset.act,a,a.dataset.v,winEl)};
 /* double-clic : géré dans case 'sel' (2 appuis en moins de 0,5 s) */
 root.oninput=e=>{if(e.target.matches('[data-fi]')){ST.fi=ST.fi||{};ST.fi[M.id]=e.target.value;save()}};
 root.onchange=e=>{const t=e.target;if(t.matches('[data-mis]')){if(ST.ex&&ST.ex.id!==t.value)ST.ex=null;exArm=0;ST.m=t.value;ST.W=null;load();wins=[];for(const k of M.open)openW(k);save();render();return}
  const winEl=t.closest('.wd-win');if(!winEl||!t.dataset.act||t.type==='checkbox')return;const w=wins.find(x=>x.id===winEl.dataset.w);if(w)act(w,t.dataset.act,t,t.value,winEl)};
 root.onkeydown=e=>{if(e.key!=='Enter')return;const winEl=e.target.closest('.wd-win');if(!winEl||e.target.tagName!=='INPUT')return;const b=winEl.querySelector('[data-enter]')||winEl.querySelector('.wd-acts.r .wd-b');if(b){e.preventDefault();b.click()}};
 root.onpointerdown=e=>{const tb=e.target.closest('.wd-tb');if(!tb||e.target.closest('button'))return;const winEl=tb.parentElement,w=wins.find(x=>x.id===winEl.dataset.w);if(!w)return;
  w.z=++zc;winEl.style.zIndex=w.z;const sx=e.clientX-w.x,sy=e.clientY-w.y;tb.setPointerCapture(e.pointerId);
  tb.onpointermove=ev=>{w.x=Math.max(0,ev.clientX-sx);w.y=Math.max(0,ev.clientY-sy);winEl.style.left=w.x+'px';winEl.style.top=w.y+'px'};tb.onpointerup=()=>{tb.onpointermove=null;tb.onpointerup=null}}}
function wsFull(on){document.body.classList.toggle('wdplein',on);render();if(on)window.scrollTo({top:0})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('wdplein')&&!e.target.closest('.wd-win'))wsFull(false)});
function css(){if(document.getElementById('wsCss'))return;const s=document.createElement('style');s.id='wsCss';s.textContent=`
.wd-mis .wd-mtop{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.wd-mis select{max-width:100%;font-size:1em;padding:4px}
.wd-tasks{padding-left:22px}.wd-tasks>li{margin:6px 0;padding:6px 8px;border-radius:8px}.wd-tasks>li.ok{border:2px solid var(--ok)}.wd-tasks>li.ko{border:1.5px dashed var(--line)}
.wd-st{display:inline-block;width:1.2em}.wd-why{margin:4px 0 0;font-size:.93em}.wd-hint p{margin:4px 0}.wd-done{border:2px solid var(--ok);border-radius:8px;padding:8px}.wd-flash{border-left:4px solid var(--accent);padding:4px 8px}.wd-vm{border:1.5px solid var(--line);border-radius:8px;padding:6px 8px;margin-top:8px}.wd-vm .btn{margin:3px 0}.wd-fi{border:1.5px solid var(--line);border-radius:8px;padding:8px;margin-top:8px}.wd-fi textarea{width:100%;box-sizing:border-box;font:inherit;padding:6px;border-radius:6px}.wd-fim{white-space:pre-wrap;font:12px/1.4 Consolas,monospace;margin:4px 0}.wd-exb{border:2px dashed var(--accent);border-radius:8px;padding:6px 8px}
.wd-open{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.wd-sp{flex:1}
#drtWin{container-type:inline-size}#drtWin .btn{padding:4px 10px;font-size:.88em;min-height:0}.wd-mtop select{flex:1 1 220px}.wd-tasks{margin:8px 0}.wd-tasks>li{font-size:.95em}
.wd-mis{margin-bottom:0}.wd-mis>p{font-size:.95em}
.wd-desk{isolation:isolate}.wd-bar{position:sticky;top:0;z-index:20;background:var(--bg,#fff);padding:6px 0;display:flex;flex-direction:column;gap:6px}
.wd-cur{font-size:.92em;border-left:4px solid var(--accent);padding:4px 8px;background:var(--surface)}
@container (max-width:859px){.wd-open{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px}.wd-open .btn{flex:none;white-space:nowrap}.wd-sp{display:none}}
@container (min-width:860px){.wd-lay{display:grid;grid-template-columns:minmax(300px,34%) 1fr;gap:12px;align-items:start}
 .wd-side{position:sticky;top:8px;max-height:calc(100vh - 16px);overflow:auto}.wd-side .card{margin:0}
 .wd-cur{display:none}.wd-desk{height:calc(100vh - 90px);min-height:520px;margin-top:0}}
body.wdplein :is(.side,.top,.phead){display:none!important}body.wdplein .app{grid-template-columns:minmax(0,1fr)!important}
body.wdplein .wrap{max-width:none!important}body.wdplein #drt>.card:first-child{display:none}
.wd-desk{position:relative;height:620px;overflow:auto;border-radius:12px;margin-top:10px;background:linear-gradient(135deg,#1f4e79,#3a7cb8 60%,#5aa0d8);color-scheme:light}
.wd-empty{color:#fff;padding:20px}
.wd-win{position:absolute;background:#f3f3f3;color:#1b1b1b;border:1px solid #8a8a8a;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.35);font:13px/1.35 "Segoe UI",system-ui,sans-serif;max-width:calc(100% - 8px)}
.wd-tb{display:flex;justify-content:space-between;align-items:center;padding:6px 8px 6px 12px;background:#fff;border-radius:8px 8px 0 0;cursor:move;touch-action:none;user-select:none;font-weight:600}
.wd-cl{border:0;background:none;font-size:14px;cursor:pointer;padding:2px 8px;color:#1b1b1b}.wd-cl:hover{background:#c42b1c;color:#fff}
.wd-body{padding:10px 12px;max-height:520px;overflow:auto}.wd-body label{display:block;margin:6px 0}.wd-body label input:not([type=checkbox]):not([type=radio]),.wd-body label select{display:block;width:100%;box-sizing:border-box;padding:4px;border:1px solid #8a8a8a;border-radius:4px;background:#fff;color:#1b1b1b;font:inherit}
.wd-body input.ok{text-decoration:underline}.wd-c{display:flex!important;gap:6px;align-items:flex-start}
.wd-b{background:#fdfdfd;color:#1b1b1b;border:1px solid #8a8a8a;border-radius:4px;padding:4px 12px;font:inherit;cursor:pointer;margin:2px 0}.wd-b:hover{background:#e5f1fb;border-color:#0067c0}
.wd-acts{margin:8px 0;display:flex;gap:6px;flex-wrap:wrap;align-items:center}.wd-acts.r{justify-content:flex-end}.wd-acts.col{flex-direction:column;align-items:stretch}.wd-acts.col .wd-b{text-align:left}
.wd-tab{border-collapse:collapse;width:100%;margin:6px 0;background:#fff}.wd-tab th,.wd-tab td{border:1px solid #d0d0d0;padding:3px 6px;text-align:left}.wd-tab tr.sel td,.wd-list .sel,.wd-it.sel,.wd-ti.on,.wd-dl.sel,.wd-p.sel{background:#cce4f7;outline:1px solid #0067c0}
.wd-tab tr[data-act]{cursor:pointer}.wd-tab td.y{font-weight:700}.wd-tab td.n{opacity:.7}
.wd-list{background:#fff;border:1px solid #8a8a8a;min-height:70px;max-height:140px;overflow:auto;margin:4px 0}.wd-list>div{padding:3px 6px;cursor:pointer}
.wd-path{background:#fff;border:1px solid #d0d0d0;padding:4px 6px;border-radius:4px;margin-bottom:6px}
.wd-split{display:flex;gap:8px}.wd-tree{min-width:150px;background:#fff;border:1px solid #d0d0d0;padding:4px}.wd-ti{padding:3px 6px 3px 16px;cursor:pointer}.wd-main{flex:1;min-width:0}
.wd-grid{display:flex;flex-wrap:wrap;gap:6px}.wd-it{background:#fff;border:1px solid #d0d0d0;border-radius:4px;padding:6px 10px;cursor:pointer;min-width:130px}.wd-it small{opacity:.7}
.wd-tabs{display:flex;gap:2px;border-bottom:1px solid #8a8a8a;margin:6px 0}.wd-tabs span{padding:4px 10px;border:1px solid transparent;cursor:pointer}.wd-tabs span.on{border-color:#8a8a8a #8a8a8a #f3f3f3;background:#f3f3f3;margin-bottom:-1px;font-weight:600}
.wd-ro{background:#fff;border:1px solid #d0d0d0;padding:3px 6px;margin:2px 0 6px}.wd-tip{font-size:.9em;opacity:.75}
.wd-disk{display:flex;gap:4px;margin:6px 0}.wd-dl{width:110px;flex:none;background:#e6e6e6;border:1px solid #8a8a8a;padding:4px 6px;cursor:pointer;font-size:12px}
.wd-parts{flex:1;display:flex;gap:2px;min-width:0}.wd-p{background:#fff;border:1px solid #8a8a8a;border-top:8px solid #1f5fa8;padding:4px;font-size:12px;cursor:pointer;min-width:0;overflow:hidden}.wd-p.hid{border-top-color:#777;font-size:11px}.wd-p.un{border-top-color:#222;background:repeating-linear-gradient(45deg,#fff,#fff 6px,#eee 6px,#eee 12px)}
@media (max-width:700px){.wd-desk{height:auto;min-height:520px}.wd-win{position:relative;left:0!important;top:0!important;width:auto!important;max-width:none;margin:6px}.wd-split{flex-direction:column}.wd-body{max-height:none}}`;document.head.appendChild(s)}
function mount(el){root=el;css();if(!W){load();if(!wins.length)for(const k of M.open)openW(k)}wire();render()}
window.WINSIM_OPEN=id=>{if(!MISS.some(m=>m.id===id)){if(typeof toast==='function')toast('Cette mission a été retirée. Son contenu est repris dans « Windows Server ».');return}if(ST.m!==id){ST.m=id;ST.W=null;W=null;wins=[];ST.ex=null;save()}try{const b=document.querySelector('#drt [data-ty="win"]');if(b)b.click()}catch(_){}};
window.WINSIM_EXT={aclFull,par,nm,tick,IMP,base,addDisk,rootAcl,tick,can,canNet,why,princ,fold,VIEWS,MISS,EXT_ACTS,openW,close,msg,btn,chk,esc,low,clone,R,val,flash:t=>{flash=t},W:()=>W,wins:()=>wins,M:()=>M,ST:()=>ST,save};
window.WINSIM={mount,eff,can,canNet,decide,M:MISS,base,addUsers,addDisk,addMatrix,get W(){return W},set W(x){W=x}};
})();
