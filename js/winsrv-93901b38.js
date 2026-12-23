/* =====================================================================
   WINDOWS SERVER SIMULÉ, étape 1 : Active Directory
   WsAD  : l'annuaire (objets, règles, erreurs). La souris et PowerShell passent par les mêmes fonctions.
   WsPS  : petit interpréteur PowerShell (langage + applets utiles).
   Messages d'erreur : textes de Windows en français ; « aide » = explication ajoutée par l'appli.
   ===================================================================== */
const WsAD=(()=>{
const ROOT='DC=tssr,DC=lan',DOM='tssr.lan',LOCK=5;
class AdErr extends Error{constructor(m,aide,id){super(m);this.aide=aide||'';this.id=id||'ActiveDirectoryServer'}}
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
function vide(){const A={n:1100,o:{}};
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
function pwBad(A,o,p){p=String(p||'');const k=[/[a-z]/,/[A-Z]/,/\d/,/[^A-Za-z0-9]/].filter(r=>r.test(p)).length,w=[];
  if(p.length<7)w.push(`il fait ${p.length} caractère${p.length>1?'s':''} (7 au minimum)`);
  if(k<3)w.push(`il n'a que ${k} type${k>1?'s':''} de caractères sur 4 (il en faut 3 parmi minuscules, majuscules, chiffres, symboles)`);
  if(o.sam&&o.sam.length>2&&lc(p).includes(lc(o.sam)))w.push('il contient le nom d\'ouverture de session');
  else for(const t of String(o.disp||'').split(/[\s,.\-_#]+/))if(t.length>2&&lc(p).includes(lc(t))){w.push(`il contient le nom de la personne (« ${t} »)`);break}
  return w}
function setPw(A,o,p){const w=pwBad(A,o,p);if(w.length)throw new AdErr(M.mdp,'Mot de passe refusé : '+w.join(', et ')+'.','ADPasswordComplexity');o.pw=String(p);o.pwd=Date.now();o.bad=0}
const box=(A,p)=>{const o=A.o[p];if(!o||!isBox(o))throw new AdErr(M.absent,'Ce conteneur n\'existe pas.');return o};
function add(A,o){o.i=++A.n;o.cr=Date.now();A.o[o.i]=o;return o}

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
 enable(A,o){if(o.pw==null)throw new AdErr(M.mdp,'Ce compte n\'a pas de mot de passe : donne-lui en un avant de l\'activer.','ADPasswordComplexity');o.en=1},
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
  const faux={ok:0,k:'faux',m:'Le nom d\'utilisateur ou le mot de passe est incorrect. Réessayez.'};
  if(!o)return Object.assign({aide:'Aucun compte ne porte ce nom d\'ouverture de session.'},faux);
  if(o.lock)return{ok:0,k:'lock',o,m:'Le compte référencé est actuellement verrouillé et il se peut qu\'il ne soit pas possible de s\'y connecter.',aide:'Il faut déverrouiller le compte dans Active Directory.'};
  if(o.pw==null||o.pw!==p){if(o.i!==500)o.bad=(o.bad||0)+1;if(o.bad>=LOCK){o.lock=1;return{ok:0,k:'lock',o,ch:1,m:'Le compte référencé est actuellement verrouillé et il se peut qu\'il ne soit pas possible de s\'y connecter.',aide:`${LOCK} mots de passe faux : la stratégie de ce domaine vient de verrouiller le compte.`}}
   return Object.assign({o,ch:1,aide:`Essai ${o.bad||1} sur ${LOCK} avant le verrouillage.`},faux)}
  if(!o.en)return{ok:0,k:'dis',o,m:'Votre compte a été désactivé. Contactez votre administrateur système.',aide:'Le mot de passe est bon, mais le compte est désactivé.'};
  if(o.exp&&o.exp<Date.now())return{ok:0,k:'exp',o,m:'Le compte de l\'utilisateur a expiré.',aide:'La date d\'expiration du compte est passée.'};
  if(o.must){if(neu==null)return{ok:0,k:'must',o,m:'Vous devez changer le mot de passe de l\'utilisateur avant de vous connecter.'};
   const b=pwBad(A,o,neu);if(b.length||neu===o.pw)return{ok:0,k:'must',o,m:M.mdp+'.',aide:neu===o.pw?'Le nouveau mot de passe doit être différent de l\'ancien.':'Refusé : '+b.join(', et ')+'.'};
   setPw(A,o,neu);o.must=0;o.chg=Date.now()}
  o.bad=0;o.last=Date.now();return{ok:1,k:'ok',o,ch:1,m:'Session ouverte.'}}

return{ROOT,DOM,LOCK,AdErr,M,SC,CL,lc,noAcc,vide,all,get,kids,isBox,dn,canon,byDn,nDn,sid,guid,bySam,under,members,direct,allGroups,op,logon,pwBad}})();
/* ---------- PowerShell simulé : lecture, calcul, affichage ---------- */
const WsPS=(()=>{
const lc=WsAD.lc;
class PsErr extends Error{constructor(m,aide,cmd,fatal){super(m);this.aide=aide||'';this.cmd=cmd||'';this.fatal=fatal}}
class Inc extends Error{}
/* Objet PowerShell : propriétés ordonnées, lues sans tenir compte des majuscules. t = type, i = numéro dans l'annuaire */
class Obj{constructor(p,t,i){this.p=p;this.t=t||'';this.i=i}
  key(n){n=lc(n);return Object.keys(this.p).find(k=>lc(k)===n)}
  get(n){const k=this.key(n);return k==null?null:this.p[k]}
  set(n,v){const k=this.key(n);this.p[k==null?n:k]=v}}
class Sec{constructor(v){this.v=v}}
class SB{constructor(b,s){this.b=b;this.s=s}}
const KW=/^(if|foreach|while|for|function|param|try|switch|do|return|break|continue|throw)(?![\w-])/i;

/* ---------- Analyse ---------- */
class P{
 constructor(s,f){this.s=s;this.i=0;this.f=!!f}
 err(m,a){return new PsErr(m,a,'',1)}
 ws(nl){for(;;){const c=this.s[this.i];if(c===' '||c==='\t'||c==='\r'||c==='\u00a0')this.i++;else if(c==='\n'&&nl)this.i++;else if(c==='`'&&/^`[ \t]*\r?\n/.test(this.s.slice(this.i))){this.i=this.s.indexOf('\n',this.i)+1}else if(c==='`'&&/^`[ \t]*$/.test(this.s.slice(this.i)))throw new Inc();else if(c==='#'){while(this.i<this.s.length&&this.s[this.i]!=='\n')this.i++}else return}}
 eof(){return this.i>=this.s.length}
 m(r){const x=r.exec(this.s.slice(this.i));if(x)this.i+=x[0].length;return x}
 at(r){return r.test(this.s.slice(this.i))}
 need(c){this.ws(true);if(this.eof())throw new Inc();if(this.s[this.i]!==c)throw this.err(`Jeton inattendu « ${this.m(/^\S+/)[0]} » dans l'expression ou l'instruction.`,`Il manque sans doute « ${c} » juste avant.`);this.i++}
 block(end){const L=[];for(;;){this.ws(true);while(this.s[this.i]===';'){this.i++;this.ws(true)}
   if(this.eof()){if(end)throw new Inc();return L}
   if(end&&this.s[this.i]===end){this.i++;return L}
   if(/[)}\]]/.test(this.s[this.i]))throw this.err(`Jeton inattendu « ${this.s[this.i]} » dans l'expression ou l'instruction.`,'Une parenthèse ou une accolade est fermée sans avoir été ouverte.');
   L.push(this.stmt());this.ws();
   if(!this.eof()&&!/[;\n]/.test(this.s[this.i])&&this.s[this.i]!==end)throw this.err(`Jeton inattendu « ${this.m(/^\S+/)[0]} » dans l'expression ou l'instruction.`,'Vérifie les guillemets, et sépare deux commandes par ; ou un retour à la ligne.')}}
 brace(){this.need('{');return this.block('}')}
 stmt(){const k=this.at(KW)&&this.m(KW)[1].toLowerCase();
  if(k==='if'){const C=[];this.need('(');let c=this.pipe();this.need(')');C.push([c,this.brace()]);let e=null;
    for(;;){const j=this.i;this.ws(true);if(this.m(/^elseif(?=[\s(])/i)){this.need('(');c=this.pipe();this.need(')');C.push([c,this.brace()])}else if(this.m(/^else(?=[\s{])/i)){e=this.brace();break}else{this.i=j;break}}return{k:'if',C,e}}
  if(k==='foreach'){this.need('(');this.ws(true);const v=this.m(/^\$(\w+)/);if(!v)throw this.err('Nom de variable manquant après foreach.','Forme attendue : foreach ($u in $liste) { … }');this.ws(true);if(!this.m(/^in\b/i))throw this.err('« in » manquant après la variable dans la boucle foreach.','Forme attendue : foreach ($u in $liste) { … }');const e=this.pipe();this.need(')');return{k:'each',v:v[1],e,b:this.brace()}}
  if(k)throw this.err(`« ${k} » n'est pas géré par ce simulateur.`,'Il connaît if, foreach, les variables, les filtres et les applets. Pour le reste, utilise ton labo.');
  const a=this.at(/^\$\w+((?:\.\w+|\[[^\]]+\])*)\s*([+\-]?=(?!=)|\+\+|--)/);
  if(a){const v=this.m(/^\$(\w+)/)[1],path=[];let x;for(;;){if((x=this.m(/^\.(\w+)/)))path.push({k:'lit',v:x[1]});else if(this.s[this.i]==='['){this.i++;path.push(this.pipe());this.need(']')}else break}this.ws();if((x=this.m(/^(\+\+|--)/)))return{k:'set',v,path,o:x[1][0]+'=',e:{k:'lit',v:1}};const o=this.m(/^[+\-]?=/)[0];this.ws(true);if(this.eof())throw new Inc();return{k:'set',v,path,o,e:this.stmt()}}
  return this.pipe()}
 pipe(){const L=[];for(;;){this.ws(true);if(this.eof())throw new Inc();
   const c=this.s[this.i];
   if(c==='|')throw this.err('Un élément de canal vide n\'est pas autorisé.','Il faut une commande de chaque côté de la barre |.');
   L.push(!this.f&&/[A-Za-zÀ-ÿ%?.&\\_]/.test(c)&&!this.at(/^\.\d/)?this.cmd():{k:'ex',e:this.expr()});
   this.ws();let r;if((r=this.m(/^(\d|\*)?>{1,2}(&1)?/))){this.ws();if(!r[2]){const a=this.arg();if(!r[1]||r[1]==='1')L.push({k:'cmd',n:'Out-File',a:[{p:'FilePath',v:a},...(r[0].includes('>>')?[{p:'Append'}]:[])]})}this.ws()}
   if(this.s[this.i]==='|'&&this.s[this.i+1]!=='|'){this.i++;continue}
   return L.length===1&&L[0].k==='ex'?L[0].e:{k:'pipe',L}}}
 cmd(){if(this.m(/^&\s*/)){}const n=this.m(/^[^\s|;(){}"'$,`]+/);if(!n)throw this.err('Nom de commande manquant.','');const a=[];
  for(;;){this.ws();if(this.eof()||/[|;\n)}]/.test(this.s[this.i]))break;if(this.at(/^(\d|\*)?>/))break;
   let x;if((x=this.m(/^-([A-Za-z][\w]*)(:?)/))){if(x[2]){this.ws();a.push({p:x[1],v:this.arg(),c:1})}else a.push({p:x[1]});continue}
   if((x=this.m(/^@(\w+)/))){a.push({sp:x[1]});continue}
   a.push({v:this.arg()})}
  return{k:'cmd',n:n[0],a}}
 arg(){const L=[this.arg1()];for(;;){const j=this.i;this.ws();if(this.s[this.i]===','){this.i++;this.ws(true);if(this.eof())throw new Inc();L.push(this.arg1())}else{this.i=j;break}}return L.length>1?{k:'arr',L}:L[0]}
 arg1(){const s=this.s,j=this.i,c=s[j];if(this.eof())throw new Inc();
  if(c==='"'||c==="'"||c==='('||c==='{'||c==='@'||c==='$'){const v=this.post(this.prim());if(this.eof()||/[\s|;,)}]/.test(s[this.i]))return v;this.i=j}
  if(c===',')throw this.err('Expression manquante après « , ».','');
  /* mot simple, avec variables remplacées : OU=$ou,DC=… doit être entre guillemets, comme dans le vrai PowerShell */
  const Q=[];let t='';for(;;){const d=s[this.i];if(d===undefined||/[\s|;,(){}]/.test(d))break;if(d==='"'||d==="'"){const v=this.str();t&&Q.push(t);t='';Q.push(v)}else if(d==='$'&&/[\w({]/.test(s[this.i+1]||'')){t&&Q.push(t);t='';Q.push(this.dol())}else if(d==='`'){t+=s[this.i+1]||'';this.i+=2}else{t+=d;this.i++}}
  t&&Q.push(t);if(!Q.length)throw this.err(`Jeton inattendu « ${c} » dans l'expression ou l'instruction.`,'');
  if(Q.length===1&&typeof Q[0]==='string')return{k:'bare',v:Q[0]};return{k:'str',L:Q}}
 dol(){/* variable ou $( ) dans une chaîne */let x;if(this.m(/^\$\(/))return{k:'sub',b:this.block(')')};if((x=this.m(/^\$\{([^}]+)\}/)))return{k:'var',n:x[1]};x=this.m(/^\$(\w+(?::\w+)?|_)/);return{k:'var',n:x[1]}}
 str(){const s=this.s,q=s[this.i];
  const fin=()=>new PsErr(`Le terminateur ${q} est manquant dans la chaîne.`,'Un guillemet a été ouvert sans être refermé.','',1);
  this.i++;const Q=[];let t='';for(;;){const d=s[this.i];if(d===undefined)throw Object.assign(new Inc(),{q:fin()});
   if(d===q){if(s[this.i+1]===q){t+=q;this.i+=2;continue}this.i++;break}
   if(q==='"'){if(d==='`'){const e=s[this.i+1];t+=({n:'\n',t:'\t',r:'',0:'\0'})[e]??e??'';this.i+=2;continue}
    if(d==='$'&&/[\w({]/.test(s[this.i+1]||'')){t&&Q.push(t);t='';Q.push(this.dol());continue}}
   t+=d;this.i++}
  if(t||!Q.length)Q.push(t);return Q.length===1&&typeof Q[0]==='string'?{k:'lit',v:Q[0]}:{k:'str',L:Q}}
 prim(){this.ws();const s=this.s,c=s[this.i];let x;if(c===undefined)throw new Inc();
  if((x=this.m(/^@(["'])[ \t]*\r?\n/))){const e=s.indexOf('\n'+x[1]+'@',this.i-1);if(e<0)throw new Inc();const t=s.slice(this.i,Math.max(this.i,e));this.i=e+3;if(x[1]==="'")return{k:'lit',v:t};const p=new P('"'+t.replace(/"/g,'""')+'"');return p.str()}
  if(c==='"'||c==="'")return this.str();
  if((x=this.m(/^\$(true|false|null)\b/i)))return{k:'lit',v:{true:true,false:false,null:null}[lc(x[1])]};
  if(c==='$')return this.at(/^\$[\w({]/)?this.dol():(()=>{throw this.err('Jeton inattendu « $ » dans l\'expression ou l\'instruction.','Un nom de variable doit suivre le $.')})();
  if(this.m(/^@\(/))return{k:'list',b:this.block(')')};
  if(this.m(/^@\{/)){const L=[];for(;;){this.ws(true);while(s[this.i]===';'){this.i++;this.ws(true)}if(this.eof())throw new Inc();if(s[this.i]==='}'){this.i++;return{k:'hash',L}}
    let k;if(/["']/.test(s[this.i]))k=this.str();else{x=this.m(/^[\w\-]+/);if(!x)throw this.err('La clé est manquante dans la table de hachage.','Forme attendue : @{ Nom = "valeur" ; Autre = 1 }');k={k:'lit',v:x[0]}}
    this.need('=');this.ws(true);const f=this.f;this.f=false;L.push([k,this.stmt()]);this.f=f}}
  if(c==='('){this.i++;const e=this.pipe();this.need(')');return{k:'par',e}}
  if(c==='{'){this.i++;const j=this.i,f=this.f;this.f=false;let b;try{b=this.block('}')}catch(e){/* un filtre AD {Name -like "a*"} n'est pas du PowerShell : on garde le texte */if(e instanceof Inc)throw e;let n=1,k=j;while(k<s.length&&n){if(s[k]==='{')n++;if(s[k]==='}')n--;k++}if(n)throw new Inc();this.i=k;b=null}this.f=f;return{k:'sb',b,s:s.slice(j,this.i-1)}}
  if((x=this.m(/^\[([\w.]+(?:\[\])?)\]/))){const t=lc(x[1]).replace(/^system\./,'');if(this.m(/^::(\w+)/)){const n=s.slice(0,this.i).match(/::(\w+)$/)[1];let A=null;if(s[this.i]==='(')A=this.args();return{k:'stat',t,n,A}}
    return{k:'cast',t,e:this.post(this.prim())}}
  if((x=this.m(/^(\d+)\.\.(\d+)/)))return{k:'lit',v:Array.from({length:Math.min(5000,Math.abs(x[2]-x[1])+1)},(_,i)=>+x[1]+(+x[2]<+x[1]?-i:i))};
  if((x=this.m(/^(\d+(?:\.\d+)?)(kb|mb|gb)?(?![\w])/i)))return{k:'lit',v:+x[1]*({kb:1024,mb:1048576,gb:1073741824}[lc(x[2])]||1)};
  if(this.f&&(x=this.m(/^[A-Za-z][\w\-]*/)))return{k:'prop',n:x[0]};
  if(this.f&&(x=this.m(/^[^\s)}]+/)))return{k:'lit',v:x[0]};
  x=this.m(/^\S+/);throw this.err(`Jeton inattendu « ${x[0]} » dans l'expression ou l'instruction.`,/^[A-Za-z]/.test(x[0])?'Un texte dans un calcul ou une comparaison se met entre guillemets.':'')}
 args(){this.need('(');const A=[];for(;;){this.ws(true);if(this.eof())throw new Inc();if(this.s[this.i]===')'){this.i++;return A}A.push(this.expr(1));this.ws(true);if(this.s[this.i]===',')this.i++}}
 post(e){let x;for(;;){if((x=this.m(/^\.(\w+)/)))e=this.s[this.i]==='('?{k:'call',e,n:x[1],A:this.args()}:{k:'mem',e,n:x[1]};
   else if(this.s[this.i]==='['&&e.k!=='lit'&&!this.f){this.i++;const i=this.pipe();this.need(']');e={k:'idx',e,i}}else return e}}
 un(noArr){this.ws();if(this.m(/^(-not\b|!)/i))return{k:'not',e:this.un(1)};if(this.at(/^-[\d$(]/)){this.i++;return{k:'neg',e:this.un(1)}}
  if(this.s[this.i]===','){this.i++;return{k:'arr',L:[this.un(1)]}}
  const e=this.post(this.prim());if(noArr)return e;const L=[e];for(;;){const j=this.i;this.ws();if(this.s[this.i]===','){this.i++;this.ws(true);if(this.eof())throw new Inc();L.push(this.un(1))}else{this.i=j;break}}return L.length>1?{k:'arr',L}:e}
 bin(sub,re,na){let a=sub.call(this,na);for(;;){const j=this.i;this.ws();const o=this.m(re);if(!o){this.i=j;return a}this.ws(true);if(this.eof())throw new Inc();a={k:'bin',o:lc(o[0]),a,b:sub.call(this,na)}}}
 mul(na){return this.bin(this.un,/^(\*|\/|%)/,na)}
 add(na){return this.bin(this.mul,/^(\+(?!\+)|-(?![A-Za-z]))/,na)}
 fmt(na){return this.bin(this.add,/^-f(?![\w])/i,na)}
 cmp(na){return this.bin(this.fmt,/^-[ci]?(eq|ne|like|notlike|match|notmatch|gt|lt|ge|le|contains|notcontains|in|notin|split|join|replace|is)(?![\w])/i,na)}
 expr(na){return this.bin(this.cmp,/^-(and|or|xor)(?![\w])/i,na)}
}

/* ---------- Valeurs ---------- */
const p2=n=>String(n).padStart(2,'0');
const dInv=d=>`${p2(d.getMonth()+1)}/${p2(d.getDate())}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
const dFr=d=>`${p2(d.getDate())}/${p2(d.getMonth()+1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
const dLong=d=>d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+` ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
function dFmt(d,f){const J=d.toLocaleDateString('fr-FR',{weekday:'long'}),Mo=d.toLocaleDateString('fr-FR',{month:'long'});return String(f).replace(/yyyy|yy|MMMM|MM|M|dddd|dd|d|HH|H|mm|ss/g,k=>({yyyy:d.getFullYear(),yy:p2(d.getFullYear()%100),MMMM:Mo,MM:p2(d.getMonth()+1),M:d.getMonth()+1,dddd:J,dd:p2(d.getDate()),d:d.getDate(),HH:p2(d.getHours()),H:d.getHours(),mm:p2(d.getMinutes()),ss:p2(d.getSeconds())})[k])}
/* Texte d'une valeur dans une chaîne "…" */
function str(v){if(v==null)return'';if(v===true)return'True';if(v===false)return'False';if(v instanceof Date)return dInv(v);if(Array.isArray(v))return v.map(str).join(' ');
  if(v instanceof Sec)return'System.Security.SecureString';if(v instanceof SB)return v.s;
  if(v instanceof Obj)return v.t==='hash'?'System.Collections.Hashtable':v.t.startsWith('AD')&&v.get('DistinguishedName')?v.get('DistinguishedName'):'@{'+Object.entries(v.p).map(([k,x])=>k+'='+str(x)).join('; ')+'}';
  if(typeof v==='number')return String(+v.toFixed(12));return String(v)}
const bool=v=>Array.isArray(v)?(v.length>1||(v.length===1&&bool(v[0]))):v instanceof Obj||v instanceof Date||v instanceof Sec||v instanceof SB?true:!!v;
const wild=(s,p)=>new RegExp('^'+String(p).replace(/[.+^${}()|\\\]]/g,'\\$&').replace(/\*/g,'[\\s\\S]*').replace(/\?/g,'[\\s\\S]')+'$','i').test(s);
function num(v){if(v==null||v===false)return 0;if(v===true)return 1;if(typeof v==='number')return v;const t=String(v).trim();if(t===''||isNaN(+t))throw new PsErr(`Impossible de convertir la valeur « ${str(v)} » en type « System.Int32 ». Erreur : « Le format de la chaîne d'entrée est incorrect. »`,'Ce texte n\'est pas un nombre.');return +t}
function toDate(v){if(v instanceof Date)return v;let m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(String(v).trim()),d;
  if(m)d=new Date(+m[3],m[2]-1,+m[1],+m[4]||0,+m[5]||0,+m[6]||0);else if((m=/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(String(v).trim())))d=new Date(+m[1],m[2]-1,+m[3],+m[4]||0,+m[5]||0,+m[6]||0);
  if(!d||isNaN(d))throw new PsErr(`Impossible de convertir la valeur « ${str(v)} » en type « System.DateTime ». Erreur : « La chaîne n'a pas été reconnue comme DateTime valide. »`,'Écris la date sous la forme "31/12/2026" ou "2026-12-31".');return d}
function comp(a,b){/* le type de gauche décide */if(a instanceof Date||b instanceof Date){if(a==null||b==null)return a==b?0:a==null?-1:1;const x=+toDate(a),y=+toDate(b);return x-y}
  if(typeof a==='number'){if(b==null||b==='')return b===''&&a===0?0:1;return a-num(b)}if(typeof a==='boolean')return (a?1:0)-(bool(b)?1:0);
  if(a==null)return b==null?0:-1;if(b==null)return 1;const x=lc(str(a)),y=lc(str(b));return x===y?0:x.localeCompare(y,'fr')<0?-1:1}
function cmp1(o,a,b){switch(o){case'eq':return comp(a,b)===0;case'ne':return comp(a,b)!==0;case'gt':return comp(a,b)>0;case'lt':return comp(a,b)<0;case'ge':return comp(a,b)>=0;case'le':return comp(a,b)<=0;
  case'like':return wild(str(a),str(b));case'notlike':return !wild(str(a),str(b));case'match':case'notmatch':{let r;try{r=new RegExp(str(b),'i')}catch(e){throw new PsErr(`Analyse de « ${str(b)} » : expression régulière incorrecte.`,'')}return r.test(str(a))===(o==='match')}}}
function binop(o,a,b){const c=o.replace(/^-(c|i)(?=(eq|ne|like|notlike|match|notmatch|gt|lt|ge|le|contains|notcontains|in|notin|split|join|replace)$)/,'-').slice(1);
  if(o==='+'){if(Array.isArray(a))return a.concat(b);if(typeof a==='string')return a+str(b);if(a instanceof Obj&&a.t==='hash'&&b instanceof Obj){return new Obj(Object.assign({},a.p,b.p),'hash')}if(a==null)return b;return num(a)+num(b)}
  if(o==='-'){if(a instanceof Date)return b instanceof Date?new Obj({Days:Math.trunc((a-b)/864e5),Hours:Math.trunc((a-b)/36e5)%24,TotalDays:(a-b)/864e5},'TimeSpan'):new Date(+a-num(b)*864e5);return num(a)-num(b)}
  if(o==='*'){if(typeof a==='string')return a.repeat(Math.max(0,num(b)));return num(a)*num(b)}
  if(o==='/'||o==='%'){const y=num(b);if(!y)throw new PsErr('Tentative de division par zéro.','');return o==='/'?num(a)/y:num(a)%y}
  if(c==='f'){const L=[].concat(b);return str(a).replace(/\{(\d+)(?::([^}]+))?\}/g,(z,i,f)=>f&&/^[dD]?(\d+)$/.test(f)&&/^[dD0]/.test(f)?str(L[i]).padStart(/^[dD]/.test(f)?+f.slice(1):f.length,'0'):f&&L[i] instanceof Date?dFmt(L[i],f):str(L[i]))}
  if(c==='split')return[].concat(a).flatMap(x=>str(x).split(new RegExp([].concat(b).map(str)[0],'i')));if(c==='join')return[].concat(a==null?[]:a).map(str).join(str(b));
  if(c==='replace'){const[x,y]=[].concat(b).map(str),f=z=>str(z).replace(new RegExp(x,'gi'),y||'');return Array.isArray(a)?a.map(f):f(a)}
  if(c==='contains'||c==='notcontains')return[].concat(a==null?[]:a).some(x=>comp(x,b)===0)===(c==='contains');if(c==='in'||c==='notin')return[].concat(b==null?[]:b).some(x=>comp(a,x)===0)===(c==='in');
  if(c==='is')return false;
  if(Array.isArray(a))return a.filter(x=>cmp1(c,x,b));return cmp1(c,a,b)}
function member(v,n){const l=lc(n);if(v==null)return l==='count'?0:null;
  if(Array.isArray(v)){if(l==='count'||l==='length')return v.length;const r=v.map(x=>member(x,n)).filter(x=>x!=null);return r.length?r.length===1?r[0]:r:null}
  if(l==='count'&&!(v instanceof Obj&&v.key('count')))return v instanceof Obj&&v.t==='hash'?Object.keys(v.p).length:1;
  if(v instanceof Obj)return v.get(n);
  if(typeof v==='string')return l==='length'?v.length:null;
  if(v instanceof Date)return({year:v.getFullYear(),month:v.getMonth()+1,day:v.getDate(),hour:v.getHours(),minute:v.getMinutes(),dayofweek:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][v.getDay()]})[l]??null;return null}
function method(v,n,A){const l=lc(n);if(v==null)throw new PsErr('Impossible d’appeler une méthode dans une expression Null.','La variable est vide.');
  if(v instanceof Date){const d=new Date(+v),k=/^add/.test(l)?num(A[0]||0):0;switch(l){case'adddays':return new Date(+v+k*864e5);case'addhours':return new Date(+v+k*36e5);case'addminutes':return new Date(+v+k*6e4);case'addmonths':d.setMonth(d.getMonth()+k);return d;case'addyears':d.setFullYear(d.getFullYear()+k);return d;case'tostring':return A.length?dFmt(v,A[0]):dFr(v);case'toshortdatestring':return dFmt(v,'dd/MM/yyyy')}}
  if(l==='tostring')return str(v);
  if(typeof v==='string')switch(l){case'tolower':return v.toLowerCase();case'toupper':return v.toUpperCase();case'trim':return v.trim();case'length':return v.length;case'replace':return v.split(str(A[0])).join(str(A[1]));case'contains':return v.includes(str(A[0]));case'startswith':return v.startsWith(str(A[0]));case'endswith':return v.endsWith(str(A[0]));case'split':return v.split(A.length?str(A[0]):/\s/);case'indexof':return v.indexOf(str(A[0]));case'padleft':return v.padStart(num(A[0]),A[1]?str(A[1]):' ');
    case'substring':{const a=num(A[0]),b=A.length>1?num(A[1]):v.length-a;if(a>v.length||a+b>v.length||a<0||b<0)throw new PsErr(`Exception lors de l'appel de « Substring » avec « ${A.length} » argument(s) : « L'index et la longueur doivent faire référence à un emplacement situé dans la chaîne. »`,'Le texte est plus court que ce que tu demandes.');return v.substr(a,b)}}
  if(v instanceof Obj&&v.t==='hash')switch(l){case'add':v.set(str(A[0]),A[1]);return undefined;case'containskey':return v.key(str(A[0]))!=null;case'remove':delete v.p[v.key(str(A[0]))];return undefined}
  if(Array.isArray(v)&&l==='contains')return v.some(x=>comp(x,A[0])===0);
  throw new PsErr(`Échec lors de l'appel de la méthode, car elle ne contient pas de méthode nommée « ${n} ».`,'Cette méthode n\'existe pas, ou le simulateur ne la connaît pas.')}

/* ---------- Affichage ---------- */
const cell=v=>v==null?'':typeof v==='number'?str(v).replace('.',','):v instanceof Date?dFr(v):Array.isArray(v)?'{'+v.slice(0,4).map(str).join(', ')+(v.length>4?'...':'')+'}':str(v).replace(/\s*\n\s*/g,' ');
const W=118;
function table(L,cols){const C=cols||[...new Set(L.slice(0,1).flatMap(o=>Object.keys(o.p)))];const R=L.map(o=>C.map(c=>o instanceof Obj?o.get(c):null));
  const right=C.map((c,i)=>{const x=R.map(r=>r[i]).find(z=>z!=null);return typeof x==='number'||typeof x==='boolean'});
  let w=C.map((c,i)=>Math.max(c.length,...R.map(r=>cell(r[i]).length)));let tot=w.reduce((a,b)=>a+b+1,0);while(tot>W){const m=w.indexOf(Math.max(...w));if(w[m]<12)break;const cut=Math.min(tot-W,w[m]-Math.max(11,...w.filter((_,i)=>i!==m)));w[m]-=Math.max(1,cut);tot=w.reduce((a,b)=>a+b+1,0)}
  const f=(t,i)=>{if(t.length>w[i])t=t.slice(0,w[i]-3)+'...';return right[i]?t.padStart(w[i]):t.padEnd(w[i])},ln=r=>r.map(f).join(' ').replace(/\s+$/,'');
  return['',ln(C),ln(C.map((c,i)=>'-'.repeat(c.length))),...R.map(r=>ln(r.map(cell))),''].join('\n')}
function list(L,cols){return L.map(o=>{const C=cols||Object.keys(o.p),w=Math.max(...C.map(c=>c.length));return'\n'+C.map(c=>c.padEnd(w)+' : '+cell(o.get(c))).join('\n')}).join('\n')+'\n'}
const LISTY=/^(ADUser|ADGroup|ADOrganizationalUnit|ADPrincipal|ADAccount|ADComputer|ADDomain|ADPolicy|Measure)$/;
function show(L){/* regroupe les objets de même forme, comme le fait la console */let out=[],i=0;while(i<L.length){const v=L[i];if(v==null){i++;continue}
   if(v instanceof Obj){if(v.t==='fmt'){out.push(v.s);i++;continue}
     const sig=o=>o instanceof Obj?o.t+'|'+Object.keys(o.p).join():'';const G=[];while(i<L.length&&sig(L[i])===sig(v))G.push(L[i++]);
     if(v.t==='hash')for(const h of G)out.push(table(Object.entries(h.p).map(([k,x])=>new Obj({Name:k,Value:x}))));
     else if(!Object.keys(v.p).length)out.push('');else out.push(LISTY.test(v.t)||Object.keys(v.p).length>4?list(G):table(G))}
   else{out.push(v instanceof Date?'\n'+dLong(v)+'\n':v instanceof SB?v.s:typeof v==='number'?str(v).replace('.',','):str(v));i++}}
  return out.join('\n')}
return{PsErr,Inc,Obj,Sec,SB,P,str,bool,wild,num,toDate,comp,binop,member,method,table,list,show,cell,dFmt,dFr,lc}})();
/* ---------- PowerShell simulé : exécution et applets ---------- */
const WsSh=(()=>{
const {PsErr,Inc,Obj,Sec,SB,P,str,bool,wild,num,toDate,comp,binop,member,method,table,list,show,dFmt,dFr,lc}=WsPS,D=WsAD,{AdErr}=D;
const day=864e5,MAXAGE=42;
const pwExp=o=>!!(o.pw!=null&&!o.never&&!o.must&&o.pwd&&Date.now()-o.pwd>MAXAGE*day);
/* Propriétés : [nom, lecture] ; les premières sont chargées d'office, les autres demandent -Properties */
const dt=v=>v?new Date(v):null;
const DEF={
 user:['DistinguishedName','Enabled','GivenName','Name','ObjectClass','ObjectGUID','SamAccountName','SID','Surname','UserPrincipalName'],
 group:['DistinguishedName','GroupCategory','GroupScope','Name','ObjectClass','ObjectGUID','SamAccountName','SID'],
 ou:['DistinguishedName','Name','ObjectClass','ObjectGUID'],
 computer:['DistinguishedName','DNSHostName','Enabled','Name','ObjectClass','ObjectGUID','SamAccountName','SID','UserPrincipalName'],
 obj:['DistinguishedName','Name','ObjectClass','ObjectGUID']};
const PR={
 DistinguishedName:(A,o)=>D.dn(A,o),Name:(A,o)=>o.n,ObjectGUID:(A,o)=>D.guid(o),ObjectClass:(A,o)=>({ou:'organizationalUnit',cont:'container',dom:'domainDNS'})[o.c]||o.c,
 SamAccountName:(A,o)=>o.sam,SID:(A,o)=>D.sid(o),Enabled:(A,o)=>!!o.en,GivenName:(A,o)=>o.given||null,Surname:(A,o)=>o.sur||null,UserPrincipalName:(A,o)=>o.upn||null,
 GroupCategory:(A,o)=>o.cat,GroupScope:(A,o)=>o.scope,DNSHostName:(A,o)=>o.n+'.tssr.lan',
 AccountExpirationDate:(A,o)=>dt(o.exp),AccountLockoutTime:(A,o)=>o.lock?new Date(Date.now()-6e5):null,BadLogonCount:(A,o)=>o.bad||0,CannotChangePassword:(A,o)=>!!o.cant,CanonicalName:(A,o)=>D.canon(A,o),
 City:(A,o)=>o.city||null,Company:(A,o)=>o.co||null,Created:(A,o)=>dt(o.cr),Department:(A,o)=>o.dep||null,Description:(A,o)=>o.desc||null,DisplayName:(A,o)=>o.disp||null,EmailAddress:(A,o)=>o.mail||null,
 LastLogonDate:(A,o)=>o.last?new Date(o.last):null,LockedOut:(A,o)=>!!o.lock,Manager:(A,o)=>o.mgr&&A.o[o.mgr]?D.dn(A,A.o[o.mgr]):null,MemberOf:(A,o)=>D.direct(A,o).filter(g=>![513,515,516].includes(g.i)).map(g=>D.dn(A,g)),
 Members:(A,o)=>D.members(A,o).filter(()=>o.i!==513).map(x=>D.dn(A,x)),Office:(A,o)=>o.office||null,OfficePhone:(A,o)=>o.tel||null,OperatingSystem:(A,o)=>o.os||null,PasswordExpired:(A,o)=>!!o.must||pwExp(o),PasswordLastSet:(A,o)=>o.must?null:dt(o.pwd),
 PasswordNeverExpires:(A,o)=>!!o.never,ProtectedFromAccidentalDeletion:(A,o)=>!!o.prot,Title:(A,o)=>o.title||null,whenCreated:(A,o)=>dt(o.cr)};
const EXT={user:['AccountExpirationDate','AccountLockoutTime','BadLogonCount','CannotChangePassword','CanonicalName','City','Company','Created','Department','Description','DisplayName','EmailAddress','LastLogonDate','LockedOut','Manager','MemberOf','Office','OfficePhone','PasswordExpired','PasswordLastSet','PasswordNeverExpires','Title','whenCreated'],
 group:['CanonicalName','Created','Description','MemberOf','Members','whenCreated'],ou:['CanonicalName','Created','Description','ProtectedFromAccidentalDeletion','whenCreated'],computer:['CanonicalName','Created','Description','LastLogonDate','MemberOf','OperatingSystem','whenCreated'],obj:['CanonicalName','Created','Description','ProtectedFromAccidentalDeletion','whenCreated']};
const LDAP={samaccountname:'SamAccountName',sn:'Surname',mail:'EmailAddress',l:'City',physicaldeliveryofficename:'Office',telephonenumber:'OfficePhone',cn:'Name',objectguid:'ObjectGUID',whencreated:'whenCreated',mailaddress:'EmailAddress'};
const kindOf=o=>DEF[o.c]?o.c:'obj',TY={user:'ADUser',group:'ADGroup',ou:'ADOrganizationalUnit',computer:'ADComputer',obj:'ADObject'};
const propName=(k,n)=>[...DEF[k],...EXT[k]].find(x=>lc(x)===lc(n))||LDAP[lc(n)];
function mk(A,o,k,ex){k=k||kindOf(o);let N=[...DEF[k]];for(const x of [].concat(ex||[])){if(x==='*'){N.push(...EXT[k]);continue}const p=propName(k,x);if(!p)throw new PsErr('Une ou plusieurs propriétés ne sont pas valides.\nNom du paramètre : '+x,'Cette propriété n\'existe pas, ou le simulateur ne la connaît pas. Exemples : '+EXT[k].slice(8,14).join(', ')+'.');N.push(p)}
  N=[...new Set(N)].sort((a,b)=>lc(a)<lc(b)?-1:1);const p={};for(const n of N)p[n]=PR[n](A,o);return new Obj(p,TY[k],o.i)}
const princ=(A,o)=>new Obj({distinguishedName:D.dn(A,o),name:o.n,objectClass:o.c,objectGUID:D.guid(o),SamAccountName:o.sam,SID:D.sid(o)},'ADPrincipal',o.i);
const acct=(A,o)=>{const p={};for(const n of ['AccountExpirationDate','DistinguishedName','Enabled','LastLogonDate','LockedOut','Name','ObjectClass','ObjectGUID','PasswordExpired','PasswordNeverExpires','SamAccountName','SID','UserPrincipalName'])p[n]=PR[n](A,o);return new Obj(p,'ADAccount',o.i)};
const F={Description:'desc',Department:'dep',Title:'title',GivenName:'given',Surname:'sur',DisplayName:'disp',EmailAddress:'mail',Office:'office',OfficePhone:'tel',Company:'co',City:'city'};
const LF={description:'desc',department:'dep',title:'title',givenname:'given',sn:'sur',displayname:'disp',mail:'mail',physicaldeliveryofficename:'office',telephonenumber:'tel',company:'co',l:'city'};

/* Identité → objet : nom d'ouverture de session, DN, GUID, SID ou objet */
function find(A,v,c,mot){let o;if(Array.isArray(v))v=v[0];if(v instanceof Obj){o=v.i!=null?A.o[v.i]:null;if(!o){const s=v.get('SamAccountName')||v.get('DistinguishedName');if(s)return find(A,s,c,mot)}}
  else{const s=str(v);o=/=/.test(s)?D.byDn(A,s):null;if(!o&&c!=='ou'&&c!=='any')o=D.bySam(A,s)||(c==='computer'&&D.bySam(A,s+'$'));if(!o)o=D.all(A).find(x=>D.guid(x)===lc(s)||(x.sam&&D.sid(x)===s))}
  const ok=o&&(!c||c==='any'||(Array.isArray(c)?c.includes(o.c):o.c===c));if(ok)return o;
  const s=v instanceof Obj?str(v):str(v);let h='';const q=lc(s);
  if(c==='ou'||c==='any'){h=/=/.test(s)?bad(A,s):'Une OU ou un objet se désigne ici par son nom complet (DN), par exemple "OU=Compta,DC=tssr,DC=lan". Le nom seul ne suffit pas.'}
  else if(/=/.test(s))h=bad(A,s);
  else if(o)h=`« ${s} » existe, mais c'est ${({user:'un utilisateur',group:'un groupe',computer:'un ordinateur'})[o.c]||'un autre type d\'objet'}.`;
  else{const n=D.all(A).find(x=>x.sam&&(lc(x.n)===q||lc(x.upn)===q||D.noAcc(x.n)===D.noAcc(s)));h=n?`« ${s} » est le ${lc(n.upn)===q?'nom UPN':'nom affiché'}. -Identity attend le nom d'ouverture de session : ${n.sam}.`:'Aucun objet ne porte ce nom d\'ouverture de session. Cherche-le avec Get-AD'+(c==='group'?'Group':'User')+' -Filter "Name -like \'*…*\'".'}
  throw new AdErr(`Impossible de trouver un objet avec l'identité « ${s} » sous « ${D.ROOT} ».`,h,'ADIdentityNotFound')}
function bad(A,s){/* où le DN casse */const L=s.split(/,(?=\s*(?:OU|CN|DC)=)/i).map(x=>x.trim());if(!/dc=tssr,dc=lan$/.test(D.nDn(s)))return'Le chemin doit se terminer par DC=tssr,DC=lan.';
  for(let i=L.length-3;i>=0;i--){const d=L.slice(i).join(',');if(!D.byDn(A,d)){const alt=/^ou=/i.test(L[i])?'CN=':'OU=';return D.byDn(A,[alt+L[i].slice(3),...L.slice(i+1)].join(','))?`Ici, il faut écrire ${alt}${L[i].slice(3)} : OU= pour une unité d'organisation, CN= pour un conteneur, un compte ou un groupe.`:`« ${L[i]} » n'existe pas à cet endroit. Le chemin se lit de droite à gauche : la racine d'abord, l'objet en dernier.`}}return'Vérifie les virgules et l\'orthographe du chemin.'}
function path(A,v){const o=D.byDn(A,str(v));if(!o||!D.isBox(o))throw new AdErr(D.M.absent,/=/.test(str(v))?(o?'Ce chemin désigne un objet, pas un conteneur.':bad(A,str(v))):'Le chemin s\'écrit en entier, par exemple "OU=Compta,DC=tssr,DC=lan".');return o}

/* ---------- Applets ----------
   Paramètres : Nom:type puis ! obligatoire, chiffre = position, < = reçoit le canal, =alias.
   s texte, l liste, b booléen, w commutateur, x mot de passe sécurisé, d date, n nombre, o tout, f script */
const C={};
const def=(n,par,run,x)=>{const L=par?par.split(' ').map(t=>{const m=/^(\w+):([slbwxdnof])(!?)(\d?)(<?)(?:=([\w,]+))?$/.exec(t);if(!m)throw new Error(n+' '+t);return{n:m[1],t:m[2],req:!!m[3],pos:m[4]===''?null:+m[4],pipe:!!m[5],al:(m[6]||'').split(',').filter(Boolean)}}):[];C[lc(n)]=Object.assign({n,P:L,run},x)};
const SCOPES=['DomainLocal','Global','Universal'],CATS=['Distribution','Security'];
const enu=(v,L,p)=>{const x=L.find(y=>lc(y)===lc(v));if(!x)throw new PsErr(`Impossible de lier le paramètre « ${p} ». Impossible de convertir la valeur « ${v} » en type attendu.`,'Valeurs possibles : '+L.join(', ')+'.');return x};
const ADQ='Filter:s Identity:o0< SearchBase:s SearchScope:s Properties:l ResultSetSize:n LDAPFilter:s';
/* Filtre AD : Name -like "a*" -and Enabled -eq $true */
async function filt(sh,txt,k,A){const T=str(txt).trim();if(T==='*')return()=>true;let ast;try{const p=new P(T,1);ast=p.pipe();p.ws(true);if(!p.eof())throw new PsErr('x')}catch(e){throw new PsErr(`Erreur lors de l'analyse de la requête : « ${T} ».`,'Forme attendue : -Filter "Department -eq \'Compta\'" ou -Filter * pour tout prendre.')}
  const names=[];const ev=async(n,o)=>{switch(n.k){case'prop':{if(/^(true|false)$/i.test(n.n))return{v:/^true$/i.test(n.n)};const p=propName(k,n.n);if(!p)throw new PsErr(`Erreur lors de l'analyse de la requête : « ${T} ». Propriété « ${n.n} » inconnue.`,'Un texte cherché se met entre apostrophes : "Department -eq \'Compta\'". Exemples de propriétés : Name, SamAccountName, Department, Enabled.');names.push(p);return{v:PR[p](A,o),p}}
    case'par':return ev(n.e,o);case'not':return{v:!(await ev(n.e,o)).v};
    case'bin':{if(n.o==='-and')return{v:(await ev(n.a,o)).v&&(await ev(n.b,o)).v};if(n.o==='-or')return{v:(await ev(n.a,o)).v||(await ev(n.b,o)).v};
      const a=await ev(n.a,o),b=await ev(n.b,o);if(!a.p)throw new PsErr(`Erreur lors de l'analyse de la requête : « ${T} ».`,'À gauche, il faut un nom de propriété sans $_ ni guillemets : Name, Department, Enabled…');
      if(b.v==null)throw new PsErr(`Erreur lors de l'analyse de la requête : « ${T} ». Comparaison avec une valeur vide.`,'Dans -Filter, on ne compare pas avec $null. Pour un champ vide : -Filter "Department -notlike \'*\'".');
      let y=b.v;if(typeof a.v==='boolean'&&typeof y==='string')y=/^true$/i.test(y);if(/^-(eq|ne)$/.test(n.o)&&typeof y==='string'&&/^\*|\*$/.test(y))sh.tip('Avec -eq, l\'étoile n\'est pas un joker : utilise -like.');
      if(a.v==null)return{v:/^-(ne|notlike)$/.test(n.o)};const op=n.o;if(!/^-(eq|ne|like|notlike|gt|lt|ge|le)$/.test(op))throw new PsErr(`Erreur lors de l'analyse de la requête : « ${T} ». Opérateur non pris en charge : « ${op} ».`,'Dans -Filter : -eq, -ne, -like, -notlike, -gt, -lt, -ge, -le, -and, -or. Pour -match, utilise Where-Object après la barre |.');
      if(Array.isArray(a.v))return{v:a.v.some(z=>binop(op,z,y))};return{v:binop(op,a.v,y)}}
    default:return{v:await sh.ev(n)}}};
  return async o=>bool((await ev(ast,o)).v)}
const getAd=(cls,name)=>async(a,c)=>{const A=c.A,k=cls==='obj'?null:cls,ok=o=>cls==='obj'?o.c!=='dom':o.c===cls;
  if(a.LDAPFilter!=null)throw new PsErr('Les filtres LDAP ne sont pas gérés par ce simulateur.','Utilise -Filter.');
  if(a.Identity!=null)return mk(A,find(A,a.Identity,cls==='obj'?'any':cls),k,a.Properties);
  if(a.Filter==null){a.Filter=await c.sh.ask({p:'Applet de commande '+name+' à la position 1 du pipeline de la commande\nFournissez des valeurs pour les paramètres suivants :\n(Tapez !? pour obtenir de l\'aide.)\nFilter: '})}
  const f=await filt(c.sh,a.Filter,k||'obj',A),b=a.SearchBase!=null?path(A,a.SearchBase):null,one=/^onelevel$/i.test(a.SearchScope||'');const R=[];
  for(const o of D.all(A)){if(!ok(o)||(b&&(one?o.p!==b.i:!D.under(A,o,b.i))))continue;if(await f(o))R.push(o)}
  return R.slice(0,a.ResultSetSize||1e9).map(o=>mk(A,o,k,a.Properties))};
def('Get-ADUser',ADQ,getAd('user','Get-ADUser'));def('Get-ADGroup',ADQ,getAd('group','Get-ADGroup'));def('Get-ADOrganizationalUnit',ADQ,getAd('ou','Get-ADOrganizationalUnit'));def('Get-ADComputer',ADQ,getAd('computer','Get-ADComputer'));def('Get-ADObject',ADQ,getAd('obj','Get-ADObject'));
const UF='Description:s Department:s Title:s GivenName:s Surname:s DisplayName:s EmailAddress:s Office:s OfficePhone:s Company:s City:s UserPrincipalName:s SamAccountName:s Enabled:b ChangePasswordAtLogon:b PasswordNeverExpires:b CannotChangePassword:b AccountExpirationDate:d Manager:o';
const fields=(a,f={})=>{for(const k in F)if(a[k]!=null)f[F[k]]=a[k];return f};
def('New-ADUser','Name:s!0 Path:s AccountPassword:x '+UF+' OtherAttributes:o Type:s',async(a,c)=>{const A=c.A,p=a.Path!=null?path(A,a.Path).i:5;
  if(!await c.should(`CN=${a.Name},${p===5?'CN=Users,'+D.ROOT:a.Path}`,'New'))return;
  const f=fields(a,{n:a.Name,p,sam:a.SamAccountName||a.Name,upn:a.UserPrincipalName||'',must:a.ChangePasswordAtLogon?1:0,never:a.PasswordNeverExpires?1:0,cant:a.CannotChangePassword?1:0,en:a.Enabled?1:0,pw:a.AccountPassword?a.AccountPassword.v:null});
  if(a.AccountExpirationDate)f.exp=+a.AccountExpirationDate;if(a.OtherAttributes instanceof Obj)for(const k in a.OtherAttributes.p){const x=LF[lc(k)];if(x)f[x]=str(a.OtherAttributes.p[k])}
  const n0=A.n;try{const o=D.op.user(A,f);if(a.Manager)o.mgr=find(A,a.Manager,'user').i;
   if(!a.SamAccountName)c.sh.tip(`Sans -SamAccountName, le nom d'ouverture de session est devenu « ${o.sam} ».`);if(a.Path==null)c.sh.tip('Sans -Path, le compte est créé dans le conteneur Users.');
   if(!a.AccountPassword)c.sh.tip('Sans -AccountPassword, le compte est créé sans mot de passe et désactivé.');else if(!a.Enabled)c.sh.tip('Le compte a un mot de passe, mais il est désactivé : il manque -Enabled $true.');
   return a.PassThru?mk(A,o):undefined}catch(e){if(e instanceof AdErr&&A.n>n0)e.aide+=' Attention : le compte a quand même été créé, désactivé. Corrige-le avec Set-ADAccountPassword puis Enable-ADAccount.';throw e}},{pn:1});
def('Set-ADUser','Identity:o!0< '+UF+' Clear:l Replace:o Add:o Remove:o',async(a,c)=>{const A=c.A,o=find(A,a.Identity,'user');if(!await c.should(D.dn(A,o),'Set'))return;
  if(a.SamAccountName!=null){const s=a.SamAccountName;const d=D.bySam(A,s);if(d&&d.i!==o.i)throw new AdErr(D.M.compte,`« ${s} » est déjà pris par « ${d.n} ».`);o.sam=s}
  if(a.UserPrincipalName!=null){const u=a.UserPrincipalName;if(D.all(A).some(x=>x.i!==o.i&&x.upn&&lc(x.upn)===lc(u)))throw new AdErr('L’opération a échoué, car la valeur UPN fournie pour ajout/modification n’est pas unique à l’échelle de la forêt','Ce nom UPN est déjà pris.');o.upn=u}
  fields(a,o);if(a.Replace instanceof Obj)for(const k in a.Replace.p){const x=LF[lc(k)];if(x)o[x]=str(a.Replace.p[k]);else throw new PsErr(`L'attribut « ${k} » n'est pas géré par ce simulateur.`,'')}
  for(const k of a.Clear||[]){const x=LF[lc(k)]||(F[Object.keys(F).find(z=>lc(z)===lc(k))]);if(!x)throw new PsErr(`L'attribut « ${k} » n'est pas géré par ce simulateur.`,'');delete o[x]}
  if(a.PasswordNeverExpires!=null)D.op.never(A,o,a.PasswordNeverExpires);if(a.ChangePasswordAtLogon!=null)D.op.must(A,o,a.ChangePasswordAtLogon);if(a.CannotChangePassword!=null)o.cant=a.CannotChangePassword?1:0;
  if(a.AccountExpirationDate)o.exp=+a.AccountExpirationDate;if(a.Manager)o.mgr=find(A,a.Manager,'user').i;if(a.Enabled!=null)D.op[a.Enabled?'enable':'disable'](A,o);if(a.PassThru)return mk(A,o)});
const rem=(cls,rec)=>async(a,c)=>{const A=c.A,o=find(A,a.Identity,cls);const chk=JSON.parse(JSON.stringify(A));if(cls!=='any')D.op.suppr(chk,chk.o[o.i],a.Recursive);if(!await c.should(D.dn(A,o),'Remove',1))return;D.op.suppr(A,o,a.Recursive)};
def('Remove-ADUser','Identity:o!0<',rem('user'),{cf:1});def('Remove-ADGroup','Identity:o!0<',rem('group'),{cf:1});def('Remove-ADOrganizationalUnit','Identity:o!0< Recursive:w',rem('ou'),{cf:1});def('Remove-ADObject','Identity:o!0< Recursive:w',rem('any'),{cf:1});
def('New-ADGroup','Name:s!0 GroupScope:s!1 GroupCategory:s SamAccountName:s Path:s Description:s DisplayName:s',async(a,c)=>{const A=c.A,p=a.Path!=null?path(A,a.Path).i:5;const scope=enu(a.GroupScope,SCOPES,'GroupScope'),cat=a.GroupCategory?enu(a.GroupCategory,CATS,'GroupCategory'):'Security';if(!await c.should(`CN=${a.Name},…`,'New'))return;
  const o=D.op.group(A,{n:a.Name,sam:a.SamAccountName,p,scope,cat,desc:a.Description});if(a.Path==null)c.sh.tip('Sans -Path, le groupe est créé dans le conteneur Users.');if(a.PassThru)return mk(A,o)},{pn:1});
def('Set-ADGroup','Identity:o!0< Description:s GroupScope:s GroupCategory:s SamAccountName:s DisplayName:s',async(a,c)=>{const A=c.A,o=find(A,a.Identity,'group');if(!await c.should(D.dn(A,o),'Set'))return;if(a.GroupScope)D.op.scope(A,o,enu(a.GroupScope,SCOPES,'GroupScope'));if(a.GroupCategory)o.cat=enu(a.GroupCategory,CATS,'GroupCategory');if(a.Description!=null)o.desc=a.Description;if(a.SamAccountName)o.sam=a.SamAccountName});
def('Get-ADGroupMember','Identity:o!0< Recursive:w',(a,c)=>{const A=c.A,g=find(A,a.Identity,'group'),R=new Map();const go=(x,s)=>{for(const m of D.members(A,x)){if(a.Recursive&&m.c==='group'){if(!s.has(m.i)){s.add(m.i);go(m,s)}}else R.set(m.i,m)}};go(g,new Set([g.i]));return [...R.values()].map(o=>princ(A,o))});
const ppl=(A,L)=>[].concat(L).map(x=>{try{return find(A,x,['user','group','computer'])}catch(e){if(e instanceof AdErr&&typeof x==='string'&&!/=/.test(x)){const n=D.all(A).find(y=>y.sam&&lc(y.n)===lc(x));if(n)e.aide=`« ${x} » est le nom affiché. -Members attend le nom d'ouverture de session : ${n.sam}.`}throw e}});
def('Add-ADGroupMember','Identity:o!0< Members:l!1',async(a,c)=>{const A=c.A,g=find(A,a.Identity,'group'),L=ppl(A,a.Members);if(!await c.should(D.dn(A,g),'Set'))return;L.forEach(x=>D.op.join(A,g,x))});
def('Remove-ADGroupMember','Identity:o!0< Members:l!1',async(a,c)=>{const A=c.A,g=find(A,a.Identity,'group'),L=ppl(A,a.Members);if(!await c.should(D.dn(A,g),'Set',1))return;L.forEach(x=>D.op.leave(A,g,x))},{cf:1});
def('Add-ADPrincipalGroupMembership','Identity:o!0< MemberOf:l!1',async(a,c)=>{const A=c.A,x=find(A,a.Identity,['user','group','computer']);const G=a.MemberOf.map(g=>find(A,g,'group'));if(!await c.should(D.dn(A,x),'Set'))return;G.forEach(g=>D.op.join(A,g,x))});
def('Remove-ADPrincipalGroupMembership','Identity:o!0< MemberOf:l!1',async(a,c)=>{const A=c.A,x=find(A,a.Identity,['user','group','computer']);const G=a.MemberOf.map(g=>find(A,g,'group'));if(!await c.should(D.dn(A,x),'Set',1))return;G.forEach(g=>D.op.leave(A,g,x))},{cf:1});
def('Get-ADPrincipalGroupMembership','Identity:o!0<',(a,c)=>{const A=c.A,x=find(A,a.Identity,['user','group','computer']);return D.direct(A,x).sort((p,q)=>(q.i===513)-(p.i===513)).map(g=>new Obj({distinguishedName:D.dn(A,g),GroupCategory:g.cat,GroupScope:g.scope,name:g.n,objectClass:'group',objectGUID:D.guid(g),SamAccountName:g.sam,SID:D.sid(g)},'ADGroup',g.i))});
def('New-ADOrganizationalUnit','Name:s!0 Path:s ProtectedFromAccidentalDeletion:b Description:s DisplayName:s',async(a,c)=>{const A=c.A,p=a.Path!=null?path(A,a.Path).i:1;if(!await c.should(`OU=${a.Name},${a.Path||D.ROOT}`,'New'))return;const o=D.op.ou(A,{n:a.Name,p,prot:a.ProtectedFromAccidentalDeletion==null?1:a.ProtectedFromAccidentalDeletion,desc:a.Description});if(a.PassThru)return mk(A,o)},{pn:1});
def('Set-ADOrganizationalUnit','Identity:o!0< ProtectedFromAccidentalDeletion:b Description:s DisplayName:s',async(a,c)=>{const A=c.A,o=find(A,a.Identity,'ou');if(!await c.should(D.dn(A,o),'Set'))return;if(a.ProtectedFromAccidentalDeletion!=null)o.prot=a.ProtectedFromAccidentalDeletion?1:0;if(a.Description!=null)o.desc=a.Description});
def('Set-ADObject','Identity:o!0< ProtectedFromAccidentalDeletion:b Description:s',async(a,c)=>{const A=c.A,o=find(A,a.Identity,'any');if(!await c.should(D.dn(A,o),'Set'))return;if(a.ProtectedFromAccidentalDeletion!=null){if(o.c!=='ou')throw new PsErr('Ce simulateur ne gère la protection que pour les OU.','');o.prot=a.ProtectedFromAccidentalDeletion?1:0}if(a.Description!=null)o.desc=a.Description});
def('Move-ADObject','Identity:o!0< TargetPath:s!1',async(a,c)=>{const A=c.A,o=find(A,a.Identity,'any'),t=path(A,a.TargetPath);if(!await c.should(D.dn(A,o),'Move'))return;D.op.move(A,o,t.i);if(a.PassThru)return mk(A,o)});
def('Rename-ADObject','Identity:o!0< NewName:s!1',async(a,c)=>{const A=c.A,o=find(A,a.Identity,'any');if(!await c.should(D.dn(A,o),'Rename'))return;D.op.rename(A,o,a.NewName)});
for(const [n,f] of [['Enable-ADAccount','enable'],['Disable-ADAccount','disable'],['Unlock-ADAccount','unlock']])def(n,'Identity:o!0<',async(a,c)=>{const A=c.A,o=find(A,a.Identity,f==='unlock'?'user':['user','computer']);if(!await c.should(D.dn(A,o),'Set'))return;if(f==='unlock'&&!o.lock)c.sh.tip(`Le compte « ${o.sam} » n'était pas verrouillé.`);D.op[f](A,o);if(a.PassThru)return acct(A,o)});
def('Set-ADAccountPassword','Identity:o!0< NewPassword:x OldPassword:x Reset:w',async(a,c)=>{const A=c.A,o=find(A,a.Identity,'user');
  if(!a.Reset&&!a.OldPassword){const v=await c.sh.ask({p:`Entrez le mot de passe actuel de « ${D.dn(A,o)} »\nMot de passe : `,secret:1});c.sh.tip('Sans -Reset, PowerShell veut l\'ancien mot de passe. Au support, on ne le connaît pas : on ajoute -Reset.');a.OldPassword=new Sec(v)}
  if(!a.NewPassword)a.NewPassword=new Sec(await c.sh.ask({p:`Entrez le nouveau mot de passe de « ${D.dn(A,o)} »\nMot de passe : `,secret:1}));
  if(!a.Reset&&a.OldPassword.v!==o.pw)throw new AdErr('Le mot de passe réseau spécifié est incorrect','L\'ancien mot de passe est faux. Pour le remplacer sans le connaître, ajoute -Reset.');
  if(!await c.should(D.dn(A,o),'Set-ADAccountPassword'))return;D.op.pw(A,o,a.NewPassword.v);if(o.lock)c.sh.tip('Le mot de passe est changé, mais le compte est toujours verrouillé : Unlock-ADAccount.')});
def('Set-ADAccountExpiration','Identity:o!0< DateTime:d1 TimeSpan:s',async(a,c)=>{const A=c.A,o=find(A,a.Identity,'user');if(!a.DateTime&&!a.TimeSpan)throw new PsErr('Il manque la date d\'expiration.','-DateTime "31/12/2026" ou -TimeSpan "90".');o.exp=a.DateTime?+a.DateTime:Date.now()+span(a.TimeSpan)*day});
def('Clear-ADAccountExpiration','Identity:o!0<',(a,c)=>{delete find(c.A,a.Identity,'user').exp});
const span=v=>{if(v instanceof Obj&&v.get('TotalDays')!=null)return v.get('TotalDays');const m=/^(\d+)(?:\.(\d+):(\d+)(?::(\d+))?)?$/.exec(str(v).trim());if(!m)throw new PsErr(`Impossible de convertir la valeur « ${str(v)} » en type « System.TimeSpan ».`,'Écris un nombre de jours : -TimeSpan 90 ou -TimeSpan 90.00:00:00.');return +m[1]};
def('Search-ADAccount','LockedOut:w AccountDisabled:w AccountInactive:w AccountExpired:w AccountExpiring:w PasswordExpired:w PasswordNeverExpires:w TimeSpan:o DateTime:d UsersOnly:w ComputersOnly:w SearchBase:s',(a,c)=>{const A=c.A,K=['LockedOut','AccountDisabled','AccountInactive','AccountExpired','AccountExpiring','PasswordExpired','PasswordNeverExpires'].filter(k=>a[k]);
  if(K.length!==1)throw new PsErr('Le jeu de paramètres ne peut pas être résolu à l\'aide des paramètres nommés spécifiés.',K.length?'Un seul critère à la fois.':'Ajoute un critère : -LockedOut, -AccountDisabled, -AccountInactive…');
  const b=a.SearchBase?path(A,a.SearchBase):null,n=Date.now(),lim=a.DateTime?+a.DateTime:n-(a.TimeSpan!=null?span(a.TimeSpan):15)*day,lim2=a.DateTime?+a.DateTime:n+(a.TimeSpan!=null?span(a.TimeSpan):15)*day;
  const T={LockedOut:o=>o.lock,AccountDisabled:o=>!o.en,AccountInactive:o=>!o.last||o.last<lim,AccountExpired:o=>o.exp&&o.exp<n,AccountExpiring:o=>o.exp&&o.exp>=n&&o.exp<=lim2,PasswordExpired:o=>o.must||pwExp(o),PasswordNeverExpires:o=>o.never}[K[0]];
  if(K[0]==='AccountInactive')c.sh.tip('La dernière connexion peut avoir 9 à 14 jours de retard dans AD, et un compte jamais utilisé sort aussi dans la liste.');
  return D.all(A).filter(o=>(o.c==='user'&&!a.ComputersOnly)||(o.c==='computer'&&!a.UsersOnly)).filter(o=>(!b||D.under(A,o,b.i))&&T(o)).map(o=>acct(A,o))});
def('Get-ADDomain','Identity:o0<',(a,c)=>new Obj({DistinguishedName:D.ROOT,DNSRoot:D.DOM,DomainControllersContainer:'OU=Domain Controllers,'+D.ROOT,DomainMode:'Windows2025Domain',Forest:D.DOM,InfrastructureMaster:'SRV-DC1.tssr.lan',Name:'tssr',NetBIOSName:'TSSR',PDCEmulator:'SRV-DC1.tssr.lan',RIDMaster:'SRV-DC1.tssr.lan',UsersContainer:'CN=Users,'+D.ROOT},'ADDomain'));
def('Get-ADDefaultDomainPasswordPolicy','Identity:o0<',()=>new Obj({ComplexityEnabled:true,DistinguishedName:D.ROOT,LockoutDuration:'00:30:00',LockoutObservationWindow:'00:30:00',LockoutThreshold:D.LOCK,MaxPasswordAge:'42.00:00:00',MinPasswordAge:'1.00:00:00',MinPasswordLength:7,PasswordHistoryCount:24,ReversibleEncryptionEnabled:false},'ADPolicy'));

/* Applets générales */
const pn=x=>x instanceof Obj&&x.t==='hash'?(str(x.get('Name')||x.get('n')||x.get('Label')||x.get('l'))):str(x);
async function calc(sh,o,x){if(x instanceof Obj&&x.t==='hash'){const e=x.get('Expression')??x.get('e');return e instanceof SB?sh.sbOne(e,o):member(o,str(e))}if(x instanceof SB)return sh.sbOne(x,o);return member(o,str(x))}
function miss(sh,L,N){const o=L.find(x=>x instanceof Obj&&/^AD(User|Group|Computer|OrganizationalUnit)$/.test(x.t));if(!o)return;const k={ADUser:'user',ADGroup:'group',ADComputer:'computer',ADOrganizationalUnit:'ou'}[o.t];for(const n of N){const s=pn(n),p=EXT[k].find(z=>lc(z)===lc(s));if(p&&o.key(p)==null&&!L.some(x=>x instanceof Obj&&x.key(p)!=null)){sh.tip(`${p} n'est pas chargé d'office, d'où la colonne vide : ajoute -Properties ${p} à la commande Get-AD…`);return}}}
def('Select-Object','Property:l0 First:n Last:n Skip:n Unique:w ExpandProperty:s InputObject:o',async(a,c)=>{let L=c.inp;if(a.Skip)L=L.slice(a.Skip);if(a.First!=null)L=L.slice(0,a.First);if(a.Last!=null)L=L.slice(-a.Last);
  if(a.ExpandProperty){miss(c.sh,L,[a.ExpandProperty]);L=L.flatMap(o=>{const v=member(o,a.ExpandProperty);return v==null?[]:v})}
  else if(a.Property){miss(c.sh,L,a.Property);const R=[];for(const o of L){const p={};for(const x of a.Property){if(typeof x==='string'&&/[*?]/.test(x)&&o instanceof Obj){for(const k of Object.keys(o.p))if(wild(k,x))p[k]=o.p[k]}else{const n=pn(x);p[o instanceof Obj&&typeof x==='string'&&o.key(x)||n]=await calc(c.sh,o,x)}}R.push(new Obj(p,'Sel',o instanceof Obj?o.i:undefined))}L=R}
  if(a.Unique){const s=new Set();L=L.filter(o=>{const k=str(o);if(s.has(k))return false;s.add(k);return true})}return L},{all:1});
def('Where-Object','FilterScript:o0 Value:o1 Property:s EQ:w NE:w GT:w LT:w GE:w LE:w Like:w NotLike:w Match:w NotMatch:w Contains:w In:w NotIn:w Not:w',async(a,c)=>{const R=[];
  if(a.FilterScript instanceof SB){const w=[...a.FilterScript.s.matchAll(/\$_\.(\w+)/g)].map(m=>m[1]);if(!w.length&&!/\$(_|PSItem)/i.test(a.FilterScript.s))c.sh.tip('Dans Where-Object { }, l\'objet en cours s\'appelle $_ : écris $_.Enabled, pas Enabled.');miss(c.sh,c.inp,w);for(const o of c.inp)if(bool(await c.sh.sbOne(a.FilterScript,o)))R.push(o);return R}
  const p=a.Property||(a.FilterScript!=null?str(a.FilterScript):null);if(!p)throw new PsErr('Il manque la condition de Where-Object.','Exemple : Where-Object { $_.Enabled -eq $false }');miss(c.sh,c.inp,[p]);const o=['EQ','NE','GT','LT','GE','LE','Like','NotLike','Match','NotMatch','Contains','In','NotIn'].find(k=>a[k]);
  return c.inp.filter(x=>{const v=member(x,p);return a.Not?!bool(v):o?bool(binop('-'+lc(o),v,a.Value)):bool(v)})},{all:1});
def('ForEach-Object','Process:o0 MemberName:s Begin:f End:f',async(a,c)=>{const R=[];if(a.Begin)R.push(...await c.sh.sb(a.Begin,null));for(const o of c.inp){if(a.Process instanceof SB)R.push(...await c.sh.sb(a.Process,o));else{const v=member(o,str(a.Process||a.MemberName));if(v!=null)R.push(v)}}if(a.End)R.push(...await c.sh.sb(a.End,null));return R},{all:1});
def('Sort-Object','Property:l0 Descending:w Unique:w',async(a,c)=>{let L=[];for(const o of c.inp){const k=[];for(const x of a.Property||[])k.push(await calc(c.sh,o,x));L.push([k,o])}miss(c.sh,c.inp,a.Property||[]);
  L.sort((x,y)=>{let r=0;if(a.Property)for(let i=0;i<x[0].length&&!r;i++)r=comp(x[0][i],y[0][i]);else r=comp(x[1],y[1]);return a.Descending?-r:r});if(a.Unique){const s=new Set();L=L.filter(([k,o])=>{const z=lc(a.Property?k.map(str).join('|'):str(o));if(s.has(z))return false;s.add(z);return true})}return L.map(x=>x[1])},{all:1});
def('Measure-Object','Property:s0 Sum:w Average:w Maximum:w Minimum:w Line:w',(a,c)=>{const V=a.Property?c.inp.map(o=>member(o,a.Property)).filter(v=>v!=null):c.inp,N=a.Sum||a.Average||a.Maximum||a.Minimum?V.map(num):[];return new Obj({Count:V.length,Average:a.Average&&N.length?N.reduce((x,y)=>x+y,0)/N.length:null,Sum:a.Sum?N.reduce((x,y)=>x+y,0):null,Maximum:a.Maximum?Math.max(...N):null,Minimum:a.Minimum?Math.min(...N):null,Property:a.Property||null},'Measure')},{all:1});
def('Group-Object','Property:l0 NoElement:w',async(a,c)=>{const G=new Map();miss(c.sh,c.inp,a.Property||[]);for(const o of c.inp){const k=a.Property?(await Promise.all(a.Property.map(x=>calc(c.sh,o,x)))).map(str).join(', '):str(o),z=lc(k);if(!G.has(z))G.set(z,[k,[]]);G.get(z)[1].push(o)}return [...G.values()].map(([k,L])=>new Obj(a.NoElement?{Count:L.length,Name:k}:{Count:L.length,Name:k,Group:L}))},{all:1});
const cols=async(sh,L,P)=>{const R=[],N=P.flatMap(x=>typeof x==='string'&&/[*?]/.test(x)?[...new Set(L.flatMap(o=>o instanceof Obj?Object.keys(o.p).filter(k=>wild(k,x)):[]))]:[x]);for(const o of L){const p={};for(const x of N)p[o instanceof Obj&&typeof x==='string'&&o.key(x)||pn(x)]=await calc(sh,o,x);R.push(new Obj(p))}return R};
def('Format-Table','Property:l0 AutoSize:w Wrap:w HideTableHeaders:w',async(a,c)=>{if(!c.inp.length)return;if(!(c.inp[0] instanceof Obj))return c.inp;if(a.Property)miss(c.sh,c.inp,a.Property);const L=a.Property?await cols(c.sh,c.inp,a.Property):c.inp;return new Obj({s:0},'fmt').constructor&&Object.assign(new Obj({},'fmt'),{s:table(L)})},{all:1});
def('Format-List','Property:l0',async(a,c)=>{if(!c.inp.length)return;if(!(c.inp[0] instanceof Obj))return c.inp;if(a.Property)miss(c.sh,c.inp,a.Property);const L=a.Property?await cols(c.sh,c.inp,a.Property):c.inp;return Object.assign(new Obj({},'fmt'),{s:list(L)})},{all:1});
def('Out-Null','InputObject:o',()=>undefined,{all:1});def('Out-Default','InputObject:o',(a,c)=>c.inp,{all:1});def('Out-Host','InputObject:o',(a,c)=>c.inp,{all:1});
def('Out-GridView','Title:s PassThru:w',(a,c)=>{c.sh.tip('Out-GridView ouvre une fenêtre sur un vrai serveur. Ici, le résultat s\'affiche dans la console.');return c.inp},{all:1});
def('Write-Host','Object:l0 ForegroundColor:s BackgroundColor:s NoNewline:w Separator:s',(a,c)=>{c.sh.flush();const L=a.Object||c.inp;c.sh.io.out(L.map(str).join(' '))},{all:1});
def('Write-Output','InputObject:l0',(a,c)=>a.InputObject||c.inp,{all:1});def('Write-Warning','Message:s0',(a,c)=>{c.sh.flush();c.sh.io.out('AVERTISSEMENT : '+a.Message,'wa')});
def('Read-Host','Prompt:s0 AsSecureString:w',async(a,c)=>{const v=await c.sh.ask({p:a.Prompt!=null?a.Prompt+': ':'',secret:a.AsSecureString});return a.AsSecureString?new Sec(v):v});
def('ConvertTo-SecureString','String:s!0< AsPlainText:w Force:w',(a)=>{if(!a.AsPlainText)throw new PsErr(`La valeur de paramètre « ${a.String} » n’est pas une chaîne chiffrée valide.`,'Pour un mot de passe écrit en clair, ajoute -AsPlainText -Force.');if(!a.Force)throw new PsErr('Le système ne peut pas protéger les entrées en texte brut. Pour supprimer cet avertissement et convertir le texte brut en chaîne SecureString, réexécutez la commande en spécifiant le paramètre Force.','Ajoute -Force.');return new Sec(a.String)});
def('Get-Date','Date:d0 Format:s',a=>{const d=a.Date||new Date();return a.Format?dFmt(d,a.Format):d});
def('New-TimeSpan','Days:n Hours:n Start:d End:d',a=>{const t=a.Start||a.End?((a.End||new Date())-(a.Start||new Date()))/day:(a.Days||0)+(a.Hours||0)/24;return new Obj({Days:Math.trunc(t),Hours:Math.trunc(t*24)%24,TotalDays:t},'TimeSpan')});
const full=(sh,p)=>{p=str(p).replace(/\//g,'\\');if(!/^[a-z]:/i.test(p))p=sh.cwd.replace(/\\$/,'')+'\\'+p.replace(/^\.\\/,'');return p.replace(/\\\.(?=\\|$)/g,'')};
const fkey=(sh,p)=>{const f=lc(full(sh,p));return Object.keys(sh.files).find(k=>lc(k)===f)};
const read=(sh,p)=>{const k=fkey(sh,p);if(!k)throw new PsErr(`Impossible de trouver le chemin d'accès « ${full(sh,p)} », car il n'existe pas.`,'Vérifie le dossier avec Get-ChildItem C:\\Scripts.');return sh.files[k]};
const write=(sh,p,t,add)=>{const k=fkey(sh,p)||full(sh,p);if(!/^[a-z]:\\([^\\]+\\)*[^\\]+$/i.test(k)||!sh.dirs().some(d=>lc(k.replace(/\\[^\\]+$/,'')+(/^[a-z]:\\[^\\]+$/i.test(k)?'\\':''))===lc(d)))throw new PsErr(`Impossible de trouver une partie du chemin d'accès « ${k} ».`,'Ce dossier n\'existe pas. Utilise C:\\Scripts.');sh.files[k]=(add&&sh.files[k]?sh.files[k].replace(/\n?$/,'\n'):'')+t};
const csvL=(t,d)=>{const R=[];for(const l of t.replace(/\r/g,'').split('\n')){if(!l.trim()||/^#TYPE/.test(l))continue;const r=[];let x='',q=false;for(let i=0;i<l.length;i++){const ch=l[i];if(q){if(ch==='"'){if(l[i+1]==='"'){x+='"';i++}else q=false}else x+=ch}else if(ch==='"')q=true;else if(ch===d){r.push(x);x=''}else x+=ch}r.push(x);R.push(r)}return R};
def('Import-Csv','Path:s!0< Delimiter:s1 Encoding:s Header:l',(a,c)=>{const R=csvL(read(c.sh,a.Path),a.Delimiter||','),h=a.Header||R.shift()||[];if(!a.Delimiter&&h.length===1&&h[0].includes(';'))c.sh.tip('Le fichier est séparé par des points-virgules : ajoute -Delimiter ";". Sinon, tout reste dans une seule colonne.');return R.map(r=>{const p={};h.forEach((k,i)=>p[k]=r[i]??null);return new Obj(p,'csv')})});
def('Export-Csv','Path:s!0 Delimiter:s1 NoTypeInformation:w Encoding:s Append:w Force:w',(a,c)=>{const L=c.inp.filter(x=>x instanceof Obj),d=a.Delimiter||',';const q=v=>'"'+WsPS.cell(v).replace(/"/g,'""')+'"';if(L[0]&&L[0].t==='fmt'){c.sh.tip('Format-Table avant Export-Csv donne un fichier inutilisable : utilise Select-Object.');write(c.sh,a.Path,'"ClassId2e4f51ef21dd47e99d3c952918aff9cd"');return}
  const h=L[0]?Object.keys(L[0].p):[];if(!a.NoTypeInformation)c.sh.tip('Sans -NoTypeInformation, la première ligne du fichier est « #TYPE… », qui gêne Excel.');write(c.sh,a.Path,(a.NoTypeInformation?'':'#TYPE System.Management.Automation.PSCustomObject\n')+(h.length?h.map(q).join(d)+'\n':'')+L.map(o=>h.map(k=>q(o.get(k))).join(d)).join('\n')+'\n',a.Append)},{all:1});
def('Get-Content','Path:s!0< Raw:w Encoding:s TotalCount:n Tail:n',(a,c)=>{const t=read(c.sh,a.Path);if(a.Raw)return t;let L=t.replace(/\r/g,'').replace(/\n$/,'').split('\n');if(a.TotalCount)L=L.slice(0,a.TotalCount);if(a.Tail)L=L.slice(-a.Tail);return L});
const wr=add=>(a,c)=>write(c.sh,a.FilePath||a.Path,a.Value!=null?[].concat(a.Value).map(str).join('\n')+'\n':show(c.inp).replace(/^\n/,'')+'\n',add||a.Append);
def('Out-File','FilePath:s!0=Path Append:w Encoding:s Width:n',wr(),{all:1});def('Set-Content','Path:s!0 Value:o1 Encoding:s',wr(),{all:1});def('Add-Content','Path:s!0 Value:o1 Encoding:s',wr(1),{all:1});
def('Test-Path','Path:s!0<',(a,c)=>!!fkey(c.sh,a.Path)||c.sh.dirs().some(d=>lc(d)===lc(full(c.sh,a.Path).replace(/(.)\\$/,(m,x)=>x===':'?m:x))));
def('Get-ChildItem','Path:s0 Filter:s Recurse:w',(a,c)=>{const sh=c.sh,d=full(sh,a.Path||sh.cwd).replace(/\\$/,'');const inD=Object.keys(sh.files).filter(k=>lc(k.replace(/\\[^\\]+$/,''))===lc(d)&&(!a.Filter||wild(k.split('\\').pop(),a.Filter))),sub=sh.dirs().filter(x=>lc(x)!==lc(d+'\\')&&lc(x.replace(/\\[^\\]+$/,''))===lc(d));if(!inD.length&&!sub.length&&!sh.dirs().some(x=>lc(x).replace(/\\$/,'')===lc(d)))throw new PsErr(`Impossible de trouver le chemin d'accès « ${d} », car il n'existe pas.`,'');
  return[...sub.map(x=>new Obj({Mode:'d-----',Length:null,Name:x.split('\\').pop()},'file')),...inD.map(k=>new Obj({Mode:'-a----',Length:sh.files[k].length,Name:k.split('\\').pop()},'file'))]});
def('Remove-Item','Path:s!0< Force:w Recurse:w',(a,c)=>{const k=fkey(c.sh,a.Path);if(!k)throw new PsErr(`Impossible de trouver le chemin d'accès « ${full(c.sh,a.Path)} », car il n'existe pas.`,'');delete c.sh.files[k]});
def('Set-Location','Path:s0',(a,c)=>{let p=a.Path||'C:\\';if(p==='..')p=c.sh.cwd.replace(/\\[^\\]*$/,'')||'C:\\';p=full(c.sh,p);if(/^[a-z]:$/i.test(p))p+='\\';const d=c.sh.dirs().find(x=>lc(x)===lc(p.length>3?p.replace(/\\$/,''):p));if(!d)throw new PsErr(`Impossible de trouver le chemin d'accès « ${p} », car il n'existe pas.`,'');c.sh.cwd=d});
def('Get-Location','',(a,c)=>c.sh.cwd);def('Clear-Host','',(a,c)=>{c.sh.io.clear()});def('Import-Module','Name:l0 Force:w',a=>{if((a.Name||[]).some(n=>!/^(activedirectory|grouppolicy|servermanager)$/i.test(n)))throw new PsErr(`Le module spécifié « ${a.Name[0]} » n'a pas été chargé, car aucun fichier de module valide n'a été trouvé dans un répertoire de modules.`,'')});
def('Get-History','',(a,c)=>c.sh.hist.map((x,i)=>new Obj({Id:i+1,CommandLine:x})));
def('Get-Variable','Name:s0',(a,c)=>[...c.sh.vars].filter(([k])=>k!=='_'&&(!a.Name||wild(k,a.Name))).map(([k,v])=>new Obj({Name:k,Value:v})));
def('Get-Command','Name:s0 Module:s Noun:s Verb:s',a=>Object.values(C).map(x=>x.n).filter(n=>(!a.Name||wild(n,a.Name))&&(!a.Noun||wild(n.split('-')[1]||'',a.Noun))&&(!a.Verb||wild(n.split('-')[0],a.Verb))&&(!a.Module||(/activedirectory/i.test(a.Module)?/-AD/.test(n):false))).sort().map(n=>new Obj({CommandType:'Cmdlet',Name:n,Source:/-AD/.test(n)?'ActiveDirectory':'Microsoft.PowerShell'})));
def('Get-Member','MemberType:s0',(a,c)=>{const o=c.inp.find(x=>x instanceof Obj);if(!o)throw new PsErr('Vous devez spécifier un objet pour l\'applet de commande Get-Member.','Place une commande avant : Get-ADUser lmartin -Properties * | Get-Member');return Object.keys(o.p).map(k=>new Obj({Name:k,MemberType:'Property'}))},{all:1});
def('Get-Help','Name:s0 Examples:w Full:w Detailed:w Online:w',(a,c)=>{const n=lc(a.Name||''),k=AL[n]?lc(AL[n]):n,x=C[k];if(!x){if(!n)return'Tape Get-Help suivi du nom d\'une commande, par exemple : Get-Help New-ADUser\nListe des commandes AD : Get-Command *-AD*';throw new PsErr(`Get-Help n'a pas trouvé ${a.Name} dans ce simulateur.`,'Liste : Get-Command')}
  const h=HELP[x.n]||['Applet PowerShell.',''];return `\nNOM\n    ${x.n}\n\nRÉSUMÉ\n    ${h[0]}\n\nPARAMÈTRES GÉRÉS ICI\n    ${x.P.map(p=>'-'+p.n+(p.req?' (obligatoire)':'')).join('  ')||'aucun'}\n${h[1]?`\nEXEMPLE\n    ${h[1].split('\n').join('\n    ')}\n`:''}`});
def('hostname','',()=>'SRV-DC1');def('whoami','',()=>'tssr\\administrateur');def('dsa.msc','',(a,c)=>{c.sh.io.gui&&c.sh.io.gui()});def('exit','',(a,c)=>{c.sh.tip('La console reste ouverte : reviens à la fenêtre avec les onglets du haut.')});
const HELP={'New-ADUser':['Crée un compte utilisateur.','New-ADUser -Name "Léa Martin" -SamAccountName lmartin -Path "OU=Compta,DC=tssr,DC=lan" -AccountPassword (Read-Host -AsSecureString "Mot de passe") -Enabled $true'],'Get-ADUser':['Affiche un compte (-Identity) ou cherche plusieurs comptes (-Filter).','Get-ADUser lmartin -Properties Department\nGet-ADUser -Filter "Enabled -eq $false"'],'Set-ADUser':['Modifie les champs d\'un compte.','Set-ADUser lmartin -Department "RH" -Title "Assistante"'],'Remove-ADUser':['Supprime un compte (demande confirmation).','Remove-ADUser lmartin'],
 'New-ADGroup':['Crée un groupe.','New-ADGroup -Name GG_Compta -GroupScope Global -GroupCategory Security -Path "OU=Compta,DC=tssr,DC=lan"'],'Add-ADGroupMember':['Ajoute des membres à un groupe.','Add-ADGroupMember -Identity GG_Compta -Members lmartin,proux'],'Remove-ADGroupMember':['Retire des membres d\'un groupe (demande confirmation).','Remove-ADGroupMember -Identity GG_Compta -Members lmartin'],'Get-ADGroupMember':['Liste les membres d\'un groupe.','Get-ADGroupMember GG_Compta | Select-Object Name,SamAccountName'],'Get-ADPrincipalGroupMembership':['Liste les groupes d\'un compte.','Get-ADPrincipalGroupMembership lmartin | Select-Object Name'],
 'New-ADOrganizationalUnit':['Crée une OU, protégée contre la suppression accidentelle.','New-ADOrganizationalUnit -Name "Compta" -Path "DC=tssr,DC=lan"'],'Set-ADOrganizationalUnit':['Modifie une OU.','Set-ADOrganizationalUnit "OU=Test,DC=tssr,DC=lan" -ProtectedFromAccidentalDeletion $false'],'Remove-ADOrganizationalUnit':['Supprime une OU non protégée.','Remove-ADOrganizationalUnit "OU=Test,DC=tssr,DC=lan"'],'Move-ADObject':['Déplace un objet dans une autre OU.','Get-ADUser lmartin | Move-ADObject -TargetPath "OU=RH,DC=tssr,DC=lan"'],
 'Set-ADAccountPassword':['Change ou réinitialise un mot de passe.','Set-ADAccountPassword lmartin -Reset -NewPassword (Read-Host -AsSecureString "Nouveau mot de passe")'],'Unlock-ADAccount':['Déverrouille un compte.','Unlock-ADAccount lmartin'],'Enable-ADAccount':['Active un compte.','Enable-ADAccount lmartin'],'Disable-ADAccount':['Désactive un compte.','Disable-ADAccount lmartin'],'Search-ADAccount':['Cherche les comptes verrouillés, désactivés, inactifs…','Search-ADAccount -LockedOut\nSearch-ADAccount -AccountInactive -TimeSpan 90 -UsersOnly'],
 'Import-Csv':['Lit un fichier CSV : une ligne devient un objet.','Import-Csv C:\\Scripts\\nouveaux.csv -Delimiter ";"'],'Export-Csv':['Enregistre des objets dans un fichier CSV.','Get-ADUser -Filter * | Select-Object Name,SamAccountName | Export-Csv C:\\Scripts\\comptes.csv -Delimiter ";" -NoTypeInformation -Encoding UTF8'],'Where-Object':['Garde les objets qui remplissent une condition.','Get-ADUser -Filter * | Where-Object { $_.Enabled -eq $false }'],'Select-Object':['Choisit les colonnes, ou les premiers résultats.','Get-ADUser -Filter * | Select-Object Name,SamAccountName -First 5'],'ForEach-Object':['Répète une action pour chaque objet.','Import-Csv C:\\Scripts\\nouveaux.csv -Delimiter ";" | ForEach-Object { $_.Nom }'],'Read-Host':['Demande une saisie.','$mdp = Read-Host -AsSecureString "Mot de passe"']};
const AL={'?':'Where-Object',where:'Where-Object','%':'ForEach-Object',foreach:'ForEach-Object',select:'Select-Object',sort:'Sort-Object',measure:'Measure-Object',group:'Group-Object',ft:'Format-Table',fl:'Format-List',cls:'Clear-Host',clear:'Clear-Host',cat:'Get-Content',gc:'Get-Content',type:'Get-Content',ls:'Get-ChildItem',dir:'Get-ChildItem',gci:'Get-ChildItem',cd:'Set-Location',sl:'Set-Location',pwd:'Get-Location',echo:'Write-Output',write:'Write-Output',ipcsv:'Import-Csv',epcsv:'Export-Csv',history:'Get-History',h:'Get-History',help:'Get-Help',man:'Get-Help',gcm:'Get-Command',ipmo:'Import-Module',rm:'Remove-Item',del:'Remove-Item',ogv:'Out-GridView',gm:'Get-Member'};
const COMMON=[{n:'WhatIf',t:'w',al:['wi']},{n:'Confirm',t:'w',al:['cf']},{n:'PassThru',t:'w',al:[]},{n:'ErrorAction',t:'s',al:['ea']},{n:'Verbose',t:'w',al:['vb']},{n:'Server',t:'s',al:[]},{n:'Credential',t:'o',al:[]},{n:'ErrorVariable',t:'s',al:['ev']}];
const TN={s:'System.String',b:'System.Boolean',x:'System.Security.SecureString',d:'System.DateTime',n:'System.Int32',l:'System.String[]',o:'System.Object',f:'System.Management.Automation.ScriptBlock'};
function coerce(p,v){const bad=(t,h)=>{throw new PsErr(`Impossible de traiter la transformation d'argument sur le paramètre « ${p.n} ». ${t}`,h)};
  switch(p.t){case's':return v instanceof SB?v.s.trim():Array.isArray(v)&&p.n!=='Filter'?bad('Impossible de convertir la valeur en type « System.String ».','Ce paramètre n\'accepte qu\'une seule valeur. Pour une liste, passe par une boucle ou par la barre |.'):v==null?null:str(v);
   case'l':return Array.isArray(v)?v:[v];case'b':if(typeof v==='boolean')return v;if(typeof v==='number')return v!==0;return bad('Impossible de convertir la valeur « System.String » en type « System.Boolean ». Les paramètres booléens acceptent seulement des valeurs booléennes et des nombres, tels que $True, $False, 1 ou 0.','Écris $true ou $false, avec le signe $.');
   case'x':if(v==null)return null;return v instanceof Sec?v:bad(`Impossible de convertir la valeur « ${str(v)} » du type « ${typeof v==='number'?'System.Int32':'System.String'} » en type « System.Security.SecureString ».`,'Un mot de passe ne se donne pas en texte simple : (Read-Host -AsSecureString "Mot de passe") ou (ConvertTo-SecureString "…" -AsPlainText -Force).');
   case'd':return v==null?null:toDate(v);case'n':{const t=str(v);if(isNaN(+t))bad(`Impossible de convertir la valeur « ${t} » en type « System.Int32 ». Erreur : « Le format de la chaîne d'entrée est incorrect. »`,'');return+t}
   case'f':return v instanceof SB?v:bad('Un bloc { … } est attendu.','');default:return v}}

/* ---------- Session ---------- */
class Shell{
 constructor(getA,io){this.getA=getA;this.io=io;this.vars=new Map();this.files={};this.cwd='C:\\Users\\Administrateur';this.hist=[];this.pend=[];this.errs=0;this.tips=new Set();this.steps=0}
 dirs(){return['C:\\','C:\\Users','C:\\Users\\Administrateur','C:\\Scripts']}
 flush(){if(this.pend.length){const t=show(this.pend);this.pend=[];if(t!=='')this.io.out(t)}}
 tip(t){if(!this.tips.has(t)){this.tips.add(t);this.late=(this.late||[]).concat(t)}}
 ask(q){this.flush();return this.io.ask(q)}
 fail(e,cmd){this.errs++;this.flush();if(!(e instanceof PsErr||e instanceof AdErr)){if(e&&e.stop)throw e;this.io.bug&&this.io.bug(e);e=new PsErr('Le simulateur n\'a pas su exécuter cette commande.','Essaie une forme plus simple.')}
   this.io.out((cmd||e.cmd?(cmd||e.cmd)+' : ':'')+e.message+(/[.»]$/.test(e.message)?'':'.'),'er');if(e.aide)this.io.out('Conseil : '+e.aide,'ti')}
 /* true = commande complète et exécutée, false = il manque la suite */
 async run(txt){this.steps=0;this.tips=new Set();this.late=[];const e0=this.errs;let L;try{L=new P(txt).block()}catch(e){if(e instanceof Inc)return false;this.fail(e);return true}
   try{for(const s of L){let r;try{r=await this.st(s)}catch(e){this.fail(e);continue}this.pend.push(...r);this.flush()}}catch(e){if(!e.stop)throw e}
   this.flush();const T=[...new Set(this.late)];T.forEach(t=>this.io.out('Conseil : '+t,'ti'));this.lastOk=this.errs===e0;return true}
 tick(){if(++this.steps>20000)throw new PsErr('Boucle trop longue : le simulateur s\'arrête.','')}
 async blk(L){const R=[];for(const s of L){let r;try{r=await this.st(s)}catch(e){this.fail(e);continue}R.push(...r)}return R}
 async sb(b,o){const old=this.vars.get('_');this.vars.set('_',o);try{return await this.blk(b.b||[])}finally{this.vars.set('_',old)}}
 async sbOne(b,o){if(!b.b)throw new PsErr('Ce bloc { } n\'est pas du PowerShell valide.','');const old=this.vars.get('_');this.vars.set('_',o);try{const R=[];for(const s of b.b)R.push(...await this.st(s));return R.length?R.length===1?R[0]:R:null}finally{this.vars.set('_',old)}}
 async one(n){const r=await this.st(n);return r.length?r.length===1?r[0]:r:null}
 /* Une instruction → liste de résultats */
 async st(n){this.tick();switch(n.k){
   case'set':{let v=await this.one(n.e);const k=lc(n.v);if(n.path.length){let o=this.vars.get(k);const K=[];for(const p of n.path)K.push(await this.ev(p));const at=(o,p)=>typeof p==='number'?[].concat(o)[p<0?[].concat(o).length+p:p]:member(o,p);for(const p of K.slice(0,-1))o=at(o,p);const z=K.at(-1);if(n.o!=='=')v=binop(n.o[0],at(o,z)??null,v);if(Array.isArray(o)&&typeof z==='number'){o[z]=v;return[]}if(!(o instanceof Obj))throw new PsErr(`La propriété « ${str(z)} » est introuvable dans cet objet.`,'La variable est vide ou ce n\'est pas un objet.');if(o.t!=='hash'&&o.key(str(z))==null)throw new PsErr(`Exception lors de la définition de « ${str(z)} » : « La propriété « ${str(z)} » est introuvable dans cet objet. »`,'');o.set(str(z),v);if(/^AD/.test(o.t))this.tip('Modifier la variable ne modifie pas l\'annuaire : utilise Set-ADUser.');return[]}
     if(n.o==='+=')v=binop('+',this.vars.get(k)??null,v);if(n.o==='-=')v=binop('-',this.vars.get(k)??null,v);if(['true','false','null'].includes(k))throw new PsErr(`Impossible de remplacer la variable « ${n.v} », car elle est constante ou en lecture seule.`,'');this.vars.set(k,v);return[]}
   case'if':for(const [c,b] of n.C)if(bool(await this.one(c)))return this.blk(b);return n.e?this.blk(n.e):[];
   case'each':{const v=await this.one(n.e),R=[];for(const x of v==null?[]:[].concat(v)){this.vars.set(lc(n.v),x);R.push(...await this.blk(n.b))}return R}
   case'pipe':return this.pi(n.L);
   default:{const v=await this.ev(n);return v===undefined||v===null?[]:Array.isArray(v)?v:[v]}}}
 async pi(L){let io=null;for(let i=0;i<L.length;i++){const e=L[i];if(e.k==='ex'){if(i)throw new PsErr('Les expressions ne sont autorisées que comme premier élément d\'un pipeline.','Après une barre |, il faut une commande.');io=await this.st(e.e)}else io=await this.cmd(e,io)}return io||[]}
 async ev(n){switch(n.k){case'lit':return n.v;case'bare':return/^-?(0|[1-9]\d*)(\.\d+)?$/.test(n.v)?+n.v:n.v;
   case'var':{const k=lc(n.n);if(k==='psitem')return this.vars.get('_')??null;if(k==='true'||k==='false')return k==='true';if(k==='null')return null;if(k.startsWith('env:'))return({username:'Administrateur',computername:'SRV-DC1',userdomain:'TSSR',userdnsdomain:'TSSR.LAN'})[k.slice(4)]??null;return this.vars.has(k)?this.vars.get(k):null}
   case'str':{let s='';for(const x of n.L)s+=typeof x==='string'?x:str(await this.ev(x));return s}
   case'sub':{const r=await this.blk(n.b);return r.length?r.length===1?r[0]:r:null}
   case'list':return this.blk(n.b);case'par':return this.one(n.e);case'arr':{const R=[];for(const x of n.L)R.push(await this.ev(x));return R}
   case'hash':{const o=new Obj({},'hash');for(const [k,e] of n.L)o.p[str(await this.ev(k))]=await this.one(e);return o}
   case'sb':return new SB(n.b,n.s);case'not':return!bool(await this.ev(n.e));case'neg':return-num(await this.ev(n.e));
   case'mem':return member(await this.ev(n.e),n.n);
   case'call':{const o=await this.ev(n.e),A=[];for(const x of n.A)A.push(await this.ev(x));return method(o,n.n,A)}
   case'idx':{const o=await this.ev(n.e),i=await this.one(n.i);if(o==null)throw new PsErr('Impossible d’indexer dans un tableau Null.','La variable est vide.');if(o instanceof Obj&&typeof i==='string')return o.get(i);const L=typeof o==='string'?[...o]:[].concat(o);return Array.isArray(i)?i.map(x=>L[x<0?L.length+x:x]):L[num(i)<0?L.length+num(i):num(i)]??null}
   case'cast':{const v=await this.ev(n.e);if(/^(pscustomobject|psobject)$/.test(n.t))return v instanceof Obj?new Obj(v.p):v;if(n.t==='string')return str(v);if(/^(int|int32|long)$/.test(n.t))return Math.round(num(v));if(n.t==='double')return num(v);if(/^bool/.test(n.t))return bool(v);if(n.t==='datetime')return toDate(v);if(/\[\]$|^array$/.test(n.t))return[].concat(v??[]);return v}
   case'stat':{if(n.t==='datetime'){if(/^now$/i.test(n.n))return new Date();if(/^today$/i.test(n.n)){const d=new Date();d.setHours(0,0,0,0);return d}}if(n.t==='string'&&/^isnullorempty$|^isnullorwhitespace$/i.test(n.n))return str(await this.ev(n.A[0])).trim()==='';throw new PsErr(`[${n.t}]::${n.n} n'est pas géré par ce simulateur.`,'')}
   case'bin':{if(n.o==='-and')return bool(await this.ev(n.a))&&bool(await this.ev(n.b));if(n.o==='-or')return bool(await this.ev(n.a))||bool(await this.ev(n.b));if(n.o==='-xor')return bool(await this.ev(n.a))!==bool(await this.ev(n.b));return binop(n.o,await this.ev(n.a),await this.ev(n.b))}
   case'prop':return n.n;default:return this.one(n)}}
 async cmd(n,inp){let nm=lc(n.n);if(AL[nm])nm=lc(AL[nm]);if(/^activedirectory\\/.test(nm))nm=nm.slice(16);const c=C[nm];
   if(!c){const k=/^[a-z]:\\|^\.\\/i.test(n.n)&&fkey(this,n.n);if(k&&/\.ps1$/i.test(k)){let b;try{b=new P(this.files[k]).block()}catch(e){throw new PsErr('Le script contient une erreur de syntaxe.',e.aide||'')}return this.blk(b)}
     const near=Object.values(C).map(x=>x.n).find(x=>lc(x).replace(/s$/,'')===nm.replace(/s$/,'')||lev(lc(x),nm)<=2);const hors=/^(ipconfig|ping|gpupdate|gpresult|net|dsquery|nslookup|repadmin|dcdiag|install-windowsfeature|get-service|get-gpo|new-gpo|new-smbshare|get-windowsfeature)$/i.test(n.n);
     this.fail(new PsErr(`Le terme « ${n.n} » n'est pas reconnu comme nom d'applet de commande, fonction, fichier de script ou programme exécutable. Vérifiez l'orthographe du nom, ou si un chemin d'accès existe, vérifiez que le chemin d'accès est correct et réessayez.`,hors?'Cette commande existe sur un vrai serveur, mais ce simulateur ne la gère pas encore.':near?`Tu voulais peut-être écrire ${near}.`:'Liste des commandes de ce simulateur : Get-Command'),n.n);return[]}
   const S={},ALL=[...c.P,...COMMON],pos=[];
   const pick=k=>{const l=lc(k);let x=ALL.find(p=>lc(p.n)===l||p.al.includes(l)||p.al.some(z=>lc(z)===l));if(x)return x;const M=ALL.filter(p=>lc(p.n).startsWith(l));const own=M.filter(p=>c.P.includes(p));if(M.length===1)return M[0];if(own.length===1&&M.length>1&&!['new','set'].includes(''))return own[0];
     if(M.length>1)throw new PsErr(`Le paramètre ne peut pas être traité, car le nom de paramètre « ${k} » est ambigu. Les correspondances possibles sont : ${M.map(p=>' -'+p.n).join('')}.`,'Écris le nom du paramètre en entier.');
     const nr=c.P.map(p=>p.n).find(p=>lev(lc(p),l)<=2);throw new PsErr(`Impossible de trouver un paramètre correspondant au nom « ${k} ».`,(nr?`Tu voulais peut-être écrire -${nr}. `:'')+`Paramètres : Get-Help ${c.n}`)};
   try{for(let i=0;i<n.a.length;i++){const a=n.a[i];
     if(a.sp){const h=this.vars.get(lc(a.sp));if(!(h instanceof Obj))throw new PsErr(`La variable « @${a.sp} » n'est pas une table de paramètres.`,'Crée-la d\'abord : $'+a.sp+' = @{ Name = "…" }');for(const k in h.p){const p=pick(k);S[p.n]=p.t==='w'?bool(h.p[k]):coerce(p,h.p[k])}continue}
     if(a.p){const p=pick(a.p);if(S[p.n]!==undefined)throw new PsErr(`Impossible de lier le paramètre, car le paramètre « ${p.n} » est spécifié plusieurs fois.`,'');if(p.t==='w'){S[p.n]=a.v?bool(await this.ev(a.v)):true;continue}
       let v=a.v;if(!v){const b=n.a[i+1];if(!b||b.p||b.sp)throw new PsErr(`Argument manquant pour le paramètre « ${p.n} ». Spécifiez un paramètre de type « ${TN[p.t]} » et réessayez.`,p.t==='b'?`Écris -${p.n} $true ou -${p.n} $false.`:'');v=b.v;i++}
       S[p.n]=coerce(p,await this.txt(v,p));continue}
     pos.push(a.v)}
    const PP=c.P.filter(p=>p.pos!=null&&S[p.n]===undefined).sort((a,b)=>a.pos-b.pos);const piped=inp!==null&&c.P.some(p=>p.pipe&&S[p.n]===undefined)&&!c.all;
    let Q=PP;if(piped&&pos.length<PP.length)Q=PP.filter(p=>!p.pipe);
    for(const v of pos){const p=Q.shift();if(!p){const t=str(await this.ev(v));throw new PsErr(`Impossible de trouver un paramètre positionnel acceptant l'argument « ${t} ».`,/ /.test(t)?'':'Un texte avec des espaces se met entre guillemets, et chaque valeur doit suivre son paramètre.')}S[p.n]=coerce(p,await this.txt(v,p))}
   }catch(e){this.fail(e,c.n);return[]}
   let all=null;const ctx={A:this.getA(),sh:this,inp:inp||[],should:async(t,o,hi)=>{if(S.WhatIf){this.io.out(`WhatIf : Opération « ${o} » en cours sur la cible « ${t} ».`);return false}if(S.Confirm===false||(!hi&&!S.Confirm)||all===true)return true;if(all===false)return false;
      for(;;){const r=lc(await this.ask({p:`\nConfirmer\nÊtes-vous sûr de vouloir effectuer cette action ?\nOpération « ${o} » en cours sur la cible « ${t} ».\n[O] Oui  [T] Oui pour tout  [N] Non  [U] Non pour tout  [S] Suspendre  [?] Aide (la valeur par défaut est « O ») : `})).trim();if(r===''||r==='o'||r==='oui')return true;if(r==='t'){all=true;return true}if(r==='n'||r==='non')return false;if(r==='u'){all=false;return false}}}};
   const R=[],push=v=>{if(v===undefined||v===null)return;Array.isArray(v)?R.push(...v):R.push(v)};
   const go=async s=>{try{for(const p of c.P)if(p.req&&s[p.n]==null){const v=await this.ask({p:`Applet de commande ${c.n} à la position 1 du pipeline de la commande\nFournissez des valeurs pour les paramètres suivants :\n${p.n}${p.t==='l'?'[0]':''}: `});if(v==='')throw new PsErr(`Impossible de lier l'argument au paramètre « ${p.n} », car il s'agit d'une chaîne vide.`,'');s[p.n]=p.t==='x'?new Sec(v):coerce(p,v)}
      push(await c.run(s,ctx))}catch(e){if(e&&e.stop)throw e;this.fail(e,c.n)}};
   if(c.all||inp===null){await go(Object.assign({},S));return R}
   const pp=c.P.find(p=>p.pipe&&S[p.n]===undefined);
   if(!pp&&!c.pn){if(c.P.some(p=>p.pipe)){for(const x of inp)await go(Object.assign({},S));return R}if(inp.length){this.fail(new PsErr('L\'objet d\'entrée ne peut être lié à aucun paramètre de la commande, soit parce que cette commande n\'accepte pas l\'entrée de pipeline, soit parce que l\'entrée et ses propriétés ne correspondent à aucun des paramètres qui acceptent l\'entrée de pipeline.','Cette commande ne reçoit rien par la barre |. Passe par ForEach-Object { … }.'),c.n)}return R}
   for(const x of inp){this.tick();const s=Object.assign({},S);if(pp)try{s[pp.n]=coerce(pp,x)}catch(e){this.fail(e,c.n);continue}
     else if(x instanceof Obj){let bad=0;for(const p of c.P)if(s[p.n]===undefined&&x.key(p.n)!=null&&x.get(p.n)!=null)try{s[p.n]=p.t==='b'&&typeof x.get(p.n)==='string'?/^true$/i.test(x.get(p.n)):coerce(p,x.get(p.n))}catch(e){this.fail(e,c.n);bad=1;break}if(bad)continue}
     await go(s)}
   return R}
 async txt(v,p){/* un mot simple reste du texte pour un paramètre texte : -SamAccountName 007 */if(v.k==='bare'&&(p.t==='s'||p.t==='o'||p.t==='l'))return p.t==='o'?this.ev(v):v.v;return this.ev(v)}
}
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const D=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=D[0];D[0]=i;for(let j=1;j<=b.length;j++){const t=D[j];D[j]=Math.min(D[j]+1,D[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return D[b.length]}
/* Touche Tab : commandes puis paramètres */
function complete(txt){const m=/(?:^|[\s|;({])([^\s|;({]*)$/.exec(txt);const w=m?m[1]:'',l=lc(w);if(!w)return[];
  if(w[0]==='-'){const seg=txt.split(/[|;({\n]/).pop().trim().split(/\s+/)[0],c=C[lc(AL[lc(seg)]||seg)];return c?[...c.P.map(p=>p.n),...(/^(new|set|remove|add|move|rename|enable|disable|unlock)-/i.test(c.n)?['WhatIf','Confirm']:[])].map(n=>'-'+n).filter(n=>lc(n).startsWith(l)):[]}
  const pv=/-GroupScope\s+\S*$/i.test(txt)?SCOPES:/-GroupCategory\s+\S*$/i.test(txt)?CATS:null;if(pv)return pv.filter(x=>lc(x).startsWith(l));
  if(/(^|[|;({\n])\s*[^\s|;({]*$/.test(txt)||/^[a-z]+-/i.test(w))return Object.values(C).map(c=>c.n).filter(n=>lc(n).startsWith(l)).sort();return[]}
return{Shell,complete,C,HELP}})();
/* ---------- Missions ----------
   T : tâches. t texte, ck vérification, q réponse à saisir (a : réponses acceptées, ou c : choix et a : index du bon),
   h indice, g chemin à la souris, p commande PowerShell (elle sert aussi au test automatique). */
const WsMis=(()=>{
const D=WsAD,R=D.ROOT,lc=D.lc,day=864e5;
const top=(A,n,p=1)=>D.all(A).find(o=>o.c==='ou'&&o.p===p&&lc(o.n)===lc(n));
const U=(A,s)=>D.bySam(A,s,'user'),G=(A,s)=>D.bySam(A,s,'group');
const isIn=(A,g,x)=>!!(g&&x&&(g.m||[]).includes(x.i));
const inOu=(A,o,n)=>!!(o&&top(A,n)&&o.p===top(A,n).i);
const glob=g=>!!g&&g.scope==='Global'&&g.cat==='Security',loc=g=>!!g&&g.scope==='DomainLocal'&&g.cat==='Security';
/* Société de départ */
const mkOu=(A,n,p=1,x={})=>D.op.ou(A,Object.assign({n,p,prot:1},x));
const mkU=(A,pr,no,sam,ou,x={})=>{const o=D.op.user(A,{n:`${pr} ${no}`,given:pr,sur:no,disp:`${pr} ${no}`,sam,upn:sam+'@tssr.lan',p:typeof ou==='number'?ou:top(A,ou).i,dep:typeof ou==='string'?ou:x.dep,pw:'Bienvenue2026!',en:1});o.last=Date.now()-2*day;o.pwd=Date.now()-9*day;return Object.assign(o,x)};
const mkG=(A,n,ou,m=[],scope='Global',desc)=>{const g=D.op.group(A,{n,p:top(A,ou).i,scope,desc});g.m=m.map(s=>D.bySam(A,s).i);return g};
const SV=['Commercial','Compta','Informatique','RH'];
function soc(A,sansG){SV.forEach(n=>mkOu(A,n));mkOu(A,'Groupes',1,{desc:'Groupes de domaine local (droits)'});
 const L=[['Paul','Girard','pgirard','Compta',{title:'Comptable'}],['Karim','Benali','kbenali','Compta',{title:'Assistant comptable'}],['Sonia','Petit','spetit','Compta',{title:'Comptable'}],
  ['Hugo','Lefèvre','hlefevre','Informatique',{title:'Technicien support'}],['Alice','Morel','amorel','Informatique',{title:'Administratrice systèmes'}],
  ['Nadia','Roux','nroux','RH',{title:'Responsable RH'}],['Marc','Dubois','mdubois','RH',{title:'Chargé de recrutement',en:0,desc:'Congé longue durée'}],
  ['Julie','Bernard','jbernard','Commercial',{title:'Commerciale'}],['Thomas','Leroy','tleroy','Commercial',{title:'Commercial'}],['Inès','Faure','ifaure','Commercial',{title:'Commerciale'}],['Omar','Haddad','ohaddad','Commercial',{title:'Chef des ventes'}]];
 L.forEach(x=>mkU(A,...x));if(!sansG)SV.forEach(s=>mkG(A,'GG_'+s,s,L.filter(x=>x[3]===s).map(x=>x[2]),'Global','Personnel du service '+s));
 const c=++A.n;A.o[c]={i:c,c:'computer',p:3,n:'CLI-W11',sam:'CLI-W11$',en:1,os:'Windows 11 Professionnel',cr:Date.now(),last:Date.now()-day};A.o[500].last=Date.now()-day}
const mdp='(Read-Host -AsSecureString "Mot de passe")';
const NV=['','Prendre en main la fenêtre','Les demandes du support','PowerShell','Comme au travail'];
const L=[
{id:'tour',n:1,t:'Se repérer dans l\'annuaire',min:10,mode:'',ctx:'La société TSSR a quatre services. Ouvre les dossiers, regarde les propriétés et trouve les réponses. Tu ne modifies rien.',init:soc,
 T:[{t:'Combien de comptes utilisateur contient l\'OU Commercial ?',q:1,a:['4','quatre'],h:'Clique sur Commercial dans l\'arbre de gauche. Compte les utilisateurs, pas le groupe.',g:'Arbre → tssr.lan → Commercial. La colonne Type dit « Utilisateur » ou « Groupe ».',p:'(Get-ADUser -Filter * -SearchBase "OU=Commercial,DC=tssr,DC=lan").Count'},
  {t:'Quel est le nom d\'ouverture de session de Hugo Lefèvre ?',q:1,a:['hlefevre','hlefevre@tssr.lan','tssr\\hlefevre'],h:'Il se lit dans les propriétés du compte, onglet Compte.',g:'Informatique → double-clic sur Hugo Lefèvre → onglet Compte.',p:'Get-ADUser -Filter "Name -like \'Hugo*\'" | Select-Object Name,SamAccountName'},
  {t:'Une personne du service RH a un compte désactivé. Quel est son nom de famille ?',q:1,a:['dubois','marc dubois','mdubois'],h:'Un compte désactivé porte une petite flèche vers le bas sur son icône.',g:'Arbre → RH : cherche l\'icône avec la flèche ↓.',p:'Search-ADAccount -AccountDisabled -SearchBase "OU=RH,DC=tssr,DC=lan" | Select-Object Name'},
  {t:'Dans quelle OU est rangé le compte d\'Alice Morel ?',q:1,a:['informatique','ou informatique','ou=informatique'],h:'Tu n\'as pas à ouvrir chaque OU : il y a un bouton Rechercher.',g:'Bouton Rechercher → « Morel » → colonne Emplacement.',p:'Get-ADUser amorel | Select-Object DistinguishedName'},
  {t:'De quel groupe commençant par GG_ Nadia Roux est-elle membre ?',q:1,a:['gg_rh'],h:'Propriétés du compte, onglet Membre de.',g:'RH → Nadia Roux → Propriétés → Membre de.',p:'Get-ADPrincipalGroupMembership nroux | Select-Object Name'}],
 fin:{ret:'Une OU sert à ranger et à appliquer des stratégies. Un groupe sert à donner des droits. Un compte est dans une seule OU, mais dans autant de groupes que nécessaire.',jury:'Quelle différence fais-tu entre une OU et un groupe ?',rep:'L\'OU range les objets : on y lie des GPO et on y délègue la gestion. Le groupe de sécurité sert à donner des droits sur des ressources. On ne donne pas de droits NTFS à une OU.'}},

{id:'ou',n:1,t:'Créer les OU des services',min:8,mode:'',ctx:'Le domaine tssr.lan vient d\'être installé : il est vide. Crée une OU par service, à la racine du domaine.',init(){},
 T:[...SV.map(n=>({t:`Crée l'OU ${n} à la racine du domaine.`,ck:A=>!!top(A,n),h:'Il faut d\'abord sélectionner l\'endroit où créer : ici tssr.lan, en haut de l\'arbre.',g:`Clic droit sur tssr.lan → Nouveau → Unité d'organisation → « ${n} » → OK.`,p:`New-ADOrganizationalUnit -Name "${n}" -Path "DC=tssr,DC=lan"`})),
  {t:'Dans Informatique, crée une OU Postes pour ranger les ordinateurs du service.',ck:A=>!!(top(A,'Informatique')&&top(A,'Postes',top(A,'Informatique').i)),h:'Une OU peut en contenir une autre : sélectionne Informatique avant de créer.',g:'Clic droit sur Informatique → Nouveau → Unité d\'organisation → « Postes ».',p:'New-ADOrganizationalUnit -Name "Postes" -Path "OU=Informatique,DC=tssr,DC=lan"'},
  {t:'Ces cinq OU sont protégées contre la suppression accidentelle.',ck:A=>SV.every(n=>top(A,n)&&top(A,n).prot)&&!!D.all(A).find(o=>o.n==='Postes'&&o.prot||lc(o.n)==='postes'&&o.prot),h:'La case est cochée d\'office à la création. Si tu l\'as décochée, elle se remet dans les propriétés.',g:'Affichage → Fonctionnalités avancées, puis Propriétés de l\'OU → onglet Objet → case de protection.',p:'Get-ADOrganizationalUnit -Filter * -Properties ProtectedFromAccidentalDeletion | Select-Object Name,ProtectedFromAccidentalDeletion'}],
 fin:{ret:'Le chemin d\'un objet se lit de droite à gauche : OU=Postes,OU=Informatique,DC=tssr,DC=lan, c\'est l\'OU Postes, dans Informatique, dans le domaine tssr.lan.',jury:'Pourquoi ne pas laisser les comptes dans le conteneur Users ?',rep:'Users est un conteneur, pas une OU : on ne peut pas y lier de GPO. Avec des OU, on range par service, on lie des GPO et on délègue la gestion.'}},

{id:'user',n:1,t:'Créer le compte de Léa Martin',min:12,mode:'',ctx:'Léa Martin arrive demain à la comptabilité. Prépare son compte, puis vérifie sur le poste CLI-W11 qu\'elle peut ouvrir sa session.',fiche:[['Nom','Léa Martin'],['Nom d\'ouverture de session','lmartin'],['Service','Compta'],['Mot de passe provisoire','à toi de le choisir']],init(A){SV.forEach(n=>mkOu(A,n))},
 T:[{t:'Crée le compte lmartin dans l\'OU Compta.',ck:A=>inOu(A,U(A,'lmartin'),'Compta'),h:'Sélectionne l\'OU Compta avant de créer le compte.',g:'Clic droit sur Compta → Nouveau → Utilisateur.',p:'New-ADUser -Name "Léa Martin" -GivenName "Léa" -Surname "Martin" -DisplayName "Léa Martin" -SamAccountName lmartin -UserPrincipalName lmartin@tssr.lan -Path "OU=Compta,DC=tssr,DC=lan" -AccountPassword '+mdp+' -ChangePasswordAtLogon $true -Enabled $true',in:['Bienvenue2026!']},
  {t:'Le prénom, le nom et le nom UPN lmartin@tssr.lan sont remplis.',ck:A=>{const o=U(A,'lmartin');return !!o&&D.noAcc(o.given)==='lea'&&lc(o.sur)==='martin'&&lc(o.upn)==='lmartin@tssr.lan'},h:'Le nom UPN a la forme d\'une adresse : nom@domaine.',g:'Propriétés → onglets Général et Compte.',p:'Set-ADUser lmartin -GivenName "Léa" -Surname "Martin" -UserPrincipalName lmartin@tssr.lan'},
  {t:'Le compte est actif.',ck:A=>!!(U(A,'lmartin')||{}).en,h:'Un compte actif doit avoir un mot de passe accepté par le domaine.',g:'Clic droit sur le compte → Activer le compte.',p:'Enable-ADAccount lmartin'},
  {t:'Sur le poste CLI-W11, ouvre la session de Léa. Windows doit lui demander de choisir son propre mot de passe.',ck:A=>{const o=U(A,'lmartin');return !!(o&&o.last&&o.chg)},h:'L\'onglet « Poste CLI-W11 » est au-dessus de la fenêtre. Si Windows ne demande pas de nouveau mot de passe, réinitialise-le avec la case « doit changer ».',g:'Onglet Poste CLI-W11 → lmartin + mot de passe provisoire → nouveau mot de passe deux fois.',log:['lmartin','Bienvenue2026!','Tournesol.88']}],
 fin:{ret:'Mot de passe provisoire + « doit changer le mot de passe à la prochaine ouverture de session » : après ça, même toi, tu ne connais plus le mot de passe de la personne.',jury:'Un nouvel arrivant commence lundi. Que fais-tu dans Active Directory ?',rep:'Je crée son compte dans l\'OU de son service, avec un nom d\'ouverture de session selon la convention, un mot de passe provisoire à changer, puis je l\'ajoute aux groupes de son service. Je teste l\'ouverture de session.'}},

{id:'grp',n:1,t:'Créer les groupes et y mettre les gens',min:10,mode:'',ctx:'Les comptes existent, mais il n\'y a encore aucun groupe de service. Convention : GG_ pour un groupe global, puis le nom du service.',init:A=>soc(A,1),
 T:[{t:'Dans l\'OU Compta, crée le groupe de sécurité global GG_Compta.',ck:A=>glob(G(A,'GG_Compta'))&&inOu(A,G(A,'GG_Compta'),'Compta'),h:'Étendue « Globale », type « Sécurité ».',g:'Clic droit sur Compta → Nouveau → Groupe.',p:'New-ADGroup -Name GG_Compta -GroupScope Global -GroupCategory Security -Path "OU=Compta,DC=tssr,DC=lan"'},
  {t:'Mets Paul Girard, Karim Benali et Sonia Petit dans GG_Compta.',ck:A=>['pgirard','kbenali','spetit'].every(s=>isIn(A,G(A,'GG_Compta'),U(A,s)))&&G(A,'GG_Compta').m.length===3,h:'Dans les propriétés du groupe, onglet Membres. Tu peux taper plusieurs noms séparés par un point-virgule.',g:'Double-clic sur GG_Compta → Membres → Ajouter → « pgirard; kbenali; spetit » → Vérifier les noms → OK.',p:'Add-ADGroupMember -Identity GG_Compta -Members pgirard,kbenali,spetit'},
  {t:'Dans l\'OU RH, crée GG_RH (global, sécurité) avec Nadia Roux comme membre.',ck:A=>glob(G(A,'GG_RH'))&&inOu(A,G(A,'GG_RH'),'RH')&&isIn(A,G(A,'GG_RH'),U(A,'nroux')),h:'Tu peux aussi partir du compte : clic droit → Ajouter à un groupe.',g:'RH → Nouveau → Groupe, puis Membres → Ajouter → nroux.',p:'New-ADGroup -Name GG_RH -GroupScope Global -GroupCategory Security -Path "OU=RH,DC=tssr,DC=lan"\nAdd-ADGroupMember -Identity GG_RH -Members nroux'},
  {t:'Quel type de groupe ne permet PAS de donner des droits sur un dossier ?',q:1,c:['Sécurité','Distribution'],a:1,h:'L\'un des deux ne sert qu\'aux listes de messagerie.'}],
 fin:{ret:'Groupe de sécurité global (GG_) = les personnes d\'un service. On donne les droits au groupe, jamais personne par personne.',jury:'Pourquoi passer par des groupes ?',rep:'Quand quelqu\'un arrive, part ou change de service, je change seulement son groupe. Je ne touche pas aux droits des dossiers, et je sais qui a accès à quoi.'}},

{id:'verrou',n:2,t:'« Je ne peux plus ouvrir ma session »',min:10,mode:'',ctx:'Ticket de Paul Girard : « J\'ai essayé plusieurs fois mon mot de passe ce matin, maintenant Windows me dit que mon compte est verrouillé. Et en fait, je ne me souviens plus du mot de passe. » Tu as vérifié son identité par téléphone.',init(A){soc(A);const o=U(A,'pgirard');o.lock=1;o.bad=5;o.pw='Zebre-Oublie77'},
 T:[{t:'Sur le poste CLI-W11, essaie d\'ouvrir la session de pgirard avec n\'importe quel mot de passe. Quel est le problème ?',q:1,c:['Le compte est désactivé','Le compte est verrouillé','Le compte a expiré'],a:1,h:'Lis bien le message : désactivé, verrouillé et expiré sont trois pannes différentes.',g:'Onglet Poste CLI-W11.',p:'Search-ADAccount -LockedOut | Select-Object Name,LockedOut'},
  {t:'Déverrouille le compte.',ck:A=>!U(A,'pgirard').lock,h:'La case se trouve dans l\'onglet Compte, ou dans la fenêtre de réinitialisation du mot de passe.',g:'Compta → Paul Girard → Propriétés → Compte → « Déverrouiller le compte ».',p:'Unlock-ADAccount pgirard'},
  {t:'Donne-lui un mot de passe provisoire, à changer à la prochaine ouverture de session.',ck:A=>{const o=U(A,'pgirard');return o.pw!=='Zebre-Oublie77'&&!!(o.must||o.chg)},h:'Réinitialiser le mot de passe : tu n\'as pas besoin de l\'ancien.',g:'Clic droit sur Paul Girard → Réinitialiser le mot de passe → garde la case « doit changer ».',p:'Set-ADAccountPassword pgirard -Reset -NewPassword '+mdp+'\nSet-ADUser pgirard -ChangePasswordAtLogon $true',in:['Provisoire.26']},
  {t:'Vérifie avec Paul : sa session s\'ouvre sur CLI-W11.',ck:A=>{const o=U(A,'pgirard');return !!(o.chg&&o.en&&!o.lock)},h:'Tape le mot de passe provisoire, puis le nouveau deux fois.',g:'Onglet Poste CLI-W11.',log:['pgirard','Provisoire.26','Velo-Rouge12']}],
 fin:{ret:'Verrouillé : trop de mots de passe faux, on déverrouille. Désactivé : un administrateur l\'a voulu, on demande avant de réactiver. Expiré : la date de fin est passée.',jury:'Un utilisateur a oublié son mot de passe. Que fais-tu ?',rep:'Je vérifie son identité, je regarde si le compte est verrouillé, je donne un mot de passe provisoire à changer à la première ouverture, je teste avec la personne, puis je note tout dans le ticket.'}},

{id:'depart',n:2,t:'Le départ d\'un salarié',min:10,mode:'',ctx:'Thomas Leroy quitte la société ce soir. La règle interne : on ne supprime pas le compte tout de suite, on le coupe et on le garde 30 jours dans l\'OU « Comptes désactivés ».',init(A){soc(A);mkOu(A,'Comptes désactivés',1,{desc:'Conservés 30 jours'});mkG(A,'GG_Astreinte','Commercial',['tleroy','ohaddad'])},
 T:[{t:'Désactive le compte de Thomas Leroy, sans le supprimer.',ck:A=>!!U(A,'tleroy')&&!U(A,'tleroy').en,h:'Désactiver garde le compte, son identifiant de sécurité (SID) et ses groupes.',g:'Commercial → Thomas Leroy → clic droit → Désactiver le compte.',p:'Disable-ADAccount tleroy'},
  {t:'Retire-le de tous ses groupes (sauf Utilisateurs du domaine, son groupe principal).',ck:A=>!!U(A,'tleroy')&&!D.all(A).some(g=>g.c==='group'&&(g.m||[]).includes(U(A,'tleroy').i)),h:'Il est dans deux groupes.',g:'Propriétés → Membre de → sélectionner le groupe → Supprimer.',p:'Remove-ADPrincipalGroupMembership tleroy -MemberOf GG_Commercial,GG_Astreinte -Confirm:$false'},
  {t:'Déplace-le dans l\'OU Comptes désactivés.',ck:A=>inOu(A,U(A,'tleroy'),'Comptes désactivés'),h:'Clic droit → Déplacer.',g:'Clic droit → Déplacer → Comptes désactivés → OK.',p:'Get-ADUser tleroy | Move-ADObject -TargetPath "OU=Comptes désactivés,DC=tssr,DC=lan"'},
  {t:'Écris dans sa description un texte qui contient le mot « Départ » et l\'année.',ck:A=>{const d=D.noAcc((U(A,'tleroy')||{}).desc);return /depart/.test(d)&&/20\d\d/.test(d)},h:'La description se voit directement dans la liste : c\'est utile au collègue qui passera après toi.',g:'Propriétés → Général → Description : « Départ le 22/12/2026 ».',p:'Set-ADUser tleroy -Description "Départ le $(Get-Date -Format dd/MM/yyyy)"'}],
 fin:{ret:'Désactiver d\'abord, supprimer plus tard. Un compte supprimé puis recréé avec le même nom a un nouveau SID : il ne retrouve pas ses anciens droits.',jury:'Pourquoi ne pas supprimer le compte le jour du départ ?',rep:'Pour garder ses fichiers et ses droits le temps de la passation, et pouvoir revenir en arrière. Le SID est unique : recréer un compte du même nom ne rend pas les accès.'}},

{id:'mutation',n:2,t:'Un changement de service',min:10,mode:'',ctx:'Karim Benali passe de la comptabilité aux ressources humaines lundi. Il ne doit plus avoir accès aux dossiers de la compta.',init:soc,
 T:[{t:'Déplace le compte de Karim dans l\'OU RH.',ck:A=>inOu(A,U(A,'kbenali'),'RH'),h:'L\'OU décide des stratégies (GPO) qu\'il reçoit.',g:'Compta → Karim Benali → clic droit → Déplacer → RH.',p:'Get-ADUser kbenali | Move-ADObject -TargetPath "OU=RH,DC=tssr,DC=lan"'},
  {t:'Ajoute-le à GG_RH.',ck:A=>isIn(A,G(A,'GG_RH'),U(A,'kbenali')),h:'Déplacer dans une OU ne change aucun groupe.',g:'Clic droit → Ajouter à un groupe → GG_RH.',p:'Add-ADGroupMember -Identity GG_RH -Members kbenali'},
  {t:'Retire-le de GG_Compta.',ck:A=>!!U(A,'kbenali')&&!isIn(A,G(A,'GG_Compta'),U(A,'kbenali')),h:'C\'est l\'étape qu\'on oublie : sans elle, il garde ses anciens accès.',g:'Propriétés de Karim → Membre de → GG_Compta → Supprimer.',p:'Remove-ADGroupMember -Identity GG_Compta -Members kbenali -Confirm:$false'},
  {t:'Mets à jour son service (RH) et sa fonction (Assistant RH).',ck:A=>{const o=U(A,'kbenali');return !!o&&lc(o.dep)==='rh'&&D.noAcc(o.title)==='assistant rh'},h:'Onglet Organisation.',g:'Propriétés → Organisation → Fonction et Service.',p:'Set-ADUser kbenali -Department "RH" -Title "Assistant RH"'},
  {t:'Karim a une session ouverte. Quand ses nouveaux groupes seront-ils pris en compte ?',q:1,c:['Tout de suite','À sa prochaine ouverture de session','Le lendemain matin'],a:1,h:'La liste des groupes est calculée au moment où la session s\'ouvre.'}],
 fin:{ret:'Changer de service = changer d\'OU, ajouter le nouveau groupe et retirer l\'ancien. Les groupes sont lus à l\'ouverture de session : il faut la fermer puis la rouvrir.',jury:'Un salarié change de service et voit encore les anciens dossiers. Pourquoi ?',rep:'Il est sans doute resté membre de l\'ancien groupe, ou il n\'a pas fermé sa session depuis le changement. Je vérifie l\'onglet Membre de, puis je lui demande de rouvrir sa session.'}},

{id:'agdlp',n:2,t:'Préparer les droits avec AGDLP',min:12,mode:'',ctx:'Un dossier partagé « Compta » va être créé. La compta doit pouvoir modifier les fichiers, le service RH seulement les lire. Prépare les groupes selon AGDLP, dans l\'OU Groupes.',init:soc,
 T:[{t:'Crée le groupe de domaine local DL_Compta_M (M = modification) dans l\'OU Groupes.',ck:A=>loc(G(A,'DL_Compta_M'))&&inOu(A,G(A,'DL_Compta_M'),'Groupes'),h:'L\'étendue n\'est pas « Globale » cette fois.',g:'Clic droit sur Groupes → Nouveau → Groupe → étendue Domaine local.',p:'New-ADGroup -Name DL_Compta_M -GroupScope DomainLocal -GroupCategory Security -Path "OU=Groupes,DC=tssr,DC=lan"'},
  {t:'Crée DL_Compta_L (L = lecture) au même endroit.',ck:A=>loc(G(A,'DL_Compta_L'))&&inOu(A,G(A,'DL_Compta_L'),'Groupes'),h:'Un groupe DL par dossier et par niveau de droit.',g:'Même chemin que le précédent.',p:'New-ADGroup -Name DL_Compta_L -GroupScope DomainLocal -GroupCategory Security -Path "OU=Groupes,DC=tssr,DC=lan"'},
  {t:'Mets GG_Compta dans DL_Compta_M.',ck:A=>isIn(A,G(A,'DL_Compta_M'),G(A,'GG_Compta')),h:'Le sens compte : les personnes (GG) entrent dans le droit (DL).',g:'DL_Compta_M → Propriétés → Membres → Ajouter → GG_Compta.',p:'Add-ADGroupMember -Identity DL_Compta_M -Members GG_Compta'},
  {t:'Mets GG_RH dans DL_Compta_L.',ck:A=>isIn(A,G(A,'DL_Compta_L'),G(A,'GG_RH')),h:'Même principe.',g:'DL_Compta_L → Membres → Ajouter → GG_RH.',p:'Add-ADGroupMember -Identity DL_Compta_L -Members GG_RH'},
  {t:'Aucun utilisateur n\'est placé directement dans un groupe DL_.',ck:A=>!!G(A,'DL_Compta_M')&&!!G(A,'DL_Compta_L')&&!D.all(A).some(g=>g.c==='group'&&/^dl_/i.test(g.sam)&&(g.m||[]).some(i=>(A.o[i]||{}).c==='user')),h:'Si tu as ajouté une personne dans un DL_, retire-la.',g:'Propriétés du groupe DL_ → Membres.',p:'Get-ADGroupMember DL_Compta_M'},
  {t:'Sur le dossier, à quel groupe donneras-tu le droit NTFS « Modification » ?',q:1,c:['GG_Compta','DL_Compta_M','Paul Girard, Karim Benali et Sonia Petit'],a:1,h:'AGDLP : le P (permission) est accroché au DL.'}],
 fin:{ret:'AGDLP : les comptes (A) dans un groupe global (G), le global dans un groupe de domaine local (DL), et la permission (P) sur le DL.',jury:'Explique AGDLP avec un exemple.',rep:'Paul (Account) est dans GG_Compta (Global), qui est dans DL_Compta_M (Domain Local). Sur le dossier, je donne la permission Modification à DL_Compta_M. Un nouveau comptable ? Je l\'ajoute seulement à GG_Compta.'}},

{id:'protege',n:2,t:'Supprimer une OU protégée',min:10,mode:'',ctx:'L\'agence de Tours est fermée. Il faut supprimer l\'OU « Agence Tours »… mais Chloé Blanc y travaille encore : elle a rejoint le service Commercial.',init(A){soc(A);const t=mkOu(A,'Agence Tours');mkU(A,'Chloé','Blanc','cblanc',t.i,{dep:'Commercial'});mkU(A,'Alain','Perrin','aperrin',t.i,{en:0,desc:'Départ le 02/02/2026'})},
 T:[{t:'Déplace Chloé Blanc dans l\'OU Commercial.',ck:A=>inOu(A,U(A,'cblanc'),'Commercial'),h:'À faire avant toute suppression : supprimer une OU emporte ce qu\'elle contient.',g:'Agence Tours → Chloé Blanc → Déplacer → Commercial.',p:'Get-ADUser cblanc | Move-ADObject -TargetPath "OU=Commercial,DC=tssr,DC=lan"'},
  {t:'Supprime le compte d\'Alain Perrin, parti depuis longtemps.',ck:A=>!U(A,'aperrin'),h:'Il est déjà désactivé, le délai de conservation est passé.',g:'Agence Tours → Alain Perrin → Supprimer.',p:'Remove-ADUser aperrin -Confirm:$false'},
  {t:'Retire la protection, puis supprime l\'OU Agence Tours.',ck:A=>!top(A,'Agence Tours')&&!!U(A,'cblanc'),h:'« Accès refusé » alors que tu es administrateur ? C\'est la protection contre la suppression accidentelle.',g:'Affichage → Fonctionnalités avancées. Propriétés de l\'OU → Objet → décocher la protection → OK. Puis Supprimer.',p:'Set-ADOrganizationalUnit "OU=Agence Tours,DC=tssr,DC=lan" -ProtectedFromAccidentalDeletion $false\nRemove-ADOrganizationalUnit "OU=Agence Tours,DC=tssr,DC=lan" -Confirm:$false'},
  {t:'Les autres OU sont toujours là et toujours protégées.',ck:A=>!top(A,'Agence Tours')&&[...SV,'Groupes'].every(n=>(top(A,n)||{}).prot),h:'La protection se retire seulement sur l\'OU à supprimer.',g:'Propriétés → Objet.',p:'Get-ADOrganizationalUnit -Filter * -Properties ProtectedFromAccidentalDeletion | Format-Table Name,ProtectedFromAccidentalDeletion'}],
 fin:{ret:'« Accès refusé » sur une OU : pense à la protection. L\'onglet Objet n\'apparaît qu\'avec Affichage → Fonctionnalités avancées.',jury:'Tu es administrateur du domaine et tu ne peux pas supprimer une OU. Pourquoi ?',rep:'La protection contre la suppression accidentelle est active. Je vérifie ce que contient l\'OU, j\'affiche les fonctionnalités avancées, je décoche la case dans l\'onglet Objet, puis je supprime.'}},

{id:'psdeb',n:3,t:'Premiers pas en PowerShell',min:15,mode:'ps',ctx:'Même travail, mais au clavier. Une commande se lit Verbe-Nom, puis des paramètres qui commencent par un tiret. La touche Tab complète à ta place. La fenêtre reste ouverte pour vérifier, sans modifier.',init(A){soc(A)},
 T:[{t:'Affiche le compte de Julie Bernard (jbernard). Quelle est la valeur de Enabled ?',q:1,a:['true','vrai','$true'],h:'Get- pour lire, ADUser pour un compte.',p:'Get-ADUser jbernard'},
  {t:'Crée une OU Logistique à la racine du domaine.',ck:A=>!!top(A,'Logistique'),h:'New- pour créer. Le chemin de la racine est "DC=tssr,DC=lan".',p:'New-ADOrganizationalUnit -Name "Logistique" -Path "DC=tssr,DC=lan"'},
  {t:'Crée le compte actif de Lucas Denis (ldenis) dans l\'OU Logistique.',ck:A=>inOu(A,U(A,'ldenis'),'Logistique')&&!!U(A,'ldenis').en,h:'Il faut -Name, -SamAccountName, -Path, -AccountPassword et -Enabled $true. Le mot de passe se demande avec Read-Host -AsSecureString.',p:'New-ADUser -Name "Lucas Denis" -GivenName "Lucas" -Surname "Denis" -SamAccountName ldenis -UserPrincipalName ldenis@tssr.lan -Path "OU=Logistique,DC=tssr,DC=lan" -AccountPassword '+mdp+' -ChangePasswordAtLogon $true -Enabled $true',in:['Bienvenue2026!']},
  {t:'Crée le groupe global GG_Logistique dans la même OU.',ck:A=>glob(G(A,'GG_Logistique'))&&inOu(A,G(A,'GG_Logistique'),'Logistique'),h:'-GroupScope est obligatoire.',p:'New-ADGroup -Name GG_Logistique -GroupScope Global -Path "OU=Logistique,DC=tssr,DC=lan"'},
  {t:'Ajoute ldenis dans GG_Logistique.',ck:A=>isIn(A,G(A,'GG_Logistique'),U(A,'ldenis')),h:'Add-ADGroupMember : -Identity est le groupe, -Members la personne.',p:'Add-ADGroupMember -Identity GG_Logistique -Members ldenis'},
  {t:'Mets « Logistique » dans son champ service (Department).',ck:A=>lc((U(A,'ldenis')||{}).dep)==='logistique',h:'Set- pour modifier un objet qui existe.',p:'Set-ADUser ldenis -Department "Logistique"'}],
 fin:{ret:'Get lit, New crée, Set modifie, Add/Remove gère les membres, Remove supprime. Avant une commande risquée, ajoute -WhatIf : elle dit ce qu\'elle ferait, sans le faire.',jury:'Pourquoi utiliser PowerShell alors que la fenêtre existe ?',rep:'Pour répéter la même action sur beaucoup de comptes sans erreur, garder une trace de ce qui a été fait et pouvoir automatiser.'}},

{id:'psq',n:3,t:'Chercher et trier en PowerShell',min:15,mode:'ps',ctx:'Ton responsable veut un point sur les comptes. Trouve les réponses avec des commandes, puis exporte une liste.',init(A){soc(A);U(A,'jbernard').en=0;U(A,'spetit').lock=1;mkU(A,'Victor','Lopez','vlopez','Compta',{dep:undefined});mkU(A,'Emma','Garnier','egarnier','RH',{dep:undefined})},
 T:[{t:'Combien de comptes ont Department égal à Commercial ?',q:1,a:['4'],h:'-Filter "Department -eq \'Commercial\'", puis Measure-Object pour compter.',p:'Get-ADUser -Filter "Department -eq \'Commercial\'" | Measure-Object'},
  {t:'Quel compte est verrouillé ? Donne son SamAccountName.',q:1,a:['spetit'],h:'Search-ADAccount connaît les états des comptes.',p:'Search-ADAccount -LockedOut | Select-Object Name,SamAccountName'},
  {t:'Dans les OU des services, quels sont les deux comptes sans service (Department vide) ? Donne un des deux SamAccountName.',q:1,a:['vlopez','egarnier','vlopez egarnier','egarnier vlopez','vlopez, egarnier','egarnier, vlopez'],h:'Department n\'est pas chargé d\'office : -Properties Department. Puis Where-Object { -not $_.Department }.',p:'Get-ADUser -Filter * -Properties Department | Where-Object { -not $_.Department } | Select-Object Name,SamAccountName'},
  {t:'Remplis leur service : Compta pour vlopez, RH pour egarnier.',ck:A=>lc((U(A,'vlopez')||{}).dep)==='compta'&&lc((U(A,'egarnier')||{}).dep)==='rh',h:'Set-ADUser … -Department.',p:'Set-ADUser vlopez -Department "Compta"; Set-ADUser egarnier -Department "RH"'},
  {t:'Exporte la liste des comptes désactivés (Name et SamAccountName) dans C:\\Scripts\\desactives.csv.',ck:(A,x)=>{const k=Object.keys(x.files).find(f=>lc(f)==='c:\\scripts\\desactives.csv');if(!k)return false;const t=lc(x.files[k]);return ['mdubois','jbernard','name','samaccountname'].every(s=>t.includes(s))&&!t.includes('pgirard')},h:'Trois étapes reliées par | : chercher, choisir les colonnes, exporter.',p:'Get-ADUser -Filter "Enabled -eq $false" | Select-Object Name,SamAccountName | Export-Csv C:\\Scripts\\desactives.csv -Delimiter ";" -NoTypeInformation -Encoding UTF8'}],
 fin:{ret:'Le canal | passe les objets d\'une commande à la suivante. Filtre le plus tôt possible avec -Filter, et demande les champs en plus avec -Properties.',jury:'Quelle différence entre -Filter et Where-Object ?',rep:'-Filter est appliqué par le contrôleur de domaine : seuls les bons comptes reviennent. Where-Object trie après coup, sur la machine : c\'est plus lent sur un grand annuaire, mais plus souple.'}},

{id:'csv',n:3,t:'Créer 6 comptes depuis un fichier CSV',min:20,mode:'ps',ctx:'Six personnes arrivent en même temps. Le service RH a déposé la liste dans C:\\Scripts\\nouveaux.csv. Écris une seule commande qui crée tout le monde.',init:soc,
 files:{'C:\\Scripts\\nouveaux.csv':'Prenom;Nom;Login;Service\nLéa;Martin;lmartin;Compta\nMehdi;Amrani;mamrani;Compta\nClara;Noël;cnoel;RH\nLucas;Denis;ldenis;Commercial\nZoé;Fabre;zfabre;Commercial\nYanis;Colin;ycolin;Informatique\n'},
 T:[{t:'Regarde le fichier. Quel caractère sépare les colonnes ?',q:1,a:[';','point-virgule','point virgule','le point-virgule'],h:'Get-Content affiche un fichier texte.',p:'Get-Content C:\\Scripts\\nouveaux.csv'},
  {t:'Les 6 comptes existent, actifs, chacun dans l\'OU de son service.',ck:A=>[['lmartin','Compta'],['mamrani','Compta'],['cnoel','RH'],['ldenis','Commercial'],['zfabre','Commercial'],['ycolin','Informatique']].every(([s,o])=>inOu(A,U(A,s),o)&&U(A,s).en),h:'Import-Csv donne un objet par ligne ; ForEach-Object { } répète New-ADUser. Dans le bloc, $_.Nom est la colonne Nom. Range d\'abord le mot de passe dans une variable $mdp.',p:'$mdp = Read-Host -AsSecureString "Mot de passe provisoire"\nImport-Csv C:\\Scripts\\nouveaux.csv -Delimiter ";" | ForEach-Object {\n  New-ADUser -Name "$($_.Prenom) $($_.Nom)" -GivenName $_.Prenom -Surname $_.Nom -SamAccountName $_.Login -UserPrincipalName "$($_.Login)@tssr.lan" -Department $_.Service -Path "OU=$($_.Service),DC=tssr,DC=lan" -AccountPassword $mdp -ChangePasswordAtLogon $true -Enabled $true\n}',in:['Bienvenue2026!']},
  {t:'Leur prénom, leur nom et leur service sont remplis.',ck:A=>[['lmartin','lea','compta'],['mamrani','mehdi','compta'],['cnoel','clara','rh'],['ldenis','lucas','commercial'],['zfabre','zoe','commercial'],['ycolin','yanis','informatique']].every(([s,p,d])=>{const o=U(A,s);return o&&D.noAcc(o.given)===p&&o.sur&&lc(o.dep)===d}),h:'Tu peux compléter après coup avec Set-ADUser, toujours en boucle.',p:'Get-ADUser -Filter * -Properties Department | Select-Object GivenName,Surname,Department'},
  {t:'Chacun est membre du groupe GG_ de son service.',ck:A=>[['lmartin','Compta'],['mamrani','Compta'],['cnoel','RH'],['ldenis','Commercial'],['zfabre','Commercial'],['ycolin','Informatique']].every(([s,o])=>isIn(A,G(A,'GG_'+o),U(A,s))),h:'Refais une boucle : le nom du groupe se construit avec "GG_$($_.Service)".',p:'Import-Csv C:\\Scripts\\nouveaux.csv -Delimiter ";" | ForEach-Object { Add-ADGroupMember -Identity "GG_$($_.Service)" -Members $_.Login }'}],
 fin:{ret:'Dans une chaîne entre guillemets, écris $($_.Nom), pas $_.Nom : sans les parenthèses, PowerShell n\'affiche pas la propriété. Teste d\'abord sur une ligne, ou avec -WhatIf.',jury:'Comment crées-tu 50 comptes d\'un coup ?',rep:'Je pars d\'un fichier CSV validé par les RH, je le lis avec Import-Csv et je boucle avec ForEach-Object sur New-ADUser. Je teste avec -WhatIf, puis je contrôle le résultat avec Get-ADUser.'}},

{id:'audit',n:4,t:'Contrôler un annuaire mal tenu',min:20,mode:'',ctx:'Tu reprends l\'annuaire d\'un collègue. Voici les règles de la société ; trouve et corrige chaque écart, sans toucher au reste. Souris ou PowerShell, à toi de choisir.',fiche:[['Admins du domaine','seulement le compte Administrateur'],['Mot de passe qui n\'expire jamais','réservé aux comptes de service svc_'],['Compte sans connexion depuis 90 jours','désactivé'],['Conteneur Users','aucun compte de salarié'],['Groupes DL_','des groupes GG_, jamais une personne']],
 init(A){soc(A);mkU(A,'Tom','Rey','trey','Informatique',{title:'Stagiaire'});G(A,'GG_Informatique').m.push(U(A,'trey').i);A.o[512].m.push(U(A,'trey').i);U(A,'spetit').never=1;U(A,'tleroy').last=Date.now()-143*day;mkU(A,'Clara','Noël','cnoel',5,{dep:'RH'});G(A,'GG_RH').m.push(U(A,'cnoel').i);
  mkG(A,'DL_Compta_M','Groupes',['GG_Compta','ohaddad'],'DomainLocal','Dossier Compta, modification');mkU(A,'Service','Sauvegarde','svc_sauvegarde','Informatique',{never:1,desc:'Compte de service de la sauvegarde',dep:undefined})},
 T:[{t:'Admins du domaine ne contient plus que le compte Administrateur.',ck:A=>A.o[512].m.length===1&&A.o[512].m[0]===500,h:'Le groupe Admins du domaine est dans le conteneur Users.',g:'Users → Admins du domaine → Propriétés → Membres.',p:'Get-ADGroupMember "Admins du domaine" | Select-Object Name\nRemove-ADGroupMember -Identity "Admins du domaine" -Members trey -Confirm:$false'},
  {t:'Plus aucun salarié n\'a un mot de passe qui n\'expire jamais (les comptes svc_ gardent ce réglage).',ck:A=>!D.all(A).some(o=>o.c==='user'&&!o.sys&&o.never&&!/^svc_/.test(o.sam))&&!!(U(A,'svc_sauvegarde')||{}).never,h:'Une seule commande Search-ADAccount les montre tous.',g:'Propriétés → Compte → Options de compte. La recherche PowerShell est bien plus rapide.',p:'Search-ADAccount -PasswordNeverExpires | Select-Object Name\nSet-ADUser spetit -PasswordNeverExpires $false'},
  {t:'Les comptes sans connexion depuis 90 jours sont désactivés, les autres restent actifs.',ck:A=>!!U(A,'tleroy')&&!U(A,'tleroy').en&&['pgirard','kbenali','spetit','hlefevre','amorel','nroux','jbernard','ifaure','ohaddad','svc_sauvegarde'].every(s=>(U(A,s)||{}).en),h:'Search-ADAccount -AccountInactive avec -TimeSpan. Regarde la date avant de couper.',g:'La fenêtre ne montre pas bien cette date : utilise la console.',p:'Search-ADAccount -AccountInactive -TimeSpan 90 -UsersOnly | Where-Object { $_.Enabled } | Select-Object Name,LastLogonDate\nDisable-ADAccount tleroy'},
  {t:'Le compte de salarié oublié dans le conteneur Users est dans l\'OU de son service.',ck:A=>inOu(A,U(A,'cnoel'),'RH'),h:'Regarde le champ Service du compte (onglet Organisation).',g:'Users → Clara Noël → Propriétés → Organisation, puis Déplacer.',p:'Get-ADUser -Filter * -SearchBase "CN=Users,DC=tssr,DC=lan" -Properties Department | Select-Object Name,Department\nGet-ADUser cnoel | Move-ADObject -TargetPath "OU=RH,DC=tssr,DC=lan"'},
  {t:'DL_Compta_M ne contient plus que GG_Compta.',ck:A=>{const g=G(A,'DL_Compta_M');return !!g&&g.m.length===1&&g.m[0]===(G(A,'GG_Compta')||{}).i},h:'Une personne placée directement dans un DL_ échappe à la règle AGDLP.',g:'Groupes → DL_Compta_M → Membres.',p:'Get-ADGroupMember DL_Compta_M | Select-Object Name\nRemove-ADGroupMember -Identity DL_Compta_M -Members ohaddad -Confirm:$false'}],
 fin:{ret:'Un annuaire se contrôle régulièrement : comptes inactifs, admins en trop, mots de passe éternels. Search-ADAccount fait l\'essentiel.',jury:'Que vérifies-tu en priorité dans un Active Directory que tu découvres ?',rep:'Les membres d\'Admins du domaine, les comptes inactifs ou désactivés, les mots de passe qui n\'expirent jamais, puis le rangement des OU et le respect d\'AGDLP. Je note tout avant de corriger.'}},

{id:'bilan',n:4,t:'Bilan : ouvrir l\'agence de Lyon',min:30,mode:'',ctx:'La société ouvre une agence à Lyon. Voici la demande ; les tâches ne donnent plus le chemin.',fiche:[['OU','Lyon à la racine, avec Utilisateurs et Groupes à l\'intérieur'],['Manon Girard','mgirard, responsable d\'agence'],['Enzo Lambert','elambert, commercial'],['Sarah Cohen','scohen, commerciale'],['Droits','les trois personnes modifient le dossier Lyon'],['Noms des groupes','GG_Lyon et DL_Lyon_M']],init:soc,
 T:[{t:'L\'OU Lyon existe à la racine, avec les OU Utilisateurs et Groupes à l\'intérieur.',ck:A=>{const l=top(A,'Lyon');return !!(l&&top(A,'Utilisateurs',l.i)&&top(A,'Groupes',l.i))},h:'Crée d\'abord Lyon, puis les deux OU à l\'intérieur.',g:'Clic droit sur tssr.lan, puis sur Lyon → Nouveau → Unité d\'organisation.',p:'New-ADOrganizationalUnit -Name "Lyon" -Path "DC=tssr,DC=lan"\n"Utilisateurs","Groupes" | ForEach-Object { New-ADOrganizationalUnit -Name $_ -Path "OU=Lyon,DC=tssr,DC=lan" }'},
  {t:'Les trois comptes sont actifs, dans l\'OU Utilisateurs de Lyon, avec prénom, nom et UPN.',ck:A=>{const l=top(A,'Lyon'),u=l&&top(A,'Utilisateurs',l.i);return !!u&&[['mgirard','girard'],['elambert','lambert'],['scohen','cohen']].every(([s,n])=>{const o=U(A,s);return o&&o.p===u.i&&o.en&&o.given&&lc(o.sur)===n&&lc(o.upn)===s+'@tssr.lan'})},h:'Attention à ne pas confondre mgirard (Manon) et pgirard (Paul), qui existe déjà.',g:'Utilisateurs → Nouveau → Utilisateur, trois fois.',p:'$mdp = Read-Host -AsSecureString "Mot de passe provisoire"\n$ou = "OU=Utilisateurs,OU=Lyon,DC=tssr,DC=lan"\nNew-ADUser -Name "Manon Girard" -GivenName Manon -Surname Girard -SamAccountName mgirard -UserPrincipalName mgirard@tssr.lan -Path $ou -AccountPassword $mdp -ChangePasswordAtLogon $true -Enabled $true\nNew-ADUser -Name "Enzo Lambert" -GivenName Enzo -Surname Lambert -SamAccountName elambert -UserPrincipalName elambert@tssr.lan -Path $ou -AccountPassword $mdp -ChangePasswordAtLogon $true -Enabled $true\nNew-ADUser -Name "Sarah Cohen" -GivenName Sarah -Surname Cohen -SamAccountName scohen -UserPrincipalName scohen@tssr.lan -Path $ou -AccountPassword $mdp -ChangePasswordAtLogon $true -Enabled $true',in:['Bienvenue2026!']},
  {t:'Les groupes GG_Lyon et DL_Lyon_M sont dans l\'OU Groupes de Lyon, avec la bonne étendue.',ck:A=>{const l=top(A,'Lyon'),g=l&&top(A,'Groupes',l.i),a=G(A,'GG_Lyon'),b=G(A,'DL_Lyon_M');return !!g&&glob(a)&&loc(b)&&a.p===g.i&&b.p===g.i},h:'Il y a aussi une OU Groupes à la racine : prends celle de Lyon.',g:'Lyon → Groupes → Nouveau → Groupe.',p:'New-ADGroup -Name GG_Lyon -GroupScope Global -Path "OU=Groupes,OU=Lyon,DC=tssr,DC=lan"\nNew-ADGroup -Name DL_Lyon_M -GroupScope DomainLocal -Path "OU=Groupes,OU=Lyon,DC=tssr,DC=lan"'},
  {t:'Les membres respectent AGDLP.',ck:A=>{const a=G(A,'GG_Lyon'),b=G(A,'DL_Lyon_M');return !!a&&!!b&&['mgirard','elambert','scohen'].every(s=>isIn(A,a,U(A,s)))&&a.m.length===3&&b.m.length===1&&b.m[0]===a.i},h:'Comptes dans le global, global dans le domaine local.',g:'Onglet Membres des deux groupes.',p:'Add-ADGroupMember -Identity GG_Lyon -Members mgirard,elambert,scohen\nAdd-ADGroupMember -Identity DL_Lyon_M -Members GG_Lyon'},
  {t:'Manon Girard a ouvert sa session sur CLI-W11 et choisi son mot de passe.',ck:A=>!!(U(A,'mgirard')||{}).chg,h:'Test final, comme avant de fermer un ticket.',g:'Onglet Poste CLI-W11.',log:['mgirard','Bienvenue2026!','Rhone+Saone69']}],
 fin:{ret:'Tu viens de faire tout le cycle : structure, comptes, groupes, AGDLP, test. C\'est ce qu\'on attend d\'un TSSR sur Active Directory.',jury:'Présente en deux minutes la mise en place d\'une agence dans Active Directory.',rep:'Je crée les OU, puis les comptes avec un mot de passe provisoire, un groupe global pour les personnes et un groupe de domaine local par droit. J\'emboîte selon AGDLP, je teste une ouverture de session et je documente.'}},

{id:'libre',n:0,t:'Bac à sable',min:0,mode:'',ctx:'Aucune consigne : la société TSSR est déjà en place, essaie ce que tu veux. Rien ne peut casser, tu peux tout remettre à zéro.',init:soc,files:{'C:\\Scripts\\nouveaux.csv':'Prenom;Nom;Login;Service\nLéa;Martin;lmartin;Compta\nMehdi;Amrani;mamrani;Compta\nClara;Noël;cnoel;RH\n'},T:[]}];
return{L,NV,get:id=>L.find(m=>m.id===id)}})();
/* ---------- Page « Windows Server » : missions, fenêtre Active Directory, console, poste CLI-W11 ---------- */
const WinSrv=(()=>{
const D=WsAD,{AdErr}=D,lc=D.lc,KEY='tssr2-winsrv',RUN='tssr2-winsrv-run'; /* réussites (synchronisées) ; missions en cours (sur cet appareil) */
/* PowerShell ou les consignes peuvent être dans une autre fenêtre (trois-colonnes.js) : sans parent donné, on cherche partout. */
let COL=null;const ici=()=>COL?[document,...COL.racines()]:[document];
const q=(s,r)=>{if(r)return r.querySelector(s);for(const d of ici()){const e=d.querySelector(s);if(e)return e}return null},qa=(s,r)=>(r?[r]:ici()).flatMap(d=>[...d.querySelectorAll(s)]);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let ST={done:{},run:{}};
const js=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(e){return{}}};
function load(){ST={done:js(KEY).done||{},run:js(RUN)}}
function save(){if(R){R.at=Date.now();ST.run=js(RUN);ST.run[M.id]=R;const K=Object.keys(ST.run).sort((a,b)=>ST.run[b].at-ST.run[a].at);K.slice(4).forEach(k=>delete ST.run[k])}try{localStorage.setItem(RUN,JSON.stringify(ST.run))}catch(e){}if(R&&RET)RET.note(etat(),fait||'action dans la fenêtre')}
const etat=()=>JSON.stringify({A:R.A,files:R.files||{}});
function remet(t){const x=JSON.parse(t);stopAsk();A=R.A=x.A;R.files=x.files;sh.files=R.files;closeMenu();dlgs=[];W.sel=[];W.find=null;if(!A.o[W.at])W.at=1;gui();cli();ps1();check()}
function saveDone(){try{localStorage.setItem(KEY,JSON.stringify({done:Object.assign({},js(KEY).done,ST.done)}))}catch(e){}}
let M=null,R=null,A=null,sh=null,view='gui';      /* mission, son état enregistré {A,q,h,files,at}, annuaire, console */
let RET=null,fait='';                               /* annuler, rétablir (terminal.js) */
let W=null;                                        /* fenêtre : dossier ouvert, sélection, arbre déplié, options */
const isLab=()=>M&&M.id!=='libre';

/* ===== Liste des missions ===== */
function pick(){load();const L=WsMis.L,n=L.filter(m=>m.T.length&&ST.done[m.id]).length,N=L.filter(m=>m.T.length).length;
  LabUI.prog('wsCount',n,N);let k0=0;
  LabUI.liste(q('#wsList'),'winsrv',[1,2,3,4,0].flatMap(v=>L.filter(m=>m.n===v).map(m=>{const k=ST.run[m.id],c=+(k&&k.ok)||0,T=m.T.length;return{at:`data-id="${m.id}"`,n:++k0,ic:T?'':'win',t:m.t,l:0,g:v?WsMis.NV[v]:'Sans consigne',libre:!T,st:ST.done[m.id]?'ok':c?'run':'',p:c/T,
    m:!T?'Société déjà en place':(ST.done[m.id]?'Réussie · ':c?`${c} tâche${c>1?'s':''} sur ${T} · `:'')+m.min+' min · '+(m.mode==='ps'?'PowerShell':'souris ou PowerShell')}})));
  qa('#wsList .sc').forEach(b=>b.onclick=()=>open(b.dataset.id))}
function fresh(){A=D.vide();M.init(A);R={A,q:{},h:{},files:Object.assign({},M.files||{}),ok:0,at:Date.now()}}
function open(id){load();M=WsMis.get(id);if(!M)return;q('#wsView').dataset.lab=id;const k=ST.run[id];if(k&&k.A&&!(ST.done[id]&&M.T.length&&k.ok===M.T.length)){R=k;A=R.A;R.files=R.files||{}}else fresh();
  start();q('#wsPick').hidden=true;q('#wsView').hidden=false;Volet.labo();vHaut()}
function start(){stopAsk();W={at:1,sel:[],open:{1:1},adv:0,ps:''};CL={s:'login'};newShell();view='gui';if(M.mode==='ps')COL.ouvre();else COL.ferme();dlgs=[];say='';brief();gui();cli();tabs();check(1);RET.debut(etat())}
function back(){stopAsk();save();M=R=null;closeMenu();q('#wsView').hidden=true;q('#wsPick').hidden=false;pick()}

/* ===== Consignes et correction ===== */
function brief(){const m=M,B=q('#wsBrief');
  B.innerHTML=`<header class="lb-h"><h2 class="q">${typo(esc(m.t))}</h2><p class="lb-m"><span>${m.n?'Niveau '+m.n:'Libre'}</span><span id="wsProg"></span></p></header><p>${typo(esc(m.ctx))}</p>`+
   (m.fiche?`<dl class="ws-fiche">${m.fiche.map(([a,b])=>`<div><dt>${typo(esc(a))}</dt><dd>${typo(esc(b))}</dd></div>`).join('')}</dl>`:'')+
   (m.T.length?`<ol class="ci-tasks" id="wsTasks">${m.T.map((t,i)=>`<li data-i="${i}"><span class="mk" aria-hidden="true">○</span><div class="tx">${esc(t.t)}${t.q?rep(t,i):''}</div><button class="link hb">Indice</button><div class="ws-hint" hidden></div></li>`).join('')}</ol>`:'<p class="empty" style="margin:0">Comptes de la société : prénom + nom, par exemple pgirard. Mot de passe de tout le monde : Bienvenue2026!</p>')+
   `<div id="wsFin"></div><div class="actions"><button class="btn" id="wsReset">${m.T.length?'Recommencer la mission':'Remettre l\'annuaire de départ'}</button></div>`;
  qa('#wsTasks li').forEach(li=>{const i=+li.dataset.i,t=m.T[i];q('.hb',li).onclick=()=>{R.h[i]=Math.min(2,(R.h[i]||0)+1);hint(li,t,R.h[i]);save()};if(R.h[i])hint(li,t,R.h[i]);
    qa('.ws-ch',li).forEach(b=>b.onclick=()=>{R.q[i]=+b.dataset.c===t.a?1:0;qa('.ws-ch',li).forEach(x=>x.classList.toggle('ko',x===b&&!R.q[i]));ans(li,i,R.q[i])});
    const f=q('form',li);if(f)f.onsubmit=e=>{e.preventDefault();const v=nr(q('input',f).value);if(!v)return;R.q[i]=t.a.some(x=>nr(x)===v)?1:0;R.qv=R.qv||{};R.qv[i]=q('input',f).value;ans(li,i,R.q[i])}});
  q('#wsReset').onclick=()=>confirmBox(m.T.length?'Recommencer la mission ? L\'annuaire revient à son état de départ.':'Remettre l\'annuaire de départ ?',()=>{delete ST.run[m.id];fresh();start()})}
const nr=s=>D.noAcc(s).replace(/[«»"'’]/g,' ').replace(/\s+/g,' ').trim();
function rep(t,i){const v=(R.qv||{})[i]||'';return t.c?`<div class="ws-chs">${t.c.map((c,k)=>`<button class="chip ws-ch" data-c="${k}">${esc(c)}</button>`).join('')}</div><div class="ws-r" role="status"></div>`:`<form class="ws-q"><input type="text" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ta réponse"><button class="btn">Vérifier</button></form><div class="ws-r" role="status"></div>`}
function ans(li,i,ok){q('.ws-r',li).textContent=ok?'':'Ce n\'est pas ça. Regarde encore, ou ouvre l\'indice.';check()}
function hint(li,t,n){const b=q('.ws-hint',li),sol=t.g||t.p||t.log||t.q;b.hidden=false;
  b.innerHTML=`<p>${typo(esc(t.h))}</p>`+(n>1?(t.g&&M.mode!=='ps'?`<p><b>À la souris.</b> ${esc(t.g)}</p>`:'')+(t.p?`<p><b>${M.mode==='ps'||!t.g?'Commande.':'En PowerShell.'}</b></p><pre>${esc(t.p)}</pre>`:'')+(t.c&&!t.p&&!t.g?`<p><b>Réponse.</b> ${esc(t.c[t.a])}</p>`:''):'');
  const h=q('.hb',li);h.textContent='Voir la solution';h.hidden=n>1||!sol}
function check(first){if(!M)return;const res=M.T.map((t,i)=>{try{return t.q?!!R.q[i]:!!t.ck(A,R)}catch(e){return false}}),n=res.filter(Boolean).length,av=R.ok;R.ok=n;
  qa('#wsTasks li').forEach((li,i)=>{const o=res[i];if(o&&!li.classList.contains('ok')&&!first)li.classList.add('ws-new');li.classList.toggle('ok',o);q('.mk',li).textContent=o?'✓':'○';if(o&&M.T[i].q){const f=q('form',li);if(f){q('input',f).readOnly=true;q('button',f).hidden=true}if(M.T[i].c)qa('.ws-ch',li).forEach((b,k)=>{b.classList.toggle('good',k===M.T[i].a);b.disabled=true});const r=q('.ws-r',li);if(r)r.textContent=''}});
  if(isLab()){q('#wsProg').textContent=n===M.T.length?'Mission réussie':`${n} sur ${M.T.length} validée${n>1?'s':''}`;
    const F=q('#wsFin');if(n===M.T.length){if(!F.innerHTML){const f=M.fin,L=WsMis.L.filter(m=>m.T.length),nx=L.slice(L.indexOf(M)+1).find(m=>!ST.done[m.id])||L.find(m=>m!==M&&!ST.done[m.id]);
        if(!ST.done[M.id]){ST.done[M.id]=new Date().toLocaleDateString('sv');saveDone();if(!first&&typeof toast==='function')toast('✓ Mission réussie')}
        F.innerHTML=`<div class="ws-fin"><b>✓ Mission réussie</b><p>${typo(esc(f.ret))}</p><details><summary>Question de jury : ${esc(f.jury)}</summary><p>${typo(esc(f.rep))}</p></details>${nx?`<div class="actions"><button class="btn primary" id="wsNext">Mission suivante : ${esc(nx.t)}</button></div>`:''}</div>`;
        if(nx)q('#wsNext').onclick=()=>{save();open(nx.id)};if(!first)F.scrollIntoView({block:'nearest'})}}
    else F.innerHTML=''}else q('#wsProg').textContent='Bac à sable';
  save();if(n!==av||first)try{document.dispatchEvent(new Event('winsrv'))}catch(e){}}

/* ===== Onglets ===== */
const TABS=[['gui','Active Directory'],['cli','Poste CLI-W11']];
function tabs(){q('#wsTabs').innerHTML=TABS.map(([k,t])=>`<button role="tab" data-v="${k}" aria-selected="${k===view}">${t}</button>`).join('');qa('#wsTabs button').forEach(b=>b.onclick=()=>{view=b.dataset.v;tabs()});
  q('#wsGui').hidden=view!=='gui';q('#wsCli').hidden=view!=='cli';if(view==='gui')gui();if(view==='cli')cli()}

/* ===== Fenêtre « Utilisateurs et ordinateurs Active Directory » ===== */
const IC={dom:'globe',ou:'folder',cont:'folder',user:'user',group:'users',computer:'pc'};
const ico=o=>`<span class="ws-ic${o.c==='user'||o.c==='computer'?(o.en?'':' off'):''}" data-c="${o.c}" aria-hidden="true">${svgI(IC[o.c])}</span>`+((o.c==='user'||o.c==='computer')&&!o.en?'<span class="sr-only"> (désactivé)</span>':'');
const typ=o=>o.c==='group'?`Groupe de ${o.cat==='Security'?'sécurité':'distribution'} - ${({Global:'Global',DomainLocal:'Domaine local',Universal:'Universel'})[o.scope]}`:o.i===2?'builtinDomain':D.CL[o.c];
const srt=L=>L.sort((a,b)=>a.n.localeCompare(b.n,'fr'));
const g$=()=>q('#wsGui');
let say='';
function node(o,d){const K=srt(D.kids(A,o.i).filter(D.isBox)),op=W.open[o.i];return `<li role="treeitem" aria-expanded="${K.length?!!op:''}" aria-selected="${W.at===o.i}"><div class="ws-n${W.at===o.i?' on':''}" data-i="${o.i}" style="padding-left:${d*12}px"><button class="ws-x" data-x="${o.i}" tabindex="-1" aria-hidden="true">${K.length?(op?'▾':'▸'):''}</button><button class="ws-nn">${ico(o)}${esc(o.n)}</button></div>${op&&K.length?`<ul role="group">${K.map(k=>node(k,d+1)).join('')}</ul>`:''}</li>`}
function gui(){if(!M)return;const at=A.o[W.at]||(W.at=1,A.o[1]);W.sel=W.sel.filter(i=>A.o[i]&&(A.o[i].p===W.at||W.find));let L=W.find?W.find.map(i=>A.o[i]).filter(Boolean):srt(D.kids(A,W.at)).sort((a,b)=>D.isBox(b)-D.isBox(a));
  const can=!['ps'].includes(M.mode),b=(k,t,ic,off)=>`<button class="ws-tb" data-k="${k}"${off?' disabled':''}>${ic?svgI(ic):''}${t}</button>`,one=W.sel.length===1;
  g$().innerHTML=`<div class="ws-ttl">Utilisateurs et ordinateurs Active Directory<span>SRV-DC1.tssr.lan</span></div>
  <div class="ws-bar" role="toolbar" aria-label="Actions">${b('action','Action ▾','')}${b('aff','Affichage ▾','')}<i></i>${b('nou','Utilisateur','uplus',!can)}${b('ngr','Groupe','users',!can)}${b('nor','OU','folder',!can)}${b('find','Rechercher','search')}${b('prop','Propriétés','props',!one)}</div>
  <div class="ws-body"><ul class="ws-tree" role="tree" aria-label="Arbre du domaine">${node(A.o[1],0)}</ul>
  <div class="ws-list" tabindex="0" aria-label="Contenu"><div class="ws-path">${W.find?`Résultats de la recherche (${L.length}) <button class="link" data-k="fclose">Fermer la recherche</button>`:esc(D.canon(A,at).replace(/\//g,' › '))}</div>
  <table><thead><tr><th>Nom</th><th>Type</th><th>${W.find?'Emplacement':'Description'}</th></tr></thead><tbody>${L.map(o=>`<tr data-i="${o.i}" class="${W.sel.includes(o.i)?'on':''}" aria-selected="${W.sel.includes(o.i)}"><td>${ico(o)}${esc(o.n)}</td><td>${typo(esc(typ(o)))}</td><td>${typo(esc(W.find?(A.o[o.p]?D.canon(A,A.o[o.p]):''):o.desc||''))}</td></tr>`).join('')||`<tr class="nil"><td colspan="3">${W.find?'Aucun élément trouvé.':'Ce dossier est vide.'}</td></tr>`}</tbody></table></div></div>
  <div class="ws-eq" role="status">${say||(can?'Clic droit sur un objet pour les actions, double-clic pour ses propriétés.':'Cette mission se fait en PowerShell. Ici, tu peux seulement regarder le résultat.')}</div><div class="ws-ov" hidden></div>`;
  wire();drawDlg()}
function wire(){const g=g$();
  qa('.ws-n',g).forEach(n=>{const i=+n.dataset.i;q('.ws-x',n).onclick=()=>{W.open[i]=!W.open[i];gui()};q('.ws-nn',n).onclick=()=>{if(W.at===i&&!W.find)W.open[i]=1;W.at=i;W.find=null;W.sel=[];W.open[i]=W.open[i]??1;gui()};q('.ws-nn',n).ondblclick=()=>{W.open[i]=!W.open[i];gui()};
    n.oncontextmenu=e=>{e.preventDefault();W.at=i;W.find=null;W.sel=[];gui();menu(e.clientX,e.clientY,items([A.o[i]],1))}});
  qa('.ws-list tbody tr[data-i]',g).forEach(r=>{const i=+r.dataset.i;let t=0;r.onclick=e=>{if(e.ctrlKey||e.metaKey)W.sel=W.sel.includes(i)?W.sel.filter(x=>x!==i):[...W.sel,i];else if(e.shiftKey&&W.sel.length){const ids=qa('.ws-list tbody tr[data-i]',g).map(x=>+x.dataset.i),a=ids.indexOf(W.sel[0]),z=ids.indexOf(i);W.sel=ids.slice(Math.min(a,z),Math.max(a,z)+1)}else W.sel=[i];mark()};
    r.ondblclick=()=>openO(A.o[i]);r.oncontextmenu=e=>{e.preventDefault();if(!W.sel.includes(i)){W.sel=[i];mark()}menu(e.clientX,e.clientY,items(W.sel.map(x=>A.o[x])))}});
  const l=q('.ws-list',g);l.oncontextmenu=e=>{if(e.defaultPrevented||W.find)return;e.preventDefault();W.sel=[];mark();menu(e.clientX,e.clientY,items([A.o[W.at]],1))};
  l.onkeydown=e=>{const ids=qa('tbody tr[data-i]',l).map(x=>+x.dataset.i),k=ids.indexOf(W.sel[0]);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const z=ids[Math.max(0,Math.min(ids.length-1,k+(e.key==='ArrowDown'?1:-1)))];if(z){W.sel=[z];mark()}}else if(e.key==='Enter'&&W.sel[0])openO(A.o[W.sel[0]]);else if(e.key==='Delete'&&W.sel.length)act.del(W.sel.map(i=>A.o[i]))};
  qa('[data-k]',g).forEach(b=>b.onclick=e=>{const k=b.dataset.k,r=b.getBoundingClientRect();e.stopPropagation();
    if(k==='action')menu(r.left,r.bottom,items(W.sel.length?W.sel.map(i=>A.o[i]):[A.o[W.at]],!W.sel.length));
    else if(k==='aff')menu(r.left,r.bottom,[[(W.adv?'✓ ':'')+'Fonctionnalités avancées',()=>{W.adv=W.adv?0:1;say=W.adv?'L\'onglet Objet apparaît maintenant dans les propriétés.':'';gui()}],['Actualiser',()=>gui()]]);
    else if(k==='fclose'){W.find=null;W.sel=[];gui()}else if(k==='prop')act.prop(A.o[W.sel[0]]);else act[k]()})}
function mark(){qa('.ws-list tbody tr[data-i]',g$()).forEach(r=>{const on=W.sel.includes(+r.dataset.i);r.classList.toggle('on',on);r.setAttribute('aria-selected',on)});const p=q('[data-k=prop]',g$());if(p)p.disabled=W.sel.length!==1}
function openO(o){if(D.isBox(o)){W.at=o.i;W.find=null;W.sel=[];for(let p=o;p;p=A.o[p.p])W.open[p.i]=1;gui()}else act.prop(o)}
/* Menu */
function menu(x,y,L){closeMenu();const m=document.createElement('div');m.className='ws-menu';m.setAttribute('role','menu');m.innerHTML=L.map((it,i)=>it==='-'?'<hr>':`<button role="menuitem" data-i="${i}">${esc(it[0])}</button>`).join('');document.body.appendChild(m);
  const w=m.offsetWidth,h=m.offsetHeight;m.style.left=Math.max(6,Math.min(x,innerWidth-w-6))+'px';m.style.top=Math.max(6,Math.min(y,innerHeight-h-6))+'px';qa('button',m).forEach(b=>b.onclick=()=>{const f=L[b.dataset.i][1];closeMenu();f()});q('button',m).focus();m.addEventListener('focusout',e=>{if(e.relatedTarget&&!m.contains(e.relatedTarget))closeMenu()});
  m.onkeydown=e=>{const B=qa('button',m),k=B.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();B[(k+(e.key==='ArrowDown'?1:-1)+B.length)%B.length].focus()}if(e.key==='Escape'){e.stopPropagation();closeMenu()}};setTimeout(()=>addEventListener('pointerdown',outMenu,true),0)}
function outMenu(e){if(!e.target.closest('.ws-menu'))closeMenu()}
function closeMenu(){removeEventListener('pointerdown',outMenu,true);qa('.ws-menu').forEach(m=>m.remove())}
function items(L,tree){L=L.filter(Boolean);const o=L[0],I=[],ps=M.mode==='ps';if(!o)return[['Actualiser',()=>gui()]];
  if(L.length===1&&D.isBox(o)&&!ps){I.push(['Nouveau : Utilisateur',()=>act.nou(o)],['Nouveau : Groupe',()=>act.ngr(o)]);if(o.c!=='cont')I.push(['Nouveau : Unité d\'organisation',()=>act.nor(o)]);I.push('-')}
  if(D.isBox(o)&&L.length===1)I.push(['Rechercher…',()=>act.find()]);
  if(!ps){const U=L.every(x=>x.c==='user'),P=L.every(x=>['user','computer','group'].includes(x.c));
    if(P)I.push(['Ajouter à un groupe…',()=>act.addg(L)]);if(U){if(L.some(x=>x.en))I.push(['Désactiver le compte',()=>act.en(L,0)]);if(L.some(x=>!x.en))I.push(['Activer le compte',()=>act.en(L,1)]);if(L.length===1)I.push(['Réinitialiser le mot de passe…',()=>act.pw(o)])}
    if(o.c!=='dom'){I.push('-',['Déplacer…',()=>act.move(L)],['Supprimer',()=>act.del(L)]);if(L.length===1)I.push(['Renommer',()=>act.ren(o)])}}
  if(L.length===1&&o.c!=='cont')I.push('-',['Propriétés',()=>act.prop(o)]);I.push(['Actualiser',()=>gui()]);return I.filter((x,i,a)=>x!=='-'||(i&&a[i-1]!=='-'&&i<a.length-1))}

/* ===== Boîtes de dialogue (empilées dans la fenêtre) ===== */
let dlgs=[];
function dlg(d){dlgs.push(d);drawDlg()}
function shut(){dlgs.pop();gui()}
function drawDlg(){const ov=q('.ws-ov',view==='gui'?g$():document);const v=view==='gui'?ov:null;if(!v)return;const d=dlgs[dlgs.length-1];v.hidden=!d;if(!d){v.innerHTML='';return}
  v.innerHTML=`<div class="ws-dlg${d.big?' ws-big':''}" role="dialog" aria-modal="true" aria-label="${esc(d.t)}"><div class="ws-dt">${esc(d.t)}<button class="ws-cx" aria-label="Fermer">✕</button></div><form class="ws-db" novalidate>${d.html()}</form></div>`;
  const f=q('form',v);q('.ws-cx',v).onclick=()=>{d.no?d.no():shut()};
  const ft=document.createElement('div');ft.className='ws-df';ft.innerHTML=(d.btn||[['OK','ok',1],['Annuler','no']]).map(([t,k,p,off])=>`<button type="${p?'submit':'button'}" class="btn${p?' primary':''}" data-b="${k}"${off?' disabled':''}>${esc(t)}</button>`).join('');f.appendChild(ft);
  const go=k=>{if(k==='no')return d.no?d.no():shut();try{d[k](f)}catch(e){if(e instanceof AdErr)err(e.message,e.aide);else throw e}};
  f.onsubmit=e=>{e.preventDefault();const p=q('[type=submit]',ft);if(p&&!p.disabled)go(p.dataset.b)};qa('[type=button][data-b]',ft).forEach(b=>b.onclick=()=>go(b.dataset.b));
  v.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();go('no')}};if(d.wire)d.wire(f);const z=q('[autofocus]',f)||q('input:not([type=checkbox]):not([type=radio]):not([readonly]),[type=submit]',f);if(z&&matchMedia('(pointer:fine)').matches){z.focus({preventScroll:true})}}
const box=(m,aide,btn,ok,t)=>dlg({t:t||'Services de domaine Active Directory',html:()=>`<div class="ws-msg"><p>${typo(esc(m))}</p>${aide?`<p class="ws-aide">${svgI('bulb')}<span>${esc(aide)}</span></p>`:''}</div>`,btn:btn||[['OK','no',1]],ok});
const err=(m,a)=>box(/[.?»!]$/.test(m)?m:m+'.',a);
function confirmBox(m,fn){view='gui';tabs();dlgs=[];box(m,'',[['Oui','ok',1],['Non','no']],()=>{dlgs=[];fn()},'Confirmer')}
const ro=()=>{if(M.mode==='ps'){err('Cette mission se fait en PowerShell','Tape la commande dans PowerShell, à droite.');return true}};
/* Fin d'une action : commande équivalente, puis correction */
const Q=s=>/^[\w.\-]+$/.test(s)?s:`"${String(s).replace(/[`"$]/g,'`$&')}"`,id=o=>o.c==='ou'||o.c==='cont'?`"${D.dn(A,o)}"`:Q(o.sam);
function did(c){say=c?`Même action en PowerShell : <code>${esc(c)}</code>`:'';gui();check()}
const F=(l,n,v='',x='')=>`<label class="ws-f"><span>${l}</span><input type="text" name="${n}" value="${esc(v)}" autocomplete="off" spellcheck="false" ${x}></label>`,Cb=(l,n,on,x='')=>`<label class="ws-cb"><input type="checkbox" name="${n}"${on?' checked':''} ${x}><span>${l}</span></label>`,Rd=(l,n,v,on)=>`<label class="ws-cb"><input type="radio" name="${n}" value="${v}"${on?' checked':''}>${l}</label>`,Pw=(l,n)=>`<label class="ws-f"><span>${l}</span><input type="password" name="${n}" autocomplete="new-password"></label>`;
const val=(f,n)=>{const e=f.elements[n];return e==null?undefined:e.type==='checkbox'?e.checked:e.value.trim?e.value.trim():e.value};
const where=o=>`<p class="ws-in0">Créer dans : ${esc(D.canon(A,o)+'/')}</p>`;
const act={
 nor(o){if(ro())return;o=o||A.o[W.at];dlg({t:'Nouvel objet - Unité d\'organisation',html:()=>where(o)+F('Nom :','n')+Cb('Protéger le conteneur contre une suppression accidentelle','p',1),ok(f){const n=val(f,'n'),x=D.op.ou(A,{n,p:o.i,prot:val(f,'p')});W.open[o.i]=1;dlgs=[];did(`New-ADOrganizationalUnit -Name ${Q(x.n)} -Path "${D.dn(A,o)}"${x.prot?'':' -ProtectedFromAccidentalDeletion $false'}`)}})},
 ngr(o){if(ro())return;o=o||A.o[W.at];dlg({t:'Nouvel objet - Groupe',html:()=>where(o)+F('Nom du groupe :','n')+F('Nom de groupe (antérieur à Windows 2000) :','s')+`<div class="ws-2"><fieldset><legend>Étendue du groupe</legend>${Rd('Domaine local','sc','DomainLocal')}${Rd('Globale','sc','Global',1)}${Rd('Universelle','sc','Universal')}</fieldset><fieldset><legend>Type de groupe</legend>${Rd('Sécurité','ca','Security',1)}${Rd('Distribution','ca','Distribution')}</fieldset></div>`,
   wire(f){let t=0;f.elements.s.oninput=()=>t=1;f.elements.n.oninput=()=>{if(!t)f.elements.s.value=f.elements.n.value}},ok(f){const x=D.op.group(A,{n:val(f,'n'),sam:val(f,'s')||val(f,'n'),p:o.i,scope:val(f,'sc'),cat:val(f,'ca')});dlgs=[];did(`New-ADGroup -Name ${Q(x.n)}${x.sam!==x.n?` -SamAccountName ${Q(x.sam)}`:''} -GroupScope ${x.scope} -GroupCategory ${x.cat} -Path "${D.dn(A,o)}"`)}})},
 nou(o){if(ro())return;o=o||A.o[W.at];const v={},page1=()=>dlg({t:'Nouvel objet - Utilisateur',btn:[['Suivant >','ok',1],['Annuler','no']],html:()=>where(o)+F('Prénom :','g',v.g)+F('Nom :','s',v.s)+F('Nom complet :','n',v.n)+`<label class="ws-f"><span>Nom d'ouverture de session de l'utilisateur :</span><span class="ws-u"><input type="text" name="u" value="${esc(v.u||'')}" autocomplete="off" autocapitalize="off" spellcheck="false"><b>@tssr.lan</b></span></label>`+`<label class="ws-f"><span>Nom d'ouverture de session (antérieur à Windows 2000) :</span><span class="ws-u"><b>TSSR\\</b><input type="text" name="sam" value="${esc(v.sam||'')}" autocomplete="off" autocapitalize="off" spellcheck="false"></span></label>`,
   wire(f){const E=f.elements;let a=!!v.nt,b=!!v.st;E.g.oninput=E.s.oninput=()=>{if(!a)E.n.value=(E.g.value.trim()+' '+E.s.value.trim()).trim()};E.n.oninput=()=>{a=v.nt=true};E.u.oninput=()=>{if(!b)E.sam.value=E.u.value.slice(0,20)};E.sam.oninput=()=>{b=v.st=true}},
   ok(f){for(const k of['g','s','n','u','sam'])v[k]=val(f,k);if(!v.n)throw new AdErr('Le nom complet est vide','Remplis au moins le prénom et le nom.');if(!v.sam)throw new AdErr('Le nom d\'ouverture de session est vide','Exemple de convention : première lettre du prénom + nom, donc lmartin.');
    const t=JSON.parse(JSON.stringify(A));D.op.user(t,{n:v.n,sam:v.sam,upn:v.u?v.u+'@tssr.lan':'',p:o.i});dlgs.pop();page2()}}),
  page2=()=>dlg({t:'Nouvel objet - Utilisateur',btn:[['< Précédent','prev'],['Suivant >','ok',1],['Annuler','no']],html:()=>where(o)+Pw('Mot de passe :','p')+Pw('Confirmer le mot de passe :','p2')+Cb('L\'utilisateur doit changer le mot de passe à la prochaine ouverture de session','must',v.must!==false)+Cb('L\'utilisateur ne peut pas changer de mot de passe','cant',v.cant)+Cb('Le mot de passe n\'expire jamais','never',v.never)+Cb('Le compte est désactivé','dis',v.dis),
   wire:f=>opts(f),prev(){dlgs.pop();page1()},ok(f){for(const k of['must','cant','never','dis'])v[k]=val(f,k);const p=f.elements.p.value;if(p!==f.elements.p2.value)throw new AdErr('Les mots de passe ne correspondent pas','Tape deux fois le même mot de passe.');
    const w=D.pwBad(A,{sam:v.sam,disp:v.n},p);if(w.length)throw new AdErr(`Windows ne peut pas définir le mot de passe de ${v.n} car : ${D.M.mdp}`,'Mot de passe refusé : '+w.join(', et ')+'.');v.p=p;dlgs.pop();page3()}}),
  page3=()=>dlg({t:'Nouvel objet - Utilisateur',btn:[['Terminer','ok',1],['Annuler','no']],html:()=>where(o)+`<p>L'objet suivant sera créé :</p><pre class="ws-sum">Nom complet : ${esc(v.n)}\n\nNom de session de l'utilisateur : ${esc(v.u?v.u+'@tssr.lan':v.sam)}\n${v.must?'\nL\'utilisateur doit changer le mot de passe à la prochaine ouverture de session.':''}${v.cant?'\nL\'utilisateur ne peut pas changer de mot de passe.':''}${v.never?'\nLe mot de passe n\'expire jamais.':''}${v.dis?'\nLe compte est désactivé.':''}</pre>`,
   ok(){const x=D.op.user(A,{n:v.n,given:v.g,sur:v.s,disp:v.n,sam:v.sam,upn:v.u?v.u+'@tssr.lan':'',p:o.i,pw:v.p,en:v.dis?0:1,must:v.must?1:0,never:v.never?1:0,cant:v.cant?1:0});dlgs=[];W.sel=[x.i];
    did(`New-ADUser -Name ${Q(x.n)}${v.g?` -GivenName ${Q(v.g)}`:''}${v.s?` -Surname ${Q(v.s)}`:''} -DisplayName ${Q(x.n)} -SamAccountName ${Q(x.sam)}${x.upn?` -UserPrincipalName ${x.upn}`:''} -Path "${D.dn(A,o)}" -AccountPassword (Read-Host -AsSecureString "Mot de passe")${v.must?' -ChangePasswordAtLogon $true':''}${v.never?' -PasswordNeverExpires $true':''}${v.dis?'':' -Enabled $true'}`)}});page1()},
 en(L,on){if(ro())return;for(const o of L){try{D.op[on?'enable':'disable'](A,o)}catch(e){return err(e.message,e.aide)}}did(L.map(o=>`${on?'Enable':'Disable'}-ADAccount ${id(o)}`).join('; '));box(L.length>1?`Les ${L.length} comptes ont été ${on?'activés':'désactivés'}.`:`L'objet ${L[0].n} a été ${on?'activé':'désactivé'}.`)},
 pw(o){if(ro())return;dlg({t:'Réinitialiser le mot de passe',html:()=>`<p>${typo(esc(o.n))}</p>`+Pw('Nouveau mot de passe :','p')+Pw('Confirmer le mot de passe :','p2')+Cb('L\'utilisateur doit changer le mot de passe à la prochaine ouverture de session','must',!o.never,o.never?'disabled':'')+`<p class="ws-aide">Statut du verrouillage du compte : ${o.lock?'<b>Verrouillé</b>':'Déverrouillé'}</p>`+Cb('Déverrouiller le compte de l\'utilisateur','un',0,o.lock?'':'disabled'),
   ok(f){const p=f.elements.p.value;if(p!==f.elements.p2.value)throw new AdErr('Les mots de passe ne correspondent pas','Tape deux fois le même mot de passe.');D.op.pw(A,o,p);const m=val(f,'must'),u=val(f,'un');D.op.must(A,o,m);if(u)D.op.unlock(A,o);dlgs=[];did(`Set-ADAccountPassword ${id(o)} -Reset -NewPassword (Read-Host -AsSecureString "Mot de passe")${m?`; Set-ADUser ${id(o)} -ChangePasswordAtLogon $true`:''}${u?`; Unlock-ADAccount ${id(o)}`:''}`);box(`Le mot de passe de ${o.n} a été modifié.`,o.lock?'Le compte est toujours verrouillé : coche aussi « Déverrouiller le compte ».':'')}})},
 del(L){if(ro())return;const o=L[0];box(L.length>1?`Voulez-vous vraiment supprimer ces ${L.length} objets ?`:`Voulez-vous vraiment supprimer ${D.CL[o.c].toLowerCase()} nommé « ${o.n} » ?`.replace('supprimer unité','supprimer l\'unité').replace('supprimer utilisateur','supprimer l\'utilisateur').replace('supprimer groupe','supprimer le groupe').replace('supprimer ordinateur','supprimer l\'ordinateur').replace('organisation nommé ','organisation nommée '),'',[['Oui','ok',1],['Non','no']],()=>{dlgs.pop();const go=rec=>{const C=L.map(x=>`${({ou:'Remove-ADOrganizationalUnit',user:'Remove-ADUser',group:'Remove-ADGroup'})[x.c]||'Remove-ADObject'} ${id(x)}${rec?' -Recursive':''}`).join('; ');for(const x of L)D.op.suppr(A,x,rec);if(!A.o[W.at])W.at=1;W.sel=[];dlgs=[];did(C)};
   const K=D.kids(A,o.i);if(o.c==='ou'&&K.length&&!o.prot)box(`L'objet ${o.n} contient d'autres objets. Voulez-vous vraiment supprimer l'objet ${o.n} et tous les objets qu'il contient ?`,`Il contient ${K.length} objet${K.length>1?'s':''} : ${K.map(k=>k.n).slice(0,5).join(', ')}.`,[['Oui','ok',1],['Non','no']],()=>{dlgs=[];go(1)},'Confirmer la suppression de la sous-arborescence');
   else go(0)})},
 ren(o){if(ro())return;dlg({t:'Renommer',html:()=>F(o.c==='user'?'Nom complet :':'Nom :','n',o.n)+(o.c==='user'||o.c==='group'?F('Nom d\'ouverture de session (antérieur à Windows 2000) :','s',o.sam):''),ok(f){const n=val(f,'n'),s=val(f,'s'),d=id(o),c=`Rename-ADObject "${D.dn(A,o)}" -NewName ${Q(n)}`;if(s&&s!==o.sam){const y=D.bySam(A,s);if(y&&y.i!==o.i)throw new AdErr(D.M.compte,`« ${s} » est déjà pris par « ${y.n} ».`)}D.op.rename(A,o,n);let z='';if(s&&s!==o.sam){o.sam=s;z=`; Set-AD${o.c==='user'?'User':'Group'} ${d} -SamAccountName ${Q(s)}`}dlgs=[];did(c+z)}})},
 move(L){if(ro())return;let t=W.find?1:W.at;const tr=(o,d)=>`<button type="button" class="ws-nn${t===o.i?' on':''}" data-i="${o.i}" style="padding-left:${d*18+6}px">${ico(o)}${esc(o.n)}</button>`+srt(D.kids(A,o.i).filter(D.isBox)).map(k=>tr(k,d+1)).join('');
  dlg({t:'Déplacer',html:()=>`<p>Déplacer ${L.length>1?L.length+' objets':'l\'objet'} dans le conteneur :</p><div class="ws-pick">${tr(A.o[1],0)}</div>`,wire(f){qa('.ws-pick button',f).forEach(b=>b.onclick=()=>{t=+b.dataset.i;qa('.ws-pick button',f).forEach(x=>x.classList.toggle('on',x===b))})},ok(){const C=L.map(o=>`Move-ADObject "${D.dn(A,o)}" -TargetPath "${D.dn(A,A.o[t])}"`).join('; ');for(const o of L)D.op.move(A,o,t);dlgs=[];W.sel=[];did(C)}})},
 addg(L){if(ro())return;pickObj('Sélectionnez des groupes',['group'],G=>{for(const g of G)for(const o of L)D.op.join(A,g,o);dlgs=[];did(G.map(g=>`Add-ADGroupMember -Identity ${id(g)} -Members ${L.map(id).join(',')}`).join('; '));box('L\'opération Ajouter au groupe s\'est correctement terminée.')})},
 find(){dlg({t:'Rechercher Utilisateurs, contacts et groupes',btn:[['Rechercher','ok',1],['Fermer','no']],html:()=>'<p class="ws-in0">Dans : tssr.lan (tout le domaine)</p>'+F('Nom :','n','','placeholder="début du nom, ex. Martin"')+Cb('Aussi les OU et les ordinateurs','x'),ok(f){const n=D.noAcc(val(f,'n')),x=val(f,'x');W.find=srt(D.all(A).filter(o=>(['user','group'].includes(o.c)||(x&&['ou','computer'].includes(o.c)))&&(!n||[o.n,o.sam,o.sur,o.given,o.disp].some(z=>z&&D.noAcc(z).split(/[\s.]+/).some((w,i,a)=>a.slice(i).join(' ').startsWith(n))||z&&D.noAcc(z).startsWith(n))))).map(o=>o.i);W.sel=[];dlgs=[];say='';gui()}})},
 prop(o){if(!o||o.c==='cont')return;props(o)}};
function opts(f){const E=f.elements;if(!E.must||!E.never)return;const x=(a,b,m)=>{if(E[a].checked&&E[b].checked){E[b].checked=false;hintIn(f,m)}};E.never.onchange=()=>x('never','must','« Doit changer » et « n\'expire jamais » sont incompatibles : la première case a été décochée.');E.must.onchange=()=>{x('must','never','« Doit changer » et « n\'expire jamais » sont incompatibles : la seconde case a été décochée.');x('must','cant','Un utilisateur qui doit changer son mot de passe doit pouvoir le faire : la case a été décochée.')};E.cant.onchange=()=>x('cant','must','Un utilisateur qui ne peut pas changer son mot de passe ne peut pas y être obligé : la case a été décochée.')}
function hintIn(f,m){let p=q('.ws-hi',f);if(!p){p=document.createElement('p');p.className='ws-aide ws-hi';p.setAttribute('role','status');f.insertBefore(p,q('.ws-df',f))}p.innerHTML=svgI('bulb')+'<span>'+esc(m)+'</span>'}
/* Sélection d'objets : noms séparés par ; puis « Vérifier les noms » */
function pickObj(t,cls,fn){let txt='',R0=null;const res=s=>{const O=[];for(const w of s.split(/[;,]/).map(x=>x.trim()).filter(Boolean)){const k=D.noAcc(w),P=D.all(A).filter(o=>cls.includes(o.c));let H=P.filter(o=>D.noAcc(o.sam)===k||D.noAcc(o.n)===k||lc(o.upn)===lc(w));if(!H.length)H=P.filter(o=>D.noAcc(o.n).startsWith(k)||D.noAcc(o.sam).startsWith(k)||D.noAcc(o.sur).startsWith(k)&&o.sur);
    if(!H.length){const y=D.all(A).find(o=>o.sam&&(D.noAcc(o.sam)===k||D.noAcc(o.n)===k));throw new AdErr(`Impossible de trouver un objet nommé « ${w} »`,y?`« ${y.n} » existe, mais c'est ${y.c==='group'?'un groupe':y.c==='user'?'un utilisateur':'un ordinateur'}.`:'Vérifie l\'orthographe. Tu peux taper le début du nom ou le nom d\'ouverture de session.')}
    if(H.length>1)throw new AdErr('Noms multiples trouvés',`« ${w} » correspond à : ${H.slice(0,8).map(o=>`${o.n} (${o.sam})`).join(', ')}. Tape un nom plus précis.`);O.push(H[0])}return[...new Map(O.map(o=>[o.i,o])).values()]};
  dlg({t,btn:[['Vérifier les noms','ver'],['OK','ok',1],['Annuler','no']],html:()=>`<p class="ws-in0">À partir de cet emplacement : tssr.lan</p><label class="ws-f ws-fc"><span>Entrez les noms des objets à sélectionner (séparés par un point-virgule) :</span><textarea name="n" rows="2" autofocus autocomplete="off" spellcheck="false">${esc(txt)}</textarea></label>`,
   ver(f){txt=val(f,'n');if(!txt)return;R0=res(txt);txt=R0.map(o=>`${o.n} (${o.sam})`).join('; ');f.elements.n.value=R0.map(o=>o.sam).join('; ');txt=f.elements.n.value;hintIn(f,'Trouvé : '+R0.map(o=>o.n).join(', '))},ok(f){txt=val(f,'n');const L=res(txt);if(!L.length)throw new AdErr('Aucun nom n\'est saisi','Exemple : GG_Compta ou pgirard.');dlgs.pop();fn(L)}})}
/* Propriétés */
function props(o,tab0){const ps=M.mode==='ps';let T=0;const S={m:o.m?[...o.m]:null,of:D.direct(A,o).map(g=>g.i)},V={};const V0=(k,d)=>V[k]===undefined?d:V[k];
  const Ts=o.c==='user'?['Général','Compte','Organisation','Membre de']:o.c==='group'?['Général','Membres','Membre de']:o.c==='computer'?['Général','Système d\'exploitation','Membre de']:['Général'];if(W.adv&&o.c!=='dom')Ts.push('Objet');if(tab0)T=Math.max(0,Ts.indexOf(tab0));
  const mem=(L,k,fix)=>`<div class="ws-mem" data-m="${k}">${L.map(i=>A.o[i]).filter(Boolean).map(x=>`<label><input type="checkbox" value="${x.i}"${fix&&fix(x)?' disabled':''}>${ico(x)}<span>${esc(x.n)}</span><small>${typo(esc(A.o[x.p]?D.canon(A,A.o[x.p]):''))}</small></label>`).join('')||'<p class="empty">Aucun.</p>'}</div>${ps?'':`<div class="ws-ma"><button type="button" class="btn" data-ma="add">Ajouter…</button><button type="button" class="btn" data-ma="del">Supprimer</button></div>`}`;
  const PG={'Général':()=>o.c==='user'?F('Prénom :','given',V0('given',o.given))+F('Nom :','sur',V0('sur',o.sur))+F('Nom complet :','disp',V0('disp',o.disp))+F('Description :','desc',V0('desc',o.desc))+F('Bureau :','office',V0('office',o.office))+F('Numéro de téléphone :','tel',V0('tel',o.tel))+F('Adresse de messagerie :','mail',V0('mail',o.mail))
     :o.c==='group'?F('Nom de groupe (antérieur à Windows 2000) :','sam',V0('sam',o.sam))+F('Description :','desc',V0('desc',o.desc))+`<div class="ws-2"><fieldset><legend>Étendue du groupe</legend>${[['Domaine local','DomainLocal'],['Globale','Global'],['Universelle','Universal']].map(([l,v])=>Rd(l,'scope',v,V0('scope',o.scope)===v)).join('')}</fieldset><fieldset><legend>Type de groupe</legend>${Rd('Sécurité','cat','Security',V0('cat',o.cat)==='Security')}${Rd('Distribution','cat','Distribution',V0('cat',o.cat)==='Distribution')}</fieldset></div>`
     :o.c==='computer'?`<p>Nom DNS : ${esc(o.n)}.tssr.lan</p><p>Type de contrôleur de domaine : ${o.p===4?'Catalogue global':'Station de travail ou serveur'}</p>`+F('Description :','desc',V0('desc',o.desc)):(o.c==='dom'?'<p>Nom de domaine (antérieur à Windows 2000) : TSSR</p>':'')+F('Description :','desc',V0('desc',o.desc)),
   'Compte':()=>`<label class="ws-f"><span>Nom d'ouverture de session de l'utilisateur :</span><span class="ws-u"><input type="text" name="upn" value="${esc(V0('upn',(o.upn||'').replace(/@.*/,'')))}" autocomplete="off" spellcheck="false"><b>@tssr.lan</b></span></label>`+`<label class="ws-f"><span>Nom d'ouverture de session (antérieur à Windows 2000) :</span><span class="ws-u"><b>TSSR\\</b><input type="text" name="sam" value="${esc(V0('sam',o.sam))}" autocomplete="off" spellcheck="false"></span></label>`+Cb('Déverrouiller le compte.'+(o.lock?' <b>Ce compte est actuellement verrouillé sur ce contrôleur de domaine Active Directory.</b>':''),'un',V0('un',0),o.lock?'':'disabled')+`<fieldset><legend>Options de compte</legend>${Cb('L\'utilisateur doit changer le mot de passe à la prochaine ouverture de session','must',V0('must',o.must))}${Cb('L\'utilisateur ne peut pas changer de mot de passe','cant',V0('cant',o.cant))}${Cb('Le mot de passe n\'expire jamais','never',V0('never',o.never))}${Cb('Le compte est désactivé','dis',V0('dis',!o.en))}</fieldset><label class="ws-f"><span>Date d'expiration du compte (vide = jamais) :</span><input type="date" name="exp" value="${esc(V0('exp',o.exp?new Date(o.exp).toLocaleDateString('sv'):''))}"></label>`,
   'Organisation':()=>F('Fonction :','title',V0('title',o.title))+F('Service :','dep',V0('dep',o.dep))+F('Société :','co',V0('co',o.co)),
   'Système d\'exploitation':()=>`<p>Nom : ${esc(o.os||'inconnu')}</p>`,'Membres':()=>o.i===513||o.i===515||o.i===516?'<p class="empty">Groupe principal : il contient automatiquement tous les comptes de ce type.</p>':mem(S.m,'m'),
   'Membre de':()=>mem(S.of,'of',g=>[513,515,516].includes(g.i))+(o.c==='user'?'<p class="ws-aide">Groupe principal : Utilisateurs du domaine</p>':''),
   'Objet':()=>`<p>Nom canonique de l'objet :<br><code>${esc(D.canon(A,o))}</code></p><p>Nom unique (DN) :<br><code>${esc(D.dn(A,o))}</code></p><p>Créé le : ${o.cr?esc(new Date(o.cr).toLocaleString('fr-FR')):'à l\'installation du domaine'}</p>`+(o.c==='ou'?Cb('Protéger l\'objet des suppressions accidentelles','prot',V0('prot',o.prot)):'')};
  const keep=f=>{for(const e of f.elements)if(e.name&&e.type!=='submit'&&e.type!=='button'){if(e.type==='radio'){if(e.checked)V[e.name]=e.value}else V[e.name]=e.type==='checkbox'?e.checked:e.value}};
  const apply=f=>{keep(f);const t=JSON.parse(JSON.stringify(A));const c=todo(t,t.o[o.i]);todo(A,o);return c};
  const todo=(B,x)=>{const C=[],me=x.c==='user'?'Set-ADUser':x.c==='group'?'Set-ADGroup':x.c==='ou'?'Set-ADOrganizationalUnit':'Set-ADComputer',I=id(x),P=[];
    const N={given:'GivenName',sur:'Surname',disp:'DisplayName',desc:'Description',office:'Office',tel:'OfficePhone',mail:'EmailAddress',title:'Title',dep:'Department',co:'Company'},Cl={given:'givenName',sur:'sn',disp:'displayName',desc:'description',office:'physicalDeliveryOfficeName',tel:'telephoneNumber',mail:'mail',title:'title',dep:'department',co:'company'};
    for(const k in N)if(V[k]!==undefined&&V[k].trim()!==(x[k]||'')){x[k]=V[k].trim();P.push(x[k]?`-${N[k]} ${Q(x[k])}`:`-Clear ${Cl[k]}`)}
    if(V.sam!==undefined&&V.sam.trim()!==x.sam){const s=V.sam.trim();if(!s)throw new AdErr('Le nom d\'ouverture de session est vide','');const y=D.bySam(B,s);if(y&&y.i!==x.i)throw new AdErr(D.M.compte,`« ${s} » est déjà pris par « ${y.n} ».`);x.sam=s;P.push(`-SamAccountName ${Q(s)}`)}
    if(V.upn!==undefined){const u=V.upn.trim()?V.upn.trim()+'@tssr.lan':'';if(lc(u)!==lc(x.upn||'')){if(u&&D.all(B).some(z=>z.i!==x.i&&z.upn&&lc(z.upn)===lc(u)))throw new AdErr('Ce nom d\'ouverture de session est déjà utilisé dans l\'entreprise','');x.upn=u;P.push(`-UserPrincipalName ${u||'$null'}`)}}
    if(V.never!==undefined){if(!!V.never!==!!x.never){D.op.never(B,x,V.never);P.push(`-PasswordNeverExpires $${!!V.never}`)}if(!!V.must!==!!x.must){D.op.must(B,x,V.must);P.push(`-ChangePasswordAtLogon $${!!V.must}`)}if(!!V.cant!==!!x.cant){x.cant=V.cant?1:0;P.push(`-CannotChangePassword $${!!V.cant}`)}
      const e=V.exp||'',e0=x.exp?new Date(x.exp).toLocaleDateString('sv'):'';if(e!==e0){if(e){x.exp=+new Date(e+'T00:00')+864e5;C.push(`Set-ADAccountExpiration ${I} -DateTime "${new Date(e+'T00:00').toLocaleDateString('fr-FR')}"`)}else{delete x.exp;C.push(`Clear-ADAccountExpiration ${I}`)}}
      if(V.un&&x.lock){D.op.unlock(B,x);C.push(`Unlock-ADAccount ${I}`)}if(!!V.dis===!!x.en){D.op[V.dis?'disable':'enable'](B,x);C.push(`${V.dis?'Disable':'Enable'}-ADAccount ${I}`)}}
    if(V.scope&&V.scope!==x.scope){D.op.scope(B,x,V.scope);P.push(`-GroupScope ${V.scope}`)}if(V.cat&&V.cat!==x.cat){if(x.sys)throw new AdErr(D.M.refus,'Le type d\'un groupe système ne se change pas.');x.cat=V.cat;P.push(`-GroupCategory ${V.cat}`)}
    if(V.prot!==undefined&&!!V.prot!==!!x.prot){x.prot=V.prot?1:0;P.push(`-ProtectedFromAccidentalDeletion $${!!V.prot}`)}
    if(P.length)C.unshift(`${me} ${I} ${P.join(' ')}`);
    if(S.m&&x.m){const ad=S.m.filter(i=>!x.m.includes(i)),rm=x.m.filter(i=>!S.m.includes(i));ad.forEach(i=>D.op.join(B,x,B.o[i]));rm.forEach(i=>D.op.leave(B,x,B.o[i]));if(ad.length)C.push(`Add-ADGroupMember -Identity ${I} -Members ${ad.map(i=>id(B.o[i])).join(',')}`);if(rm.length)C.push(`Remove-ADGroupMember -Identity ${I} -Members ${rm.map(i=>id(B.o[i])).join(',')}`)}
    if(['user','group','computer'].includes(x.c)){const now=D.direct(B,x).map(g=>g.i),ad=S.of.filter(i=>!now.includes(i)),rm=now.filter(i=>!S.of.includes(i));ad.forEach(i=>{D.op.join(B,B.o[i],x);C.push(`Add-ADGroupMember -Identity ${id(B.o[i])} -Members ${I}`)});rm.forEach(i=>{D.op.leave(B,B.o[i],x);C.push(`Remove-ADGroupMember -Identity ${id(B.o[i])} -Members ${I}`)})}
    return C};
  dlg({t:`Propriétés de : ${o.n}`,big:1,btn:ps?[['Fermer','no',1]]:[['OK','ok',1],['Annuler','no'],['Appliquer','app']],html:()=>`<div class="ws-pt" role="tablist">${Ts.map((t,i)=>`<button type="button" role="tab" data-t="${i}" aria-selected="${i===T}">${t}</button>`).join('')}</div><div class="ws-pg">${PG[Ts[T]]()}</div>`,
   wire(f){if(ps)qa('.ws-pg input',f).forEach(e=>e.disabled=true);opts(f);qa('[data-t]',f).forEach(b=>b.onclick=()=>{keep(f);T=+b.dataset.t;drawDlg()});
    qa('[data-ma]',f).forEach(b=>b.onclick=()=>{keep(f);const k=q('.ws-mem',f).dataset.m;if(b.dataset.ma==='add')pickObj(k==='m'?'Sélectionnez des utilisateurs, des ordinateurs ou des groupes':'Sélectionnez des groupes',k==='m'?['user','group','computer']:['group'],L=>{const t=JSON.parse(JSON.stringify(A));if(k==='m')for(const x of L)D.op.join(t,t.o[o.i],t.o[x.i]);else for(const g of L)D.op.join(t,t.o[g.i],t.o[o.i]);S[k]=[...new Set([...S[k],...L.map(x=>x.i)])];drawDlg()});
      else{const s=qa('.ws-mem input:checked',f).map(x=>+x.value);if(!s.length)return hintIn(f,'Coche d\'abord les lignes à retirer.');S[k]=S[k].filter(i=>!s.includes(i));drawDlg()}})},
   ok(f){const C=apply(f);dlgs=[];did(C.join('; '))},app(f){const C=apply(f);dlgs.pop();const n=Ts[T];did(C.join('; '));props(o,n)}})}

/* ===== Console PowerShell ===== */
let buf='',hi=-1,ask=null,busy=false;
const O=()=>q('#wsOut'),I=()=>q('#wsIn'),X=()=>q('#wsSec');
function put(t,c){const s=document.createElement('span');if(c)s.className='ws-'+c;s.textContent=t+'\n';O().appendChild(s);while(O().childNodes.length>1500)O().firstChild.remove();O().scrollTop=O().scrollHeight}
const prompt=()=>ask?'':buf?'>>':`PS ${sh.cwd}>`;
function ps1(){q('#wsPs').textContent=prompt();const s=!!(ask&&ask.secret);X().hidden=!s;I().hidden=s;I().placeholder=ask?'Ta réponse, puis Entrée':''}
function focusIn(){ps1();if(matchMedia('(pointer:fine)').matches)(ask&&ask.secret?X():I()).focus({preventScroll:true});O().scrollTop=O().scrollHeight}
function stopAsk(){if(ask){const a=ask;ask=null;a.rej({stop:1})}buf='';busy=false}
function newShell(){O().textContent='';buf='';hi=-1;const me=sh=new WsSh.Shell(()=>A,{out:(t,c)=>{if(sh===me)put(t,c)},clear:()=>{O().textContent=''},gui:()=>{view='gui';tabs()},bug:e=>{window.__wsbug=e},
   ask:x=>new Promise((res,rej)=>{if(x.p)put(x.p.replace(/\n$/,''),'pr');ask={res,rej,secret:x.secret};ps1();focusIn()})});sh.files=R.files;sh.cwd='C:\\Scripts';
  put('Windows PowerShell simulé sur SRV-DC1 (administrateur du domaine TSSR)\nTab complète une commande · Get-Command *-AD* donne la liste · Get-Help suivi d\'un nom donne un exemple','ti');ps1()}
function size(){const e=I();e.style.height='auto';e.style.height=Math.min(200,e.scrollHeight)+'px'}
async function enter(){const s=!!(ask&&ask.secret),e=s?X():I(),t=e.value;e.value='';size();
  if(ask){const a=ask;ask=null;put(s?'*'.repeat(t.length):t);ps1();a.res(t);return}
  if(busy)return;put((buf?'>> ':`PS ${sh.cwd}> `)+t.replace(/\n/g,'\n>> '),'cm');const all=buf?buf+'\n'+t:t;if(!all.trim()){buf='';ps1();return}
  busy=true;const me=sh,force=buf&&!t.trim();let ok=false;try{ok=await sh.run(all)}catch(x){ok=true}if(sh!==me||!M)return;busy=false;
  if(!ok&&!force){buf=all;ps1();focusIn();return}if(!ok)put('Il manque une fin à cette commande : une accolade, une parenthèse ou un guillemet n\'est pas fermé.','er');
  buf='';hi=-1;if(sh.hist[sh.hist.length-1]!==all)sh.hist.push(all);ps1();fait='PowerShell, '+all.split('\n')[0];check();fait='';if(view==='gui'&&!dlgs.length)gui();focusIn()}
function tabKey(){const e=I();if(ask)return;const L=WsSh.complete(e.value.slice(0,e.selectionStart)),v=e.value.slice(0,e.selectionStart),w=(/[^\s|;({]*$/.exec(v)||[''])[0],rest=e.value.slice(e.selectionStart);if(!L.length)return;
  let c=L[0];if(L.length>1){while(!L.every(x=>lc(x).startsWith(lc(c))))c=c.slice(0,-1);if(c.length<=w.length&&L.length>1){put(prompt()+' '+e.value,'cm');put(L.join('   '));return}}
  const n=v.slice(0,v.length-w.length)+c+(L.length===1?' ':'');e.value=n+rest;e.selectionStart=e.selectionEnd=n.length;size()}
function hist(d){const H=sh.hist;if(!H.length||ask)return;hi=hi<0?(d<0?H.length-1:-1):hi+d;if(hi<0)hi=0;if(hi>=H.length){hi=-1;I().value=''}else I().value=H[hi];size();const e=I();e.selectionStart=e.selectionEnd=e.value.length}
function ctrlC(){if(ask){const a=ask;ask=null;put('^C');a.rej({stop:1});setTimeout(ps1,0)}else{put(prompt()+' '+I().value+'^C','cm');I().value='';buf='';size()}ps1()}
const MEMO=[['Lire un compte','Get-ADUser pgirard -Properties *'],['Chercher','Get-ADUser -Filter "Name -like \'*Martin*\'"'],['Compter','(Get-ADUser -Filter *).Count'],['Créer une OU','New-ADOrganizationalUnit -Name "Test" -Path "DC=tssr,DC=lan"'],['Créer un groupe','New-ADGroup -Name GG_Test -GroupScope Global -Path "OU=Test,DC=tssr,DC=lan"'],['Ajouter un membre','Add-ADGroupMember -Identity GG_Test -Members pgirard'],['Modifier un compte','Set-ADUser pgirard -Title "Comptable"'],['Déplacer','Get-ADUser pgirard | Move-ADObject -TargetPath "OU=Test,DC=tssr,DC=lan"'],['Déverrouiller','Unlock-ADAccount pgirard'],['Mot de passe','Set-ADAccountPassword pgirard -Reset -NewPassword (Read-Host -AsSecureString "Mot de passe")'],['Voir avant de faire','Remove-ADUser pgirard -WhatIf']];
function memo(){const b=q('#wsMemoB'),on=b.hidden;b.hidden=!on;q('#wsMemo').setAttribute('aria-expanded',on);if(on){b.innerHTML=MEMO.map(([t,c],i)=>`<div><span>${esc(t)}</span><button data-i="${i}" title="Mettre dans la console">${esc(c)}</button></div>`).join('');qa('button',b).forEach(x=>x.onclick=()=>{if(ask)return;I().value=MEMO[x.dataset.i][1];size();focusIn()})}}

/* ===== Poste CLI-W11 ===== */
let CL={s:'login'};
function cli(){const c=q('#wsCli');if(CL.s==='in'&&(!CL.o||!A.o[CL.o]))CL={s:'login'};const msg=CL.m?`<p class="ws-lm" role="alert">${esc(CL.m)}</p>${CL.a?`<p class="ws-aide">${svgI('bulb')}<span>${esc(CL.a)}</span></p>`:''}`:'';
  if(CL.s==='in'){const o=A.o[CL.o];c.innerHTML=`<div class="ws-desk"><b>Session ouverte : ${esc(o.disp||o.n)}</b><p>Compte ${esc('TSSR\\'+o.sam)} sur CLI-W11, authentifié par SRV-DC1.</p><p>Groupes reçus à l'ouverture de cette session (<code>whoami /groups</code>) :</p><ul>${CL.g.map(g=>`<li>${typo(esc(g))}</li>`).join('')}</ul><p class="ws-aide">${svgI('bulb')}<span>Cette liste ne bouge plus tant que la session reste ouverte, même si tu changes les groupes dans l'annuaire.</span></p><div class="actions"><button class="btn primary" id="clOut">Fermer la session</button></div></div>`;q('#clOut').onclick=()=>{CL={s:'login'};cli()};return}
  if(CL.s==='must'){c.innerHTML=`<form class="ws-login"><div class="ws-av">${svgI('key')}</div><p>Vous devez changer le mot de passe de l'utilisateur avant de vous connecter.</p>${msg}<input type="password" name="a" placeholder="Nouveau mot de passe" aria-label="Nouveau mot de passe" autocomplete="new-password"><input type="password" name="b" placeholder="Confirmer le mot de passe" aria-label="Confirmer le mot de passe" autocomplete="new-password"><div class="actions"><button class="btn primary">Valider</button><button type="button" class="btn" id="clNo">Annuler</button></div></form>`;
    q('#clNo').onclick=()=>{CL={s:'login',u:CL.u};cli()};q('form',c).onsubmit=e=>{e.preventDefault();const f=e.target;if(f.a.value!==f.b.value){CL.m='Les mots de passe ne correspondent pas.';CL.a='';return cli()}res(D.logon(A,CL.u,CL.p,f.a.value))}}
  else{c.innerHTML=`<form class="ws-login"><div class="ws-av">${svgI('user')}</div><b>Autre utilisateur</b>${msg}<input type="text" name="u" value="${esc(CL.u||'')}" placeholder="Nom d'utilisateur" aria-label="Nom d'utilisateur" autocomplete="off" autocapitalize="off" spellcheck="false"><input type="password" name="p" placeholder="Mot de passe" aria-label="Mot de passe" autocomplete="off"><button class="btn primary">Ouvrir la session</button><small>Se connecter à : TSSR</small></form>`;
    q('form',c).onsubmit=e=>{e.preventDefault();const f=e.target;CL.u=f.u.value;CL.p=f.p.value;if(!CL.u.trim())return;res(D.logon(A,CL.u,CL.p))}}
  const z=q(CL.u&&CL.s==='login'?'[type=password]':'input',c);if(z&&view==='cli'&&matchMedia('(pointer:fine)').matches)z.focus({preventScroll:true})}
function res(r){if(r.ok)CL={s:'in',o:r.o.i,g:D.allGroups(A,r.o).map(g=>g.n).sort((a,b)=>a.localeCompare(b,'fr'))};else if(r.k==='must'){CL.m=CL.s==='must'?r.m:'';CL.a=r.aide;CL.s='must'}else CL={s:'login',u:CL.u,m:r.m,a:r.aide};cli();if(r.ch||r.ok)check()}

/* ===== Branchements ===== */
function boot(){q('#wsBack').onclick=()=>{back();document.body.classList.remove('labfull')};q('#wsPick').addEventListener('labs',()=>{if(M)stopAsk();if(M)save();M=R=null;closeMenu();pick()});
  I().onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();enter()}else if(e.key==='Tab'&&!e.shiftKey&&I().value.trim()){e.preventDefault();tabKey()}else if(e.key==='ArrowUp'&&!I().value.slice(0,I().selectionStart).includes('\n')){e.preventDefault();hist(-1)}else if(e.key==='ArrowDown'&&!I().value.slice(I().selectionStart).includes('\n')){e.preventDefault();hist(1)}else if(e.key==='c'&&e.ctrlKey&&I().selectionStart===I().selectionEnd){e.preventDefault();ctrlC()}else if(e.key==='l'&&e.ctrlKey){e.preventDefault();O().textContent=''}};
  const efface=()=>{O().textContent='';focusIn()};
  RET=Retour.monte(q('#wsView'),{bar:q('#wsTete'),hors:Retour.annuaire,remet,dit:t=>{say=esc(t)+'. L\'annuaire est revenu à cet état. Un vrai Active Directory n\'a pas de bouton « Annuler ».';gui()}});
  Terminal.monte(I(),{out:O,hist:()=>sh?sh.hist:[],sys:()=>'ps',secret:()=>!!ask,run:enter,stop:ctrlC,efface,pose:t=>{I().value=t;size()},retour:RET});
  I().oninput=size;X().onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();enter()}else if(e.key==='c'&&e.ctrlKey){e.preventDefault();X().value='';ctrlC()}};O().onclick=()=>{if(!String(O().ownerDocument.getSelection()))focusIn()};
  q('#wsCls').onclick=()=>{O().textContent='';focusIn()};q('#wsMemo').onclick=memo;
  COL=Colonnes.monte(q('#wsView'),{cle:'ws',nom:'PowerShell',quand:n=>{if(n==='cli'&&COL&&COL.ouvert&&M&&sh)focusIn()}});load();pick()}
boot();
return{open,get cols(){return COL},done:id=>{load();return !!ST.done[id]},count:()=>{load();return WsMis.L.filter(m=>m.T.length&&ST.done[m.id]).length},total:WsMis.L.filter(m=>m.T.length).length,
 _t:{get A(){return A},get R(){return R},get sh(){return sh},check,start:id=>open(id)}}})();
