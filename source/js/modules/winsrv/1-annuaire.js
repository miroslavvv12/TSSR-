/* =====================================================================
   WINDOWS SERVER SIMULÉ, étape 1 : Active Directory
   WsAD  : l'annuaire (objets, règles, erreurs). La souris et PowerShell passent par les mêmes fonctions.
   WsPS  : petit interpréteur PowerShell (langage + applets utiles).
   Messages d'erreur : textes de Windows en français ; « aide » = explication ajoutée par l'appli.
   ===================================================================== */
const WsAD=(()=>{
const ROOT='DC=tssr,DC=lan',DOM='tssr.lan';
/* Règles des comptes du domaine au départ (Default Domain Policy). Le verrouillage à 5 essais est déjà réglé dans ce labo : sur un domaine neuf, il vaut 0. Ensuite, elles viennent des GPO (2e-). */
const PW={len:7,cplx:1,hist:24,max:42,min:1,lock:5,dur:30,ret:30},pol=A=>(A.gp&&A.gp.pw)||PW;
class AdErr extends Error{constructor(m,aide,id){super(m);this.aide=aide||'';this.id=id||'ActiveDirectoryServer'}}
/* l'heure du labo : celle du PC, plus l'avance donnée par A.dec (2f-) */
let DEC=0;const now=()=>Date.now()+DEC,cale=A=>{const v=A&&(A.vrai||A);DEC=v&&v.dec||0;if(v&&v.nv)delete v.nv};
const lc=s=>String(s==null?'':s).toLowerCase();
const noAcc=s=>lc(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const M={
 compte:'Le compte spécifié existe déjà',groupe:'Le groupe spécifié existe déjà',
 nom:'Une tentative d’ajout d’un objet dans l’annuaire avec un nom déjà utilisé s’est produite',
 mdp:'Impossible de mettre à jour le mot de passe. La valeur fournie pour le nouveau mot de passe ne répond pas aux exigences de longueur, de complexité ou d’historique de la machine ou du domaine',
 refus:'Accès refusé',feuille:'Le service d’annuaire ne peut effectuer l’opération requise que sur un objet Nœud terminal',
 absent:'Objet de l’annuaire non trouvé',
 glLoc:'Un groupe global ne peut pas comprendre de groupe local comme membre',glUni:'Un groupe global ne peut pas comprendre de groupe universel comme membre',
 unLoc:'Un groupe universel ne peut comprendre aucun groupe local parmi ses membres'};
const SC={Global:'Globale',DomainLocal:'Domaine local',Universal:'Universelle'};
const CL={ou:'Unité d\'organisation',user:'Utilisateur',group:'Groupe',computer:'Ordinateur',cont:'Conteneur',dom:'Domaine'};

/* ---------- Création de l'annuaire de départ ---------- */
/* nv : labo en préparation, rien n'est noté dans les journaux avant le premier geste (cale) */
function vide(){const A={n:1100,o:{}};Object.defineProperty(A,'nv',{value:1,configurable:true});
  const put=(i,o)=>{A.o[i]=Object.assign({i},o);return i};
  put(1,{c:'dom',n:DOM});
  put(2,{c:'cont',p:1,n:'Builtin',sys:1});put(3,{c:'cont',p:1,n:'Computers',sys:1});put(4,{c:'ou',p:1,n:'Domain Controllers',sys:1,prot:0});put(5,{c:'cont',p:1,n:'Users',sys:1});
  const g=(i,n,s,d,m,p)=>put(i,{c:'group',p:p||5,n,sam:n,scope:s,cat:'Security',m:m||[],desc:d,sys:1});
  put(500,{c:'user',p:5,n:'Administrateur',sam:'Administrateur',en:1,pw:'Tssr2026!',never:1,desc:'Compte d\'utilisateur d\'administration',last:0,sys:1});
  put(501,{c:'user',p:5,n:'Invité',sam:'Invité',en:0,pw:'',never:1,cant:1,desc:'Compte d\'utilisateur invité',sys:1});
  put(502,{c:'user',p:5,n:'krbtgt',sam:'krbtgt',en:0,pw:'x',desc:'Compte de service du centre de distribution de clés',sys:1});
  g(512,'Admins du domaine','Global','Administrateurs désignés du domaine',[500]);
  g(513,'Utilisateurs du domaine','Global','Tous les utilisateurs du domaine');
  g(515,'Ordinateurs du domaine','Global','Toutes les stations de travail et les serveurs joints au domaine');
  g(516,'Contrôleurs de domaine','Global','Tous les contrôleurs de domaine du domaine');
  g(519,'Administrateurs de l’entreprise','Universal','Administrateurs désignés de l\'entreprise',[500]);
  g(544,'Administrateurs','DomainLocal','Les membres du groupe Administrateurs disposent d\'un accès complet et illimité à l\'ordinateur et au domaine',[500,512,519],2);
  g(545,'Utilisateurs','DomainLocal','Les utilisateurs ne peuvent pas effectuer de modifications accidentelles ou intentionnelles à l\'échelle du système',[513],2);
  g(555,'Utilisateurs du Bureau à distance','DomainLocal','Les membres de ce groupe disposent des droits nécessaires pour ouvrir une session à distance',[],2);
  put(600,{c:'computer',p:4,n:'SRV-DC1',sam:'SRV-DC1$',en:1,os:'Windows Server 2025 Standard',sys:1});
  return A}

/* ---------- Lecture ---------- */
const all=A=>Object.values(A.o),get=(A,i)=>A.o[i];
const kids=(A,i)=>all(A).filter(x=>x.p===i);
const isBox=o=>['dom','ou','cont'].includes(o.c);
const rdn=o=>(o.c==='ou'?'OU=':'CN=')+String(o.n).replace(/([,+"\\<>;=])/g,'\\$1');
function dn(A,o){let s=[];while(o&&o.c!=='dom'){s.push(rdn(o));o=A.o[o.p]}return [...s,ROOT].join(',')}
function canon(A,o){const s=[];while(o&&o.c!=='dom'){s.unshift(o.n);o=A.o[o.p]}return [DOM,...s].join('/')}
const nDn=s=>lc(s).replace(/\s*,\s*/g,',').replace(/\s*=\s*/g,'=').trim();
const byDn=(A,s)=>all(A).find(o=>nDn(dn(A,o))===nDn(s));
const sid=o=>o.i===1?'S-1-5-21-1004336348-1177238915-682003330':o.p===2?'S-1-5-32-'+o.i:'S-1-5-21-1004336348-1177238915-682003330-'+o.i;
const guid=o=>{let h=(o.i*2654435761)>>>0;const x=()=>{h=(Math.imul(h^(h>>>15),2246822519)+o.i)>>>0;return h.toString(16).padStart(8,'0')};const a=x()+x()+x()+x();return `${a.slice(0,8)}-${a.slice(8,12)}-4${a.slice(13,16)}-a${a.slice(17,20)}-${a.slice(20,32)}`};
const bySam=(A,s,c)=>all(A).find(o=>o.sam&&lc(o.sam)===lc(s)&&(!c||o.c===c));
function under(A,o,i){for(let p=o;p;p=A.o[p.p])if(p.i===i)return true;return false}
function members(A,g){return g.i===513?all(A).filter(o=>o.c==='user'&&o.i!==501):g.i===515?all(A).filter(o=>o.c==='computer'&&o.p!==4):g.i===516?all(A).filter(o=>o.c==='computer'&&o.p===4):(g.m||[]).map(i=>A.o[i]).filter(Boolean)}
const direct=(A,o)=>all(A).filter(g=>g.c==='group'&&members(A,g).some(x=>x.i===o.i));
function allGroups(A,o){const R=new Map(),go=x=>direct(A,x).forEach(g=>{if(!R.has(g.i)){R.set(g.i,g);go(g)}});go(o);return [...R.values()]}

/* ---------- Règles ---------- */
const badSam=/["\[\]:;|=+*?<>\/\\,@]/;
function chkSam(A,s,c,me){s=String(s||'').trim();
  if(!s)throw new AdErr('Le nom d\'ouverture de session est vide','Le nom d\'ouverture de session (SamAccountName) est obligatoire.');
  if(badSam.test(s))throw new AdErr('Le nom fourni n’est pas un nom de compte correct','Le nom d\'ouverture de session ne peut pas contenir " [ ] : ; | = + * ? < > / \\ , ni @. Le @tssr.lan se met dans le nom UPN, pas ici.');
  if(c==='user'&&s.length>20)throw new AdErr('Le nom fourni n’est pas un nom de compte correct',`« ${s} » fait ${s.length} caractères : le nom d'ouverture de session d'un utilisateur est limité à 20.`);
  const d=bySam(A,s);if(d&&d.i!==me)throw new AdErr(d.c==='group'?M.groupe:M.compte,`« ${s} » est déjà pris par ${d.c==='group'?'le groupe':'le compte'} « ${d.n} ». Le nom d'ouverture de session doit être unique dans tout le domaine, même dans une autre OU.`);
  return s}
function chkCn(A,n,p,me){n=String(n==null?'':n).trim();if(!n)throw new AdErr('Le nom est vide','Donne un nom à l\'objet.');
  if(n.length>64)throw new AdErr('La syntaxe du nom de l’objet est incorrecte','64 caractères au maximum.');
  if(kids(A,p).some(o=>lc(o.n)===lc(n)&&o.i!==me))throw new AdErr(M.nom,`Il y a déjà un objet nommé « ${n} » dans ce conteneur.`);return n}
function chkUpn(A,u,me){if(!u)return'';u=String(u).trim();const d=all(A).find(o=>o.upn&&lc(o.upn)===lc(u)&&o.i!==me);if(d)throw new AdErr('L’opération a échoué, car la valeur UPN fournie pour ajout/modification n’est pas unique à l’échelle de la forêt',`« ${u} » est déjà le nom UPN de « ${d.n} ».`);return u}
function pwBad(A,o,p){p=String(p||'');const k=[/[a-z]/,/[A-Z]/,/\d/,/[^A-Za-z0-9]/].filter(r=>r.test(p)).length,w=[],Z=pol(A);
  if(p.length<Z.len)w.push(`il fait ${p.length} caractère${p.length>1?'s':''} (${Z.len} au minimum)`);
  if(!Z.cplx)return w;
  if(k<3)w.push(`il n'a que ${k} type${k>1?'s':''} de caractères sur 4 (il en faut 3 parmi minuscules, majuscules, chiffres, symboles)`);
  if(o.sam&&o.sam.length>2&&lc(p).includes(lc(o.sam)))w.push('il contient le nom d\'ouverture de session');
  else for(const t of String(o.disp||'').split(/[\s,.\-_#]+/))if(t.length>2&&lc(p).includes(lc(t))){w.push(`il contient le nom de la personne (« ${t} »)`);break}
  return w}
function setPw(A,o,p){const w=pwBad(A,o,p);if(w.length)throw new AdErr(M.mdp,'Mot de passe refusé : '+w.join(', et ')+'.','ADPasswordComplexity');o.pw=String(p);o.pwd=now();o.bad=0}
const box=(A,p)=>{const o=A.o[p];if(!o||!isBox(o))throw new AdErr(M.absent,'Ce conteneur n\'existe pas.');return o};
function add(A,o){o.i=++A.n;o.cr=now();A.o[o.i]=o;return o}

/* ---------- Opérations ---------- */
const op={
 ou(A,{n,p,prot=1,desc}){box(A,p);if(A.o[p].c==='cont')throw new AdErr('Le serveur n’effectuera pas l’opération demandée','On ne crée pas d\'OU dans un conteneur système (Users, Computers, Builtin). Crée-la à la racine du domaine ou dans une autre OU.');n=chkCn(A,n,p);return add(A,{c:'ou',p,n,prot:prot?1:0,desc})},
 /* Comme New-ADUser : le compte est créé même si le mot de passe est refusé ; il reste alors désactivé. */
 user(A,f){const p=f.p||5;box(A,p);const sam=chkSam(A,f.sam,'user'),n=chkCn(A,f.n,p),upn=chkUpn(A,f.upn);
  if(f.must&&f.never)throw new AdErr('Paramètre incorrect','« Changer le mot de passe à la prochaine session » et « Le mot de passe n\'expire jamais » sont incompatibles.');
  const o=add(A,Object.assign({c:'user'},f,{p,n,sam,upn,en:0,pw:null,m:undefined}));delete o.m;
  if(f.pw!=null)setPw(A,o,f.pw);
  if(f.en){if(o.pw==null)throw new AdErr(M.mdp,'Le compte est créé, mais il reste désactivé : un compte actif doit avoir un mot de passe.','ADPasswordComplexity');o.en=1}
  return o},
 group(A,{n,p,sam,scope='Global',cat='Security',desc}){p=p||5;box(A,p);sam=chkSam(A,sam||n,'group');n=chkCn(A,n,p);return add(A,{c:'group',p,n,sam,scope,cat,desc,m:[]})},
 suppr(A,o,rec){if(o.sys||o.c==='dom')throw new AdErr(M.refus,`« ${o.n} » fait partie du système : on ne le supprime pas.`);
  if(o.prot)throw new AdErr(M.refus,'Cette OU est protégée contre la suppression accidentelle. Il faut d\'abord retirer la protection (Affichage → Fonctionnalités avancées, puis Propriétés → onglet Objet ; ou Set-ADOrganizationalUnit … -ProtectedFromAccidentalDeletion $false).');
  const K=kids(A,o.i);if(K.length&&!rec)throw new AdErr(M.feuille,`Cette OU n'est pas vide : elle contient ${K.length} objet${K.length>1?'s':''}. Déplace-les d'abord. L'option -Recursive supprime tout le contenu, comptes compris.`);
  const L=all(A).filter(x=>x.i!==o.i&&under(A,x,o.i));const pr=L.find(x=>x.prot);if(pr)throw new AdErr(M.refus,`L'OU « ${pr.n} », à l'intérieur, est protégée contre la suppression accidentelle.`);
  for(const x of [...L,o]){delete A.o[x.i];all(A).forEach(g=>{if(g.m)g.m=g.m.filter(i=>i!==x.i)})}},
 move(A,o,p){const t=box(A,p);if(o.sys||o.c==='dom')throw new AdErr(M.refus,`« ${o.n} » fait partie du système : laisse-le à sa place.`);
  if(o.prot)throw new AdErr(M.refus,'Cette OU est protégée contre la suppression accidentelle. Cette protection empêche aussi de la déplacer.');
  if(o.c==='ou'&&(under(A,t,o.i)||t.c==='cont'))throw new AdErr('Le serveur n’effectuera pas l’opération demandée','Une OU ne peut aller ni dans elle-même, ni dans un conteneur système.');
  if(o.p!==p){chkCn(A,o.n,p,o.i);o.p=p}},
 rename(A,o,n){if(o.sys)throw new AdErr(M.refus,`« ${o.n} » fait partie du système.`);o.n=chkCn(A,n,o.p,o.i)},
 enable(A,o){if(o.c==='user'&&o.pw==null)throw new AdErr(M.mdp,'Ce compte n\'a pas de mot de passe : donne-lui en un avant de l\'activer.','ADPasswordComplexity');o.en=1},
 disable(A,o){if(o.i===500)throw new AdErr(M.refus,'Ne désactive pas le compte Administrateur du labo : tu ne pourrais plus rien faire.');o.en=0},
 unlock(A,o){o.lock=0;o.bad=0},
 pw(A,o,p){setPw(A,o,p)},
 must(A,o,v){if(v&&o.never)throw new AdErr('Paramètre incorrect','Le mot de passe de ce compte n\'expire jamais : décoche d\'abord cette option.');o.must=v?1:0},
 never(A,o,v){o.never=v?1:0;if(v)o.must=0},
 join(A,g,x){if(g.i===x.i)throw new AdErr('Un groupe ne peut pas être membre de lui-même','Choisis un autre groupe.');
  if(x.c==='group'){if(g.scope==='Global'&&x.scope==='DomainLocal')throw new AdErr(M.glLoc,'C\'est le sens inverse d\'AGDLP : le groupe global (les personnes) entre dans le groupe de domaine local (le droit), jamais le contraire.');
   if(g.scope==='Global'&&x.scope==='Universal')throw new AdErr(M.glUni,'Un groupe global n\'accepte que des comptes et des groupes globaux de son domaine.');
   if(g.scope==='Universal'&&x.scope==='DomainLocal')throw new AdErr(M.unLoc,'Un groupe universel n\'accepte pas de groupe de domaine local.')}
  else if(!['user','computer'].includes(x.c))throw new AdErr(M.absent,'Une OU ne peut pas être membre d\'un groupe : l\'OU range, le groupe donne des droits.');
  g.m=g.m||[];if(!g.m.includes(x.i))g.m.push(x.i)},
 leave(A,g,x){if([513,515,516].includes(g.i))throw new AdErr('L’utilisateur ne peut pas être supprimé de ce groupe car il s’agit de son groupe principal',`« ${g.n} » est le groupe principal : il ne se retire pas.`);g.m=(g.m||[]).filter(i=>i!==x.i)},
 scope(A,g,s){if(g.sys)throw new AdErr(M.refus,'L\'étendue d\'un groupe système ne se change pas ici.');if(s===g.scope)return;
  if(g.scope!=='Universal'&&s!=='Universal')throw new AdErr('Le serveur n’effectuera pas l’opération demandée','On ne passe pas directement de globale à domaine local, ni l\'inverse : il faut passer par l\'étendue universelle.');
  const ms=members(A,g),of=direct(A,g);
  if(s==='Universal'&&g.scope==='Global'&&of.some(x=>x.scope==='Global'))throw new AdErr('Le serveur n’effectuera pas l’opération demandée','Ce groupe est membre d\'un autre groupe global.');
  if(s==='Universal'&&g.scope==='DomainLocal'&&ms.some(x=>x.scope==='DomainLocal'))throw new AdErr(M.unLoc,'Ce groupe contient un groupe de domaine local.');
  if(s==='Global'&&ms.some(x=>x.scope==='Universal'))throw new AdErr(M.glUni,'Ce groupe contient un groupe universel.');
  if(s==='DomainLocal'&&of.some(x=>x.scope==='Universal'))throw new AdErr('Le serveur n’effectuera pas l’opération demandée','Ce groupe est membre d\'un groupe universel.');
  g.scope=s}};

/* ---------- Ouverture de session sur le poste CLI-W11 ---------- */
function logon(A,who,p,neu){let w=String(who||'').trim().replace(/^tssr\\/i,'');const o=w.includes('@')?all(A).find(x=>x.upn&&lc(x.upn)===lc(w))||bySam(A,w.replace(/@tssr\.lan$/i,''),'user'):bySam(A,w,'user');
  const LOCK=pol(A).lock,faux={ok:0,k:'faux',m:'Le nom d\'utilisateur ou le mot de passe est incorrect. Réessayez.'};
  if(!o)return Object.assign({aide:'Aucun compte ne porte ce nom d\'ouverture de session.'},faux);
  if(o.lock)return{ok:0,k:'lock',o,m:'Le compte référencé est actuellement verrouillé et il se peut qu\'il ne soit pas possible de s\'y connecter.',aide:'Il faut déverrouiller le compte dans Active Directory.'};
  if(o.pw==null||o.pw!==p){if(o.i!==500)o.bad=(o.bad||0)+1;if(LOCK&&o.bad>=LOCK){o.lock=1;return{ok:0,k:'lock',o,ch:1,m:'Le compte référencé est actuellement verrouillé et il se peut qu\'il ne soit pas possible de s\'y connecter.',aide:`${LOCK} mots de passe faux : la stratégie de ce domaine vient de verrouiller le compte.`}}
   return Object.assign({o,ch:1,aide:LOCK?`Essai ${o.bad||1} sur ${LOCK} avant le verrouillage.`:'Dans ce domaine, aucun nombre d\'essais ne verrouille un compte : quelqu\'un peut essayer des mots de passe sans fin.'},faux)}
  if(!o.en)return{ok:0,k:'dis',o,m:'Votre compte a été désactivé. Contactez votre administrateur système.',aide:'Le mot de passe est bon, mais le compte est désactivé.'};
  if(o.exp&&o.exp<now())return{ok:0,k:'exp',o,m:'Le compte de l\'utilisateur a expiré.',aide:'La date d\'expiration du compte est passée.'};
  if(o.must){if(neu==null)return{ok:0,k:'must',o,m:'Vous devez changer le mot de passe de l\'utilisateur avant de vous connecter.'};
   const b=pwBad(A,o,neu);if(b.length||neu===o.pw)return{ok:0,k:'must',o,m:M.mdp+'.',aide:neu===o.pw?'Le nouveau mot de passe doit être différent de l\'ancien.':'Refusé : '+b.join(', et ')+'.'};
   setPw(A,o,neu);o.must=0;o.chg=now()}
  o.bad=0;o.last=now();return{ok:1,k:'ok',o,ch:1,m:'Session ouverte.'}}

return{now,cale,ROOT,DOM,PW,pol,AdErr,M,SC,CL,lc,noAcc,vide,all,get,kids,isBox,dn,canon,byDn,nDn,sid,guid,bySam,under,members,direct,allGroups,op,logon,pwBad}})();
