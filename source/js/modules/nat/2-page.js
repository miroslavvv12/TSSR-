/* NAT / PAT pas à pas : affichage, correction sous chaque question, indices en 2 temps, vérification de ce qu'on colle (Packet Tracer).
   Données : window.NATG_DATA (outils/natguide/data.js). Rendu dans <section id="natg"> au premier affichage (tab('natg') → NATG_RENDER()).
   État : localStorage 'tssr2-natg' = {open: partie ouverte, q:{id:{n: essais, ok: 1 si juste, f: juste du 1er coup, h: indices vus, v: dernière réponse}}, st:{"pt:i":1}, run, tr}.
   Fonctions de correction exposées pour les tests Node : window.NATG = {cmdCheck, valCheck, checkRun, checkTr, runBloc}. */
(function(){
const D=window.NATG_DATA;if(!D)return;
const KEY='tssr2-natg';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
ST.q=ST.q||{};ST.st=ST.st||{};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};PROG.partage(KEY,ST,['open','run','tr']);
const qs=()=>D.chap.flatMap(c=>c.qs.map(q=>Object.assign({c},q)));
const qst=id=>ST.q[id]||(ST.q[id]={n:0,ok:0,h:0});

/* ---------- Correction d'une commande Cisco ---------- */
const IFT={g:'gigabitethernet',f:'fastethernet',s:'serial',lo:'loopback'};
function ifNorm(t){const m=/^([a-z]+)\s*(\d[\d\/.]*)$/i.exec(t||'');if(!m)return null;const l=m[1].toLowerCase();
  for(const [k,full] of Object.entries(IFT)){if(full.startsWith(l)&&l.startsWith(k==='lo'?'lo':k))return k+m[2]}return null}
const isIf=t=>/^(g|f|s|lo)\d/i.test(t);
const isKw=t=>/^[a-z][a-z-]*$/.test(t);
function toks(s,exp){let t=String(s||'').trim().split(/\s+/).filter(Boolean);
  if(t[0]&&t[0].toLowerCase()==='do'&&!(exp||'').startsWith('do '))t=t.slice(1);
  const r=[];for(let i=0;i<t.length;i++){if(/^[a-z]+$/i.test(t[i])&&t[i+1]&&/^\d/.test(t[i+1])&&ifNorm(t[i]+t[i+1])){r.push(t[i]+t[i+1]);i++}else r.push(t[i])}return r}
function tokEq(e,g){if(g==null)return 0;if(isIf(e))return ifNorm(g)===ifNorm(e)?1:0;
  if(isKw(e)){const l=g.toLowerCase();return l.length>=Math.min(e.length,2)&&e.startsWith(l)?1:0}
  if(g===e)return 1;if(g.toLowerCase()===e.toLowerCase())return 2;return 0}
/* renvoie {ok, i (1er mot faux), exp, got, casse} pour la réponse la plus proche */
function cmdCheck(user,answers){let best=null;
  for(const a of answers){const E=a.split(/\s+/),G=toks(user,a);let i=0,casse=false;
    for(;i<Math.max(E.length,G.length);i++){const r=tokEq(E[i]||'',G[i]);if(E[i]==null||!r)break;if(r===2)casse=true}
    const ok=i>=E.length&&G.length===E.length&&!casse;const res={ok,i,exp:E[i],got:G[i],casse,a,len:E.length,glen:G.length};
    if(ok)return res;if(!best||i>best.i)best=res}
  return best}
function cmdWhy(r){if(r.casse&&r.i>=r.len)return"Attention aux majuscules : un nom (pool, nom d'hôte…) doit être écrit exactement pareil partout.";
  if(r.got==null)return`Ta commande s'arrête trop tôt : il manque la suite à partir du mot n° ${r.i+1}.`;
  if(r.exp==null)return`Il y a des mots en trop à partir de « ${r.got} ».`;
  return`Le mot n° ${r.i+1} ne va pas : tu as écrit « ${r.got} ».`}
const valCheck=(user,answers)=>answers.some(a=>String(user||'').trim().replace(/\s+/g,' ')===a);

/* ---------- Question « b » : les lignes sont jouées dans le simulateur Cisco ---------- */
function runBloc(text,q){const S=typeof CiscoSim!=='undefined'?CiscoSim:(window.CiscoSim||null);if(!S)return null;
  const N=S.mkNet([S.R('R1')],[]);S.preset(N,'R1',['conf t','hostname R1','int g0/0','ip address 192.168.1.254 255.255.255.0','no shut','int g0/1','ip address 203.0.113.2 255.255.255.0','no shut','exit','ip route 0.0.0.0 0.0.0.0 203.0.113.1','end']);
  const d=N.devs.R1;S.exec(N,'R1','enable');if(/config\)#$/.test(q.mode))S.exec(N,'R1','configure terminal');
  const lines=String(text||'').split('\n').map(x=>x.trim()).filter(x=>x&&!x.startsWith('!'));
  const L=lines.map(l=>{const p=S.prompt(d,N);let o='';try{o=(S.exec(N,'R1',l)||{}).out||''}catch(e){o='% Erreur'}o=String(o);const bad=/^\s*%/m.test(o);return{p,l,o:bad?(o.split('\n').find(x=>/^\s*%/.test(x))||o).trim():o,bad}});
  const C=q.ck.map(([t,f,w,fix])=>{let ok=false;try{ok=!!f(d)}catch(e){}return{t,ok,w,fix}});
  return{L,C,ok:lines.length>0&&C.every(x=>x.ok)&&!L.some(x=>x.bad)}}

/* ---------- Vérification de ce qu'on colle (étape Packet Tracer) ---------- */
const ipRe=/^\d{1,3}(\.\d{1,3}){3}$/;
function parseRun(t){const R={ifs:{},acl:{},pools:{},dyn:[],st:[],routes:[],any:false};let cur=null;
  for(const raw of String(t||'').split(/\r?\n/)){const l=raw.replace(/\s+$/,''),s=l.trim();let m;
    if(!s||s==='!')continue;
    if((m=/^interface\s+(\S+)/i.exec(s))){cur=R.ifs[m[1]]={n:m[1],ip:null,nat:null};R.any=true;continue}
    if(/^\s/.test(l)&&cur){if((m=/^ip address (\S+) (\S+)/i.exec(s)))cur.ip=m[1];else if((m=/^ip nat (inside|outside)$/i.exec(s)))cur.nat=m[1].toLowerCase();continue}
    cur=null;
    if((m=/^access-list (\d+) (permit|deny) (\S+)(?: (\S+))?/i.exec(s))){(R.acl[m[1]]=R.acl[m[1]]||[]).push({act:m[2].toLowerCase(),net:m[3],w:m[4]||null});R.any=true}
    else if((m=/^ip nat pool (\S+) (\S+) (\S+) (?:netmask (\S+)|prefix-length (\d+))/i.exec(s))){R.pools[m[1]]={a:m[2],b:m[3],mask:m[4]||null,pl:m[5]||null};R.any=true}
    else if((m=/^ip nat inside source list (\S+) (?:interface (\S+)|pool (\S+))( overload)?/i.exec(s))){R.dyn.push({acl:m[1],ifn:m[2]||null,pool:m[3]||null,ov:!!m[4]});R.any=true}
    else if((m=/^ip nat inside source static (?:(tcp|udp) )?(\S+) (?:(\d+) )?(\S+)/i.exec(s))){R.st.push({p:m[1]||null,l:m[2],g:m[4]});R.any=true}
    else if((m=/^ip route 0\.0\.0\.0 0\.0\.0\.0 (\S+)/i.exec(s))){R.routes.push(m[1]);R.any=true}}
  return R}
const in24=(a,net)=>a&&a.split('.').slice(0,3).join('.')===net.split('.').slice(0,3).join('.');
function checkRun(text,P){P=P||D.pt;const R=parseRun(text),I=[];const add=(s,t,w,fix)=>I.push({s,t,w:w||'',fix:fix||''});
  if(!R.any)return{unk:true,I:[{s:2,t:"Je ne reconnais pas un show running-config",w:"Sur R1, en mode privilégié (R1#), tape show running-config, appuie sur Espace jusqu'à la fin, puis copie tout le texte et colle-le ici."}]};
  const ifs=Object.values(R.ifs),lan=ifs.find(i=>in24(i.ip,P.lan)),wan=ifs.find(i=>i.ip===P.wan);
  if(!lan)add(2,"Interface du réseau local "+P.lanIf+" introuvable","Vérifie l'étape 4 : interface g0/0, ip address "+P.lanIf+" 255.255.255.0.",'ip address '+P.lanIf+' 255.255.255.0');
  else if(lan.nat==='inside')add(1,lan.n+" (réseau local) est inside");
  else add(0,lan.n+" (réseau local) n'est pas inside",lan.nat==='outside'?"Les côtés sont inversés : l'interface du réseau local doit être inside.":"Sans ip nat inside sur l'interface du réseau local, les paquets des postes ne sont pas traduits.",'interface '+lan.n+' → ip nat inside');
  if(!wan)add(2,"Interface vers le FAI ("+P.wan+") introuvable","Vérifie l'étape 4 : interface g0/1, ip address "+P.wan+" 255.255.255.0.",'ip address '+P.wan+' 255.255.255.0');
  else if(wan.nat==='outside')add(1,wan.n+" (vers le FAI) est outside");
  else add(0,wan.n+" (vers le FAI) n'est pas outside",wan.nat==='inside'?"Les côtés sont inversés : l'interface vers Internet doit être outside.":"Sans interface outside, le routeur ne traduit rien.",'interface '+wan.n+' → ip nat outside');
  if(R.routes.some(r=>r===P.fai||/^g/i.test(r)))add(1,"Route par défaut vers le FAI");
  else add(0,"Pas de route par défaut vers le FAI","La NAT change les adresses, mais c'est la route qui envoie les paquets vers Internet.",'ip route 0.0.0.0 0.0.0.0 '+P.fai);
  const st=R.st.find(x=>!x.p&&x.l===P.srv&&x.g===P.srvPub),rev=R.st.find(x=>x.l===P.srvPub&&x.g===P.srv);
  if(st)add(1,"NAT statique : "+P.srv+" → "+P.srvPub);
  else if(rev)add(0,"NAT statique : adresses inversées","On écrit d'abord l'adresse privée, puis l'adresse publique.",'ip nat inside source static '+P.srv+' '+P.srvPub);
  else add(0,"NAT statique de Server0 absente","C'est l'étape 7 : elle publie le serveur web sur Internet.",'ip nat inside source static '+P.srv+' '+P.srvPub);
  const r=R.dyn[R.dyn.length-1];
  if(!r)add(0,"Aucune règle ip nat inside source list","C'est elle qui fait sortir les postes (étapes 8 et 9).",'ip nat inside source list 1 interface g0/1 overload');
  else{const A=R.acl[r.acl];
    if(!A)add(0,"La règle utilise l'ACL "+r.acl+", qui n'existe pas","Le numéro après list doit être celui de ton access-list."+(Object.keys(R.acl).length?" Tu as créé : "+Object.keys(R.acl).join(', ')+'.':''),'access-list '+r.acl+' permit '+P.lan+' 0.0.0.255');
    else{const ok=A.some(x=>x.act==='permit'&&x.net===P.lan&&x.w==='0.0.0.255'),mask=A.some(x=>x.net===P.lan&&x.w==='255.255.255.0');
      if(ok)add(1,"ACL "+r.acl+" : "+P.lan+" 0.0.0.255");
      else add(0,"ACL "+r.acl+" ne désigne pas le réseau local",mask?"Tu as mis le masque de sous-réseau : dans une ACL, c'est le masque générique 0.0.0.255.":"L'ACL doit autoriser "+P.lan+" avec le masque générique 0.0.0.255.",'access-list '+r.acl+' permit '+P.lan+' 0.0.0.255')}
    if(r.pool){const p=R.pools[r.pool];
      if(!p)add(0,"La règle appelle le pool "+r.pool+", qui n'existe pas","Le nom doit être exactement le même (majuscules comprises)."+(Object.keys(R.pools).length?" Pool créé : "+Object.keys(R.pools).join(', ')+'.':''),'ip nat pool '+r.pool+' 203.0.113.20 203.0.113.21 netmask 255.255.255.0');
      else if(p.mask&&p.mask!=='255.255.255.0')add(0,"Pool "+r.pool+" : netmask "+p.mask,"netmask attend le masque de sous-réseau du réseau public : 255.255.255.0.",'ip nat pool '+r.pool+' '+p.a+' '+p.b+' netmask 255.255.255.0');
      else add(1,"Pool "+r.pool+" : "+p.a+" à "+p.b);
      add(2,"Tu en es à la NAT dynamique (étape 8)","Pour finir, l'étape 9 remplace cette règle par la PAT sur G0/1 (avec overload).",'ip nat inside source list '+r.acl+' interface g0/1 overload')}
    else{const good=wan&&ifNorm(r.ifn.replace(/^GigabitEthernet/i,'g').replace(/^FastEthernet/i,'f'))===ifNorm(wan.n.replace(/^GigabitEthernet/i,'g').replace(/^FastEthernet/i,'f'));
      if(!good)add(0,"La règle utilise "+r.ifn+", pas l'interface vers le FAI","L'adresse publique est celle de l'interface outside (G0/1).",'ip nat inside source list '+r.acl+' interface g0/1 overload');
      else if(!r.ov)add(0,"PAT sans overload","Sans overload, un seul poste à la fois peut sortir.",'ip nat inside source list '+r.acl+' interface '+r.ifn+' overload');
      else add(1,"PAT : list "+r.acl+" interface "+r.ifn+" overload")}}
  return{I,ok:I.every(x=>x.s===1)}}
function checkTr(text,P){P=P||D.pt;const I=[];const rows=String(text||'').split(/\r?\n/).map(l=>l.trim().split(/\s+/)).filter(t=>t.length>=3&&/^(icmp|tcp|udp|---)$/i.test(t[0]));
  if(!rows.length)return{unk:true,I:[{s:2,t:"Je ne reconnais pas un show ip nat translations",w:"Sur R1 (R1#), tape show ip nat translations juste après un ping depuis PC0, puis colle le résultat."}]};
  const ip=x=>(x||'').split(':')[0];
  const st=rows.find(t=>ip(t[1])===P.srvPub&&ip(t[2])===P.srv);
  st?I.push({s:1,t:"Ligne statique : "+P.srvPub+" ↔ "+P.srv}):I.push({s:0,t:"Pas de ligne pour Server0",w:"La NAT statique (étape 7) ajoute une ligne permanente --- "+P.srvPub+" "+P.srv+".",fix:'ip nat inside source static '+P.srv+' '+P.srvPub});
  const dyn=rows.filter(t=>in24(ip(t[2]),P.lan)&&ip(t[2])!==P.srv);
  if(!dyn.length)I.push({s:2,t:"Aucune traduction pour PC0 ou PC1",w:"Les traductions dynamiques s'effacent au bout d'un moment : fais un ping depuis PC0 vers 198.51.100.10, puis retape la commande tout de suite."});
  else{const pat=dyn.filter(t=>ip(t[1])===P.wan),bad=dyn.filter(t=>!in24(ip(t[1]),P.wan));
    if(bad.length)I.push({s:0,t:"Inside global inattendue : "+bad[0][1],w:"L'Inside global doit être une adresse publique 203.0.113.x."});
    else if(pat.length)I.push({s:1,t:"PAT : "+[...new Set(pat.map(t=>ip(t[2])))].join(', ')+" sortent avec "+P.wan+" (ports différents)"});
    else I.push({s:1,t:"NAT dynamique : "+dyn.map(t=>ip(t[2])+' → '+ip(t[1])).join(', ')})}
  return{I,ok:I.every(x=>x.s===1)}}
window.NATG={cmdCheck,valCheck,checkRun,checkTr,runBloc,parseRun,ifNorm};
if(typeof document==='undefined')return;
const root=document.getElementById('natg');if(!root)return;

/* ---------- Styles (préfixe ng-) ---------- */
const css=document.createElement('style');
css.textContent=`
#natg{display:flex;flex-direction:column;gap:14px}
#natg .ng-head h2{margin:0;font-size:var(--t-6)}#natg .ng-head p{margin:0;line-height:1.55}
#natg .ng-pills{display:flex;gap:6px;flex-wrap:wrap}
#natg .ng-pill{font:500 var(--t-3) var(--f-ui);padding:7px 12px;border-radius:var(--r);border:1px solid var(--line2);background:var(--surface);color:var(--fg);cursor:pointer}
#natg .ng-pill:hover{background:var(--hov)}
#natg .ng-pill.on{border-color:var(--accent);background:var(--sel);color:var(--selfg);font-weight:600}
#natg .ng-pill.ok::after{content:" ✓";font-weight:700;color:var(--ok)}
#natg .ng-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:var(--t-2);color:var(--muted)}
#natg .ng-track{flex:1;min-width:120px;height:7px;border-radius:var(--r-l);background:var(--trk);overflow:hidden}#natg .ng-track i{display:block;height:100%;background:var(--accent)}
#natg .ng-pre{margin:0;font:var(--t-1)/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:var(--r-l);padding:10px 12px;overflow-x:auto;white-space:pre}
#natg .ng-wrap{overflow-x:auto}
#natg .ng-t{border-collapse:collapse;width:100%;font-size:var(--t-2)}
#natg .ng-t th,#natg .ng-t td{border-top:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
#natg .ng-t th{color:var(--muted);font-weight:500}
#natg .ng-t code,#natg .ng-cor code,#natg .ng-step code{font-family:var(--f-mono);font-size:.92em;overflow-wrap:anywhere}
#natg .ng-mots{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;line-height:1.5}
#natg details>summary{cursor:pointer;font-weight:600}
#natg .ng-q{display:flex;flex-direction:column;gap:10px}
#natg .ng-qh{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
#natg .ng-num{font:600 var(--t-2) var(--f-mono);color:var(--muted)}
#natg .ng-qt{font-weight:600;font-size:var(--t-4);line-height:1.45;flex:1;min-width:200px}
#natg .ng-badge{font:500 var(--t-2) var(--f-ui);color:var(--muted);white-space:nowrap}
#natg .ng-badge.ok{color:var(--ok);font-weight:600}
#natg .ng-badge.ko{color:var(--ko);font-weight:600}
#natg .ng-opts{display:flex;flex-direction:column;gap:8px}
#natg .ng-opt{text-align:left;font:500 var(--t-4)/1.45 var(--f-ui);padding:11px 14px;border-radius:var(--r);border:1px solid var(--line2);background:var(--surface);color:var(--fg);cursor:pointer}
#natg .ng-opt:not(:disabled):hover{border-color:var(--accent);background:var(--sel)}
#natg .ng-opt:disabled{cursor:default}
#natg .ng-opt.good{border:2px solid var(--ok);background:var(--okbg);font-weight:600}#natg .ng-opt.good::after{content:"  ✓"}
#natg .ng-opt.bad{border:2px dashed var(--ko);background:var(--kobg)}#natg .ng-opt.bad::after{content:"  ✗"}
#natg .ng-opt.out{opacity:.45;text-decoration:line-through}
#natg .ng-in{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#natg .ng-in .p{font:600 var(--t-2) var(--f-mono);color:var(--muted)}
#natg .ng-in input{flex:1;min-width:180px;font:var(--t-3) var(--f-mono);padding:9px 10px;border-radius:var(--r-l);border:1px solid var(--line);background:var(--sunk);color:var(--fg)}
#natg textarea{width:100%;box-sizing:border-box;min-height:140px;font:var(--t-2)/1.5 var(--f-mono);background:var(--sunk);color:var(--fg);border:1px solid var(--line);border-radius:var(--r-l);padding:10px 12px;resize:vertical}
#natg .ng-acts{display:flex;gap:8px;flex-wrap:wrap}
#natg .ng-hint{margin:0;padding:8px 12px;border:1px dashed var(--line2);background:var(--sunk);border-radius:var(--r);line-height:1.5}
#natg .ng-cor{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:var(--r-l);line-height:1.5}
#natg .ng-cor.ok{border:2px solid var(--ok);background:var(--okbg)}#natg .ng-cor.ko{border:2px dashed var(--ko);background:var(--kobg)}
#natg .ng-cor p{margin:0}#natg .ng-cor ul{margin:0;padding-left:18px}
#natg .ng-v{font-weight:700;font-size:var(--t-5)}#natg .ok>.ng-v{color:var(--ok)}#natg .ko>.ng-v{color:var(--ko)}
#natg .ng-lines{display:flex;flex-direction:column;gap:3px;font:var(--t-2)/1.45 var(--f-mono)}
#natg .ng-l{padding:3px 8px;border-radius:var(--r);border:1px solid transparent;overflow-wrap:anywhere}
#natg .ng-l.ok::before{content:"✓ ";font-weight:700}#natg .ng-l.ko{border:1px dashed var(--ko)}#natg .ng-l.ko::before{content:"✗ ";font-weight:700}#natg .ng-l.un::before{content:"? ";font-weight:700}
#natg .ng-l .m{display:block;font:var(--t-2)/1.45 var(--f-ui);color:var(--muted)}
#natg .ng-steps{margin:0;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:10px}
#natg .ng-step{border:1px solid var(--line);border-radius:var(--r-l);padding:10px 12px;display:flex;flex-direction:column;gap:6px}
#natg .ng-step.done{border-color:var(--ok)}
#natg .ng-step label{display:flex;gap:8px;align-items:baseline;font-weight:600;cursor:pointer}
#natg .ng-step p{margin:0;line-height:1.5}
#natg .ng-learn{margin:0;padding-left:18px;line-height:1.55}`;
document.head.appendChild(css);

/* ---------- Rendu ---------- */
const order={};const shuf=q=>{if(!order[q.id]){const a=q.o.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}order[q.id]=a}return order[q.id]};
const chapDone=c=>c.qs.every(q=>qst(q.id).ok);
const live={};/* état d'affichage des questions : {id:{res, hint, out:[]}} */
function header(){const all=qs(),ok=all.filter(q=>qst(q.id).ok).length,f=all.filter(q=>qst(q.id).f).length,tried=all.filter(q=>qst(q.id).n&&!qst(q.id).ok).length;
  const cur=ST.open||'base';
  return`<div class="card ng-head"><h2>NAT / PAT pas à pas</h2>
  <p>Les 3 types de NAT de ton cours, un par un : d'abord la notion, puis les commandes Cisco, puis des questions corrigées tout de suite. On finit dans Packet Tracer et par un dépannage.</p>
  <div class="ng-bar"><span>${ok}/${all.length} questions justes</span><span class="ng-track" aria-hidden="true"><i style="width:${Math.round(100*ok/all.length)}%"></i></span></div>
  <p class="empty" style="margin:0;font-size:var(--t-2)">Juste du 1er coup : ${f} · après plusieurs essais : ${ok-f} · pas encore juste : ${tried}</p>
  <div class="ng-pills" role="tablist">${D.chap.map((c,i)=>`<button class="ng-pill${c.id===cur?' on':''}${chapDone(c)?' ok':''}" data-ch="${c.id}">${i+1}. ${esc(c.titre)}</button>`).join('')}<button class="ng-pill${cur==='fiche'?' on':''}" data-ch="fiche">📋 À retenir</button></div></div>`}
function qHtml(q,i){const s=qst(q.id),L=live[q.id]||{},badge=s.ok?(s.f?'<span class="ng-badge ok">✓ juste du 1er coup</span>':'<span class="ng-badge ok">✓ juste</span>'):s.n?'<span class="ng-badge ko">✗ à refaire</span>':'';
  let body='';
  if(q.pre)body+=`<pre class="ng-pre">${esc(q.pre)}</pre>`;
  if(q.k==='q'){const o=shuf(q),done=!!L.res;
    body+=`<div class="ng-opts">${o.map(k=>{let c='';if(done){if(k===0)c=' good';else if(L.pick===k)c=' bad'}else if((L.out||[]).includes(k))c=' out';
      return`<button class="ng-opt${c}" data-o="${k}"${done||(L.out||[]).includes(k)?' disabled':''}>${esc(q.o[k])}</button>`}).join('')}</div>`}
  else if(q.k==='b')body+=`<div class="ng-in"><span class="p">${esc(q.mode)}</span></div><textarea data-ta="${q.id}" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Une commande par ligne">${esc(L.v||'')}</textarea>`;
  else body+=`<div class="ng-in">${q.mode?`<span class="p">${esc(q.mode)}</span>`:''}<input data-in="${q.id}" value="${esc(L.v||'')}" placeholder="${esc(q.ph||'Tape ta réponse')}" spellcheck="false" autocapitalize="off" autocomplete="off" enterkeyhint="done"></div>`;
  const hint=L.hint?`<p class="ng-hint">💡 ${esc(q.h1)}</p>${L.hint>1&&q.k!=='q'?`<p class="ng-hint">🔑 ${q.k==='b'?'À taper :':'Réponse :'} <code>${esc(q.k==='b'?q.sol.join(' ⏎ '):q.a[0])}</code><br>${esc(q.e)}</p>`:''}${L.hint>1&&q.k==='q'?'<p class="ng-hint">🔑 Deux mauvaises réponses sont barrées.</p>':''}`:'';
  const acts=L.res?`<div class="ng-acts">${L.res.ok?'':`<button class="btn" data-retry="${q.id}">Réessayer</button>`}</div>`
    :`<div class="ng-acts">${q.k!=='q'?`<button class="btn primary" data-ok="${q.id}">Vérifier</button>`:''}<button class="btn" data-hint="${q.id}">${L.hint?(L.hint>1?'Indice 2 vu':'Indice 2'):'Indice'}</button><button class="btn" data-idk="${q.id}">Je ne sais pas</button></div>`;
  return`<div class="card ng-q" id="ngq-${q.id}"><div class="ng-qh"><span class="ng-num">Q${i+1}</span><span class="ng-qt">${esc(q.q)}</span>${badge}</div>${body}${hint}${acts}${L.res?corr(q,L):''}<p class="empty" style="margin:0;font-size:var(--t-1)">Source : ${esc(q.s)}</p></div>`}
function corr(q,L){const r=L.res,ok=r.ok;let h=`<div class="ng-cor ${ok?'ok':'ko'}" role="status"><span class="ng-v">${ok?'✓ Juste':r.idk?'Réponse donnée':'✗ Faux'}</span>`;
  if(q.k==='q'){if(!ok&&L.pick!=null)h+=`<p><b>Ta réponse :</b> ${esc(q.o[L.pick])}<br>Pourquoi c'est faux : ${esc(q.x[L.pick-1])}</p>`;
    h+=`<p><b>Bonne réponse :</b> ${esc(q.o[0])}</p><p>${esc(q.e)}</p><details><summary>Pourquoi les autres réponses sont fausses</summary><ul>${q.x.map((x,k)=>`<li><i>${esc(q.o[k+1])}</i> : ${esc(x)}</li>`).join('')}</ul></details>`}
  else if(q.k==='b'){if(r.L&&r.L.length)h+=`<div class="ng-lines">${r.L.map(x=>`<div class="ng-l ${x.bad?'ko':'ok'}"><span style="color:var(--muted)">${esc(x.p)}</span>${esc(x.l)}${x.bad?`<span class="m">Le routeur refuse : ${esc(x.o.replace(/\.$/,''))}. Vérifie l'orthographe et le mode (l'invite à gauche).</span>`:''}</div>`).join('')}</div>`;
    if(r.C)h+=`<p><b>Ce que j'ai vérifié dans la configuration obtenue :</b></p><div class="ng-lines">${r.C.map(c=>`<div class="ng-l ${c.ok?'ok':'ko'}">${esc(c.t)}${c.ok?'':`<span class="m">${esc(c.w)}<br>À taper : <code>${esc(c.fix)}</code></span>`}</div>`).join('')}</div>`;
    h+=`<p><b>Une solution :</b></p><pre class="ng-pre">${esc(q.sol.map(l=>(/^interface|^exit/.test(l)?'':' ')+l).join('\n'))}</pre><p>${esc(q.e)}</p>`}
  else{if(!ok&&!r.idk){const pg=(q.pg||[]).find(([re])=>re.test(String(L.v||'').trim().replace(/\s+/g,' ')));
      h+=`<p><b>Ta réponse :</b> <code>${esc(L.v)}</code></p><p>Pourquoi : ${esc(pg?pg[1]:q.k==='c'&&r.c?cmdWhy(r.c):"Ce n'est pas la valeur attendue.")}</p>`}
    h+=`<p><b>Bonne réponse :</b> <code>${esc(q.a[0])}</code>${q.mode?` <span class="empty">(à l'invite ${esc(q.mode)})</span>`:''}</p>${q.a.length>1?`<p class="empty" style="font-size:var(--t-2)">Accepté aussi : ${q.a.slice(1).map(x=>`<code>${esc(x)}</code>`).join(' · ')}</p>`:''}<p>${esc(q.e)}</p>${q.k==='c'?'<p class="empty" style="font-size:var(--t-2)">Les abréviations sont acceptées (int, g0/1, sh…), comme sur un vrai routeur.</p>':''}`}
  return h+'</div>'}
function chapHtml(c){const i=D.chap.indexOf(c);let h=`<div class="card"><span class="eyebrow">Partie ${i+1} · environ ${c.min} min</span><h3 style="margin:0">${esc(c.titre)}</h3>${c.notion}
  ${c.schema?`<pre class="ng-pre">${esc(c.schema)}</pre>`:''}
  <details open><summary>Les mots à connaître</summary><ul class="ng-mots">${c.mots.map(([t,d])=>`<li><b>${esc(t)}</b> : ${esc(d)}</li>`).join('')}</ul></details>
  ${c.cmds?`<details open><summary>Les commandes</summary><div class="ng-wrap"><table class="ng-t"><tr><th>Commande</th><th>Invite (mode)</th><th>Ce qu'elle fait</th></tr>${c.cmds.map(([k,m,d])=>`<tr><td><code>${esc(k)}</code></td><td><code>${esc(m)}</code></td><td>${esc(d)}</td></tr>`).join('')}</table></div></details>`:''}</div>`;
  if(c.steps)h+=`<div class="card"><h3 style="margin:0">Les étapes dans Packet Tracer</h3><ol class="ng-steps">${c.steps.map((s,k)=>{const dn=!!ST.st[c.id+':'+k];
    return`<li class="ng-step${dn?' done':''}"><label><input type="checkbox" data-st="${c.id}:${k}"${dn?' checked':''}> ${k+1}. ${esc(s.t)}</label><p>${esc(s.d)}</p>${s.c?`<div class="ng-wrap"><table class="ng-t">${s.c.map(([k2,d2])=>`<tr><td><code>${esc(k2)}</code></td><td>${esc(d2)}</td></tr>`).join('')}</table></div>`:''}</li>`}).join('')}</ol></div>`;
  h+=`<h3 style="margin:4px 0 0">Questions (${c.qs.length})</h3>`+c.qs.map((q,k)=>qHtml(q,k)).join('');
  if(c.verif)h+=verifHtml();
  h+=`<div class="card"><h3 style="margin:0">Ce que tu as appris</h3><ul class="ng-learn">${c.learn.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
   <div class="ng-acts">${c.lab?`<button class="btn" data-lab="${c.lab.id}">🔌 Pratiquer dans le simulateur</button>`:''}${D.chap[i+1]?`<button class="btn primary" data-ch="${D.chap[i+1].id}">Partie suivante : ${esc(D.chap[i+1].titre)} →</button>`:`<button class="btn primary" data-ch="fiche">📋 Voir la fiche à retenir →</button>`}</div>
   ${c.lab?`<p class="empty" style="margin:0;font-size:var(--t-2)">${esc(c.lab.t)}</p>`:''}</div>`;
  return h}
const EX_RUN=`interface GigabitEthernet0/0
 ip address 10.20.0.254 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/1
 ip address 198.18.0.2 255.255.255.0
 ip nat outside
!
ip nat inside source list 5 interface GigabitEthernet0/1 overload
ip nat inside source static 10.20.0.50 198.18.0.50
ip route 0.0.0.0 0.0.0.0 198.18.0.1
!
access-list 5 permit 10.20.0.0 0.0.0.255`;
const EX_TR=`Pro  Inside global      Inside local       Outside local      Outside global
icmp 198.18.0.2:3       10.20.0.11:3       192.0.2.10:3       192.0.2.10:3
---  198.18.0.50        10.20.0.50         ---                ---`;
function verifHtml(){const box=(k,t,ex,res)=>`<div class="card ng-q"><h3 style="margin:0">${t}</h3><textarea data-pv="${k}" spellcheck="false" autocapitalize="off" placeholder="Colle ici">${esc(ST[k]||'')}</textarea>
  <div class="ng-acts"><button class="btn primary" data-pvc="${k}">Vérifier ma réponse</button></div>
  <details><summary>Voir un exemple de ce qu'il faut coller</summary><p class="empty" style="margin:4px 0;font-size:var(--t-2)">Sur un autre réseau (10.20.0.x), pour ne pas te donner la réponse : c'est la forme qui compte.</p><pre class="ng-pre">${esc(ex)}</pre></details>${res||''}</div>`;
  const rv=k=>{const t=ST[k];if(!t||!live['pv:'+k])return'';const r=k==='run'?checkRun(t):checkTr(t);
    return`<div class="ng-cor ${r.ok?'ok':'ko'}"><span class="ng-v">${r.ok?'✓ Tout est juste':r.unk?'? Je ne peux pas lire ce texte':'Voici ce que j’ai trouvé'}</span><div class="ng-lines">${r.I.map(x=>`<div class="ng-l ${x.s===1?'ok':x.s===0?'ko':'un'}">${esc(x.t)}${x.w?`<span class="m">${esc(x.w)}${x.fix?`<br>À taper : <code>${esc(x.fix)}</code>`:''}</span>`:''}</div>`).join('')}</div></div>`};
  return`<h3 style="margin:4px 0 0">Vérifier ce que tu as fait</h3>`+box('run','1. Colle le show running-config de R1',EX_RUN,rv('run'))+box('tr','2. Colle le show ip nat translations de R1 (juste après un ping de PC0)',EX_TR,rv('tr'))}
function ficheHtml(){return`<div class="card"><h3 style="margin:0">📋 NAT / PAT : à retenir</h3><div class="ng-wrap"><table class="ng-t">${D.fiche.map(([t,c])=>`<tr><th>${esc(t)}</th><td>${c.split(' · ').map(x=>`<code>${esc(x)}</code>`).join('<br>')}</td></tr>`).join('')}</table></div>
  <p style="margin:0;line-height:1.55">Vocabulaire du cours : <b>Inside local</b> = adresse privée du poste ; <b>Inside global</b> = adresse publique qui le représente. 1 → 1 = statique ; n → m = pool ; n → 1 = PAT (overload).</p>
  <p style="margin:0;line-height:1.55">Dépannage : côtés inside / outside → ACL (masque générique) → règle (même numéro, même nom de pool, overload) → route par défaut.</p>
  <div class="ng-acts"><button class="btn" data-goq="1">📝 QCM du cours sur NAT / PAT</button><button class="btn" data-lab="nat">🔌 Lab « NAT et PAT »</button><button class="btn" data-lab="natdyn">🔌 Lab « NAT dynamique avec un pool »</button><button class="btn" data-print="1">🖨️ Imprimer</button></div></div>
  <div class="card"><p class="empty" style="margin:0;font-size:var(--t-2);line-height:1.5">${D.src}</p></div>`}
function render(){const cur=ST.open||'base',c=D.chap.find(x=>x.id===cur);
  root.innerHTML=header()+(c?chapHtml(c):ficheHtml());Traits(root);wire()}

/* ---------- Réponses ---------- */
function record(q,ok,why,given){const s=qst(q.id),first=!s.n&&!s.ok,was=!!s.ok;s.n++;
  if(ok&&!s.ok){s.ok=1;if(first&&!s.h)s.f=1}
  if(first){try{if(typeof tally==='function')tally('natg',ok,q.id)}catch(e){}}else if(ok&&!was){try{window.TSSRRes&&TSSRRes(true,'natg:'+q.id)}catch(e){}}
  if(!ok){try{window.TSSRErrAdd&&window.TSSRErrAdd({k:'nat',lab:q.id,cmd:q.q,tip:(given?'Ta réponse : '+given+'. ':'')+(why||q.e),fix:q.k==='q'?q.o[0]:q.k==='b'?q.sol.join(' ⏎ '):q.a[0],ln:'NAT / PAT pas à pas',lt:q.c.titre})}catch(e){}}
  save();
  if(ok&&!was&&q.c.qs.every(x=>qst(x.id).ok))try{const t=PREUVE('nat',q.c.id,q.c.qs.every(x=>qst(x.id).f)?0:1);toast(`Partie « ${q.c.titre} » terminée. ${t}`)}catch(e){}}
function answer(q,val){const L=live[q.id]=live[q.id]||{};
  if(q.k==='q'){L.pick=val;const ok=val===0;L.res={ok};record(q,ok,ok?'':q.x[val-1],q.o[val])}
  else if(q.k==='b'){L.v=val;const r=runBloc(val,q);if(!r){L.res={ok:false,L:[],C:null};return}L.res=r;record(q,r.ok,r.C.filter(x=>!x.ok).map(x=>x.w).join(' '),'')}
  else{L.v=val;let ok,c=null;if(q.k==='c'){c=cmdCheck(val,q.a);ok=c.ok}else ok=valCheck(val,q.a);L.res={ok,c};
    const pg=(q.pg||[]).find(([re])=>re.test(String(val||'').trim().replace(/\s+/g,' ')));record(q,ok,pg?pg[1]:(c?cmdWhy(c):''),val)}
  render();const e=document.getElementById('ngq-'+q.id);e&&e.querySelector('.ng-cor')&&e.querySelector('.ng-cor').scrollIntoView({block:'nearest'})}
function wire(){const Q=Object.fromEntries(qs().map(q=>[q.id,q]));
  root.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{ST.open=b.dataset.ch;save();render();root.scrollIntoView({block:'start'})});
  root.querySelectorAll('.ng-q [data-o]').forEach(b=>b.onclick=()=>{const id=b.closest('.ng-q').id.slice(4);answer(Q[id],+b.dataset.o)});
  root.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{const q=Q[b.dataset.ok],el=root.querySelector(`[data-in="${q.id}"],[data-ta="${q.id}"]`),v=el?el.value:'';if(!v.trim()){el&&el.focus();return}answer(q,v)});
  root.querySelectorAll('[data-in]').forEach(i=>{i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();root.querySelector(`[data-ok="${i.dataset.in}"]`).click()}};i.oninput=()=>{(live[i.dataset.in]=live[i.dataset.in]||{}).v=i.value}});
  root.querySelectorAll('[data-ta]').forEach(t=>t.oninput=()=>{(live[t.dataset.ta]=live[t.dataset.ta]||{}).v=t.value});
  root.querySelectorAll('[data-hint]').forEach(b=>b.onclick=()=>{const q=Q[b.dataset.hint],L=live[q.id]=live[q.id]||{};if((L.hint||0)>=2)return;L.hint=(L.hint||0)+1;qst(q.id).h=1;save();
    if(L.hint===2&&q.k==='q'){const w=shuf(q).filter(k=>k!==0);L.out=w.slice(0,2)}render();const e=document.getElementById('ngq-'+q.id);e&&e.scrollIntoView({block:'nearest'})});
  root.querySelectorAll('[data-idk]').forEach(b=>b.onclick=()=>{const q=Q[b.dataset.idk],L=live[q.id]=live[q.id]||{};L.res={ok:false,idk:true};if(q.k==='b')L.res.L=[];record(q,false,'',"je ne sais pas");render()});
  root.querySelectorAll('[data-retry]').forEach(b=>b.onclick=()=>{const L=live[b.dataset.retry]||{};delete L.res;delete L.pick;if(Q[b.dataset.retry].k!=='b')L.v='';render();const i=root.querySelector(`[data-in="${b.dataset.retry}"],[data-ta="${b.dataset.retry}"]`);i&&i.focus()});
  root.querySelectorAll('[data-st]').forEach(c=>c.onchange=()=>{if(c.checked)ST.st[c.dataset.st]=1;else delete ST.st[c.dataset.st];save();c.closest('.ng-step').classList.toggle('done',c.checked)});
  root.querySelectorAll('[data-pv]').forEach(t=>t.oninput=()=>{ST[t.dataset.pv]=t.value;save()});
  root.querySelectorAll('[data-pvc]').forEach(b=>b.onclick=()=>{const k=b.dataset.pvc;ST[k]=root.querySelector(`[data-pv="${k}"]`).value;save();live['pv:'+k]=1;const r=k==='run'?checkRun(ST[k]):checkTr(ST[k]);
    try{if(typeof tally==='function'&&!r.unk)tally('natg',r.ok,'pv:'+k)}catch(e){}
    if(!r.unk)r.I.filter(x=>x.s===0).forEach(x=>{try{window.TSSRErrAdd&&window.TSSRErrAdd({k:'nat',lab:'pt',cmd:x.t,tip:x.w,fix:x.fix,ln:'NAT / PAT pas à pas',lt:'Dans Packet Tracer'})}catch(e){}});
    render();const e=root.querySelector(`[data-pv="${k}"]`);e&&e.closest('.ng-q').querySelector('.ng-cor')&&e.closest('.ng-q').querySelector('.ng-cor').scrollIntoView({block:'nearest'})});
  root.querySelectorAll('[data-lab]').forEach(b=>b.onclick=()=>{const m=document.querySelector('#navPages button[data-tab="cisco"]');if(!m)return;m.click();Mod.quand('labs',()=>{const s=document.querySelector(`#ciLabs .sc[data-v="${b.dataset.lab}"]`);s&&s.click()})});
  root.querySelectorAll('[data-goq]').forEach(b=>b.onclick=()=>{try{goQuiz('NAT / PAT','qcm')}catch(e){}});
  root.querySelectorAll('[data-print]').forEach(b=>b.onclick=()=>window.print())}
window.NATG_RENDER=render;
if(!root.hidden)render();
window.NATG_OPEN=id=>{const c=id==='pt'?D.chap.find(x=>x.id==='pt'):D.chap.find(x=>x.qs.some(q=>q.id===id));if(!c)return;ST.open=c.id;save();render();setTimeout(()=>{const e=document.getElementById('ngq-'+id)||root.querySelector('[data-pv]');e&&e.scrollIntoView({block:'center'})},30)};
})();
