/* Simulateur réseau — interface : carte (SVG), appareils, câbles, fenêtres PC/switch, projets, aide.
   Rendu dans <section id="simu"> au premier affichage (tab('simu') → SIMU_RENDER()).
   État : localStorage 'tssr-simu' = {cur: id du projet ouvert, p:{id:{n: nom, t: date, d: topologie (Net.toJSON)}}}. */
(function(){
if(typeof document==='undefined')return;
const S=window.SIMU;if(!S)return;
const {Net,ip,Cmd,ROLES,TYPES}=S;
const KEY='tssr-simu';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
ST.p=ST.p||{};
const saveST=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){toast('Stockage plein : exporte tes projets en .json puis supprimes-en.')}};

/* ---------- icônes originales (centrées sur 0,0) ---------- */
const ICON={
 pc:'<rect class="b" x="-20" y="-20" width="40" height="28" rx="3"/><rect class="s" x="-16" y="-16" width="32" height="20" rx="1"/><path class="b" d="M-5 8h10l3 7h-16z"/><path class="l" d="M-12 15h24"/>',
 laptop:'<rect class="b" x="-17" y="-19" width="34" height="23" rx="2"/><rect class="s" x="-14" y="-16" width="28" height="17" rx="1"/><path class="b" d="M-24 5h48l-5 8h-38z"/>',
 server:'<rect class="b" x="-13" y="-21" width="26" height="40" rx="3"/><path class="l" d="M-8 -13h16M-8 -7h16M-8 -1h16"/><circle class="s" cx="0" cy="11" r="3"/>',
 switch:'<rect class="b" x="-27" y="-12" width="54" height="24" rx="4"/><path class="l" d="M-15 -4h24m-5 -4l5 4l-5 4M15 4h-24m5 -4l-5 4l5 4"/>'
};
const svgIcon=(t,sz=28)=>`<svg viewBox="-28 -24 56 46" width="${sz}" height="${Math.round(sz*46/56)}" class="sm-ico" aria-hidden="true">${ICON[t]}</svg>`;

/* ---------- état de l'interface ---------- */
let net=null,root=null,svg=null,vp=null;
const V={tx:0,ty:0,k:1};
let mode='select',cab=null,hist=[],hpos=-1,speed=1,running=false,lastN=0,anims=[];
const TERM={};
const W={id:null,tab:null};

function toast(m){let t=$('#smToast');if(!t)return;t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,3200)}

/* ---------- projets ---------- */
function starter(){const n=new Net();
 const sw=n.add('switch',{id:'sw1',name:'Switch1',x:300,y:120});
 const a=n.add('pc',{id:'pc1',name:'PC1',x:170,y:280,cfg:{ip:'192.168.1.1',mask:'255.255.255.0'}});
 const b=n.add('pc',{id:'pc2',name:'PC2',x:430,y:280,cfg:{ip:'192.168.1.2',mask:'255.255.255.0'}});
 n.link(a.id,'Fa0',sw.id,'Fa0/1');n.link(b.id,'Fa0',sw.id,'Fa0/2');return n.toJSON()}
function newProject(name,data){const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);ST.p[id]={n:name,t:Date.now(),d:data||{v:1,devs:[],links:[]}};ST.cur=id;saveST();return id}
function openProject(id){ST.cur=id;saveST();net=Net.from(ST.p[id].d);hist=[JSON.stringify(net.toJSON())];hpos=0;lastN=0;anims=[];W.id=null;closeWin();for(const k in TERM)delete TERM[k];drawAll();fit()}
function persist(){const P=ST.p[ST.cur];if(!P)return;P.d=net.toJSON();P.t=Date.now();saveST()}

/* ---------- annuler / rétablir ---------- */
function commit(){const s=JSON.stringify(net.toJSON());if(s===hist[hpos]){drawAll();return}
 hist=hist.slice(0,hpos+1);hist.push(s);if(hist.length>51)hist.shift();hpos=hist.length-1;persist();drawAll()}
function restore(s){const keep=net;net=Net.from(JSON.parse(s));
 /* les tables ARP / MAC des appareils inchangés sont gardées */
 for(const id in net.devs){const o=keep.devs[id],d=net.devs[id];if(o&&o.type===d.type){if(o.arp)d.arp=o.arp;if(o.mac)d.mac=o.mac}}
 persist();if(W.id&&!net.devs[W.id])closeWin();drawAll();if(W.id)drawWin()}
function undo(){if(hpos>0){hpos--;restore(hist[hpos]);toast('Action annulée')}}
function redo(){if(hpos<hist.length-1){hpos++;restore(hist[hpos]);toast('Action rétablie')}}

/* ---------- dessin de la carte ---------- */
function linkUpOf(l){return net.linkUp(l)}
function drawLinks(){const L=$('#smL',svg);if(!L)return;
 L.innerHTML=net.links.map(l=>{const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B)return'';const up=linkUpOf(l);
  const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,f=Math.min(.3,34/len);
  const p1=[A.x+dx*f,A.y+dy*f],p2=[B.x-dx*f,B.y-dy*f];
  const lab=(p,txt,anc)=>V.k>=.75?`<text class="sm-pl" x="${p[0]}" y="${p[1]-8}" text-anchor="middle">${esc(txt)}</text>`:'';
  return`<g data-l="${l.id}" class="sm-link ${up?'up':'down'}"><line class="hit" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/><line class="w" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`+
   `<circle class="led" cx="${p1[0]}" cy="${p1[1]}" r="5"/><circle class="led" cx="${p2[0]}" cy="${p2[1]}" r="5"/>${lab(p1,l.a.p)}${lab(p2,l.b.p)}</g>`}).join('')}
function devSVG(d){const sel=W.id===d.id||(cab&&cab.a===d.id);
 return`<g data-id="${d.id}" class="sm-dev${sel?' sel':''}" transform="translate(${d.x},${d.y})"><rect class="hit" x="-34" y="-28" width="68" height="70" rx="8"/>${ICON[d.type]}<text class="sm-dl" y="36" text-anchor="middle">${esc(d.name)}</text></g>`}
function drawDevs(){const D=$('#smD',svg);if(D)D.innerHTML=Object.values(net.devs).map(devSVG).join('')}
function drawVP(){vp.setAttribute('transform',`translate(${V.tx} ${V.ty}) scale(${V.k})`)}
function drawAll(){if(!svg)return;drawLinks();drawDevs();drawVP();drawBar();
 $('#smUndo').disabled=hpos<=0;$('#smRedo').disabled=hpos>=hist.length-1;
 const P=ST.p[ST.cur];$('#smPname').textContent=P?P.n:'Projet';
 $('#smEmpty').hidden=Object.keys(net.devs).length>0}
function drawBar(){const n=Object.keys(net.devs).length;$('#smStat').textContent=`${n} appareil${n>1?'s':''} · ${net.links.length} câble${net.links.length>1?'s':''} · temps simulé ${(net.t/1000).toFixed(1).replace('.',',')} s`}
function fit(){const st=$('.sm-stage',root),r=st.getBoundingClientRect(),L=Object.values(net.devs);
 if(!L.length){V.k=1;V.tx=r.width/2-300;V.ty=40;drawAll();return}
 const xs=L.map(d=>d.x),ys=L.map(d=>d.y),x0=Math.min(...xs)-60,x1=Math.max(...xs)+60,y0=Math.min(...ys)-50,y1=Math.max(...ys)+70;
 V.k=Math.max(.3,Math.min(1.6,Math.min(r.width/(x1-x0),r.height/(y1-y0))));V.tx=(r.width-(x1-x0)*V.k)/2-x0*V.k;V.ty=(r.height-(y1-y0)*V.k)/2-y0*V.k;drawAll()}
function zoomAt(f,cx,cy){const k=Math.max(.3,Math.min(2.5,V.k*f));const wx=(cx-V.tx)/V.k,wy=(cy-V.ty)/V.k;V.k=k;V.tx=cx-wx*k;V.ty=cy-wy*k;drawLinks();drawVP()}
function center(){const r=$('.sm-stage',root).getBoundingClientRect();return{x:(r.width/2-V.tx)/V.k,y:(r.height/2-V.ty)/V.k}}

/* ---------- ajout, suppression, renommage ---------- */
function nextName(type){const pre=TYPES[type].pre,used=new Set(Object.values(net.devs).map(d=>d.name));let i=1;while(used.has(pre+i))i++;return pre+i}
/* place libre la plus proche du centre de l'écran (spirale), pour que les appareils ne s'empilent pas */
function freeSpot(c){const L=Object.values(net.devs);for(let r=0;r<2000;r+=45)for(let k=0,n=Math.max(1,Math.round(r/14));k<n;k++){const a=k/n*2*Math.PI,x=c.x+r*Math.cos(a),y=c.y+r*Math.sin(a);if(L.every(d=>Math.abs(d.x-x)>85||Math.abs(d.y-y)>80))return{x:Math.round(x),y:Math.round(y)}}return c}
function addDev(type){const p=freeSpot(center());
 const d=net.add(type,{name:nextName(type),x:p.x,y:p.y});commit();toast(`${d.name} ajouté : fais-le glisser où tu veux, puis relie-le avec « Câble ».`)}
function delDev(id){const d=net.devs[id];if(!d)return;net.remove(id);delete TERM[id];if(W.id===id)closeWin();commit();toast(`${d.name} supprimé (↶ pour annuler)`)}
function delLink(lid){net.unlink(lid);commit();toast('Câble retiré (↶ pour annuler)')}

/* ---------- modes ---------- */
function setMode(m){mode=m;cab=null;$$('[data-mode]',root).forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
 const tip=$('#smTip');tip.hidden=m==='select';
 tip.querySelector('span').textContent=m==='cable'?'Câble : touche le 1er appareil.':m==='delete'?'Supprimer : touche un appareil ou un câble.':'';drawDevs()}
function cableTap(id){const d=net.devs[id];
 if(!cab){pickPort(id,p=>{cab={a:id,pa:p};$('#smTip span').textContent=`Câble depuis ${d.name} ${p} : touche le 2e appareil.`;drawDevs()});return}
 if(id===cab.a){toast('Choisis un autre appareil.');return}
 pickPort(id,p=>{const r=net.link(cab.a,cab.pa,id,p);const A=net.devs[cab.a];cab=null;
  if(r){commit();toast(`Câblé : ${A.name} ${r.a.p} ↔ ${d.name} ${p}`)}else toast('Impossible : un des deux ports est déjà utilisé.');
  $('#smTip span').textContent='Câble : touche le 1er appareil (ou ✕ pour arrêter).';drawDevs()})}
/* choix du port (sauté s'il n'y a qu'un port libre sur un poste) */
function pickPort(id,cb){const d=net.devs[id],ports=Object.values(d.ports),free=ports.filter(p=>!p.link);
 if(!free.length){toast(`${d.name} n'a plus de port libre.`);return}
 if(ports.length===1){cb(free[0].name);return}
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-wh"><strong>${esc(d.name)} : quel port ?</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="sm-mut">Les ports Fa (FastEthernet, 100 Mbit/s) servent aux postes ; les ports Gi (GigabitEthernet, 1 Gbit/s) plutôt aux liens entre switchs.</p>
  <div class="sm-ports">${ports.map(p=>{const o=p.link&&net.peer(id,p.name),od=o&&net.devs[o.d];return`<button ${p.link?'disabled':''} data-p="${p.name}">${p.name}${od?`<small>→ ${esc(od.name)}</small>`:''}</button>`}).join('')}</div></div>`;
 box.hidden=false;box.onclick=e=>{const b=e.target.closest('[data-p]');if(b){box.hidden=true;cb(b.dataset.p)}else if(e.target===box||e.target.closest('[data-close]'))box.hidden=true}}

/* ---------- gestes : souris et doigts ---------- */
function wire(){const st=$('.sm-stage',root),P=new Map();let g=null;
 const loc=e=>{const r=st.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
 st.addEventListener('pointerdown',e=>{if(e.button>0)return;const p=loc(e);P.set(e.pointerId,p);try{st.setPointerCapture(e.pointerId)}catch(_){}
  if(P.size===2){const[a,b]=[...P.values()];g={pinch:1,d:Math.hypot(a.x-b.x,a.y-b.y)||1,k:V.k,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,tx:V.tx,ty:V.ty};return}
  const t=e.target,gd=t.closest&&t.closest('[data-id]'),gl=!gd&&t.closest&&t.closest('[data-l]');
  g={x:p.x,y:p.y,id:gd&&gd.dataset.id,lid:gl&&gl.dataset.l,mv:0,tx:V.tx,ty:V.ty};if(g.id){const d=net.devs[g.id];g.ox=d.x;g.oy=d.y}});
 st.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!g)return;const p=loc(e);P.set(e.pointerId,p);
  if(g.pinch){if(P.size<2)return;const[a,b]=[...P.values()],nd=Math.hypot(a.x-b.x,a.y-b.y),k=Math.max(.3,Math.min(2.5,g.k*nd/g.d));
   const wx=(g.cx-g.tx)/g.k,wy=(g.cy-g.ty)/g.k,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;V.k=k;V.tx=mx-wx*k;V.ty=my-wy*k;drawVP();return}
  const dx=p.x-g.x,dy=p.y-g.y;if(!g.mv&&Math.hypot(dx,dy)>7)g.mv=1;if(!g.mv)return;
  if(g.id&&mode!=='delete'){const d=net.devs[g.id];if(!d)return;d.x=g.ox+dx/V.k;d.y=g.oy+dy/V.k;const n=$(`[data-id="${g.id}"]`,svg);n&&n.setAttribute('transform',`translate(${d.x},${d.y})`);drawLinks()}
  else{V.tx=g.tx+dx;V.ty=g.ty+dy;drawVP()}});
 const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(!g)return;
  if(g.pinch){if(!P.size){g=null;drawLinks()}return}
  const G=g;g=null;if(G.mv){if(G.id)commit();return}
  if(G.id){if(mode==='cable')cableTap(G.id);else if(mode==='delete')delDev(G.id);else openDev(G.id)}
  else if(G.lid){if(mode==='delete')delLink(G.lid);else linkInfo(G.lid)}};
 st.addEventListener('pointerup',up);st.addEventListener('pointercancel',e=>{P.delete(e.pointerId);if(!P.size)g=null});
 st.addEventListener('wheel',e=>{e.preventDefault();const p=loc(e);zoomAt(e.deltaY<0?1.12:1/1.12,p.x,p.y)},{passive:false});
 window.addEventListener('resize',()=>{if(!root.hidden&&!root.closest('[hidden]'))drawVP()})}

function linkInfo(lid){const l=net.links.find(x=>x.id===lid);if(!l)return;const A=net.devs[l.a.d],B=net.devs[l.b.d],up=linkUpOf(l);
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-wh"><strong>Câble</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p>${esc(A.name)} <b>${S.portLong(l.a.p)}</b> ↔ ${esc(B.name)} <b>${S.portLong(l.b.p)}</b></p>
  <p>${up?'<span class="sm-ok">✓ Lien actif</span> (voyants verts, trait plein) : les trames peuvent passer.':'<span class="sm-ko">✗ Lien coupé</span> (voyants rouges, pointillés) : un des deux ports est éteint.'}</p>
  <p class="sm-mut">Le simulateur choisit le bon câble tout seul (droit ou croisé). Dans Packet Tracer, l’éclair « Automatically Choose Connection Type » fait pareil.</p>
  <div class="sm-row"><button class="sm-btn" data-del>🗑 Retirer ce câble</button></div></div>`;
 box.hidden=false;box.onclick=e=>{if(e.target.closest('[data-del]')){box.hidden=true;delLink(lid)}else if(e.target===box||e.target.closest('[data-close]'))box.hidden=true}}

/* ---------- fenêtre d'un appareil ---------- */
function openDev(id,tab){W.id=id;const d=net.devs[id];W.tab=tab||(TYPES[d.type].role==='host'?(W.tab==='cmd'?'cmd':'ip'):'ports');drawWin();drawDevs()}
function closeWin(){W.id=null;const w=$('#smWin');if(w){w.hidden=true;w.innerHTML=''}if(svg)drawDevs()}
function drawWin(){const d=net.devs[W.id],w=$('#smWin');if(!d){closeWin();return}const host=TYPES[d.type].role==='host';
 const tabs=host?[['ip','Configuration IP'],['cmd','Invite de commandes']]:[['ports','Ports'],['mac','Table MAC'],['cli','Terminal IOS']];
 w.innerHTML=`<div class="sm-sheet sm-big"><div class="sm-wh">${svgIcon(d.type,30)}<input class="sm-name" value="${esc(d.name)}" aria-label="Nom de l'appareil" maxlength="24" spellcheck="false" autocapitalize="off">
  <button class="sm-btn sm-help" data-help title="Aide">❓</button><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <div class="sm-tabs">${tabs.map(([k,t])=>`<button data-tab="${k}" class="${W.tab===k?'on':''}">${t}</button>`).join('')}</div>
  <div class="sm-body">${body(d)}</div>
  <div class="sm-foot"><span class="sm-mut">${esc(TYPES[d.type].nom)}</span><button class="sm-btn sm-danger" data-deldev>🗑 Supprimer</button></div></div>`;
 w.hidden=false;fitWin();
 const nm=$('.sm-name',w);nm.onchange=()=>{const v=nm.value.trim().slice(0,24);if(!v){nm.value=d.name;return}
  if(Object.values(net.devs).some(x=>x.id!==d.id&&x.name.toLowerCase()===v.toLowerCase())){toast('Ce nom est déjà pris.');nm.value=d.name;return}d.name=v;commit()};
 w.onclick=e=>{const t=e.target;if(t.closest('[data-close]'))closeWin();else if(t.closest('[data-help]'))openHelp();else if(t.closest('[data-deldev]'))delDev(d.id);
  else if(t.closest('.sm-tabs [data-tab]')){W.tab=t.closest('[data-tab]').dataset.tab;drawWin()}
  else if(t.closest('[data-refresh]'))drawWin();else if(t.closest('[data-aide]'))openHelp(t.closest('[data-aide]').dataset.aide)};
 if(W.tab==='ip')wireIp(d);if(W.tab==='cmd')wireCmd(d)}
function body(d){const host=TYPES[d.type].role==='host';
 if(W.tab==='ip'){const c=d.cfg;return`<div class="sm-form">
  <div class="sm-rad"><label><input type="radio" name="smMode" checked> Statique (adresse fixe)</label><label class="sm-off"><input type="radio" name="smMode" disabled> DHCP <small>(étape 4)</small></label></div>
  ${[['ip','Adresse IPv4','192.168.1.10'],['mask','Masque de sous-réseau','255.255.255.0'],['gw','Passerelle par défaut','192.168.1.254'],['dns','Serveur DNS','192.168.1.53']].map(([k,l,ph])=>`<label class="sm-f"><span>${l}</span><input data-k="${k}" value="${esc(c[k])}" placeholder="${ph}" inputmode="decimal" autocomplete="off" spellcheck="false"></label>`).join('')}
  <div id="smVal" class="sm-val">${valMsgs(d).map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}</p>`).join('')}</div>
  <p class="sm-mut">Adresse MAC de la carte : ${S.macWin(d.ports.Fa0.mac)}. Les changements s’appliquent dès que tu quittes la case. Masque : tu peux aussi écrire /24.</p></div>`}
 if(W.tab==='cmd'){const T=term(d.id);return`<div class="sm-term"><pre class="sm-out" aria-live="polite">${esc(T.out.join('\n'))}</pre>
  <div class="sm-in"><span>C:\\&gt;</span><input id="smCmd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Commande" ${T.busy?'disabled':''}></div></div>
  <div class="sm-keys"><button data-k="up" aria-label="Commande précédente">↑</button><button data-k="down" aria-label="Commande suivante">↓</button><button data-k="stop">Arrêter</button><button data-k="cls">Effacer</button><button data-k="go" class="sm-go">Entrée ⏎</button></div>
  <div id="smWhy" class="sm-why" ${T.why?'':'hidden'}>${T.why||''}</div>
  <p class="sm-mut">Commandes : ipconfig, ipconfig /all, ping, tracert, arp -a, arp -d, cls. Les réponses sont en anglais, comme dans Packet Tracer.</p>`}
 if(W.tab==='ports'){return`<table class="sm-tab"><tr><th>Port</th><th>Relié à</th><th>État</th></tr>${Object.values(d.ports).map(p=>{const o=p.link&&net.peer(d.id,p.name),od=o&&net.devs[o.d],l=p.link&&net.linkOf(d.id,p.name);
   return`<tr><td>${p.name}</td><td>${od?esc(od.name)+' '+o.p:'—'}</td><td>${!p.link?'<span class="sm-mut">libre</span>':linkUpOf(l)?'<span class="sm-ok">✓ up</span>':'<span class="sm-ko">✗ down</span>'}</td></tr>`}).join('')}</table>
  <p class="sm-mut">Tous les ports sont dans le VLAN 1 (réglage d’usine). Les VLAN arrivent à l’étape 2.</p>`}
 if(W.tab==='mac'){const L=ROLES.switch.table(d,net.t);return`<p>Le switch apprend l’adresse MAC <b>source</b> de chaque trame qu’il reçoit, et retient le port d’arrivée. Une adresse oubliée pendant 300 s disparaît.</p>
  <pre class="sm-out sm-static">          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n${L.map(e=>`   ${String(e.vlan).padEnd(5)}${e.mac.padEnd(18)}DYNAMIC     ${e.port}`).join('\n')}${L.length?'':''}\nTotal Mac Addresses for this criterion: ${L.length}</pre>
  ${L.length?'':'<p class="sm-mut">Table vide : fais un ping entre deux PC, puis reviens ici.</p>'}<button class="sm-btn" data-refresh>↻ Actualiser</button> <button class="sm-btn" data-aide="mactable">Aide : table MAC</button>`}
 return`<p>Le terminal du switch (style Cisco IOS : enable, configure terminal, show…) arrive à l’<b>étape 2</b> du simulateur.</p><p class="sm-mut">Pour l’instant, le switch fonctionne avec ses réglages d’usine : il relie tous ses ports et apprend les adresses MAC tout seul.</p>`}

/* --- configuration IP --- */
const CLS=a=>{const f=a>>>24;return f<128?8:f<192?16:f<224?24:null};
function valMsgs(d){const c=d.cfg,M=[],a=ip.n(c.ip),p=ip.maskP(c.mask),g=ip.n(c.gw);
 if(!c.ip&&!c.mask)return[{k:'warn',m:'Pas encore d’adresse IP : ce poste ne peut pas communiquer.'}];
 if(a!=null&&p!=null){if(p<31&&a===ip.net(a,p))M.push({k:'ko',m:`${c.ip} est l’adresse du <b>réseau</b> lui-même : elle ne peut pas être donnée à un appareil.`});
  if(p<31&&a===ip.bcast(a,p))M.push({k:'ko',m:`${c.ip} est l’adresse de <b>diffusion</b> du réseau (dernière adresse) : elle ne peut pas être donnée à un appareil.`});
  if(c.gw&&g!=null){if(g===a)M.push({k:'warn',m:'La passerelle est l’adresse du PC lui-même : elle doit être l’adresse du routeur.'});else if(!ip.same(a,g,p))M.push({k:'warn',m:`La passerelle ${c.gw} n’est pas dans le même réseau que le PC (${ip.s(ip.net(a,p))}/${p}) : le PC ne pourra pas la joindre.`})}
  const dup=Object.values(net.devs).find(x=>x.id!==d.id&&x.cfg&&ip.n(x.cfg.ip)===a);if(dup)M.push({k:'ko',m:`${c.ip} est déjà utilisée par ${esc(dup.name)} : deux appareils ne doivent jamais avoir la même adresse.`})}
 return M}
function wireIp(d){const w=$('#smWin');$$('.sm-form [data-k]',w).forEach(inp=>{inp.onchange=()=>{const k=inp.dataset.k;let v=inp.value.trim();const c=d.cfg;
  if(k==='mask'){const m=/^\/?(\d{1,2})$/.exec(v);if(m&&+m[1]<=32)v=ip.s(ip.pMask(+m[1]))}
  if(v&&k!=='mask'&&ip.n(v)==null){showVal(d,{k:'ko',m:`« ${esc(v)} » n’est pas une adresse IPv4 valide : il faut 4 nombres de 0 à 255 séparés par des points (ex. 192.168.1.10).`});inp.value=c[k];return}
  if(v&&k==='mask'&&ip.maskP(v)==null){showVal(d,{k:'ko',m:`« ${esc(v)} » n’est pas un masque valide : les bits à 1 doivent être tous à gauche (255.255.255.0, 255.255.255.192… ou /24, /26).`});inp.value=c[k];return}
  c[k]=v;inp.value=v;
  /* comme sur un vrai poste : le masque se remplit tout seul selon la classe de l'adresse */
  if(k==='ip'&&v&&!c.mask){const p=CLS(ip.n(v));if(p){c.mask=ip.s(ip.pMask(p));$('[data-k="mask"]',w).value=c.mask}}
  d.arp={};commit();showVal(d)}})}
function showVal(d,extra){const v=$('#smVal');if(!v)return;const L=(extra?[extra]:[]).concat(valMsgs(d));v.innerHTML=L.map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}</p>`).join('')}

/* --- invite de commandes --- */
function term(id){return TERM[id]||(TERM[id]={out:['Packet Simulator PC Command Line 1.0'],h:[],hi:0,busy:false,tok:0,why:''})}
function wireCmd(d){const w=$('#smWin'),T=term(d.id),inp=$('#smCmd',w),out=$('.sm-out',w);out.scrollTop=out.scrollHeight;
 const go=()=>{const line=inp.value;inp.value='';if(T.busy)return;T.out.push('C:\\>'+line);if(line.trim()){T.h.push(line);if(T.h.length>50)T.h.shift()}T.hi=T.h.length;
  if(!line.trim()){redraw();return}T.busy=true;const tok=++T.tok;T.why='';inp.disabled=true;const buf=[];
  Cmd.run(net,d,line,txt=>{if(T.tok!==tok)return;if(txt==='\f'){T.out=[];return}T.out.push(...String(txt).split('\n'));buf.push(txt);if(T.out.length>400)T.out.splice(0,T.out.length-400);if(W.id===d.id&&W.tab==='cmd')redraw(true)},
   ()=>{if(T.tok!==tok)return;T.busy=false;T.out.push('');T.why=why(d,line,buf.join('\n'));if(W.id===d.id&&W.tab==='cmd'){redraw();const i=$('#smCmd');i&&i.focus({preventScroll:true})}})};
 const redraw=soft=>{const o=$('#smWin .sm-out');if(!o)return;o.textContent=T.out.join('\n');o.scrollTop=o.scrollHeight;const i=$('#smCmd');if(i)i.disabled=T.busy;const y=$('#smWhy');if(y){y.hidden=!T.why;y.innerHTML=T.why}};
 inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}else if(e.key==='ArrowUp'){e.preventDefault();hist1(-1)}else if(e.key==='ArrowDown'){e.preventDefault();hist1(1)}else if(e.key==='c'&&e.ctrlKey&&T.busy){stop()}};
 const hist1=s=>{if(!T.h.length)return;T.hi=Math.max(0,Math.min(T.h.length,T.hi+s));inp.value=T.h[T.hi]||'';setTimeout(()=>inp.setSelectionRange(inp.value.length,inp.value.length),0)};
 const stop=()=>{if(!T.busy)return;T.tok++;T.busy=false;T.out.push('^C','');redraw()};
 $('.sm-keys',w).onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='up')hist1(-1);else if(k==='down')hist1(1);else if(k==='stop')stop();else if(k==='cls'){T.out=[];T.why='';redraw()}else if(k==='go')go();inp.focus({preventScroll:true})};
 $('.sm-term',w).onclick=()=>{if(!getSelection().toString())inp.focus({preventScroll:true})};
if(matchMedia('(pointer:fine)').matches)inp.focus({preventScroll:true})}
/* explication en français sous le résultat */
function why(d,line,out){const t=line.trim().toLowerCase().split(/\s+/),c=t[0],H=ROLES.host,A=H.addr(d);
 const help=k=>` <button class="sm-lnk" data-aide="${k}">Aide</button>`;
 if(c==='ping'||c==='tracert'){const dst=ip.n(t[t.length-1]);if(dst==null)return'';
  if(/Reply from/.test(out)&&!/Request timed out/.test(out))return`<span class="sm-ok">✓</span> ${c==='ping'?'Les 4 réponses sont revenues':'La destination a répondu'} : les deux appareils communiquent. Avant le 1er écho, le PC a fait une demande <b>ARP</b> pour trouver l’adresse MAC de ${ip.s(dst)} (tape <code>arp -a</code> pour la voir).`;
  if(/Reply from/.test(out))return`<span class="sm-ok">✓</span> Une partie des réponses est revenue : la communication marche, quelques paquets ont été perdus.`;
  if(c==='tracert'&&/Trace complete/.test(out)&&!/timed out/.test(out))return`<span class="sm-ok">✓</span> Chemin trouvé.`;
  const p=d.ports.Fa0;if(!p.link)return`<span class="sm-ko">✗</span> Le PC n’est relié à rien : ajoute un câble (bouton « Câble »).`+help('cable');
  if(!A)return`<span class="sm-ko">✗</span> Le PC n’a pas d’adresse IP ou de masque valide : onglet « Configuration IP ».`+help('pcip');
  if(!ip.same(dst,A.a,A.p)){if(A.gw==null)return`<span class="sm-ko">✗</span> ${ip.s(dst)} n’est pas dans le réseau du PC (${ip.s(ip.net(A.a,A.p))}/${A.p}) et le PC n’a pas de <b>passerelle</b> : il ne sait pas à qui confier le paquet. Il faut un routeur (étape 3).`+help('samenet');
   return`<span class="sm-ko">✗</span> ${ip.s(dst)} est dans un autre réseau : le PC l’envoie à sa passerelle ${ip.s(A.gw)}. Les routeurs arrivent à l’étape 3 ; vérifie que la passerelle existe et répond.`+help('samenet')}
  const tgt=Object.values(net.devs).find(x=>x.cfg&&ip.n(x.cfg.ip)===dst);
  if(!tgt)return`<span class="sm-ko">✗</span> Aucun appareil n’a l’adresse ${ip.s(dst)} : la demande ARP « qui a ${ip.s(dst)} ? » est restée sans réponse.`+help('arp');
  const TA=H.addr(tgt);if(TA&&!ip.same(A.a,TA.a,TA.p))return`<span class="sm-ko">✗</span> ${esc(tgt.name)} a un masque différent (${tgt.cfg.mask}) : pour lui, ${esc(d.name)} est dans un autre réseau, donc il ne lui répond pas directement. Mets le même masque des deux côtés.`+help('mask');
  return`<span class="sm-ko">✗</span> ${esc(tgt.name)} existe mais ne répond pas : vérifie qu’il est bien relié (voyants verts) au même switch ou à un switch relié.`+help('samenet')}
 if(c==='arp'&&t[1]==='-a')return/No ARP/.test(out)?'La table ARP est vide : fais un ping vers un appareil du réseau, puis recommence.':'Chaque ligne : une adresse IP de ton réseau et l’adresse MAC (physique) qui lui correspond, apprise par ARP.'+help('arp');
 if(c==='ipconfig')return/Media disconnected/.test(out)?'<span class="sm-ko">✗</span> « Media disconnected » : aucun câble branché sur la carte réseau.':'';
 return''}
/* garde la fenêtre au-dessus du clavier de l'iPhone */
function fitWin(){const w=$('#smWin'),s=w&&$('.sm-sheet',w);if(!s)return;const vv=window.visualViewport;
 if(vv&&innerWidth<760){s.style.top=vv.offsetTop+'px';s.style.height=vv.height+'px'}else{s.style.top='';s.style.height=''}
 const o=$('.sm-out',w);if(o&&W.tab==='cmd')o.scrollTop=o.scrollHeight}
if(window.visualViewport){visualViewport.addEventListener('resize',fitWin);visualViewport.addEventListener('scroll',fitWin)}

/* ---------- projets : fenêtre ---------- */
function openProjects(){const box=$('#smPick'),L=Object.entries(ST.p).sort((a,b)=>b[1].t-a[1].t);
 box.innerHTML=`<div class="sm-sheet"><div class="sm-wh"><strong>📁 Mes projets</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="sm-mut">Enregistrés automatiquement dans cet appareil, même hors ligne. Exporte en .json pour garder une copie ou passer d’un appareil à l’autre.</p>
  <div class="sm-plist">${L.map(([id,P])=>`<div class="sm-prj${id===ST.cur?' cur':''}"><div><b>${esc(P.n)}</b><small>${(P.d.devs||[]).length} appareils · ${new Date(P.t).toLocaleDateString('fr-FR')}</small></div>
   <div class="sm-row">${id===ST.cur?'<span class="sm-mut">ouvert</span>':`<button class="sm-btn" data-open="${id}">Ouvrir</button>`}<button class="sm-btn" data-ren="${id}">Renommer</button><button class="sm-btn" data-exp="${id}">Exporter</button><button class="sm-btn sm-danger" data-rm="${id}">Supprimer</button></div></div>`).join('')}</div>
  <div class="sm-row"><button class="sm-btn sm-go" data-new>＋ Nouveau projet vide</button><button class="sm-btn" data-ex>＋ Exemple (2 PC + 1 switch)</button><label class="sm-btn">⤒ Importer un .json<input type="file" accept=".json,application/json" hidden id="smImp"></label></div></div>`;
 box.hidden=false;
 $('#smImp').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);const d=j.topo||j;if(!Array.isArray(d.devs)||!Array.isArray(d.links))throw 0;
   const bad=d.devs.filter(x=>!TYPES[x.type]).length;const id=newProject((j.nom||f.name.replace(/\.json$/i,'')).slice(0,40),{v:1,devs:d.devs.filter(x=>TYPES[x.type]),links:d.links});box.hidden=true;openProject(id);toast('Projet importé'+(bad?` (${bad} appareil(s) inconnu(s) ignoré(s))`:''))}catch(_){toast('Ce fichier n’est pas un projet du simulateur.')}};r.readAsText(f)};
 box.onclick=e=>{const t=e.target,b=k=>t.closest(`[data-${k}]`);
  if(t===box||b('close')){box.hidden=true;return}
  if(b('open')){box.hidden=true;openProject(b('open').dataset.open)}
  else if(b('new')){box.hidden=true;openProject(newProject('Projet '+(Object.keys(ST.p).length+1)))}
  else if(b('ex')){box.hidden=true;openProject(newProject('Exemple : 2 PC',starter()))}
  else if(b('ren')){const id=b('ren').dataset.ren,P=ST.p[id];const row=b('ren').closest('.sm-prj');row.querySelector('b').outerHTML=`<input class="sm-rn" value="${esc(P.n)}" maxlength="40">`;const i=row.querySelector('.sm-rn');i.focus();i.select();
   const ok=()=>{const v=i.value.trim();if(v){P.n=v;saveST();drawAll()}openProjects()};i.onkeydown=ev=>{if(ev.key==='Enter')ok()};i.onblur=ok}
  else if(b('exp')){const id=b('exp').dataset.exp,P=ST.p[id];const blob=new Blob([JSON.stringify({app:'simulateur-tssr',v:1,nom:P.n,topo:id===ST.cur?net.toJSON():P.d},null,1)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=P.n.replace(/[^\w\- ]+/g,'_')+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  else if(b('rm')){const btn=b('rm'),id=btn.dataset.rm;if(!btn.dataset.sure){btn.dataset.sure=1;btn.textContent='Vraiment ?';return}
   delete ST.p[id];if(ST.cur===id){const k=Object.keys(ST.p)[0]||newProject('Projet 1');openProject(k)}saveST();openProjects()}}}

/* ---------- aide ---------- */
const GRP=[['Utiliser le simulateur',['cable','pcip']],['Postes : tester et dépanner',['ipconfig','ping','tracert','arp','samenet','mask']],['Switch',['mactable','enable','hostname','shut','save','sipb']],['VLAN et trunk',['vlan','access','svlan','trunk']],['Routage',['ifip','roas','svi','static','default','sroute','rip','ospf']],['Services',['dhcp','relay']],['Redondance et boucles',['hsrp','stp']]];
function gloDef(term){try{if(typeof gloBuild!=='function')return null;const n=S.aide.norm(term);return gloBuild().find(g=>S.aide.norm(g.t)===n)||null}catch(_){return null}}
function card(e,open){const words=(e.w||[]).map(w=>{const g=gloDef(w);
  return`<li><b>${esc(w)}</b> : ${g?esc(g.d)+` <small class="sm-mut">(ton cours${g.s?' · '+esc(String(g.s).slice(0,60)):''})</small> <button class="sm-lnk" data-glo="${esc(g.t)}">Glossaire</button>`:esc(S.aide.DEF[w]||'')}</li>`}).join('');
 return`<details class="sm-card" ${open?'open':''} data-fid="${e.id}"><summary>${esc(e.t)}${e.hc?' <span class="sm-hc">hors cours</span>':''}${e.dispo>1?` <span class="sm-soon">simulateur : étape ${e.dispo}</span>`:''}</summary>
  <p class="sm-mode">Où : <b>${esc(e.mode)}</b></p>
  <table class="sm-tab">${e.c.map(([c,x])=>`<tr><td><code>${esc(c)}</code></td><td>${esc(x)}</td></tr>`).join('')}</table>
  <p class="sm-mut">Exemple :</p><pre class="sm-ex">${esc(e.ex)}</pre>${words?`<ul class="sm-words">${words}</ul>`:''}</details>`}
function openHelp(fid){const h=$('#smHelp');h.hidden=false;
 h.innerHTML=`<div class="sm-sheet sm-big"><div class="sm-wh"><strong>❓ Aide</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <input id="smQ" class="sm-q" placeholder="Que veux-tu faire ? ex. « mettre une IP », « créer un VLAN »" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Rechercher dans l'aide">
  <div id="smRes" class="sm-res"></div></div>`;
 const q=$('#smQ'),res=$('#smRes');
 const show=()=>{const v=q.value.trim();
  if(v){const L=S.aide.search(v);res.innerHTML=L.length?`<p class="sm-mut">${L.length} résultat${L.length>1?'s':''} :</p>`+L.map((e,i)=>card(e,i===0)).join(''):`<p>Rien trouvé pour « ${esc(v)} ». Essaie avec d’autres mots (ex. « ping », « adresse », « vlan », « route »).</p>`;return}
  res.innerHTML=`<div class="sm-start"><b>Prise en main</b><ol><li>Ajoute des appareils avec la barre du haut (ils apparaissent au milieu de la carte), puis fais-les glisser.</li><li>« 🔌 Câble » : touche un appareil, choisis le port, puis l’autre appareil.</li><li>Touche un PC : onglet « Configuration IP » (adresse + masque), puis « Invite de commandes » pour <code>ping</code>.</li><li>Carte : glisse le fond pour te déplacer, pince (ou molette) pour zoomer, ⤢ pour tout voir.</li></ol></div><h3 class="sm-h">Aide-mémoire par thème</h3>`+
   GRP.map(([g,ids])=>`<h4 class="sm-h4">${g}</h4>`+ids.map(id=>S.aide.A.find(e=>e.id===id)).filter(Boolean).map(e=>card(e,e.id===fid)).join('')).join('')};
 q.oninput=show;show();
 if(fid){const c=$(`[data-fid="${fid}"]`,res);c&&setTimeout(()=>c.scrollIntoView({block:'start'}),30)}else if(matchMedia('(pointer:fine)').matches)q.focus();
 h.onclick=e=>{const t=e.target;if(t===h||t.closest('[data-close]')){h.hidden=true;return}
  const g=t.closest('[data-glo]');if(g){h.hidden=true;const b=document.querySelector('#sideNav button[data-tab="glo"]');if(b)b.click();setTimeout(()=>{const i=document.getElementById('glIn');if(i){i.value=g.dataset.glo;i.dispatchEvent(new Event('input'))}},60)}}}

/* ---------- horloge : temps réel, animation des trames ---------- */
function loop(){if(!root||root.closest('[hidden]')||root.hidden){clearInterval(loop.h);running=false;return}
 const ts=performance.now(),dt=Math.min(250,ts-(loop.l||ts));loop.l=ts;net.run(dt*speed);
 const tr=net.trace;for(let i=tr.length-1;i>=0&&tr[i].n>lastN;i--){if(anims.length<60)anims.push({f:tr[i].from.d,t:tr[i].to.d,k:tr[i].f.type,t0:ts})}
 if(tr.length)lastN=tr[tr.length-1].n;
 const A=$('#smA',svg);if(A&&(anims.length||A.firstChild)){const dur=speed>1?180:420;anims=anims.filter(a=>ts-a.t0<dur);
  A.innerHTML=anims.map(a=>{const F=net.devs[a.f],T=net.devs[a.t];if(!F||!T)return'';const u=(ts-a.t0)/dur,x=F.x+(T.x-F.x)*u,y=F.y+(T.y-F.y)*u;
   return a.k==='arp'?`<rect class="sm-pk arp" x="${x-6}" y="${y-6}" width="12" height="12" rx="2"/>`:`<circle class="sm-pk icmp" cx="${x}" cy="${y}" r="6.5"/>`}).join('')}
 if(!loop.b||ts-loop.b>250){loop.b=ts;drawBar()}}
/* horloge par minuterie (et non requestAnimationFrame) : le temps simulé avance aussi quand l'écran n'est pas redessiné */
function startLoop(){if(running)return;running=true;loop.l=0;loop.h=setInterval(loop,40)}

/* ---------- styles (préfixe sm-) ---------- */
const css=document.createElement('style');css.textContent=`
#simu{display:flex;flex-direction:column;gap:8px}
#simu .sm-top{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#simu .sm-btn,#simu .sm-top button,#simu .sm-pal button{font:500 14px var(--f-ui);min-height:40px;padding:6px 11px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer;display:inline-flex;align-items:center;gap:5px;touch-action:manipulation}
#simu button:disabled{opacity:.4;cursor:default}
#simu .sm-proj{max-width:42vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#simu .sm-proj span{overflow:hidden;text-overflow:ellipsis}
#simu .sm-sp{flex:1}
#simu .sm-pal{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
#simu .sm-pal button{flex:1 0 auto;flex-direction:column;gap:1px;padding:4px 6px;font-size:12px;min-width:54px}@media (max-width:420px){#simu .sm-pal button{flex:1 1 0;min-width:0;padding:4px 1px;font-size:11px}}
#simu .sm-pal button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
#simu .sm-ico .b{fill:var(--surface);stroke:currentColor;stroke-width:2}#simu .sm-ico .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.7}#simu .sm-ico .l{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-stage{position:relative;height:max(360px,calc(100dvh - 230px));border:1px solid var(--line);border-radius:12px;background:var(--sunk);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
#simu .sm-stage svg{width:100%;height:100%;display:block}
#simu .sm-grid{fill:none;stroke:var(--line);stroke-width:1;opacity:.35}
#simu .sm-dev{cursor:pointer;color:var(--fg)}#simu .sm-dev .hit{fill:transparent}
#simu .sm-dev .b{fill:var(--surface);stroke:currentColor;stroke-width:2}#simu .sm-dev .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.65}#simu .sm-dev .l{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-dev.sel .hit{fill:var(--okbg);stroke:var(--accent);stroke-width:2;stroke-dasharray:5 4}
#simu .sm-dl{font:600 13px var(--f-ui);fill:var(--fg);paint-order:stroke;stroke:var(--sunk);stroke-width:4px}
#simu .sm-link .w{stroke:var(--muted);stroke-width:2.5}#simu .sm-link.down .w{stroke-dasharray:7 6}
#simu .sm-link .hit{stroke:transparent;stroke-width:22;cursor:pointer}
#simu .sm-link .led{stroke:var(--sunk);stroke-width:2}#simu .sm-link.up .led{fill:#3fb950}#simu .sm-link.down .led{fill:#f85149}
#simu .sm-pl{font:11px var(--f-mono);fill:var(--muted);paint-order:stroke;stroke:var(--sunk);stroke-width:3px}
#simu .sm-pk{stroke:var(--sunk);stroke-width:1.5;pointer-events:none}#simu .sm-pk.icmp{fill:#58a6ff}#simu .sm-pk.arp{fill:#d29922}
#simu .sm-zoom{position:absolute;right:8px;bottom:8px;display:flex;flex-direction:column;gap:6px}
#simu .sm-zoom button{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--fg);font:600 18px var(--f-ui);cursor:pointer}
#simu .sm-tip{position:absolute;left:8px;right:60px;top:8px;display:flex;gap:8px;align-items:center;background:var(--surface);border:1px solid var(--accent);border-radius:10px;padding:6px 6px 6px 12px;font-size:14px}
#simu .sm-tip span{flex:1}
#simu .sm-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:var(--muted);pointer-events:none;line-height:1.5}
#simu .sm-legend{position:absolute;left:8px;bottom:8px;font-size:12px;color:var(--muted);background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:4px 8px;pointer-events:none}
#simu .sm-stat{font-size:13px;color:var(--muted)}
#simu .sm-x{min-width:40px;min-height:40px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:10px;font-size:16px;cursor:pointer}
#simu .sm-ov{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}
#simu .sm-ov[hidden]{display:none}#simu #smHelp{z-index:85}
#simu .sm-sheet{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:14px 14px 0 0;width:100%;max-width:640px;max-height:85dvh;overflow:auto;padding:12px 14px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;display:flex;flex-direction:column;gap:8px}
#simu .sm-big{height:85dvh}
@media (min-width:760px){#simu .sm-ov{align-items:center}#simu .sm-sheet{border-radius:14px;max-height:88vh}#simu .sm-big{height:min(720px,88vh)}}
@media (max-width:759px){#simu .sm-big{position:fixed;left:0;right:0;top:0;height:100dvh;max-height:none;border-radius:0;padding-top:calc(10px + env(safe-area-inset-top))}}
#simu .sm-wh{display:flex;align-items:center;gap:8px}#simu .sm-wh strong{flex:1;font-size:17px}
#simu .sm-name{flex:1;min-width:0;font:600 17px var(--f-ui);background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:7px 9px}
#simu .sm-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);overflow-x:auto}
#simu .sm-tabs button{font:500 14px var(--f-ui);padding:9px 12px;border:0;border-bottom:3px solid transparent;background:none;color:var(--muted);cursor:pointer;white-space:nowrap}
#simu .sm-tabs button.on{color:var(--fg);border-bottom-color:var(--accent)}
#simu .sm-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;overflow:auto}
#simu .sm-foot{display:flex;justify-content:space-between;align-items:center;gap:8px}
#simu .sm-danger{border-style:dashed!important}
#simu .sm-form{display:flex;flex-direction:column;gap:9px}
#simu .sm-f{display:flex;flex-direction:column;gap:3px;font-size:14px}
#simu .sm-f input,#simu .sm-q,#simu .sm-rn{font:16px var(--f-mono);background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:9px 10px}
#simu .sm-rad{display:flex;gap:14px;flex-wrap:wrap;font-size:14px}#simu .sm-off{opacity:.55}
#simu .sm-val p{margin:0 0 4px;padding:7px 10px;border-radius:8px;font-size:14px;line-height:1.45}
#simu .sm-val .ko{border:1px dashed var(--fg)}#simu .sm-val .warn{border:1px dotted var(--muted)}
#simu .sm-mut{color:var(--muted);font-size:13px;margin:0;line-height:1.45}
#simu .sm-ok{font-weight:600}#simu .sm-ko{font-weight:600;text-decoration:underline dotted}
#simu .sm-term{flex:1;min-height:150px;display:flex;flex-direction:column;background:#0b0b0b;border:1px solid var(--line);border-radius:10px;overflow:hidden}
#simu .sm-out{flex:1;margin:0;padding:8px 10px;overflow:auto;font:13px/1.4 var(--f-mono);color:#dcdcdc;white-space:pre-wrap;word-break:break-word;background:#0b0b0b}
#simu .sm-static{flex:none;border-radius:10px;max-height:260px}
#simu .sm-in{display:flex;align-items:center;gap:4px;padding:6px 10px;border-top:1px solid #2a2a2a;font:14px var(--f-mono);color:#dcdcdc}
#simu .sm-in input{flex:1;min-width:0;background:none;border:0;color:#fff;font:16px var(--f-mono);outline:none}
#simu .sm-keys{display:flex;gap:6px}
#simu .sm-keys button{flex:1;min-height:42px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:9px;font:500 14px var(--f-ui);cursor:pointer;touch-action:manipulation}
#simu .sm-go{background:var(--accent)!important;color:var(--accent-ink)!important}
#simu .sm-why{font-size:14px;line-height:1.5;padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface)}
#simu .sm-lnk{background:none;border:0;color:var(--fg);text-decoration:underline;font:inherit;cursor:pointer;padding:0 2px}
#simu .sm-tab{border-collapse:collapse;width:100%;font-size:14px}#simu .sm-tab td,#simu .sm-tab th{border-bottom:1px solid var(--line);padding:6px 6px;text-align:left;vertical-align:top}
#simu .sm-tab code{font:13px var(--f-mono);white-space:pre-wrap}
#simu .sm-ports{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px}
#simu .sm-ports button{min-height:44px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:9px;font:13px var(--f-mono);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center}
#simu .sm-ports small{font:11px var(--f-ui);color:var(--muted)}
#simu .sm-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#simu .sm-plist{display:flex;flex-direction:column;gap:8px}
#simu .sm-prj{border:1px solid var(--line);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}#simu .sm-prj.cur{border-color:var(--accent)}
#simu .sm-prj small{display:block;color:var(--muted)}
#simu .sm-res{display:flex;flex-direction:column;gap:8px;overflow:auto}
#simu .sm-card{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--surface)}
#simu .sm-card summary{cursor:pointer;font-weight:600;font-size:15px;line-height:1.4}
#simu .sm-mode{margin:8px 0 4px;font-size:14px}
#simu .sm-ex{font:13px var(--f-mono);background:var(--sunk);border-radius:8px;padding:8px;white-space:pre-wrap;margin:4px 0}
#simu .sm-words{margin:6px 0 0;padding-left:18px;font-size:14px;line-height:1.5}
#simu .sm-hc,#simu .sm-soon{font:500 11px var(--f-ui);border:1px solid var(--line);border-radius:999px;padding:1px 7px;color:var(--muted);white-space:nowrap}#simu .sm-hc{border-style:dashed}
#simu .sm-start{border:1px solid var(--line);border-radius:10px;padding:8px 12px;font-size:14px;line-height:1.5}#simu .sm-start ol{margin:6px 0 0;padding-left:20px}
#simu .sm-h{margin:6px 0 0;font-size:16px}#simu .sm-h4{margin:6px 0 0;font-size:14px;color:var(--muted)}
#simu .sm-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(70px + env(safe-area-inset-bottom));z-index:90;background:var(--accent);color:var(--accent-ink);padding:9px 14px;border-radius:10px;font-size:14px;max-width:92vw;text-align:center}
@media (max-width:420px){#simu .sm-top .lbl{display:none}#simu .sm-proj{max-width:31vw}#simu .sm-top{gap:4px}}
`;

/* ---------- rendu de la section ---------- */
function render(){root=document.getElementById('simu');if(!root)return;
 if(!root.dataset.ok){root.dataset.ok=1;document.head.appendChild(css);
  root.innerHTML=`<div class="sm-top"><button class="sm-proj" id="smProj" title="Mes projets">📁 <span id="smPname">Projet</span></button>
   <button id="smUndo" title="Annuler" aria-label="Annuler">↶</button><button id="smRedo" title="Rétablir" aria-label="Rétablir">↷</button>
   <button id="smSpeed" title="Vitesse du temps simulé">⏩ <span class="lbl">Vitesse</span> ×1</button><span class="sm-sp"></span><button id="smHelpB" class="sm-go">❓ Aide</button></div>
  <div class="sm-pal">${['pc','laptop','server','switch'].map(t=>`<button data-add="${t}" title="Ajouter : ${TYPES[t].nom}">${svgIcon(t,26)}${TYPES[t].nom}</button>`).join('')}
   <button data-mode="cable" title="Relier deux appareils"><span style="font-size:20px">🔌</span>Câble</button><button data-mode="delete" title="Supprimer"><span style="font-size:20px">🗑</span>Supprimer</button></div>
  <div class="sm-stage"><svg id="smSvg" aria-label="Carte du réseau"><defs><pattern id="smGrid" width="40" height="40" patternUnits="userSpaceOnUse"><path class="sm-grid" d="M40 0H0V40"/></pattern></defs>
   <g id="smVP"><rect x="-5000" y="-5000" width="10000" height="10000" fill="url(#smGrid)"/><g id="smL"></g><g id="smA"></g><g id="smD"></g></g></svg>
   <div class="sm-empty" id="smEmpty" hidden>Carte vide.<br>Ajoute un PC et un switch avec les boutons du haut,<br>ou ouvre 📁 → « Exemple ».</div>
   <div class="sm-tip" id="smTip" hidden><span></span><button class="sm-x" id="smTipX" aria-label="Arrêter">✕</button></div>
   <div class="sm-legend">● vert = lien actif · ● rouge = coupé</div>
   <div class="sm-zoom"><button id="smZin" aria-label="Zoomer">＋</button><button id="smZout" aria-label="Dézoomer">－</button><button id="smFit" aria-label="Tout voir">⤢</button></div></div>
  <div class="sm-stat" id="smStat"></div>
  <p class="sm-mut">Simulateur original (moteur et dessins faits pour cette appli). Étape 1 : PC, portables, serveurs, switch, câbles, IP, ARP, ping. Prochaines étapes : terminal IOS et VLAN, routeurs, OSPF/DHCP, HSRP/STP, labs corrigés, correction Packet Tracer.</p>
  <div class="sm-ov" id="smWin" hidden></div><div class="sm-ov" id="smPick" hidden></div><div class="sm-ov" id="smHelp" hidden></div><div class="sm-toast" id="smToast" hidden></div>`;
  svg=$('#smSvg',root);vp=$('#smVP',svg);
  root.addEventListener('click',e=>{const t=e.target;
   const a=t.closest('[data-add]');if(a){setMode('select');addDev(a.dataset.add);return}
   const m=t.closest('.sm-pal [data-mode]');if(m){setMode(mode===m.dataset.mode?'select':m.dataset.mode);return}
   if(t.closest('#smTipX'))setMode('select');else if(t.closest('#smUndo'))undo();else if(t.closest('#smRedo'))redo();
   else if(t.closest('#smProj'))openProjects();else if(t.closest('#smHelpB'))openHelp();
   else if(t.closest('#smSpeed')){speed=speed===1?10:1;$('#smSpeed').innerHTML=`⏩ <span class="lbl">Vitesse</span> ×${speed}`;toast(speed>1?'Temps simulé 10 fois plus rapide (ping, tracert…).':'Temps simulé à vitesse normale.')}
   else if(t.closest('#smZin')||t.closest('#smZout')){const r=$('.sm-stage',root).getBoundingClientRect();zoomAt(t.closest('#smZin')?1.25:.8,r.width/2,r.height/2)}
   else if(t.closest('#smFit'))fit()});
  document.addEventListener('keydown',e=>{if(root.closest('[hidden]')||root.hidden)return;const tg=e.target;if(tg&&/INPUT|TEXTAREA/.test(tg.tagName))return;
   if(e.key==='Escape'){if(!$('#smHelp').hidden)$('#smHelp').hidden=true;else if(!$('#smPick').hidden)$('#smPick').hidden=true;else if(W.id)closeWin();else setMode('select')}
   else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}});
  wire();
  if(!ST.cur||!ST.p[ST.cur]){const k=Object.keys(ST.p);ST.cur=k[0]||newProject('Mon premier réseau',starter())}
  openProject(ST.cur)}
 else{drawAll()}
 startLoop()}
window.SIMU_RENDER=render;
window.SIMU_UI={get net(){return net},openProject,addDev,commit,undo,redo,openHelp,openDev,setMode,fit,ST:()=>ST};
})();
