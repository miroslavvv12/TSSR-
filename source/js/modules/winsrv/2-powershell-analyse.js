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
