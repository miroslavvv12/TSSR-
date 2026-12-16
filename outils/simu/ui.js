/* Simulateur réseau — interface : carte (SVG), appareils, câbles, fenêtres PC/switch (terminal IOS), projets, aide.
   Rendu dans <section id="simu"> au premier affichage (tab('simu') → SIMU_RENDER()).
   État : localStorage 'tssr-simu' = {cur: id du projet ouvert, p:{id:{n: nom, t: date, d: topologie (Net.toJSON)}}}. */
(function(){
if(typeof document==='undefined')return;
const S=window.SIMU;if(!S)return;
const {Net,ip,Cmd,ROLES,TYPES,IOS}=S;const SW=ROLES.switch,RTR=ROLES.router;
const isSw=d=>d.role===SW,isR=d=>d.role===RTR,isIos=d=>!!TYPES[d.type].ios;
const KEY='tssr-simu';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
ST.p=ST.p||{};
/* Deux pages ouvertes (appli + « simulateur dans une autre page ») : quand l'autre page enregistre, on recharge le projet ici avant de continuer, pour ne pas écraser son travail. */
let stale=false;window.addEventListener('storage',e=>{if(e.key!==KEY)return;try{ST=JSON.parse(e.newValue||'{}')||{};ST.p=ST.p||{}}catch(_){}stale=true;if(!document.hidden)refresh()});
function refresh(){if(!stale||!net||!root)return;stale=false;if(ST.cur&&ST.p[ST.cur])openProject(ST.cur)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});window.addEventListener('focus',refresh);
const saveST=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){toast('Stockage plein : exporte tes projets en .json puis supprimes-en.')}};
const warm=()=>document.documentElement.dataset.look==='warm';
const vlanHue=v=>`hsl(${(v*67)%360} 70% 62%)`;

/* ---------- icônes originales (centrées sur 0,0) ---------- */
const ICON={
 pc:'<rect class="b" x="-17" y="-17" width="34" height="23" rx="3"/><rect class="s" x="-13" y="-13" width="26" height="15" rx="1.5"/><path class="b" d="M-4 6h8l2.5 6h-13z"/><path class="l" d="M-10 12h20"/>',
 laptop:'<rect class="b" x="-15" y="-16" width="30" height="20" rx="2.5"/><rect class="s" x="-12" y="-13" width="24" height="14" rx="1"/><path class="b" d="M-21 5h42l-4 7h-34z"/>',
 server:'<rect class="b" x="-11" y="-18" width="22" height="35" rx="3"/><path class="l" d="M-6 -11h12M-6 -6h12M-6 -1h12"/><circle class="s" cx="0" cy="9" r="2.6"/>',
 switch:'<rect class="b" x="-22" y="-10" width="44" height="20" rx="4"/><path class="l" d="M-12 -3h18m-4 -3.5l4 3.5l-4 3.5M12 3h-18m4 -3.5l-4 3.5l4 3.5"/>',
 mls:'<rect class="s" x="-18" y="-16" width="40" height="18" rx="4"/><rect class="b" x="-22" y="-8" width="44" height="20" rx="4"/><path class="l" d="M-12 -1h18m-4 -3.5l4 3.5l-4 3.5M12 5h-18m4 -3.5l-4 3.5l4 3.5"/>',
 router:'<ellipse class="b" cx="0" cy="0" rx="20" ry="13"/><path class="l" d="M-11 -5l6 4m-6 -4h4m-4 0v4M11 5l-6 -4m6 4h-4m4 0v-4M5 -6l6 -3m0 0h-4m4 0l-1 4M-5 6l-6 3m0 0h4m-4 0l1 -4"/>'
};
const svgIcon=(t,sz=28)=>`<svg viewBox="-24 -20 48 40" width="${sz}" height="${Math.round(sz*40/48)}" class="sm-ico t-${t}" aria-hidden="true">${ICON[t]}</svg>`;

/* ---------- état de l'interface ---------- */
let net=null,root=null,svg=null,vp=null;
const V={tx:0,ty:0,k:1};
let cabKind='auto',mode='select',cab=null,hist=[],hpos=-1,speed=1,running=false,lastN=0,anims=[];
const TERM={};
const W={id:null,tab:null};

function toast(m){let t=$('#smToast');if(!t)return;t.textContent=m;t.hidden=false;t.classList.remove('in');void t.offsetWidth;t.classList.add('in');clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,3200)}

/* ---------- projets ---------- */
function starter(){const n=new Net();
 const sw=n.add('switch',{id:'sw1',name:'Switch1',x:300,y:120});
 const a=n.add('pc',{id:'pc1',name:'PC1',x:170,y:290,cfg:{ip:'192.168.1.1',mask:'255.255.255.0'}});
 const b=n.add('pc',{id:'pc2',name:'PC2',x:430,y:290,cfg:{ip:'192.168.1.2',mask:'255.255.255.0'}});
 n.link(a.id,'Fa0',sw.id,'Fa0/1');n.link(b.id,'Fa0',sw.id,'Fa0/2');return n.toJSON()}
function newProject(name,data){const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);ST.p[id]={n:name,t:Date.now(),d:data||{v:1,devs:[],links:[]}};ST.cur=id;saveST();return id}
function openProject(id){ST.cur=id;saveST();net=Net.from(ST.p[id].d);net.stpDelay=true;if(step.on)stepToggle(false);hist=[JSON.stringify(net.toJSON())];hpos=0;lastN=0;anims=[];W.id=null;closeWin();for(const k in TERM)delete TERM[k];drawAll();fit();drawLab()}
function persist(){const P=ST.p[ST.cur];if(!P)return;P.d=net.toJSON();P.t=Date.now();saveST()}

/* ---------- annuler / rétablir ---------- */
function commit(){const s=JSON.stringify(net.toJSON());if(s===hist[hpos]){drawAll();return}
 hist=hist.slice(0,hpos+1);hist.push(s);if(hist.length>51)hist.shift();hpos=hist.length-1;persist();drawAll()}
function restore(s){const keep=net;net=Net.from(JSON.parse(s));net.stpDelay=true;net.bpdu=step.on;
 /* les tables (ARP, MAC) et la session du terminal des appareils inchangés sont gardées */
 for(const id in net.devs){const o=keep.devs[id],d=net.devs[id];if(o&&o.type===d.type){d.arp=o.arp;if(o.mac)d.mac=o.mac;if(o.cli)d.cli=o.cli}}
 persist();if(W.id&&!net.devs[W.id])closeWin();drawAll();if(W.id)drawWin()}
function undo(){if(hpos>0){hpos--;restore(hist[hpos]);toast('Action annulée')}}
function redo(){if(hpos<hist.length-1){hpos++;restore(hist[hpos]);toast('Action rétablie')}}

/* ---------- dessin de la carte ---------- */
function endInfo(d,p){if(isR(d)){if(RTR.subs(d,p).length)return{t:'trunk'};if(p.startsWith('Se')&&RTR.isDCE(net,d,p)&&d.ports[p].link)return{t:'dce'};return null}if(!isSw(d))return null;if(SW.eff(net,d,p)==='trunk')return{t:'trunk'};const v=SW.ifc(d,p).av;return v!==1?{t:'vlan',v}:null}
/* état STP d'un port de switch pour son voyant : '' = transmet, 'wait' = écoute/apprend (30 s), 'blk' = bloqué */
function stpLed(d,p){if(!isSw(d)||!d.stpS)return'';const L=[];for(const v in d.stpS){const x=d.stpS[v][p];if(x)L.push(x.st)}if(!L.length||L.includes('FWD'))return'';return L.every(x=>x==='BLK')?'blk':'wait'}
function drawLinks(){const L=$('#smL',svg);if(!L)return;const W_=warm(),TX=[];
 L.innerHTML=net.links.map(l=>{const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B)return'';const up=net.cableUp(l);
  const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
  const ea=endInfo(A,l.a.p),eb=endInfo(B,l.b.p),trunk=(ea&&ea.t==='trunk')||(eb&&eb.t==='trunk');
  const vl=[ea,eb].find(e=>e&&e.t==='vlan');const col=W_&&vl&&!trunk?` style="stroke:${vlanHue(vl.v)}"`:'';
  const r=Math.min(40,len*.3),p1=[A.x+ux*r,A.y+uy*r],p2=[B.x-ux*r,B.y-uy*r];
  const PL=(ST.p[ST.cur]||{}).pl||{};const lab=(c,s,txt,e)=>{if(V.k<.7)return'';const kk=c.id+':'+txt,o=PL[kk]||[0,0],q=Math.min(70,len*.42),x=c.x+s*ux*q+nx*12+o[0],y=c.y+s*uy*q+ny*12+o[1];const tag=e?(e.t==='trunk'?' · 802.1Q':e.t==='dce'?' · DCE':' · V'+e.v):'';
    TX.push(`<text class="sm-pl" data-l="${l.id}" data-pl="${esc(kk)}" x="${x}" y="${y+4}" text-anchor="middle"><title>Fais-moi glisser pour me déplacer · double-clic : remettre à ma place</title>${esc(txt)}${tag}</text>`);return''};
  const la=up?stpLed(A,l.a.p):'',lb=up?stpLed(B,l.b.p):'';
  const bad=!net.cableOk(l),mx=(A.x+B.x)/2,my=(A.y+B.y)/2,KL={straight:'D',cross:'X',serial:'S'}[l.kind]||'?';
  return`<g data-l="${l.id}" class="sm-link ${up?'up':'down'}${trunk?' trunk':''} k-${l.kind}${bad?' bad':''}"><line class="hit" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>${trunk?`<line class="tw" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`:''}<line class="w" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"${col}/>`+
   `<circle class="led ${la}" cx="${p1[0]}" cy="${p1[1]}" r="4.5"/><circle class="led ${lb}" cx="${p2[0]}" cy="${p2[1]}" r="4.5"/>${lab(A,1,l.a.p,ea)}${lab(B,-1,l.b.p,eb)}${len>90?`<g class="kb"><circle cx="${mx}" cy="${my}" r="9"/><text x="${mx}" y="${my+3.6}" text-anchor="middle">${bad?'!':KL}</text></g>`:''}</g>`}).join('')
 +net.cons.map(c=>{const A=net.devs[c.pc],B=net.devs[c.dev];if(!A||!B)return'';const mx=(A.x+B.x)/2,my=(A.y+B.y)/2,cx=mx+(B.y-A.y)*.15,cy=my-(B.x-A.x)*.15,d_=`M${A.x} ${A.y} Q${cx} ${cy} ${B.x} ${B.y}`;
  return`<g data-l="${c.id}" class="sm-link con"><path class="hit" d="${d_}" fill="none"/><path class="w" d="${d_}" fill="none"/><g class="kb"><circle cx="${(mx+cx)/2}" cy="${(my+cy)/2}" r="9"/><text x="${(mx+cx)/2}" y="${(my+cy)/2+3.6}" text-anchor="middle">C</text></g></g>`}).join('');const PLg=$('#smPL',svg);if(PLg)PLg.innerHTML=TX.join('')}
function subOf(d){if(isR(d)){const L=RTR.names(d).filter(n=>RTR.ifc(d,n).ip);return L.length?`${L[0]} ${RTR.ifc(d,L[0]).ip}${L.length>1?' +'+(L.length-1):''}`:''}if(isSw(d)){const s=Object.entries(d.cfg.run.svi).filter(([,x])=>x.ip);return s.length?`Vlan${s[0][0]} ${s[0][1].ip}${s.length>1?' +'+(s.length-1):''}`:''}const A=ROLES.host.addr(d);return A?`${ip.s(A.a)}/${A.p}`:'sans IP'}
function devSVG(d){const sel=W.id===d.id||(cab&&cab.a===d.id),on=Object.values(d.ports).some(p=>p.st),nm=esc(d.name),w=Math.max(46,d.name.length*7.4+18),sub=subOf(d);
 return`<g data-id="${d.id}" class="sm-dev t-${d.type}${sel?' sel':''}" transform="translate(${d.x},${d.y})"><rect class="hit" x="-40" y="-34" width="80" height="${sub?110:94}" rx="14"/>
  <rect class="tile" x="-32" y="-28" width="64" height="56" rx="17"/><g class="ic">${ICON[d.type]}</g><circle class="dot${on?' on':''}" cx="25" cy="-21" r="4.5"/>
  <rect class="pill" x="${-w/2}" y="34" width="${w}" height="21" rx="10.5"/><text class="sm-dl" y="48.5" text-anchor="middle">${nm}</text>${sub?`<text class="sm-sub${sub==='sans IP'?' no':''}" y="70" text-anchor="middle">${esc(sub)}</text>`:''}${noteLines(d).map((s,i)=>`<text class="sm-note" y="${(sub?88:72)+i*15}" text-anchor="middle">${esc(s)}</text>`).join('')}</g>`}
/* Note libre sous l'appareil (16/12/2026, « écrire ce que je veux en dessous pour me retrouver ») : 3 lignes de 26 caractères au plus. */
function noteLines(d){const t=String(d.note||'').trim();if(!t)return[];const L=[];t.split(/\n/).forEach(p=>{let r='';p.split(/\s+/).forEach(w=>{if((r+' '+w).trim().length>26){if(r)L.push(r);r=w.slice(0,26)}else r=(r+' '+w).trim()});if(r)L.push(r)});return L.slice(0,3)}
/* Zones dessinées (16/12/2026, « faire des dessins pour séparer les VLAN, les réseaux ») : rectangle en pointillés + nom, sous les appareils.
   On les déplace par le bord ou le nom, on les agrandit par la poignée ronde (coin bas droit), on les renomme en les touchant. Enregistrées avec le projet (net.zones). */
const ZC=[1,2,3,4,5,6,7,8];
const zoneOf=id=>(net.zones||[]).find(z=>z.id===id);
function drawZones(){const G=$('#smZ',svg);if(!G)return;G.innerHTML=(net.zones||[]).map(z=>{const h=vlanHue(z.c||1),col=`hsl(${(((z.c||1)*67)%360)} 70% 55%)`,tw=Math.max(60,String(z.t||'').length*7.6+22);
  return`<g class="sm-z" data-z="${z.id}"><rect class="zf" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="16" style="stroke:${col};fill:${col}" /><rect class="zhit" data-zm x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="16"/>
   <g data-zm class="zl"><rect x="${z.x+10}" y="${z.y-13}" width="${tw}" height="26" rx="13" style="stroke:${col}"/><text x="${z.x+10+tw/2}" y="${z.y+5}" text-anchor="middle">${esc(z.t||'')}</text></g>
   <circle class="zr" data-zr cx="${z.x+z.w}" cy="${z.y+z.h}" r="11" style="stroke:${col}"/><path class="zri" d="M${z.x+z.w-4} ${z.y+z.h+4}l8 -8" style="stroke:${col}"/></g>`}).join('')}
function addZone(){net.zones=net.zones||[];const c=center(),n=net.zones.length+1;const z={id:'z'+Date.now().toString(36),x:Math.round(c.x-160),y:Math.round(c.y-110),w:320,h:220,t:'Zone '+n,c:ZC[(n-1)%ZC.length]};
  net.zones.push(z);commit();zoneEdit(z.id);toast('Zone ajoutée : déplace-la par son nom ou son bord, agrandis-la par le rond en bas à droite.')}
function zoneEdit(id){const z=zoneOf(id);if(!z)return;const box=$('#smPick');
  box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"></div><div class="sm-wh"><strong>▭ Zone</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
   <label class="sm-notebox">Nom de la zone (ex. : VLAN 10 Compta, LAN Siège 192.168.1.0/24, Internet)<input class="sm-zt" value="${esc(z.t||'')}" maxlength="40" spellcheck="false"></label>
   <p class="sm-mut" style="margin:8px 0 4px">Couleur</p><div class="sm-zcs">${ZC.map(c=>`<button type="button" data-zc="${c}" class="${z.c===c?'on':''}" style="--zc:hsl(${(c*67)%360} 70% 55%)" aria-label="Couleur ${c}">${z.c===c?'✓':''}</button>`).join('')}</div>
   <div class="sm-row" style="margin-top:12px"><button class="sm-btn sm-go" data-close>OK</button><button class="sm-btn sm-danger" data-zdel>🗑 Supprimer la zone</button></div></div>`;
  openOv(box);const inp=$('.sm-zt',box);inp.oninput=()=>{z.t=inp.value.slice(0,40);drawZones()};
  box.onclick=e=>{const t=e.target,c=t.closest('[data-zc]');if(c){z.c=+c.dataset.zc;drawZones();zoneEdit(id);return}
   if(t.closest('[data-zdel]')){net.zones=net.zones.filter(x=>x!==z);closeOv(box);commit();toast('Zone supprimée');return}
   if(t===box||t.closest('[data-close]')){closeOv(box);commit()}}}
function drawDevs(){const D=$('#smD',svg);if(D)D.innerHTML=Object.values(net.devs).map(devSVG).join('')}
function drawVP(){vp.setAttribute('transform',`translate(${V.tx} ${V.ty}) scale(${V.k})`)}
function drawAll(){if(!svg)return;drawZones();drawLinks();drawDevs();drawVP();drawBar();
 $('#smUndo').disabled=hpos<=0;$('#smRedo').disabled=hpos>=hist.length-1;
 const P=ST.p[ST.cur];$('#smPname').textContent=P?P.n:'Projet';
 $('#smEmpty').hidden=Object.keys(net.devs).length>0}
function drawBar(){const n=Object.keys(net.devs).length;$('#smStat').innerHTML=`<span>${n} appareil${n>1?'s':''}</span><span>${net.links.length} câble${net.links.length>1?'s':''}</span><span>⏱ ${(net.t/1000).toFixed(1).replace('.',',')} s simulées</span>`}
function fit(){const st=$('.sm-stage',root),r=st.getBoundingClientRect(),L=Object.values(net.devs);
 if(!L.length){V.k=1;V.tx=r.width/2-300;V.ty=40;drawAll();return}
 const xs=L.map(d=>d.x),ys=L.map(d=>d.y),x0=Math.min(...xs)-70,x1=Math.max(...xs)+70,y0=Math.min(...ys)-60,y1=Math.max(...ys)+95;
 V.k=Math.max(.3,Math.min(1.5,Math.min(r.width/(x1-x0),r.height/(y1-y0))));V.tx=(r.width-(x1-x0)*V.k)/2-x0*V.k;V.ty=(r.height-(y1-y0)*V.k)/2-y0*V.k;drawAll()}
function zoomAt(f,cx,cy){const k=Math.max(.3,Math.min(2.5,V.k*f));const wx=(cx-V.tx)/V.k,wy=(cy-V.ty)/V.k;V.k=k;V.tx=cx-wx*k;V.ty=cy-wy*k;drawLinks();drawVP()}
function center(){const r=$('.sm-stage',root).getBoundingClientRect();return{x:(r.width/2-V.tx)/V.k,y:(r.height/2-V.ty)/V.k}}

/* ---------- ajout, suppression, renommage ---------- */
function nextName(type){const pre=TYPES[type].pre,used=new Set(Object.values(net.devs).map(d=>d.name));let i=1;while(used.has(pre+i))i++;return pre+i}
function freeSpot(c){const L=Object.values(net.devs);for(let r=0;r<2000;r+=45)for(let k=0,n=Math.max(1,Math.round(r/14));k<n;k++){const a=k/n*2*Math.PI,x=c.x+r*Math.cos(a),y=c.y+r*Math.sin(a);if(L.every(d=>Math.abs(d.x-x)>95||Math.abs(d.y-y)>110))return{x:Math.round(x),y:Math.round(y)}}return c}
function addDev(type){const p=freeSpot(center());const d=net.add(type,{name:nextName(type),x:p.x,y:p.y});commit();toast(`${d.name} ajouté : fais-le glisser, puis relie-le avec « Câble ».`);return d}
function delDev(id){const d=net.devs[id];if(!d)return;net.remove(id);delete TERM[id];if(W.id===id)closeWin();commit();toast(`${d.name} supprimé (↶ pour annuler)`)}
function delLink(lid){if(net.cons.some(c=>c.id===lid))net.conUnlink(lid);else net.unlink(lid);commit();drawLinks();toast('Câble retiré (↶ pour annuler)')}
function rename(d,v){if(isIos(d))d.cfg.run.host=v;d.name=v}

/* ---------- modes ---------- */
const CK=[['auto','⚡','Automatique','Le simulateur met le bon câble tout seul (droit, croisé ou série).'],
 ['straight','D','Droit','Entre équipements DIFFÉRENTS : PC–switch, routeur–switch, serveur–switch.'],
 ['cross','X','Croisé','Entre équipements SEMBLABLES : switch–switch, PC–PC, routeur–routeur ; et routeur–PC.'],
 ['serialDCE','S','Série DCE','Entre deux routeurs (ports Se, liaison WAN). Le 1er routeur touché est le côté DCE : il donne l’horloge (clock rate).'],
 ['serialDTE','S','Série DTE','Même câble série, mais le 1er routeur touché est le côté DTE : il suit l’horloge de l’autre.'],
 ['console','C','Console (bleu)','Du port RS232 d’un PC au port Console d’un switch ou d’un routeur : on le configure ensuite avec le « Terminal » du PC.']];
const ckName=k=>(CK.find(x=>x[0]===k)||CK[0])[2].toLowerCase();
function cablePick(){const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"></div><div class="sm-wh"><strong>🔌 Quel câble ?</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
 <div class="sm-cks">${CK.map(([k,i,n,t])=>`<button class="sm-ck k-${k}${cabKind===k?' on':''}" data-ck="${k}"><span class="ci">${i}</span><span><b>${n}</b><small>${t}</small></span></button>`).join('')}</div>
 <p class="sm-mut">Mémo du cours (Le câblage réseau, p. 11) : <b>droit</b> entre équipements différents, <b>croisé</b> entre équipements semblables et entre routeur et PC. Un mauvais câble laisse le lien éteint (voyants rouges). <i>Hors cours : beaucoup d’appareils récents s’adaptent seuls (Auto-MDIX).</i></p></div>`;
 openOv(box);box.onclick=e=>{const b=e.target.closest('[data-ck]');if(b){cabKind=b.dataset.ck;closeOv(box);setMode('cable')}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}
function setMode(m){mode=m;cab=null;$$('[data-mode]',root).forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
 const tip=$('#smTip');tip.hidden=m==='select';
 tip.querySelector('span').textContent=m==='cable'?`Câble ${ckName(cabKind)} : touche le 1er appareil.`:m==='delete'?'Supprimer : touche un appareil ou un câble.':'';drawDevs()}
function cableTap(id){const d=net.devs[id];
 if(cabKind==='console'){const T=TYPES[d.type];if(!T.rs232&&!T.ios){toast('Le câble console relie un PC ou un portable (port RS232) au port Console d’un switch ou d’un routeur.');return}
  if(!cab){if(net.conOf(id)){toast(`${d.name} a déjà un câble console.`);return}cab={a:id};$('#smTip span').textContent=`Câble console depuis ${d.name} : touche ${T.ios?'le PC':'le switch ou le routeur'}.`;drawDevs();return}
  if(id===cab.a){toast('Choisis un autre appareil.');return}const A=net.devs[cab.a],r=net.conLink(cab.a,id);cab=null;
  if(r){commit();toast(`Câble console : ${net.devs[r.pc].name} RS232 ↔ ${net.devs[r.dev].name} Console. Ouvre le PC → onglet « Terminal ».`)}
  else toast(TYPES[A.type].ios===TYPES[d.type].ios?'Un câble console relie un PC à un switch ou un routeur (pas deux appareils du même genre).':'Un des deux appareils a déjà un câble console.');
  $('#smTip span').textContent='Câble console : touche le 1er appareil (ou ✕ pour arrêter).';drawDevs();return}
 if(!cab){pickPort(id,p=>{cab={a:id,pa:p,se:p.startsWith('Se')};$('#smTip span').textContent=`Câble depuis ${d.name} ${p} : touche le 2e appareil.`;drawDevs()});return}
 if(id===cab.a){toast('Choisis un autre appareil.');return}
 pickPort(id,p=>{const k=cabKind.startsWith('serial')?'serial':cabKind,r=cabKind==='serialDTE'?net.link(id,p,cab.a,cab.pa,{kind:k}):net.link(cab.a,cab.pa,id,p,{kind:k});if(!r&&cab.se!==p.startsWith('Se')){toast('Un port série (Se) se relie seulement à un autre port série.');return}const A=net.devs[cab.a];cab=null;
  if(r&&!net.cableOk(r)){const g=S.cableFor(A,d,r.a.p);commit();toast(`✗ Mauvais câble : entre ${TYPES[A.type].nom} et ${TYPES[d.type].nom}, il faut un câble ${S.CABLES[g]}. Le lien reste éteint (touche le câble pour corriger).`)}
  else if(r){commit();toast(`Câble ${S.CABLES[r.kind]} : ${A.name} ${cab===null?'':''}${r.a.d===A.id?r.a.p:r.b.p} ↔ ${d.name} ${p}`)}else toast('Impossible : un des deux ports est déjà utilisé.');
  $('#smTip span').textContent='Câble : touche le 1er appareil (ou ✕ pour arrêter).';drawDevs()})}
function pickPort(id,cb){const d=net.devs[id],ports=Object.values(d.ports),req=cabKind.startsWith('serial')?true:cabKind==='straight'||cabKind==='cross'?false:cab&&cab.a!==id?cab.se:null,ok=p=>!p.link&&(req==null||req===p.name.startsWith('Se')),free=ports.filter(ok);
 if(req===true&&!ports.some(p=>p.name.startsWith('Se'))){toast(`${d.name} n’a pas de port série : le câble série relie deux routeurs.`);return}
 if(req===false&&!ports.some(p=>!p.name.startsWith('Se'))){toast('Pas de port Ethernet ici.');return}
 if(cab&&cab.a!==id&&!free.length){toast(cab.se?`${d.name} n’a pas de port série libre : une liaison série relie deux routeurs.`:`${d.name} n’a plus de port libre de ce type.`);return}
 if(!free.length){toast(`${d.name} n'a plus de port libre.`);return}
 if(ports.length===1){cb(free[0].name);return}
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"></div><div class="sm-wh">${chip(d.type)}<strong>${esc(d.name)} : quel port ?</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="sm-mut">Fa = FastEthernet (100 Mbit/s), pour les postes. Gi = GigabitEthernet (1 Gbit/s), pour relier switchs et routeurs. Se = port série : relie deux routeurs (liaison WAN) ; le 1er routeur câblé est le côté <b>DCE</b> (celui qui donne l’horloge).</p>
  <div class="sm-ports">${ports.map(p=>{const o=p.link&&net.peer(id,p.name),od=o&&net.devs[o.d];return`<button ${ok(p)?'':'disabled'} data-p="${p.name}">${p.name}${od?`<small>→ ${esc(od.name)}</small>`:''}</button>`}).join('')}</div></div>`;
 openOv(box);box.onclick=e=>{const b=e.target.closest('[data-p]');if(b){closeOv(box);cb(b.dataset.p)}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}
const chip=t=>`<span class="sm-chip t-${t}">${svgIcon(t,26)}</span>`;
function openOv(o){o.hidden=false;o.classList.remove('in');void o.offsetWidth;o.classList.add('in')}
function closeOv(o){o.hidden=true}

/* ---------- gestes : souris et doigts ---------- */
function wire(){const st=$('.sm-stage',root),P=new Map();let g=null;
 const loc=e=>{const r=st.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
 st.addEventListener('pointerdown',e=>{if(e.button>0||e.target.closest('.sm-zoom,.sm-tip,.sm-labp,.sm-stepp'))return;const p=loc(e);P.set(e.pointerId,p);try{st.setPointerCapture(e.pointerId)}catch(_){}
  if(P.size===2){const[a,b]=[...P.values()];g={pinch:1,d:Math.hypot(a.x-b.x,a.y-b.y)||1,k:V.k,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,tx:V.tx,ty:V.ty};return}
  const t=e.target,pl=t.closest&&t.closest('[data-pl]'),gd=!pl&&t.closest&&t.closest('[data-id]'),gl=!gd&&t.closest&&t.closest('[data-l]');
  const zr=!gd&&t.closest&&t.closest('[data-zr]'),zm=!gd&&!zr&&t.closest&&t.closest('[data-zm]');
  g={x:p.x,y:p.y,id:gd&&gd.dataset.id,lid:gl&&!zm&&!zr&&gl.dataset.l,mv:0,tx:V.tx,ty:V.ty};
  if(zr||zm){const z=zoneOf((zr||zm).closest('[data-z]').dataset.z);if(z)g.z={z,k:zr?'r':'m',ox:z.x,oy:z.y,ow:z.w,oh:z.h}}if(pl&&mode!=='delete'){const PP=ST.p[ST.cur];if(PP){const o=(PP.pl||{})[pl.dataset.pl]||[0,0];g.pl={k:pl.dataset.pl,el:pl,o,x0:+pl.getAttribute('x'),y0:+pl.getAttribute('y')}}}if(g.id){const d=net.devs[g.id];g.ox=d.x;g.oy=d.y}st.classList.add('grab')});
 st.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!g)return;const p=loc(e);P.set(e.pointerId,p);
  if(g.pinch){if(P.size<2)return;const[a,b]=[...P.values()],nd=Math.hypot(a.x-b.x,a.y-b.y),k=Math.max(.3,Math.min(2.5,g.k*nd/g.d));
   const wx=(g.cx-g.tx)/g.k,wy=(g.cy-g.ty)/g.k,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;V.k=k;V.tx=mx-wx*k;V.ty=my-wy*k;drawVP();return}
  const dx=p.x-g.x,dy=p.y-g.y;if(!g.mv&&Math.hypot(dx,dy)>(g.pl?3:7))g.mv=1;if(!g.mv)return;
  if(g.pl){g.pl.n=[g.pl.o[0]+dx/V.k,g.pl.o[1]+dy/V.k];g.pl.el.setAttribute('x',g.pl.x0+dx/V.k);g.pl.el.setAttribute('y',g.pl.y0+dy/V.k);return}
  if(g.z){const Z=g.z,z=Z.z;if(Z.k==='r'){z.w=Math.max(90,Math.round(Z.ow+dx/V.k));z.h=Math.max(60,Math.round(Z.oh+dy/V.k))}else{z.x=Math.round(Z.ox+dx/V.k);z.y=Math.round(Z.oy+dy/V.k)}drawZones();return}
  if(g.id&&mode!=='delete'){const d=net.devs[g.id];if(!d)return;d.x=g.ox+dx/V.k;d.y=g.oy+dy/V.k;const n=$(`[data-id="${g.id}"]`,svg);n&&n.setAttribute('transform',`translate(${d.x},${d.y})`);drawLinks()}
  else{V.tx=g.tx+dx;V.ty=g.ty+dy;drawVP()}});
 const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);st.classList.remove('grab');if(!g)return;
  if(g.pinch){if(!P.size){g=null;drawLinks()}return}
  const G=g;g=null;if(G.z){if(G.mv)commit();else if(mode==='delete'){net.zones=net.zones.filter(x=>x!==G.z.z);commit();toast('Zone supprimée')}else zoneEdit(G.z.z.id);return}
  if(G.mv){if(G.pl&&G.pl.n){const PP=ST.p[ST.cur];PP.pl=PP.pl||{};PP.pl[G.pl.k]=G.pl.n.map(Math.round);saveST()}else if(G.id)commit();return}
  if(G.id){if(mode==='cable')cableTap(G.id);else if(mode==='delete')delDev(G.id);else openDev(G.id)}
  else if(G.lid){if(mode==='delete')delLink(G.lid);else linkInfo(G.lid)}};
 st.addEventListener('pointerup',up);st.addEventListener('dblclick',e=>{const pl=e.target.closest&&e.target.closest('[data-pl]'),PP=ST.p[ST.cur];if(pl&&PP&&PP.pl&&PP.pl[pl.dataset.pl]){delete PP.pl[pl.dataset.pl];saveST();drawLinks();toast('Étiquette remise à sa place.')}});st.addEventListener('pointercancel',e=>{P.delete(e.pointerId);if(!P.size)g=null});
 st.addEventListener('wheel',e=>{if(e.target.closest('.sm-labp,.sm-stepp'))return;e.preventDefault();const p=loc(e);zoomAt(e.deltaY<0?1.12:1/1.12,p.x,p.y)},{passive:false})}

function conInfo(c){const A=net.devs[c.pc],B=net.devs[c.dev],box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"></div><div class="sm-wh"><strong>🔌 Câble console</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
 <p>${esc(A.name)} <b>RS232</b><br>↕<br>${esc(B.name)} <b>Console</b></p><p>Le câble console (bleu, aussi appelé « rollover ») sert à configurer un switch ou un routeur neuf, qui n’a pas encore d’adresse IP. Il ne transporte pas le trafic du réseau.</p>
 <p class="sm-mut">Pour l’utiliser : ouvre ${esc(A.name)} → onglet <b>Terminal</b>. Tu es alors sur la console de ${esc(B.name)}.</p><div class="sm-row"><button class="sm-btn sm-go" data-open>Ouvrir le Terminal de ${esc(A.name)}</button><button class="sm-btn sm-danger" data-del>🗑 Retirer ce câble</button></div></div>`;
 openOv(box);box.onclick=e=>{if(e.target.closest('[data-del]')){closeOv(box);delLink(c.id)}else if(e.target.closest('[data-open]')){closeOv(box);openDev(c.pc,'con')}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}
function linkInfo(lid){const cn=net.cons.find(x=>x.id===lid);if(cn){conInfo(cn);return}const l=net.links.find(x=>x.id===lid);if(!l)return;const good=S.cableFor(net.devs[l.a.d],net.devs[l.b.d],l.a.p),bad=l.kind!==good;const A=net.devs[l.a.d],B=net.devs[l.b.d],up=net.cableUp(l),l1=net.linkUp(l),se=l.a.p.startsWith('Se');
 const side=(d,p)=>{const e=endInfo(d,p);return`${esc(d.name)} <b>${S.portLong(p)}</b>${se?` <span class="sm-tag">${l.a.d===d.id?'DCE':'DTE'}</span>`:e?` <span class="sm-tag">${e.t==='trunk'?'802.1Q':'VLAN '+e.v}</span>`:''}`};
 const tr=[endInfo(A,l.a.p),endInfo(B,l.b.p)].some(e=>e&&e.t==='trunk');
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"></div><div class="sm-wh"><strong>🔌 Câble</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p>${side(A,l.a.p)}<br>↕<br>${side(B,l.b.p)}</p>
  <p>Type : <b>câble ${S.CABLES[l.kind]}</b>${se?'':l.kind==='straight'?' (pour relier des équipements différents)':' (pour relier des équipements semblables, ou un routeur et un PC)'}.</p>
  ${bad?`<p class="sm-dh ko"><span><span class="sm-ko">✗ Mauvais câble.</span> Entre ${TYPES[A.type].nom.toLowerCase()} et ${TYPES[B.type].nom.toLowerCase()}, il faut un câble <b>${S.CABLES[good]}</b> : ${good==='straight'?'les deux appareils sont différents':'les deux appareils sont du même genre (ou routeur et PC)'}. Avec ce câble, les paires d’émission et de réception ne se font pas face : rien ne passe.</span></p><div class="sm-row"><button class="sm-btn sm-go" data-fix>Mettre un câble ${S.CABLES[good]}</button></div>`:''}
  <p>${up?'<span class="sm-ok">✓ Lien actif</span> (voyants verts, trait plein) : les trames peuvent passer.':l1&&se?'<span class="sm-ko">✗ Protocole de ligne « down »</span> : le câble série est branché, mais il manque l’horloge. Sur '+esc(A.name)+' (côté DCE) : <code>interface '+l.a.p.toLowerCase()+'</code> puis <code>clock rate 64000</code>.':bad?'<span class="sm-ko">✗ Lien coupé</span> (voyants rouges, pointillés) à cause du mauvais câble.':'<span class="sm-ko">✗ Lien coupé</span> (voyants rouges, pointillés) : un des deux ports est éteint (shutdown ; les ports d’un routeur sont éteints tant qu’on n’a pas tapé no shutdown).'}</p>
  ${se?'<p class="sm-mut">Liaison série : relie deux routeurs à distance (WAN). Le côté DCE fournit l’horloge (clock rate), le côté DTE la suit.</p>':''}
  ${[[A,l.a.p],[B,l.b.p]].filter(([d,p])=>up&&stpLed(d,p)).map(([d,p])=>stpLed(d,p)==='blk'?`<p class="sm-dh"><span>◯ <b>STP</b> : le port ${p} de ${esc(d.name)} est <b>bloqué</b> (rôle Alternate). C’est voulu : il coupe une boucle entre switchs. Si un autre chemin tombe, il prendra le relais. <span class="sm-hc">hors cours</span></span></p>`:`<p class="sm-dh"><span>◐ <b>STP</b> : le port ${p} de ${esc(d.name)} attend avant de transmettre (écoute 15 s puis apprentissage 15 s). Avec <code>spanning-tree portfast</code> (port vers un PC) ou <code>spanning-tree mode rapid-pvst</code>, c’est immédiat. ×10 accélère le temps.</span></p>`).join('')}
  ${tr?'<p class="sm-mut">Trunk : ce câble transporte plusieurs VLAN ; chaque trame porte l’étiquette de son VLAN (norme 802.1Q), sauf celles du VLAN natif.</p>':''}
  <div class="sm-row"><button class="sm-btn sm-danger" data-del>🗑 Retirer ce câble</button></div></div>`;
 openOv(box);box.onclick=e=>{if(e.target.closest('[data-fix]')){net.setKind(lid,good);commit();drawLinks();closeOv(box);toast(`Câble ${S.CABLES[good]} mis : le lien s’allume.`)}else if(e.target.closest('[data-del]')){closeOv(box);delLink(lid)}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}

/* ---------- fenêtre d'un appareil ---------- */
function openDev(id,tab){const d=net.devs[id],host=TYPES[d.type].role==='host';if(W.id!==id)W.tab=null;W.id=id;W.tab=tab||W.tab||(host?'ip':'cli');drawWin();drawDevs()}
function closeWin(){W.id=null;if(root)root.classList.remove('simwin');const w=$('#smWin');if(w){w.hidden=true;w.innerHTML=''}if(svg)drawDevs()}
function drawWin(){const d=net.devs[W.id],w=$('#smWin');if(!d){closeWin();return}const host=TYPES[d.type].role==='host';const fresh=w.hidden;
 const tabs=host?[['ip','Configuration IP'],['cmd','Invite de commandes'],...(TYPES[d.type].rs232?[['con','Terminal']]:[]),...(d.type==='server'?[['svc','Services']]:[])]:isR(d)?[['cli','Terminal'],['ifs','Interfaces'],['rt','Routage'],...(RTR.names(d).some(n=>RTR.ifc(d,n).sb)?[['hsrp','HSRP']]:[]),['mod','Cartes']]:[['cli','Terminal'],['ports','Ports'],['vlan','VLAN'],['stp','STP'],['mac','Table MAC'],...(d.type==='mls'?[['rt','Routage']]:[]),['mod','Modèle']];
 w.innerHTML=`<div class="sm-sheet sm-big"><div class="sm-grab"></div><div class="sm-wh">${chip(d.type)}<input class="sm-name" value="${esc(d.name)}" aria-label="Nom de l'appareil (touche pour le changer)" title="Touche pour changer le nom" maxlength="24" spellcheck="false" autocapitalize="off"><span class="sm-pen" aria-hidden="true">✎</span>
  <button class="sm-ib" data-help title="Aide" aria-label="Aide">?</button><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <label class="sm-notebox">Note sous l’appareil, pour te repérer (facultatif)<textarea class="sm-note-in" maxlength="80" rows="2" placeholder="ex. : VLAN 10 Compta · passerelle .254" spellcheck="false">${esc(d.note||'')}</textarea></label>
  <div class="sm-tabs" role="tablist">${tabs.map(([k,t])=>`<button data-tab="${k}" role="tab" class="${W.tab===k?'on':''}">${t}</button>`).join('')}</div>
  <div class="sm-body">${body(d)}</div>
  <div class="sm-foot"><span class="sm-mut">${esc(TYPES[d.type].nom)}${d.type==='switch'||d.type==='mls'?' · '+(S.MODELS[d.type][d.cfg.model]||S.MODELS[d.type][S.DEFMODEL[d.type]]).nom+(d.type==='mls'?' (multicouche)':' (niveau 2)'):isR(d)?' · style Cisco 2911':''}</span><button class="sm-btn sm-danger" data-deldev>🗑 Supprimer</button></div></div>`;
 if(fresh)openOv(w);else w.hidden=false;root.classList.add('simwin');fitWin();if(fresh&&document.body.classList.contains('simfull'))setTimeout(fit,60);
 const ni=$('.sm-note-in',w);ni.onchange=()=>{d.note=ni.value.trim().slice(0,80);commit()};
 const nm=$('.sm-name',w);nm.onchange=()=>{const v=nm.value.trim().slice(0,24);if(!v||(isIos(d)&&!/^[A-Za-z][A-Za-z0-9-]*$/.test(v))){toast(isIos(d)?'Nom d’un équipement Cisco : une lettre au début, puis lettres, chiffres ou tirets.':'Nom vide.');nm.value=d.name;return}
  if(Object.values(net.devs).some(x=>x.id!==d.id&&x.name.toLowerCase()===v.toLowerCase())){toast('Ce nom est déjà pris.');nm.value=d.name;return}rename(d,v);commit();if(W.tab==='cli')drawWin()};
 w.onclick=e=>{const t=e.target;if(t.closest('[data-close]')||t===w)closeWin();else if(t.closest('[data-help]'))openHelp();else if(t.closest('[data-deldev]'))delDev(d.id);
  else if(t.closest('.sm-tabs [data-tab]')){W.tab=t.closest('[data-tab]').dataset.tab;drawWin()}
  else if(t.closest('[data-refresh]'))drawWin();else if(t.closest('[data-aide]'))openHelp(t.closest('[data-aide]').dataset.aide)};
 if(W.tab==='ip')wireIp(d);if(W.tab==='svc')wireSvc(d);if(W.tab==='mod')wireMod(d);if(W.tab==='cmd'||W.tab==='cli')wireTerm(d);if(W.tab==='con'){const c=net.conOf(d.id);if(c)wireTerm(net.devs[c.dev],d.id)}}
function body(d){
 if(W.tab==='ip'){const c=d.cfg;return`<div class="sm-form">
  <div class="sm-seg" role="radiogroup" aria-label="Mode d’adressage"><button type="button" data-ipm="static" class="${c.dhcp?'':'on'}" aria-pressed="${!c.dhcp}">Statique</button><button type="button" data-ipm="dhcp" class="${c.dhcp?'on':''}" aria-pressed="${!!c.dhcp}">DHCP</button></div>
  ${c.dhcp?dhcpBox(d):[['ip','Adresse IPv4','192.168.1.10'],['mask','Masque de sous-réseau','255.255.255.0'],['gw','Passerelle par défaut','192.168.1.254'],['dns','Serveur DNS','192.168.1.53']].map(([k,l,ph])=>`<label class="sm-f"><span>${l}</span><input data-k="${k}" value="${esc(c[k])}" placeholder="${ph}" inputmode="decimal" autocomplete="off" spellcheck="false"></label>`).join('')}
  <div id="smVal" class="sm-val">${c.dhcp?'':valMsgs(d).map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}</p>`).join('')}</div>
  <p class="sm-mut">Adresse MAC de la carte : <code>${S.macWin(d.ports.Fa0.mac)}</code>. Les changements s’appliquent dès que tu quittes la case. Masque : tu peux écrire /24.</p></div>`}
 if(W.tab==='con'){const c=net.conOf(d.id);if(!c)return`<div class="sm-dh"><p><b>Terminal</b> = le logiciel du PC qui affiche la console d’un switch ou d’un routeur, à travers un câble console.</p><p>Aucun câble console n’est branché sur ${esc(d.name)}. Choisis 🔌 Câble → <b>Console (bleu)</b>, touche ${esc(d.name)} puis le switch ou le routeur.</p><p class="sm-mut">Réglages utilisés par un vrai terminal : 9600 bauds, 8 bits de données, pas de parité, 1 bit d’arrêt (9600 8N1).</p></div>`;d=net.devs[c.dev]}
 if(W.tab==='cmd'||W.tab==='cli'||W.tab==='con'){const ios=W.tab!=='cmd',T=term(d);
  return`<div class="sm-term${ios?' ios':''}"><div class="sm-th"><span class="sm-dots"><i></i><i></i><i></i></span><span class="sm-tt">${ios?esc(d.name)+' · console':esc(d.name)+' · invite de commandes'}</span>${ios?`<button class="sm-mode" id="smMode" type="button"></button>`:''}</div>
   <div class="sm-out" aria-live="polite"></div>
   <div class="sm-in"><span id="smPr"></span><input id="smCmd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Commande"></div></div>
  ${ios?'<div class="sm-sugg" id="smSugg"></div>':''}
  <div class="sm-keys">${ios?'<button data-k="tab">Tab ⇥</button><button data-k="q">?</button>':''}<button data-k="up" aria-label="Commande précédente">↑</button><button data-k="down" aria-label="Commande suivante">↓</button><button data-k="stop">${ios?'Ctrl+C':'Arrêter'}</button><button data-k="cls">Effacer</button><button data-k="go" class="sm-go">⏎</button></div>
  <div id="smWhy" class="sm-why" hidden></div>
  <p class="sm-mut sm-tnote">${ios?'Abréviations acceptées (conf t, int fa0/1, sh vlan br). <b>?</b> = commandes possibles ici, <b>Tab</b> = compléter le mot. Réponses du switch en anglais, explications en français dessous.':'Commandes : ipconfig [/all | /release | /renew], ping (adresse ou nom), tracert, nslookup, arp -a, arp -d, cls. Réponses en anglais, comme dans Packet Tracer.'}</p>`}
 if(W.tab==='mod')return body2mod(d);if(W.tab==='stp')return body2stp(d);if(W.tab==='hsrp')return body2hsrp(d);
 if(W.tab==='ports'){return`<div class="sm-tabwrap"><table class="sm-tab"><tr><th>Port</th><th>État</th><th>Mode</th><th>Relié à</th></tr>${Object.values(d.ports).map(p=>{const o=p.link&&net.peer(d.id,p.name),od=o&&net.devs[o.d],x=SW.ifc(d,p.name),tr=SW.eff(net,d,p.name)==='trunk';
   const lk=p.link&&net.linkOf(d.id,p.name),st=x.shut?'<span class="sm-st off">✗ éteint</span>':p.st?'<span class="sm-st up">● up</span>':lk&&!net.cableOk(lk)?'<span class="sm-st off">✗ mauvais câble</span>':p.link?'<span class="sm-st">○ down</span>':'<span class="sm-st">○ libre</span>';
   return`<tr><td><code>${p.name}</code>${x.desc?`<small class="sm-mut"> ${esc(x.desc)}</small>`:''}</td><td>${st}</td><td>${tr?'<span class="sm-tag">trunk</span>':`access · VLAN ${x.av}${SW.vlanOk(d,x.av)?'':' <b>(inexistant)</b>'}`}</td><td>${od?esc(od.name)+' '+o.p:'—'}</td></tr>`}).join('')}</table></div>
  <p class="sm-mut">Par défaut, un port est en « dynamic auto » : il devient trunk seulement si le switch d’en face le demande. Règle les ports dans le Terminal.</p>`}
 if(W.tab==='vlan'){const V_=d.cfg.vlans;return`<div class="sm-vlans">${Object.keys(V_).map(Number).sort((a,b)=>a-b).map(v=>{const P=Object.keys(d.ports).filter(p=>SW.eff(net,d,p)!=='trunk'&&SW.ifc(d,p).av===v);
   return`<div class="sm-vl"><span class="sm-vn" style="${warm()&&v!==1?'background:'+vlanHue(v):''}">${v}</span><div><b>${esc(V_[v].n)}</b><small>${P.length?P.join(', '):'aucun port access'}</small></div></div>`}).join('')}</div>
  <p class="sm-mut">Créer un VLAN : dans le Terminal, <code>vlan 10</code> puis <code>name COMPTA</code> (mode configuration). Les VLAN sont gardés même sans sauvegarde (fichier vlan.dat), comme sur un vrai switch.</p>`}
 if(W.tab==='svc')return body2svc(d);
 if(W.tab==='ifs'){return`<div class="sm-tabwrap"><table class="sm-tab"><tr><th>Interface</th><th>Adresse</th><th>État</th><th>Relié à</th></tr>${RTR.names(d).map(n=>{const x=RTR.ifc(d,n),ph=n.split('.')[0],sub=n.includes('.'),o=!sub&&net.peer(d.id,ph),od=o&&net.devs[o.d],up=RTR.up(net,d,n);
   const lk=!sub&&!n.startsWith('Lo')&&net.linkOf(d.id,ph),st=lk&&!net.cableOk(lk)?'<span class="sm-st off">✗ mauvais câble</span>':x.shut?'<span class="sm-st off">✗ éteinte</span>':up?'<span class="sm-st up">● up</span>':net.portUp(d.id,ph)?'<span class="sm-st">◐ protocole down</span>':'<span class="sm-st">○ down</span>';
   return`<tr><td><code>${sub?'&nbsp;&nbsp;↳ ':''}${n}</code>${sub?`<small class="sm-mut"> VLAN ${x.enc?x.enc.v+(x.enc.nat?' natif':''):'?'}</small>`:''}${ph.startsWith('Se')&&!sub&&d.ports[ph].link?`<small class="sm-mut"> ${RTR.isDCE(net,d,ph)?'DCE':'DTE'}${x.clock?' · '+x.clock:''}</small>`:''}</td><td><code>${x.ip?x.ip+'/'+ip.maskP(x.mask):'—'}</code></td><td>${st}</td><td>${od?esc(od.name)+' '+o.p:sub?'':'—'}</td></tr>`}).join('')}</table></div>
  <p class="sm-mut">Les interfaces d’un routeur sont <b>éteintes au départ</b> : il faut <code>no shutdown</code>. Une sous-interface (g0/0.10) sert un VLAN sur un seul câble (router-on-a-stick). Règle tout dans le Terminal.</p>`}
 if(W.tab==='rt'){if(!(d.role.routing&&d.role.routing(d)))return`<p>Le routage est désactivé : ce switch multicouche ne fait pas passer les paquets d’un VLAN à l’autre. Dans le Terminal, en configuration : <code>ip routing</code>.</p>`;
  const T=S.RT.table(net,d).sort((a,b)=>a.n-b.n||a.p-b.p),NOM={C:'connecté',L:'local',S:'statique',R:'RIP',O:'OSPF'};
  return`<p>La <b>table de routage</b> : chaque réseau que ${esc(d.name)} sait joindre, et par où. Pour un paquet, il prend la ligne la plus précise (le plus long masque).</p>
  <div class="sm-tabwrap"><table class="sm-tab"><tr><th>Type</th><th>Réseau</th><th>Par</th><th>Sortie</th></tr>${T.map(r=>`<tr><td><b>${r.c}${r.p===0?'*':''}${r.sub?' '+r.sub:''}</b> <small class="sm-mut">${NOM[r.c]}</small></td><td><code>${ip.s(r.n)}/${r.p}</code></td><td>${r.c==='C'||r.c==='L'?'directement':r.nh!=null?`<code>${ip.s(r.nh)}</code>${r.c==='R'?` <small class="sm-mut">${r.m} saut${r.m>1?'s':''}</small>`:r.c==='O'?` <small class="sm-mut">coût ${r.m}</small>`:''}`:'—'}</td><td><code>${r.i.n}</code></td></tr>`).join('')}</table></div>
  ${T.length?'':'<p class="sm-mut">Table vide : aucune interface n’est active avec une adresse IP.</p>'}
  <p class="sm-mut">C = réseau branché sur une interface active · L = adresse du routeur lui-même · S = route statique (ip route) · R = apprise par RIP (distance 120, nombre de sauts) · O = apprise par OSPF (distance 110, coût ; IA = autre zone, E2 = route externe) · * = route par défaut. Comme <code>show ip route</code>.</p><div class="sm-row"><button class="sm-btn" data-refresh>↻ Actualiser</button><button class="sm-btn" data-aide="sroute">Aide : table de routage</button></div>`}
 if(W.tab==='mac'){const L=SW.table(d,net.t);return`<p>Le switch apprend l’adresse MAC <b>source</b> de chaque trame qu’il reçoit, avec le port d’arrivée et le VLAN. Oubliée au bout de 300 s sans trafic.</p>
  <div class="sm-tabwrap"><table class="sm-tab"><tr><th>VLAN</th><th>Adresse MAC</th><th>Port</th><th>Appareil</th></tr>${L.map(e=>{const who=Object.values(net.devs).find(x=>Object.values(x.ports).some(p=>p.mac===e.mac)||x.cpu===e.mac);return`<tr><td>${e.vlan}</td><td><code>${e.mac}</code></td><td><code>${e.port}</code></td><td>${who?esc(who.name):''}</td></tr>`}).join('')}</table></div>
  ${L.length?'':'<p class="sm-mut">Table vide : fais un ping entre deux PC, puis reviens ici.</p>'}<div class="sm-row"><button class="sm-btn" data-refresh>↻ Actualiser</button><button class="sm-btn" data-aide="mactable">Aide : table MAC</button></div>`}
 return''}

/* --- configuration IP --- */
const CLS=a=>{const f=a>>>24;return f<128?8:f<192?16:f<224?24:null};
function valMsgs(d){const c=d.cfg,M=[],a=ip.n(c.ip),p=ip.maskP(c.mask),g=ip.n(c.gw);
 if(!c.ip&&!c.mask)return[{k:'warn',m:'Pas encore d’adresse IP : ce poste ne peut pas communiquer.'}];
 if(a!=null&&p!=null){if(p<31&&a===ip.net(a,p))M.push({k:'ko',m:`${c.ip} est l’adresse du <b>réseau</b> lui-même : elle ne peut pas être donnée à un appareil.`});
  if(p<31&&a===ip.bcast(a,p))M.push({k:'ko',m:`${c.ip} est l’adresse de <b>diffusion</b> du réseau (dernière adresse) : elle ne peut pas être donnée à un appareil.`});
  if(c.gw&&g!=null){if(g===a)M.push({k:'warn',m:'La passerelle est l’adresse du PC lui-même : elle doit être l’adresse du routeur.'});else if(!ip.same(a,g,p))M.push({k:'warn',m:`La passerelle ${c.gw} n’est pas dans le même réseau que le PC (${ip.s(ip.net(a,p))}/${p}) : le PC ne pourra pas la joindre.`})}
  const dup=Object.values(net.devs).find(x=>x.id!==d.id&&x.cfg&&ip.n(x.cfg.ip)===a);if(dup)M.push({k:'ko',m:`${c.ip} est déjà utilisée par ${esc(dup.name)} : deux appareils ne doivent jamais avoir la même adresse.`})}
 return M}
function dhcpBox(d){const h=d.dh,row=(l,v)=>`<div class="sm-kv"><span>${l}</span><code>${v||'—'}</code></div>`;
 if(d.dhc)return`<div class="sm-dh wait"><p>⏳ Le PC demande une adresse : <b>DHCP DISCOVER</b> envoyé à tout le réseau…</p></div>`;
 if(!h)return`<div class="sm-dh"><p>Le PC n’a pas d’adresse.</p><button class="sm-btn sm-go" data-renew>↻ Demander une adresse</button></div>`;
 if(h.apipa)return`<div class="sm-dh ko"><p><span class="sm-ko">✗</span> <b>Aucun serveur DHCP n’a répondu.</b> Windows s’est donné une adresse automatique <code>${ip.s(h.a)}</code> (APIPA, 169.254.x.x) : elle ne permet de parler qu’aux autres postes en 169.254.</p>
  <p class="sm-mut">À vérifier : un serveur DHCP dans ce réseau (routeur : <code>ip dhcp pool</code> ; machine serveur : onglet Services), ou un agent de relais sur la passerelle (<code>ip helper-address</code>) si le serveur est dans un autre réseau. Le câble et le port du switch doivent être actifs.</p><button class="sm-btn sm-go" data-renew>↻ Redemander une adresse</button></div>`;
 const srv=h.srv!=null&&Object.values(net.devs).find(x=>S.L3.ifs(net,x).some(i=>i.a===h.srv));
 return`<div class="sm-dh ok"><p><span class="sm-ok">✓</span> Adresse reçue du serveur DHCP${srv?' '+esc(srv.name):''} (<code>${ip.s(h.srv)}</code>).</p>
  ${row('Adresse IPv4',ip.s(h.a))}${row('Masque',ip.s(ip.pMask(h.p)))}${row('Passerelle',h.gw!=null?ip.s(h.gw):'')}${row('Serveur DNS',h.dns)}${h.dom?row('Domaine',esc(h.dom)):''}
  ${h.gw==null?'<p class="sm-mut">⚠ Le serveur n’a pas donné de passerelle (<code>default-router</code> manquant) : le PC ne pourra pas sortir de son réseau.</p>':''}
  <div class="sm-row"><button class="sm-btn" data-renew>↻ Renouveler</button><button class="sm-btn" data-release>Rendre l’adresse</button></div></div>`}
function watchDhcp(d){let n=0;const iv=setInterval(()=>{if(W.id!==d.id||W.tab!=='ip'||++n>80){clearInterval(iv);return}if(!d.dhc){clearInterval(iv);drawWin();drawDevs()}},250)}
function wireIp(d){const w=$('#smWin');
 $$('[data-ipm]',w).forEach(b=>b.onclick=()=>{const on=b.dataset.ipm==='dhcp';if(on===!!d.cfg.dhcp)return;d.cfg.dhcp=on;d.dh=null;d.dhcpTried=false;d.arp={};commit();drawWin();if(on)watchDhcp(d)});
 const rn=$('[data-renew]',w);if(rn)rn.onclick=()=>{d.dh=null;d.arp={};S.DHCPC.start(net,d);startLoop();drawWin();watchDhcp(d)};
 const rl=$('[data-release]',w);if(rl)rl.onclick=()=>{S.DHCPC.release(net,d);startLoop();drawWin()};$$('.sm-form [data-k]',w).forEach(inp=>{inp.onchange=()=>{const k=inp.dataset.k;let v=inp.value.trim();const c=d.cfg;
  if(k==='mask'){const m=/^\/?(\d{1,2})$/.exec(v);if(m&&+m[1]<=32)v=ip.s(ip.pMask(+m[1]))}
  if(v&&k!=='mask'&&ip.n(v)==null){showVal(d,{k:'ko',m:`« ${esc(v)} » n’est pas une adresse IPv4 valide : il faut 4 nombres de 0 à 255 séparés par des points (ex. 192.168.1.10).`});inp.value=c[k];return}
  if(v&&k==='mask'&&ip.maskP(v)==null){showVal(d,{k:'ko',m:`« ${esc(v)} » n’est pas un masque valide : les bits à 1 doivent être tous à gauche (255.255.255.0, 255.255.255.192… ou /24, /26).`});inp.value=c[k];return}
  c[k]=v;inp.value=v;
  if(k==='ip'&&v&&!c.mask){const p=CLS(ip.n(v));if(p){c.mask=ip.s(ip.pMask(p));$('[data-k="mask"]',w).value=c.mask}}
  d.arp={};commit();showVal(d)}})}
const ROLEFR={Root:['Racine','le chemin le moins cher vers le pont racine'],Desg:['Désigné','transmet vers ce câble'],Altn:['Alternatif','bloqué : coupe la boucle, secours'],Back:['Secours','bloqué']};
const STFR={FWD:'● transmet',BLK:'◯ bloqué',LIS:'◐ écoute',LRN:'◑ apprend'};
function body2stp(d){const R=d.stp||{},T=S.STP.cfg(d),vs=Object.keys(R).sort((a,b)=>a-b);
 const intro=`<p class="sm-mut"><b>Spanning Tree (STP)</b> <span class="sm-hc">hors cours</span> : quand plusieurs switchs sont reliés en boucle, une trame de diffusion tournerait sans fin (tempête). STP élit un <b>pont racine</b> (le switch de plus petite priorité, puis de plus petite adresse MAC), puis bloque les ports en trop. Mode : <b>${T.mode==='rapid-pvst'?'Rapid PVST+':'PVST+'}</b> (un arbre par VLAN).</p>`;
 if(!vs.length)return intro+'<p>Aucun port relié pour l’instant.</p>';
 return intro+vs.map(v=>{const x=R[v],rd=net.devs[x.rootDev],me=x.rootDev===d.id,pr=S.STP.prio(d,+v);
  return`<div class="sm-card sm-stpc"><p><b>VLAN ${v}</b> · pont racine : <b>${esc(rd?rd.name:'?')}</b> (priorité ${x.root.p})${me?' <span class="sm-ok">✓ c’est ce switch</span>':` · coût jusqu’à lui : <b>${x.cost}</b> par <b>${x.rp}</b>`}<br><span class="sm-mut">Priorité de ce switch : ${pr} + ${v} (n° de VLAN) = ${pr+ +v}. Pour en faire la racine : <code>spanning-tree vlan ${v} root primary</code>.</span></p>
   <div class="sm-tabwrap"><table class="sm-tab"><tr><th>Port</th><th>Rôle</th><th>État</th><th>Coût</th><th>Relié à</th></tr>${Object.entries(x.ports).map(([p,P])=>{const o=net.peer(d.id,p),od=o&&net.devs[o.d],st=S.STP.st(d,p,+v);
    return`<tr><td><b>${p}</b>${P.edge?' <small>portfast</small>':''}</td><td>${ROLEFR[P.role][0]}<br><small class="sm-mut">${ROLEFR[P.role][1]}</small></td><td class="${st==='FWD'?'sm-ok':st==='BLK'?'sm-ko':''}">${STFR[st]}</td><td>${P.cost}</td><td>${od?esc(od.name)+' '+o.p:''}</td></tr>`}).join('')}</table></div></div>`}).join('')+
 `<p class="sm-mut">Coût d’un port : 19 en FastEthernet (100 Mbit/s), 4 en GigabitEthernet (1 Gbit/s). Un port neuf attend 30 s (écoute 15 s, apprentissage 15 s) avant de transmettre, sauf <code>spanning-tree portfast</code> (port vers un PC) ou <code>rapid-pvst</code>. Dans le Terminal : <code>show spanning-tree</code>.</p>`}

/* ---------- cartes d'un routeur, modèle d'un switch ---------- */
const MODP=new Map();
function body2mod(d){const unsaved=S.cfgChanged&&S.cfgChanged(d);
 if(isR(d)){const M=MODP.get(d.id)||Object.assign({},S.modsOf(d.cfg)),cur=S.modsOf(d.cfg),diff=[0,1,2,3].some(s=>(M[s]||'')!==(cur[s]||''));
  return`<p class="sm-mut">Routeur de type Cisco 2911 : 3 ports GigabitEthernet intégrés (Gi0/0, Gi0/1, Gi0/2) et 4 emplacements pour des cartes d’interface (HWIC). Les ports d’une carte s’appellent <b>0/emplacement/port</b> : une carte 2 ports série dans l’emplacement 1 donne Se0/1/0 et Se0/1/1.</p>
  <div class="md-slots">${[0,1,2,3].map(s=>{const m=M[s]||'';return`<div class="md-slot${m?' on':''}"><b>Emplacement ${s}</b><select data-slot="${s}" aria-label="Carte de l’emplacement ${s}"><option value="">— vide —</option>${Object.keys(S.MODS).map(k=>`<option value="${k}"${k===m?' selected':''}>${k} · ${S.MODS[k].nom}</option>`).join('')}</select><small>${m?S.MODS[m].ports(s).join(', '):'aucun port'}</small></div>`}).join('')}</div>
  <div class="md-warn">⏻ Sur un vrai 2911, on ne branche pas une carte routeur allumé : on l’éteint, on change la carte, on le rallume. Le simulateur fait pareil : le routeur redémarre${unsaved?' et <b>ta configuration non sauvegardée sera perdue</b> (fais d’abord <code>copy running-config startup-config</code>)':' (ta configuration sauvegardée sera rechargée)'}. Débranche d’abord les câbles des ports que tu retires.</div>
  <div class="sm-row"><button class="sm-btn sm-go" data-mapply${diff?'':' disabled'}>⏻ Éteindre, changer les cartes, rallumer</button>${diff?'<button class="sm-btn" data-mcancel>Annuler</button>':''}</div>
  <p class="sm-mut">Vérifier dans le terminal : <code>show inventory</code> (cartes branchées), <code>show ip interface brief</code> (nouveaux ports).</p>`}
 const T=S.MODELS[d.type],cm=d.cfg.model||S.DEFMODEL[d.type],sel=MODP.get(d.id)||cm;
 return`<p class="sm-mut">Un switch Catalyst ${d.type==='mls'?'3560':'2960'} a des <b>ports fixes</b> : on ne peut pas lui ajouter de ports. Pour en avoir plus, on installe le modèle avec plus de ports. Ici, le simulateur garde ta configuration (comme si tu la recopiais sur le nouveau switch).</p>
  <div class="md-slots">${Object.entries(T).map(([k,m])=>{const fa=m.ports.filter(p=>p.startsWith('Fa')).length,gi=m.ports.length-fa;return`<label class="md-slot${k===sel?' on':''}"><input type="radio" name="mdl" value="${k}"${k===sel?' checked':''}><b>${m.nom}</b><small>${m.pid} · ${fa} ports FastEthernet (Fa0/1 à Fa0/${fa}) + ${gi} ports GigabitEthernet (Gi0/1 à Gi0/${gi})${k===cm?' · installé':''}</small></label>`}).join('')}</div>
  <div class="sm-row"><button class="sm-btn sm-go" data-mapply${sel!==cm?'':' disabled'}>Installer ce modèle</button></div>`}
function wireMod(d){const w=$('#smWin');
 w.querySelectorAll('[data-slot]').forEach(x=>x.onchange=()=>{const M=MODP.get(d.id)||Object.assign({},S.modsOf(d.cfg));if(x.value)M[x.dataset.slot]=x.value;else delete M[x.dataset.slot];MODP.set(d.id,M);drawWin()});
 w.querySelectorAll('input[name="mdl"]').forEach(x=>x.onchange=()=>{MODP.set(d.id,x.value);drawWin()});
 const c=$('[data-mcancel]',w);if(c)c.onclick=()=>{MODP.delete(d.id);drawWin()};
 const a=$('[data-mapply]',w);if(a)a.onclick=()=>{const v=MODP.get(d.id);if(v==null)return;const r=net.setHw(d.id,isR(d)?{mods:v}:{model:v});
  if(r.err==='cable'){toast('Débranche d’abord le câble de '+r.ports.join(', ')+'.');return}
  MODP.delete(d.id);if(TERM[d.id])delete TERM[d.id];commit();startLoop();drawWin();toast(isR(d)?'Cartes changées : le routeur redémarre.':'Nouveau modèle installé.')}}
function body2hsrp(d){const H=d.hsrp||{},L=Object.values(H);
 const intro=`<p class="sm-mut"><b>HSRP</b> <span class="sm-hc">hors cours</span> : deux routeurs (ou plus) se partagent une <b>adresse IP virtuelle</b>, donnée comme passerelle aux PC. Un seul routeur est <b>actif</b> (il répond pour l’adresse virtuelle, avec la MAC 0000.0c07.acXX) ; le <b>Standby</b> prend le relais s’il n’entend plus l’actif pendant 10 s. La priorité la plus haute gagne (100 par défaut) ; <code>preempt</code> permet de reprendre la main.</p>`;
 if(!L.length)return intro+'<p>Aucun groupe actif pour l’instant (interface éteinte ou sans adresse ?).</p>';
 const SF={Active:'● Active (c’est la passerelle)',Standby:'◑ Standby (secours)',Speak:'◐ Speak (élection en cours)',Listen:'○ Listen (écoute)',Init:'✗ Init (interface coupée)'};
 return intro+`<div class="sm-tabwrap"><table class="sm-tab"><tr><th>Interface</th><th>Groupe</th><th>Adresse virtuelle</th><th>Priorité</th><th>État</th></tr>${L.map(x=>{const c=S.HSRP.c(d,x)||{},v=S.HSRP.vip(d,x);
  return`<tr><td><b>${x.n}</b></td><td>${x.g}</td><td>${v!=null?ip.s(v):'?'}</td><td>${S.HSRP.pri(d,x)}${c.pre?' · preempt':''}</td><td class="${x.st==='Active'?'sm-ok':x.st==='Init'?'sm-ko':''}">${SF[x.st]||x.st}</td></tr>`}).join('')}</table></div>
  <p class="sm-mut">Dans le Terminal : <code>show standby brief</code>. L’élection prend une vingtaine de secondes (écoute, puis Speak, puis Standby → Active) : ×10 accélère le temps.</p>`}
function body2svc(d){const v=d.cfg.svc,D=v.dhcp,N_=v.dns,sw=(k,on)=>`<label class="sm-sw"><input type="checkbox" data-svc="${k}" ${on?'checked':''}><span>${on?'Activé':'Désactivé'}</span></label>`;
 const L=Object.entries(d.leases||{});
 return`<section class="sm-svc"><h4>🔢 Service DHCP ${sw('dhcp',D.on)}</h4><p class="sm-mut">Donne automatiquement une adresse aux PC réglés en DHCP : ceux de son réseau, ou ceux d’autres réseaux grâce à un agent de relais (<code>ip helper-address</code> sur leur passerelle).</p>
  <div class="sm-tabwrap"><table class="sm-tab"><tr><th>Pool</th><th>1re adresse</th><th>Masque</th><th>Passerelle</th><th>DNS</th><th>Nombre</th><th></th></tr>${D.pools.map((p,i)=>`<tr><td><b>${esc(p.name)}</b></td><td><code>${esc(p.start)}</code></td><td><code>${esc(p.mask)}</code></td><td><code>${esc(p.gw||'—')}</code></td><td><code>${esc(p.dns||'—')}</code></td><td>${p.max}</td><td><button class="sm-lnk" data-pdel="${i}" aria-label="Supprimer le pool">🗑</button></td></tr>`).join('')||'<tr><td colspan="7" class="sm-mut">Aucun pool : ajoute-en un ci-dessous.</td></tr>'}</table></div>
  <div class="sm-grid">${[['pn','Nom du pool','LAN1'],['ps','Première adresse','192.168.1.100'],['pm','Masque','255.255.255.0'],['pg','Passerelle','192.168.1.1'],['pd','Serveur DNS','192.168.1.50'],['px','Nombre d’adresses','50']].map(([k,l,ph])=>`<label class="sm-f"><span>${l}</span><input data-f="${k}" placeholder="${ph}" autocomplete="off" spellcheck="false"></label>`).join('')}</div>
  <div class="sm-row"><button class="sm-btn sm-go" data-padd>＋ Ajouter le pool</button></div>
  ${L.length?`<p class="sm-mut">Adresses déjà données (baux) : ${L.map(([a,l])=>`<code>${ip.s(+a)}</code> → ${l.mac}`).join(' · ')}</p>`:''}</section>
 <section class="sm-svc"><h4>📖 Service DNS ${sw('dns',N_.on)}</h4><p class="sm-mut">Traduit un nom (ex. www.tssr.lan) en adresse IP. Les PC doivent avoir l’adresse de ce serveur comme « Serveur DNS ».</p>
  <div class="sm-tabwrap"><table class="sm-tab"><tr><th>Nom</th><th>Adresse IP</th><th></th></tr>${N_.recs.map((r,i)=>`<tr><td><code>${esc(r.n)}</code></td><td><code>${esc(r.a)}</code></td><td><button class="sm-lnk" data-rdel="${i}" aria-label="Supprimer">🗑</button></td></tr>`).join('')||'<tr><td colspan="3" class="sm-mut">Aucun nom enregistré.</td></tr>'}</table></div>
  <div class="sm-grid">${[['rn','Nom','www.tssr.lan'],['ra','Adresse IP','192.168.1.50']].map(([k,l,ph])=>`<label class="sm-f"><span>${l}</span><input data-f="${k}" placeholder="${ph}" autocomplete="off" spellcheck="false"></label>`).join('')}</div>
  <div class="sm-row"><button class="sm-btn sm-go" data-radd>＋ Ajouter le nom</button></div></section>`}
function wireSvc(d){const w=$('#smWin'),v=d.cfg.svc,g=k=>{const e=$(`[data-f="${k}"]`,w);return e?e.value.trim():''};
 $$('[data-svc]',w).forEach(c=>c.onchange=()=>{v[c.dataset.svc].on=c.checked;commit();drawWin()});
 const pa=$('[data-padd]',w);if(pa)pa.onclick=()=>{const p={name:g('pn')||'serverPool',start:g('ps'),mask:g('pm'),gw:g('pg'),dns:g('pd'),max:+(g('px')||50)};
  if(/^\/?\d{1,2}$/.test(p.mask)&&+p.mask.replace('/','')<=32)p.mask=ip.s(ip.pMask(+p.mask.replace('/','')));
  if(ip.n(p.start)==null){toast('Première adresse : 4 nombres de 0 à 255 (ex. 192.168.1.100).');return}if(ip.maskP(p.mask)==null){toast('Masque invalide (ex. 255.255.255.0 ou /24).');return}
  if(p.gw&&ip.n(p.gw)==null){toast('Passerelle : adresse IPv4 invalide.');return}if(p.dns&&ip.n(p.dns)==null){toast('Serveur DNS : adresse IPv4 invalide.');return}
  if(!(p.max>=1&&p.max<=1000)){toast('Nombre d’adresses : de 1 à 1000.');return}if(v.dhcp.pools.some(x=>x.name.toLowerCase()===p.name.toLowerCase())){toast('Ce nom de pool existe déjà.');return}
  if(p.gw&&!ip.same(ip.n(p.gw),ip.n(p.start),ip.maskP(p.mask)))toast('⚠ La passerelle n’est pas dans le réseau du pool : les PC ne pourront pas la joindre.');
  v.dhcp.pools.push(p);commit();drawWin()};
 $$('[data-pdel]',w).forEach(b=>b.onclick=()=>{v.dhcp.pools.splice(+b.dataset.pdel,1);commit();drawWin()});
 const ra=$('[data-radd]',w);if(ra)ra.onclick=()=>{const n=g('rn'),a=g('ra');if(!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/i.test(n)){toast('Nom invalide : lettres, chiffres, tirets et points (ex. www.tssr.lan).');return}
  if(ip.n(a)==null){toast('Adresse IPv4 invalide.');return}const o=v.dns.recs.find(r=>r.n.toLowerCase()===n.toLowerCase());if(o)o.a=a;else v.dns.recs.push({n,a});commit();drawWin()};
 $$('[data-rdel]',w).forEach(b=>b.onclick=()=>{v.dns.recs.splice(+b.dataset.rdel,1);commit();drawWin()})}
function showVal(d,extra){const v=$('#smVal');if(!v)return;const L=(extra?[extra]:[]).concat(valMsgs(d));v.innerHTML=L.map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}</p>`).join('')}

/* --- terminaux (PC et IOS) --- */
function term(d){const id=d.id;if(!TERM[id]){TERM[id]={out:isIos(d)?['',isR(d)?'Simulated IOS · Cisco 2911 router (simulation)':d.type==='mls'?'Simulated IOS · Catalyst 3560 (simulation)':'Simulated IOS · Catalyst 2960 (simulation)','','Press RETURN to get started!']:['Packet Simulator PC Command Line 1.0'],h:[],hi:0,busy:false,tok:0,why:'',ask:null}}return TERM[id]}
function lineCls(s){if(/^\s*\^$/.test(s)||/^% (Invalid|Incomplete|Ambiguous|Unknown|Unrecognized|Bad|Access|Please|Default|Login)/.test(s)||/^Bad mask/.test(s))return'e';if(/^%(LINK|LINEPROTO|SYS)/.test(s))return's';if(/^[\w-]+(\(config[\w-]*\))?[>#]/.test(s)||/^C:\\>/.test(s))return'c';if(/^[!.]+$/.test(s))return'p';if(/^% /.test(s)||/^%Warning/.test(s))return'w';return''}
function renderOut(T){return T.out.map(s=>{const c=lineCls(s);if(c==='c'){const m=/^([\w-]+(?:\([\w-]+\))?[>#]|C:\\>)(.*)$/.exec(s);if(m)return`<span class="c">${esc(m[1])}</span><span class="u">${esc(m[2])}</span>`}return c?`<span class="${c}">${esc(s)}</span>`:esc(s)}).join('\n')}
const sugg=(d,m)=>isR(d)?({priv:['configure terminal','show ip interface brief','show ip route','show running-config','show ip protocols','show controllers serial 0/0/0','show ip ospf neighbor','show ip dhcp binding','show standby brief','copy running-config startup-config'],config:['hostname ','interface g0/0','interface g0/0.10','interface s0/0/0','interface loopback 0','ip route ','router rip','router ospf 1','ip dhcp excluded-address ','ip dhcp pool ','no ip domain-lookup','enable secret ','end']}[m]||SUGG[m]||[]):d.type==='mls'&&m==='config'?['ip routing','vlan 10','interface vlan 10','interface fa0/1','ip route ','router ospf 1','router rip','ip dhcp pool ','hostname ','end']:d.type==='mls'&&m==='priv'?['configure terminal','show ip route','show vlan brief','show ip interface brief','show running-config','copy running-config startup-config']:(SUGG[m]||[]);
const SUGG={off:[],user:['enable','show ?','ping '],priv:['configure terminal','show running-config','show vlan brief','show ip interface brief','show interfaces trunk','show spanning-tree','show mac address-table','copy running-config startup-config','disable'],
 config:['hostname ','vlan 10','interface fa0/1','interface range fa0/1 - 5','interface vlan 1','ip default-gateway ','no ip domain-lookup','enable secret ','line console 0','spanning-tree vlan 1 root primary','end'],
 if:['switchport mode access','switchport access vlan 10','switchport mode trunk','switchport trunk native vlan ','switchport trunk allowed vlan ','spanning-tree portfast','description ','shutdown','no shutdown','exit'],
 rif:['ip address ','no shutdown','clock rate 64000','ip helper-address ','ip ospf cost ','standby 1 ip ','standby 1 priority 110','standby 1 preempt','description ','exit'],subif:['encapsulation dot1Q 10','ip address ','ip helper-address ','standby 1 ip ','exit'],
 ospf:['router-id 1.1.1.1','network ','passive-interface g0/0','default-information originate','exit'],dhcp:['network ','default-router ','dns-server ','domain-name ','exit'],router:['version 2','network ','no auto-summary','passive-interface g0/0','default-information originate','exit'],
 range:['switchport mode access','switchport access vlan 10','shutdown','no shutdown','exit'],svi:['ip address 192.168.1.250 255.255.255.0','no shutdown','exit'],vlan:['name ','exit'],line:['password ','login','logging synchronous','exit']};
function wireTerm(d,own){own=own||d.id;const w=$('#smWin'),T=term(d),ios=isIos(d),inp=$('#smCmd',w),out=$('.sm-out',w);
 const ctx={net,d,out:(s,same)=>{if(T.tok!==ctx.tok)return;String(s).split('\n').forEach((x,i)=>{if(same&&i===0&&T.out.length)T.out[T.out.length-1]+=x;else T.out.push(x)});if(T.out.length>600)T.out.splice(0,T.out.length-600);redraw()},
  ask:(p,cb,o)=>{T.ask={p,cb,pw:o&&o.pw}},coach:h=>{T.why=h;redraw()},changed:()=>{commit();const n=$('#smWin .sm-name');if(n&&document.activeElement!==n)n.value=d.name},
  busy:(b,info)=>{T.busy=b;if(!b&&info&&info.ping)T.why=pingWhyIos(d,info.ping);redraw();if(!b)focusIn()},tok:T.tok};
 const focusIn=()=>{const i=$('#smCmd');if(i&&!T.busy)i.focus({preventScroll:true})};
 const redraw=()=>{const o=$('#smWin .sm-out');if(!o||W.id!==own)return;o.innerHTML=renderOut(T);o.scrollTop=o.scrollHeight;const i=$('#smCmd'),pr=$('#smPr');
  const rp=!ios&&S.REMOTE&&S.REMOTE.on(d)?S.REMOTE.prompt(net,d):null;if(pr)pr.textContent=T.ask?T.ask.p:ios?IOS.prompt(d):rp!=null?rp:'C:\\>';if(i){i.disabled=T.busy;i.type=(T.ask&&T.ask.pw)||(rp!=null&&S.REMOTE.pw(d))?'password':'text'}
  const y=$('#smWhy');if(y){y.hidden=!T.why;y.innerHTML=T.why?`<span class="sm-why-h">💬 En français</span>${T.why}`:'';y.onclick=e=>{const b=e.target.closest('[data-whyp]');if(b)openWhy(d.id,b.dataset.whyp)}}
  if(ios){const st=IOS.state(d),m=$('#smMode');if(m){m.textContent=({off:'⏻ veille',user:'› utilisateur',priv:'# privilégié',config:'⚙ config',if:'⚙ interface',range:'⚙ plage',svi:'⚙ interface VLAN',vlan:'⚙ VLAN',line:'⚙ ligne'})[st.mode];m.title=st.nom+' — touche pour l’explication';m.dataset.m=st.mode}
   const sg=$('#smSugg');if(sg){const L=T.ask?[]:sugg(d,st.mode);sg.innerHTML=L.map(x=>`<button data-s="${esc(x)}">${esc(x.trim())}</button>`).join('')}}};
 ctx.redraw=redraw;
 const flushCon=()=>{if(d.con&&d.con.length&&!T.busy){T.out.push(...d.con.splice(0));redraw()}};T.flush=flushCon;
 const go=()=>{const line=inp.value;inp.value='';if(T.busy)return;ctx.tok=T.tok;
  if(T.ask){const a=T.ask;T.ask=null;T.out.push(a.p+(a.pw?'':' '+line).replace(/^ /,a.p.endsWith(' ')?'':' ').replace(/^\s$/,''));a.cb(line.trim());redraw();return}
  if(ios){T.out.push(IOS.prompt(d)+line);if(line.trim()){T.h.push(line);if(T.h.length>50)T.h.shift()}T.hi=T.h.length;
   const r=IOS.exec(ctx,line)||{};if(r.err)try{window.TSSRFatLab&&window.TSSRFatLab()}catch(_){}if(!T.busy)T.why=r.fr?(r.ok?'<span class="sm-ok">✓</span> ':'<span class="sm-ko">✗</span> ')+r.fr:(r.ok?'':T.why);if(r.ok&&!line.trim())T.why='';flushCon();redraw();return}
  const rem=S.REMOTE&&S.REMOTE.on(d),rpw=rem&&S.REMOTE.pw(d);T.out.push((rem?S.REMOTE.prompt(net,d):'C:\\>')+(rpw?'':line));if(line.trim()&&!rpw){T.h.push(line);if(T.h.length>50)T.h.shift()}T.hi=T.h.length;
  if(rem){T.busy=true;const tok=++T.tok;ctx.tok=tok;T.why='';Cmd.run(net,d,line,txt=>{if(T.tok!==tok)return;T.out.push(...String(txt).split('\n'));if(T.out.length>600)T.out.splice(0,T.out.length-600);redraw()},()=>{if(T.tok!==tok)return;T.busy=false;if(!S.REMOTE.on(d))T.why='Session à distance fermée : tu es revenu sur l’invite du PC.';commit();redraw();focusIn()});return}
  if(!line.trim()){redraw();return}T.busy=true;const tok=++T.tok;ctx.tok=tok;T.why='';const buf=[];
  Cmd.run(net,d,line,txt=>{if(T.tok!==tok)return;if(txt==='\f'){T.out=[];return}T.out.push(...String(txt).split('\n'));buf.push(txt);if(T.out.length>600)T.out.splice(0,T.out.length-600);redraw()},
   ()=>{if(T.tok!==tok)return;T.busy=false;T.out.push('');T.why=why(d,line,buf.join('\n'));{const m=/^\s*(ping|tracert)\s+(?:-\S+\s+)*(\S+)/i.exec(line),o=buf.join('\n');if(m&&S.WHY&&!/\(0% loss\)|Trace complete/i.test(o))T.why=(T.why||'')+`<p><button class="sm-btn sm-go" data-whyp="${esc(m[2])}">🤔 Pourquoi ce ping échoue ? (saut par saut)</button></p>`}redraw();focusIn()})};
 const help=()=>{if(!ios||T.ask)return;const line=inp.value;const r=IOS.help(ctx,line);T.out.push(IOS.prompt(d)+line+'?',...r.lines);
  T.why=r.fr.length?`Ce que tu peux taper ici :<table class="sm-qt">${r.fr.map(([k,f])=>`<tr><td><code>${esc(k)}</code></td><td>${f||''}</td></tr>`).join('')}</table>`:(r.err?'Le début de la ligne contient déjà une erreur (repère ^).':'Aucune commande ne commence par ces lettres ici.');redraw();focusIn()};
 const tab=()=>{if(!ios||T.ask)return;const v=IOS.complete(ctx,inp.value);if(v!==inp.value)inp.value=v;focusIn()};
 const hist1=s=>{if(!T.h.length)return;T.hi=Math.max(0,Math.min(T.h.length,T.hi+s));inp.value=T.h[T.hi]||'';setTimeout(()=>inp.setSelectionRange(inp.value.length,inp.value.length),0)};
 const stop=()=>{if(T.ask){T.ask=null;T.out.push('^C');redraw();return}if(!T.busy){if(ios&&IOS.state(d).mode!=='off'&&IOS.state(d).mode!=='user'&&IOS.state(d).mode!=='priv'){d.cli.mode='priv';d.cli.ifs=null;T.out.push(IOS.prompt(d).replace('#','')+'#^Z','%SYS-5-CONFIG_I: Configured from console by console');redraw()}return}
  T.tok++;T.busy=false;T.out.push('^C','');redraw()};
 inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}else if(e.key==='ArrowUp'){e.preventDefault();hist1(-1)}else if(e.key==='ArrowDown'){e.preventDefault();hist1(1)}
  else if(e.key==='Tab'){e.preventDefault();tab()}else if(e.key==='?'&&ios&&!T.ask){e.preventDefault();help()}else if((e.key==='c'||e.key==='z')&&e.ctrlKey){e.preventDefault();stop()}};
 inp.oninput=()=>{if(ios&&!T.ask&&inp.value.includes('?')){inp.value=inp.value.replace(/\?/g,'');help()}};
 $('.sm-keys',w).onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='up')hist1(-1);else if(k==='down')hist1(1);else if(k==='stop')stop();else if(k==='cls'){T.out=[];T.why='';redraw()}else if(k==='go')go();else if(k==='tab')tab();else if(k==='q')help();inp.focus({preventScroll:true})};
 const sg=$('#smSugg',w);if(sg)sg.onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=b.dataset.s;if(s.endsWith('?')){inp.value=s.slice(0,-1);help();return}inp.value=s;inp.focus({preventScroll:true});inp.setSelectionRange(s.length,s.length)};
 const m=$('#smMode',w);if(m)m.onclick=()=>{const st=IOS.state(d);T.why=`<b>${st.nom}</b> (invite <code>${esc(IOS.prompt(d)||'—')}</code>) : ${st.fr}`;redraw()};
 $('.sm-term',w).onclick=e=>{if(!getSelection().toString()&&!e.target.closest('button'))inp.focus({preventScroll:true})};
 flushCon();redraw();if(matchMedia('(pointer:fine)').matches)inp.focus({preventScroll:true})}
function pingWhyIos(d,p){const nm=isR(d)?'le routeur':'le switch';if(p.ok===5)return`<span class="sm-ok">✓</span> 5 réponses sur 5 : ${nm} joint cette adresse.`;
 if(p.u)return`<span class="sm-ko">✗</span> « U » = <i>unreachable</i> : un routeur sur le chemin a répondu qu’il n’a <b>aucune route</b> vers ${p.dst}. Ajoute une route (statique ou RIP) et vérifie avec <code>show ip route</code>.`;
 if(isR(d)&&p.ok===0){const r=S.RT.lookup(net,d,ip.n(p.dst));if(r.err)return`<span class="sm-ko">✗</span> ${esc(d.name)} n’a pas de route vers ${p.dst} (<code>show ip route</code>) : il jette les paquets. Ajoute une route statique ou configure RIP.`;return`<span class="sm-ko">✗</span> Le paquet part par ${r.i.n}, mais rien ne revient. Vérifie l’appareil d’en face (allumé, adresse) et le <b>retour</b> : l’autre côté doit aussi avoir une route vers ce réseau.`}
 if(p.ok===4||p.ok===3)return`<span class="sm-ok">✓</span> ${p.ok} sur 5 : c’est normal ! Chaque premier « . » est le temps d’une demande ARP (${nm} ou un routeur sur le chemin cherche une adresse MAC) : un équipement Cisco jette le paquet pendant ce temps. Refais le ping : 5 sur 5.`;
 if(p.ok>0)return'<span class="sm-ok">✓</span> Une partie des réponses est revenue.';
 const A=S.L3.ifs(net,d);if(!A.length)return'<span class="sm-ko">✗</span> Le switch n’a pas d’adresse IP : il en faut une sur une interface VLAN (<code>interface vlan 1</code>, <code>ip address …</code>, <code>no shutdown</code>).';
 if(!A.some(i=>i.up))return'<span class="sm-ko">✗</span> L’interface VLAN du switch est « down » : elle doit être allumée (<code>no shutdown</code>) et au moins un port actif doit être dans ce VLAN.';
 return'<span class="sm-ko">✗</span> Aucune réponse : vérifie que l’appareil visé est dans le même VLAN et le même réseau, ou que <code>ip default-gateway</code> est réglée pour un autre réseau.'}
/* explication en français sous le résultat d'une commande de PC */
function why(d,line,out){const t=line.trim().toLowerCase().split(/\s+/),c=t[0],H=ROLES.host,A=H.addr(d);
 const help=k=>` <button class="sm-lnk" data-aide="${k}">Aide</button>`;
 {const lk=net.linkOf(d.id,'Fa0');if(lk&&!net.cableOk(lk)&&(c==='ping'||c==='tracert'||c==='ipconfig')){const o=net.peer(d.id,'Fa0'),D=net.devs[o.d],g=S.cableFor(d,D,'Fa0');return`<span class="sm-ko">✗</span> <b>Mauvais câble</b> entre ${esc(d.name)} et ${esc(D.name)} : c’est un câble ${S.CABLES[lk.kind]}, il faut un câble <b>${S.CABLES[g]}</b> (${g==='straight'?'équipements différents':'équipements semblables, ou routeur–PC'}). Le lien est éteint. Touche le câble sur la carte pour le changer.`}}
 if(c==='ipconfig'&&/unable to contact your DHCP server/.test(out))return`<span class="sm-ko">✗</span> Aucun serveur DHCP n’a répondu : le PC prend une adresse <b>APIPA</b> (169.254.x.x). Il faut un serveur DHCP dans ce réseau (routeur : <code>ip dhcp pool</code>) ou un agent de relais sur la passerelle (<code>ip helper-address</code>).`+help('dhcp');
 if(c==='ipconfig'&&/\/renew/.test(line)&&/IPv4 Address/.test(out))return`<span class="sm-ok">✓</span> Le PC a reçu son adresse du serveur DHCP en 4 messages : DISCOVER (je cherche un serveur), OFFER (je te propose), REQUEST (je prends), ACK (c’est noté).`+help('dhcp');
 if(c==='ipconfig'&&/\/release/.test(line))return`Le PC a rendu son adresse au serveur DHCP (DHCP RELEASE). <code>ipconfig /renew</code> en redemande une.`;
 if(A&&(A.a>>>16)===0xA9FE&&(c==='ping'||c==='tracert'||c==='ipconfig'))return`<span class="sm-ko">✗</span> Le PC a une adresse <b>169.254.x.x (APIPA)</b> : il est réglé en DHCP, mais aucun serveur DHCP ne lui a répondu. Vérifie le serveur (pool pour ce réseau) ou l’agent de relais (<code>ip helper-address</code>), puis <code>ipconfig /renew</code>.`+help('dhcp');
 if(c==='nslookup'){if(/Name:/.test(out))return`<span class="sm-ok">✓</span> Le serveur DNS a traduit le nom en adresse IP.`;if(/Non-existent domain/.test(out))return`<span class="sm-ko">✗</span> Le serveur DNS répond, mais ne connaît pas ce nom : ajoute-le dans l’onglet Services du serveur (Service DNS), ou vérifie l’orthographe.`;
  if(/Default servers are not available/.test(out))return`<span class="sm-ko">✗</span> Le PC n’a pas de serveur DNS : renseigne « Serveur DNS » dans sa Configuration IP (ou <code>dns-server</code> dans le pool DHCP).`;return`<span class="sm-ko">✗</span> Le serveur DNS ne répond pas : il est éteint, injoignable (ping son adresse) ou son service DNS est désactivé (onglet Services).`}
 if(c==='ping'&&/could not find host/.test(out)&&ip.n(t[t.length-1])==null)return`<span class="sm-ko">✗</span> Le PC n’a pas réussi à traduire « ${esc(t[t.length-1])} » en adresse IP. Teste <code>nslookup ${esc(t[t.length-1])}</code> : pas de serveur DNS réglé, serveur injoignable, service DNS coupé ou nom inconnu.`;
 if(c==='ping'&&/^Pinging \S+ \[/m.test(out)&&/Reply from [\d.]+: bytes/.test(out))return`<span class="sm-ok">✓</span> Le nom a été traduit par le serveur DNS, puis le ping est passé.`;
 if(c==='ping'||c==='tracert'){const dst=ip.n(t[t.length-1]);if(dst==null)return'';
  if(/Destination (net|host) unreachable/.test(out)){const g=(/Reply from ([\d.]+): Destination/.exec(out)||[])[1];const gd=g&&Object.values(net.devs).find(x=>S.L3.ifs(net,x).some(i=>ip.s(i.a)===g));return`<span class="sm-ko">✗</span> « Destination net unreachable » : le routeur ${gd?esc(gd.name)+' ('+g+')':g} a reçu le paquet mais n’a <b>aucune route</b> vers ${ip.s(dst)}. Sur ce routeur : <code>show ip route</code>, puis ajoute une route statique (<code>ip route …</code>) ou configure RIP.`+help('static')}
  if(/TTL expired/.test(out))return`<span class="sm-ko">✗</span> « TTL expired » : le paquet tourne en rond entre des routeurs (boucle de routage) jusqu’à épuiser son TTL. Deux routeurs se renvoient ce réseau : vérifie leurs routes statiques.`+help('sroute');
  if(/Reply from/.test(out)&&/Request timed out/.test(out)&&/^\s*Request timed out/m.test(out.split('Reply from')[0])&&!ip.same(dst,(A||{a:0}).a,(A||{p:32}).p))return`<span class="sm-ok">✓</span> Ça marche ! Le 1er paquet est perdu pendant que le routeur cherche l’adresse MAC du destinataire (ARP) : un routeur Cisco jette ce paquet au lieu d’attendre. Refais le ping : 4 réponses.`;
  if(/Reply from/.test(out)&&!/Request timed out/.test(out)&&!ip.same(dst,(A||{a:0}).a,(A||{p:32}).p))return`<span class="sm-ok">✓</span> ${c==='ping'?'Les réponses sont revenues':'Chemin trouvé'} : le paquet est passé par la passerelle (le routeur), qui l’a fait suivre vers l’autre réseau. Le TTL a baissé de 1 par routeur traversé (128 → 127).`+(c==='tracert'?' Chaque ligne = un routeur traversé.':'');
  if(/Reply from/.test(out)&&!/Request timed out/.test(out))return`<span class="sm-ok">✓</span> ${c==='ping'?'Les 4 réponses sont revenues':'La destination a répondu'} : les deux appareils communiquent. Avant le 1er écho, le PC a fait une demande <b>ARP</b> pour trouver l’adresse MAC de ${ip.s(dst)} (tape <code>arp -a</code> pour la voir).`;
  if(/Reply from/.test(out))return`<span class="sm-ok">✓</span> Une partie des réponses est revenue : la communication marche, quelques paquets ont été perdus.`;
  if(c==='tracert'&&/Trace complete/.test(out)&&!/timed out/.test(out))return`<span class="sm-ok">✓</span> Chemin trouvé.`;
  const p=d.ports.Fa0;if(!p.link)return`<span class="sm-ko">✗</span> Le PC n’est relié à rien : ajoute un câble (bouton « Câble »).`+help('cable');
  if(!p.st)return`<span class="sm-ko">✗</span> Le câble est branché, mais le port d’en face est éteint (<code>shutdown</code> sur le switch) : voyants rouges.`+help('shut');
  if(!A)return`<span class="sm-ko">✗</span> Le PC n’a pas d’adresse IP ou de masque valide : onglet « Configuration IP ».`+help('pcip');
  if(!ip.same(dst,A.a,A.p)){if(A.gw==null)return`<span class="sm-ko">✗</span> ${ip.s(dst)} n’est pas dans le réseau du PC (${ip.s(ip.net(A.a,A.p))}/${A.p}) et le PC n’a pas de <b>passerelle</b> : il ne sait pas à qui confier le paquet. Mets l’adresse du routeur comme passerelle (onglet Configuration IP).`+help('samenet');
   const gd=Object.values(net.devs).find(x=>x!==d&&S.L3.ifs(net,x).some(i=>i.a===A.gw)),gi=gd&&S.L3.ifs(net,gd).find(i=>i.a===A.gw);
   if(!gd)return`<span class="sm-ko">✗</span> Le PC envoie le paquet à sa passerelle ${ip.s(A.gw)}, mais aucun appareil n’a cette adresse. Vérifie l’adresse IP de l’interface du routeur (<code>show ip interface brief</code>).`+help('ifip');
   if(!gi.up)return`<span class="sm-ko">✗</span> La passerelle est l’interface ${gi.n} de ${esc(gd.name)}, mais elle est <b>down</b> (éteinte : <code>no shutdown</code> ; ou sous-interface sans le bon VLAN ; ou port du switch pas en trunk).`+help('shut');
   if(!(gd.role.routing&&gd.role.routing(gd)))return`<span class="sm-ko">✗</span> La passerelle ${esc(gd.name)} ne route pas : sur un switch multicouche, il faut <code>ip routing</code>.`+help('svi');
   const vA=vlanOfHost(d);if(vA&&isR(gd)&&gi.vlan!=null&&gi.vlan!==vA.v)return`<span class="sm-ko">✗</span> Le PC est dans le VLAN ${vA.v}, mais sa passerelle ${ip.s(A.gw)} est la sous-interface ${gi.n} (VLAN ${gi.vlan}). Le PC, sa passerelle et son VLAN doivent correspondre.`+help('roas');
   return`<span class="sm-ko">✗</span> Le PC confie bien le paquet à sa passerelle ${ip.s(A.gw)} (${esc(gd.name)}), mais rien ne revient. Vérifie : 1) ${esc(gd.name)} a une route vers ${ip.s(dst)} (<code>show ip route</code>) ; 2) le <b>retour</b> : chaque routeur du chemin doit aussi connaître le réseau ${ip.s(ip.net(A.a,A.p))}/${A.p} ; 3) le PC d’en face a la bonne passerelle.`+help('sroute')}
  const tgt=Object.values(net.devs).find(x=>x!==d&&S.L3.ifs(net,x).some(i=>i.a===dst));
  if(!tgt)return`<span class="sm-ko">✗</span> Aucun appareil n’a l’adresse ${ip.s(dst)} : la demande ARP « qui a ${ip.s(dst)} ? » est restée sans réponse.`+help('arp');
  if(TYPES[tgt.type].role==='host'){const TA=H.addr(tgt);if(TA&&!ip.same(A.a,TA.a,TA.p))return`<span class="sm-ko">✗</span> ${esc(tgt.name)} a un masque différent (${tgt.cfg.mask}) : pour lui, ${esc(d.name)} est dans un autre réseau, donc il ne lui répond pas directement. Mets le même masque des deux côtés.`+help('mask')}
  const vA=vlanOfHost(d),vB=vlanOfHost(tgt);
  if(vA&&vB&&vA.v!==vB.v)return`<span class="sm-ko">✗</span> ${esc(d.name)} est dans le <b>VLAN ${vA.v}</b> et ${esc(tgt.name)} dans le <b>VLAN ${vB.v}</b> : deux VLAN sont deux réseaux séparés, le switch ne fait pas passer les trames de l’un à l’autre (il faut un routeur : router-on-a-stick, ou un switch multicouche).`+help('access');
  return`<span class="sm-ko">✗</span> ${esc(tgt.name)} existe mais ne répond pas. Vérifie : voyants verts, même VLAN des deux côtés, et entre deux switchs un <b>trunk</b> qui laisse passer ce VLAN (<code>show interfaces trunk</code>).`+help('trunk')}
 if(c==='arp'&&t[1]==='-a')return/No ARP/.test(out)?'La table ARP est vide : fais un ping vers un appareil du réseau, puis recommence.':'Chaque ligne : une adresse IP de ton réseau et l’adresse MAC (physique) qui lui correspond, apprise par ARP.'+help('arp');
 if(c==='ipconfig')return/Media disconnected/.test(out)?'<span class="sm-ko">✗</span> « Media disconnected » : aucun câble branché sur la carte réseau.':'';
 return''}
function vlanOfHost(h){if(TYPES[h.type].role!=='host')return null;const o=net.peer(h.id,'Fa0');const D=o&&net.devs[o.d];if(!D||!isSw(D))return null;if(SW.eff(net,D,o.p)==='trunk')return null;return{v:SW.ifc(D,o.p).av,sw:D,p:o.p}}
/* garde la fenêtre au-dessus du clavier de l'iPhone */
function fitWin(){const w=$('#smWin'),s=w&&$('.sm-sheet',w);if(!s)return;const vv=window.visualViewport;
 if(vv&&innerWidth<760){s.style.top=vv.offsetTop+'px';s.style.height=vv.height+'px'}else{s.style.top='';s.style.height=''}
 const o=$('.sm-out',w);if(o)o.scrollTop=o.scrollHeight}
if(window.visualViewport){visualViewport.addEventListener('resize',fitWin);visualViewport.addEventListener('scroll',fitWin)}

/* ---------- projets : fenêtre ---------- */
function openProjects(){const box=$('#smPick'),L=Object.entries(ST.p).sort((a,b)=>b[1].t-a[1].t);
 box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"></div><div class="sm-wh"><strong>📁 Mes projets</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="sm-mut">Enregistrés automatiquement dans cet appareil, même hors ligne. Exporte en .json pour garder une copie ou passer d’un appareil à l’autre.</p>
  <div class="sm-plist">${L.map(([id,P])=>`<div class="sm-prj${id===ST.cur?' cur':''}"><div><b>${esc(P.n)}</b><small>${(P.d.devs||[]).length} appareils · ${new Date(P.t).toLocaleDateString('fr-FR')}${id===ST.cur?' · ouvert':''}</small></div>
   <div class="sm-row">${id===ST.cur?'':`<button class="sm-btn sm-go" data-open="${id}">Ouvrir</button>`}<button class="sm-btn" data-ren="${id}">Renommer</button><button class="sm-btn" data-exp="${id}">Exporter</button><button class="sm-btn sm-danger" data-rm="${id}">Supprimer</button></div></div>`).join('')}</div>
  <div class="sm-row"><button class="sm-btn sm-go" data-new>＋ Projet vide</button><button class="sm-btn" data-ex>＋ Exemple : 2 PC + 1 switch</button><button class="sm-btn" data-ex2>＋ Exemple : 2 switchs, 2 VLAN</button><button class="sm-btn" data-ex3>＋ Exemple : router-on-a-stick</button><button class="sm-btn" data-ex4>＋ Exemple : 3 routeurs</button><button class="sm-btn" data-ex5>＋ Exemple : DHCP + relais + DNS</button><button class="sm-btn" data-ex6>＋ Exemple : STP + HSRP</button><label class="sm-btn">⤒ Importer un .json<input type="file" accept=".json,application/json" hidden id="smImp"></label></div></div>`;
 openOv(box);
 $('#smImp').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);const d=j.topo||j;if(!Array.isArray(d.devs)||!Array.isArray(d.links))throw 0;
   const bad=d.devs.filter(x=>!TYPES[x.type]).length;const id=newProject((j.nom||f.name.replace(/\.json$/i,'')).slice(0,40),{v:1,devs:d.devs.filter(x=>TYPES[x.type]),links:d.links,cons:d.cons||[]});closeOv(box);openProject(id);toast('Projet importé'+(bad?` (${bad} appareil(s) inconnu(s) ignoré(s))`:''))}catch(_){toast('Ce fichier n’est pas un projet du simulateur.')}};r.readAsText(f)};
 box.onclick=e=>{const t=e.target,b=k=>t.closest(`[data-${k}]`);
  if(t===box||b('close')){closeOv(box);return}
  if(b('open')){closeOv(box);openProject(b('open').dataset.open)}
  else if(b('new')){closeOv(box);openProject(newProject('Projet '+(Object.keys(ST.p).length+1)))}
  else if(b('ex')){closeOv(box);openProject(newProject('Exemple : 2 PC',starter()))}
  else if(b('ex2')){closeOv(box);openProject(newProject('Exemple : 2 switchs, 2 VLAN',starter2()))}
  else if(b('ex3')){closeOv(box);openProject(newProject('Exemple : router-on-a-stick',starter3()))}
  else if(b('ex4')){closeOv(box);openProject(newProject('Exemple : 3 routeurs',starter4()))}
  else if(b('ex5')){closeOv(box);openProject(newProject('Exemple : DHCP + relais + DNS',starter5()))}
  else if(b('ex6')){closeOv(box);openProject(newProject('Exemple : STP + HSRP',starter6()))}
  else if(b('ren')){const id=b('ren').dataset.ren,P=ST.p[id];const row=b('ren').closest('.sm-prj');row.querySelector('b').outerHTML=`<input class="sm-rn" value="${esc(P.n)}" maxlength="40">`;const i=row.querySelector('.sm-rn');i.focus();i.select();
   const ok=()=>{const v=i.value.trim();if(v){P.n=v;saveST();drawAll()}openProjects()};i.onkeydown=ev=>{if(ev.key==='Enter')ok()};i.onblur=ok}
  else if(b('exp')){const id=b('exp').dataset.exp,P=ST.p[id];const blob=new Blob([JSON.stringify({app:'simulateur-tssr',v:1,nom:P.n,topo:id===ST.cur?net.toJSON():P.d},null,1)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=P.n.replace(/[^\w\- ]+/g,'_')+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  else if(b('rm')){const btn=b('rm'),id=btn.dataset.rm;if(!btn.dataset.sure){btn.dataset.sure=1;btn.textContent='Vraiment ?';return}
   delete ST.p[id];if(ST.cur===id){const k=Object.keys(ST.p)[0]||newProject('Projet 1');openProject(k)}saveST();openProjects()}}}
/* exemple 2 : deux switchs, VLAN 10 et 20 sur chacun, PAS encore de trunk (à faire) */
/* exemple 3 : 1 routeur + 1 switch + 2 PC dans 2 VLAN : tout est à configurer sur le switch et le routeur */
function starter3(){const n=new Net();n.add('router',{id:'r1',name:'R1',x:330,y:20});n.add('switch',{id:'sw1',name:'SW1',x:330,y:220});
 n.add('pc',{id:'pa',name:'PC-10',x:170,y:390,cfg:{ip:'192.168.10.1',mask:'255.255.255.0',gw:'192.168.10.254'}});n.add('pc',{id:'pb',name:'PC-20',x:490,y:390,cfg:{ip:'192.168.20.1',mask:'255.255.255.0',gw:'192.168.20.254'}});
 n.link('r1','Gi0/0','sw1','Gi0/1');n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2');return n.toJSON()}
/* exemple 4 : 3 routeurs en ligne reliés par des liaisons série (R1 et R2 côté DCE), un LAN à chaque bout */
function starter4(){const n=new Net();n.add('router',{id:'r1',name:'R1',x:120,y:120});n.add('router',{id:'r2',name:'R2',x:340,y:120});n.add('router',{id:'r3',name:'R3',x:560,y:120});
 n.add('pc',{id:'pa',name:'PC-A',x:120,y:310,cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'}});n.add('pc',{id:'pc',name:'PC-C',x:560,y:310,cfg:{ip:'192.168.3.10',mask:'255.255.255.0',gw:'192.168.3.254'}});
 n.link('r1','Se0/0/0','r2','Se0/0/0');n.link('r2','Se0/0/1','r3','Se0/0/1');n.link('pa','Fa0','r1','Gi0/0');n.link('pc','Fa0','r3','Gi0/0');return n.toJSON()}
/* exemple 5 : deux PC en DHCP derrière R1 ; le serveur (DHCP + DNS, services à régler) est derrière R2 : il faut un agent de relais */
function starter5(){const n=new Net();n.add('router',{id:'r1',name:'R1',x:220,y:110});n.add('router',{id:'r2',name:'R2',x:470,y:110});n.add('switch',{id:'sw1',name:'SW1',x:220,y:250});
 n.add('pc',{id:'pa',name:'PC1',x:120,y:390,cfg:{dhcp:true}});n.add('pc',{id:'pb',name:'PC2',x:320,y:390,cfg:{dhcp:true}});
 n.add('server',{id:'srv',name:'SRV',x:470,y:280,cfg:{ip:'172.16.0.10',mask:'255.255.255.0',gw:'172.16.0.1',dns:'172.16.0.10'}});
 n.link('r1','Gi0/0','sw1','Gi0/1');n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2');n.link('r1','Gi0/1','r2','Gi0/1');n.link('srv','Fa0','r2','Gi0/0');return n.toJSON()}
/* exemple 6 : 3 switchs en triangle (boucle → STP) et 2 routeurs pour une passerelle HSRP 192.168.1.254 (à configurer) */
function starter6(){const n=new Net();n.add('router',{id:'r1',name:'R1',x:170,y:30});n.add('router',{id:'r2',name:'R2',x:530,y:30});
 n.add('switch',{id:'s1',name:'SW1',x:170,y:200});n.add('switch',{id:'s2',name:'SW2',x:530,y:200});n.add('switch',{id:'s3',name:'SW3',x:350,y:350});
 n.add('pc',{id:'pa',name:'PC1',x:200,y:500,cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'}});n.add('pc',{id:'pb',name:'PC2',x:500,y:500,cfg:{ip:'192.168.1.11',mask:'255.255.255.0',gw:'192.168.1.254'}});
 n.link('s1','Gi0/1','s2','Gi0/1');n.link('s2','Gi0/2','s3','Gi0/2');n.link('s3','Gi0/1','s1','Gi0/2');n.link('r1','Gi0/0','s1','Fa0/24');n.link('r2','Gi0/0','s2','Fa0/24');
 n.link('pa','Fa0','s3','Fa0/1');n.link('pb','Fa0','s3','Fa0/2');return n.toJSON()}
function starter2(){const n=new Net();const s1=n.add('switch',{id:'sw1',name:'SW1',x:190,y:120}),s2=n.add('switch',{id:'sw2',name:'SW2',x:530,y:120});
 const mk=(id,name,x,y,a)=>n.add('pc',{id,name,x,y,cfg:{ip:a,mask:'255.255.255.0'}});
 mk('pa','PC-A',90,300,'192.168.10.1');mk('pb','PC-B',270,300,'192.168.20.1');mk('pc','PC-C',450,300,'192.168.10.2');mk('pd','PC-D',630,300,'192.168.20.2');
 n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2');n.link('pc','Fa0','sw2','Fa0/1');n.link('pd','Fa0','sw2','Fa0/2');n.link('sw1','Gi0/1','sw2','Gi0/1');return n.toJSON()}

/* ---------- aide ---------- */
const GRP=[['Utiliser le simulateur',['cable','pcip']],['Postes : tester et dépanner',['ipconfig','ping','tracert','arp','samenet','mask']],['Switch : les bases',['enable','hostname','shut','save','sipb','mactable']],['VLAN et trunk',['vlan','access','svlan','trunk']],['Routage',['ifip','roas','svi','static','default','sroute','rip','ospf']],['Services',['dhcp','relay']],['Redondance et boucles',['hsrp','stp']]];
function gloDef(term){try{if(typeof gloBuild!=='function')return null;const n=S.aide.norm(term);return gloBuild().find(g=>S.aide.norm(g.t)===n)||null}catch(_){return null}}
function card(e,open){const words=(e.w||[]).map(w=>{const g=gloDef(w);
  return`<li><b>${esc(w)}</b> : ${g?esc(g.d)+` <small class="sm-mut">(ton cours${g.s?' · '+esc(String(g.s).slice(0,60)):''})</small> <button class="sm-lnk" data-glo="${esc(g.t)}">Glossaire</button>`:esc(S.aide.DEF[w]||'')}</li>`}).join('');
 return`<details class="sm-card" ${open?'open':''} data-fid="${e.id}"><summary>${esc(e.t)}${e.hc?' <span class="sm-hc">hors cours</span>':''}${e.dispo>5?` <span class="sm-soon">simulateur : étape ${e.dispo}</span>`:''}</summary>
  <p class="sm-mode">Où : <b>${esc(e.mode)}</b></p>
  <table class="sm-tab">${e.c.map(([c,x])=>`<tr><td><code>${esc(c)}</code></td><td>${esc(x)}</td></tr>`).join('')}</table>
  <p class="sm-mut">Exemple :</p><pre class="sm-ex">${esc(e.ex)}</pre>${words?`<ul class="sm-words">${words}</ul>`:''}</details>`}
function openHelp(fid){const h=$('#smHelp');openOv(h);
 h.innerHTML=`<div class="sm-sheet sm-big"><div class="sm-grab"></div><div class="sm-wh"><strong>❓ Aide</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <div class="sm-qw"><input id="smQ" class="sm-q" placeholder="Que veux-tu faire ? « mettre une IP », « créer un VLAN »…" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Rechercher dans l'aide"></div>
  <div id="smRes" class="sm-res"></div></div>`;
 const q=$('#smQ'),res=$('#smRes');
 const show=()=>{const v=q.value.trim();
  if(v){const L=S.aide.search(v);res.innerHTML=L.length?`<p class="sm-mut">${L.length} résultat${L.length>1?'s':''} :</p>`+L.map((e,i)=>card(e,i===0)).join(''):`<p>Rien trouvé pour « ${esc(v)} ». Essaie avec d’autres mots (ex. « ping », « adresse », « vlan », « route »).</p>`;return}
  res.innerHTML=`<div class="sm-start"><b>Prise en main</b><ol><li>Ajoute des appareils avec la barre du haut, puis fais-les glisser.</li><li>« Câble » : touche un appareil, choisis le port, puis l’autre appareil.</li><li>Touche un PC : « Configuration IP », puis « Invite de commandes » pour <code>ping</code>.</li><li>Touche un switch : « Terminal » pour le configurer (<code>enable</code>, <code>conf t</code>…). <b>?</b> montre les commandes possibles.</li><li>Carte : glisse le fond, pince (ou molette) pour zoomer, ⤢ pour tout voir.</li></ol></div><h3 class="sm-h">Aide-mémoire par thème</h3>`+
   GRP.map(([g,ids])=>`<h4 class="sm-h4">${g}</h4>`+ids.map(id=>S.aide.A.find(e=>e.id===id)).filter(Boolean).map(e=>card(e,e.id===fid)).join('')).join('')};
 q.oninput=show;show();
 if(fid){const c=$(`[data-fid="${fid}"]`,res);c&&setTimeout(()=>c.scrollIntoView({block:'start'}),30)}else if(matchMedia('(pointer:fine)').matches)q.focus();
 h.onclick=e=>{const t=e.target;if(t===h||t.closest('[data-close]')){closeOv(h);return}
  const g=t.closest('[data-glo]');if(g){closeOv(h);const b=document.querySelector('#sideNav button[data-tab="glo"]');if(b)b.click();setTimeout(()=>{const i=document.getElementById('glIn');if(i){i.value=g.dataset.glo;i.dispatchEvent(new Event('input'))}},60)}}}

/* ---------- mode pas à pas : le temps s'arrête ; « Trame suivante » fait avancer jusqu'à la prochaine trame, montrée et expliquée ---------- */
let step={on:false,f:{icmp:1,arp:1,dhcp:1,dns:1,stp:1,hsrp:1,ospf:1,rip:1,autre:1},cur:null,list:[],pend:[],seen:0,auto:null};
const FK=[['icmp','ICMP'],['arp','ARP'],['dhcp','DHCP'],['dns','DNS'],['stp','STP'],['hsrp','HSRP'],['ospf','OSPF'],['rip','RIP'],['autre','Autres']];
function fkind(f){if(f.type==='arp'||f.type==='stp'||f.type==='hsrp'||f.type==='ospf'||f.type==='rip')return f.type;if(f.type==='ip'){const P=f.ip;if(P.proto==='icmp')return'icmp';if(P.udp&&P.udp.dhcp)return'dhcp';if(P.udp&&P.udp.dns)return'dns'}return'autre'}
const macK=m=>m==='ffff.ffff.ffff'?'diffusion (tout le réseau)':/^0100\.5e/.test(m)?'multicast (un groupe d’appareils)':/^0180\.c2|^0100\.0ccc/.test(m)?'multicast des switchs (STP)':m==='p2p'?'aucune : liaison série':'';
const ipx=a=>a==null?'?':typeof a==='number'?ip.s(a):esc(a);
function fdesc(tr){const f=tr.f,k=fkind(f),A=net.devs[tr.from.d],B=net.devs[tr.to.d],nm=d=>d?esc(d.name):'?',L=[];let t='',why='';
 L.push(['Couche 2 · Ethernet',`MAC source <code>${f.src}</code> → MAC destination <code>${f.dst}</code>${macK(f.dst)?' = '+macK(f.dst):''}${f.tag!=null?`<br>Étiquette 802.1Q : <b>VLAN ${f.tag}</b> (sur un trunk)`:''}`]);
 if(f.type==='arp'){const a=f.arp;
  if(a.op===1){t='ARP · requête';why=`« Qui a l’adresse ${ip.s(a.tip)} ? Réponds à ${ip.s(a.sip)}. » Envoyée à tout le réseau : l’émetteur connaît l’adresse IP mais pas l’adresse MAC.`}
  else if(a.sip===a.tip){t='ARP gratuit';why=`Annonce « ${ip.s(a.sip)} est à ${a.smac} » sans qu’on l’ait demandé. HSRP l’envoie quand un routeur devient actif : les switchs apprennent où se trouve la MAC virtuelle.`}
  else{t='ARP · réponse';why=`« ${ip.s(a.sip)} est à l’adresse MAC ${a.smac}. » Les paquets IP peuvent maintenant partir.`}
  L.push(['ARP',`IP de l’émetteur ${ip.s(a.sip)} · IP cherchée ${ip.s(a.tip)}`])}
 else if(f.type==='ip'){const P=f.ip;L.push(['Couche 3 · IP',`IP source <b>${ip.s(P.src)}</b> → IP destination <b>${P.dst===0xFFFFFFFF?'255.255.255.255 (diffusion)':ip.s(P.dst)}</b> · TTL ${P.ttl}`]);
  if(P.proto==='icmp'){const c=P.icmp;t=c.type===8?'ICMP · Echo Request (ping)':c.type===0?'ICMP · Echo Reply':c.type===11?'ICMP · TTL dépassé':c.type===3?'ICMP · destination injoignable':'ICMP';
   why=c.type===8?`Un ping vers ${ip.s(P.dst)} : ${nm(A)} le fait suivre vers ${nm(B)}.`:c.type===0?`La réponse au ping repart vers ${ip.s(P.dst)}.`:c.type===11?'Un routeur a reçu un paquet dont le TTL tombait à 0 : il le jette et prévient l’émetteur (c’est ce qu’utilise tracert).':'Un routeur ne connaît pas de route vers la destination : il prévient l’émetteur.';
   L.push(['ICMP',`type ${c.type}${c.code?' · code '+c.code:''}${c.seq!=null?' · n° '+c.seq:''}`])}
  else if(P.udp&&P.udp.dhcp){const m=P.udp.dhcp;t='DHCP · '+m.op;
   why=({DISCOVER:'Le PC cherche un serveur DHCP : il s’adresse à tout le réseau (il n’a pas encore d’adresse : source 0.0.0.0).',OFFER:`Le serveur propose l’adresse ${m.yi||''}.`,REQUEST:`Le PC demande officiellement l’adresse ${m.req||''}.`,ACK:`Le serveur confirme : l’adresse ${m.yi||''} est attribuée pour la durée du bail.`,NAK:'Le serveur refuse la demande.',RELEASE:'Le PC rend son adresse.'})[m.op]||'';
   if(m.gi)why+=` Le message passe par l’agent de relais ${ip.s(m.gi)} (ip helper-address).`;L.push(['UDP',`port ${P.udp.sp} → port ${P.udp.dp} (67 = serveur DHCP, 68 = client)`])}
  else if(P.udp&&P.udp.dns){const q=P.udp.dns;t=q.resp?'DNS · réponse':'DNS · question';why=q.resp?(q.a!=null?`« ${esc(q.q)} a l’adresse ${ipx(q.a)}. »`:`Le serveur ne connaît pas le nom ${esc(q.q)}.`):`« Quelle est l’adresse de ${esc(q.q)} ? »`;L.push(['UDP',`port ${P.udp.sp} → port ${P.udp.dp} (53 = DNS)`])}
  else t='Paquet IP'}
 else if(f.type==='stp'){const b=f.stp;t=`STP · BPDU (VLAN ${b.v})`;why=`Message du Spanning Tree, envoyé toutes les 2 s par chaque port désigné : « le pont racine a la priorité ${b.root.p}, je suis à un coût ${b.cost} de lui ». Chaque switch compare et en déduit le rôle de ses ports.`;L.push(['BPDU',`racine ${b.root.p} / ${b.root.m} · coût ${b.cost} · pont émetteur ${b.br.p} / ${b.br.m} · port ${b.pid.join('.')}`])}
 else if(f.type==='hsrp'){const h=f.hsrp;t=`HSRP · Hello (groupe ${h.g})`;why=`${nm(A)} annonce toutes les 3 s : « je suis ${h.st}, priorité ${h.pri} ». Si l’actif se tait pendant 10 s, le Standby prend sa place.`;L.push(['IP / UDP',`${ip.s(h.ip)} → 224.0.0.2 · UDP 1985 · adresse virtuelle ${ipx(h.vip)}`])}
 else if(f.type==='ospf'){const o=f.ospf;t='OSPF · Hello';why=`${nm(A)} (router-id ${ip.s(o.rid)}) salue ses voisins OSPF de la zone ${o.area}, toutes les 10 s, et liste ceux qu’il entend déjà.`;L.push(['IP',`${ip.s(o.src)} → 224.0.0.5 (tous les routeurs OSPF)`])}
 else if(f.type==='rip'){const r=f.rip;t=`RIP v${r.v} · mise à jour`;why=`${nm(A)} envoie sa table de routage (${r.r.length} route${r.r.length>1?'s':''}) à ses voisins, toutes les 30 s.`;L.push(['IP / UDP',`${ip.s(r.src)} → ${r.v===2?'224.0.0.9':'255.255.255.255'} · UDP 520`])}
 return{k,t,why,L,from:nm(A)+' '+tr.from.p,to:nm(B)+' '+tr.to.p}}
function stepToggle(on){step.on=on==null?!step.on:on;if(step.auto){clearInterval(step.auto);step.auto=null}net.bpdu=step.on;
 const b=$('#smStep');if(b){b.classList.toggle('on',step.on);b.setAttribute('aria-pressed',step.on)}
 if(step.on){step.list=[];step.pend=[];step.cur=null;step.seen=net.trace.length?net.trace[net.trace.length-1].n:0;net.refresh();anims=[];toast('Pas à pas : le temps est arrêté. Lance un ping, puis « Trame suivante ».')}
 else{loop.l=performance.now();lastN=net.trace.length?net.trace[net.trace.length-1].n:0;toast('Retour au temps réel.')}
 drawStep()}
function stepCollect(){const tr=net.trace,nw=[];for(let i=tr.length-1;i>=0&&tr[i].n>step.seen;i--)nw.unshift(tr[i]);if(tr.length)step.seen=Math.max(step.seen,tr[tr.length-1].n);nw.forEach(x=>{if(step.f[fkind(x.f)])step.pend.push(x)})}
function stepNext(){if(!step.on)return;stepCollect();let n=0,msg='';const t0=net.t;
 while(!step.pend.length&&n<60000){const q=net.sch.q;if(!q.length){msg='Rien ne se passe sur le réseau : lance un ping depuis l’Invite de commandes d’un PC, puis « Trame suivante ».';break}
  if(q[0].t-t0>120000){msg='Aucune trame (avec ces filtres) dans les 2 prochaines minutes simulées.';break}net.sch.step();n++;stepCollect()}
 const x=step.pend.shift();if(x){step.cur=x;step.list.push(x);if(step.list.length>40)step.list.shift();anims=[{f:x.from.d,t:x.to.d,k:x.f.type,tag:x.f.tag,t0:performance.now(),slow:1}]}
 else{if(step.auto)stepAuto();toast(msg||'Pas d’autre trame pour l’instant.')}
 drawStep();drawLinks();drawDevs()}
function stepAuto(){if(step.auto){clearInterval(step.auto);step.auto=null}else{step.auto=setInterval(()=>{if(!step.on||!root||root.closest('[hidden]')){clearInterval(step.auto);step.auto=null;return}stepNext()},1300);stepNext()}drawStep()}
function drawStep(){const P=$('#smStepP');if(!P)return;P.hidden=!step.on;root.classList.toggle('stepping',step.on);if(!step.on)return;
 const c=step.cur&&fdesc(step.cur);
 P.innerHTML=`<div class="hd"><b>⏯ Pas à pas</b><span class="tm">⏱ ${(net.t/1000).toFixed(3).replace('.',',')} s</span><span class="sm-sp"></span><button class="sm-btn sm-go" id="smSNext">▶ Trame suivante</button><button class="sm-btn" id="smSAuto">${step.auto?'⏸ Pause':'⏵ Lecture'}</button><button class="sm-x" id="smSX" aria-label="Quitter le pas à pas">✕</button></div>
  <div class="fl">${FK.map(([k,n])=>`<button data-fk="${k}" class="${step.f[k]?'on':''}" aria-pressed="${!!step.f[k]}">${step.f[k]?'✓ ':''}${n}</button>`).join('')}</div>
  ${c?`<div class="cur"><p class="ti"><span class="sm-fk k-${c.k}">${c.k.toUpperCase()}</span> <b>${c.t}</b></p><p class="ft">${c.from} → ${c.to}</p><p class="why">${c.why}</p>
   <dl>${c.L.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`:`<p class="sm-mut">Le temps est arrêté. Lance une commande (ex. ping depuis l’Invite de commandes d’un PC), puis touche <b>Trame suivante</b> : chaque trame est montrée sur la carte, avec son contenu couche par couche. Les filtres cachent les protocoles qui ne t’intéressent pas (ils continuent de tourner).</p>`}
  ${step.list.length?`<details class="hist"><summary>Trames vues (${step.list.length})</summary><ol>${step.list.map((x,i)=>{const d=fdesc(x);return`<li><button data-sh="${i}" class="${x===step.cur?'on':''}">${(x.t/1000).toFixed(3)} s · ${d.t} · ${d.from} → ${d.to}</button></li>`}).join('')}</ol></details>`:''}`}


/* ---------- étape 6 : Diagnostiquer, pings entre tous les PC, labs guidés ---------- */
const LV={ko:['✗','Bloquant'],warn:['⚠','À vérifier'],info:['ℹ','Info']};
/* Étape 14 : vue couche 3 = les réseaux IP (bulles) reliés aux routeurs, et les voisins de routage */
function l3Model(N){const ip=S.ip,nets=new Map(),rts=[];
 for(const d of Object.values(N.devs)){let I=[];try{I=d.role&&d.role.l3?S.L3.ifs(N,d):[]}catch(e){I=[]}
  const isR=d.type==='router'||d.type==='mls';
  if(!isR){const a=d.role&&d.role.addr?d.role.addr(d):null;if(!a||a.a==null)continue;const k=ip.net(a.a,a.p)+'/'+a.p;const g=nets.get(k)||{n:ip.net(a.a,a.p),p:a.p,m:[],h:[]};g.h.push({d,a:a.a});nets.set(k,g);continue}
  const R={d,L:[]};rts.push(R);
  for(const i of I){if(i.a==null||i.lo&&false)continue;const k=ip.net(i.a,i.p)+'/'+i.p;const g=nets.get(k)||{n:ip.net(i.a,i.p),p:i.p,m:[],h:[]};g.m.push({d,i});nets.set(k,g);R.L.push({k,i})}}
 const nb=[];const name=a=>{for(const d of Object.values(N.devs)){try{if(d.role&&d.role.l3&&S.L3.ifs(N,d).some(i=>i.a===a))return d.name}catch(e){}}return ip.s(a)};
 for(const R of rts){const d=R.d;
  if(d.ospf)for(const x of Object.values(d.ospf.nb))if(x.st==='FULL')nb.push({p:'OSPF',a:d.name,b:name(x.a),i:x.i});
  if(d.eigrp)for(const x of Object.values(d.eigrp.nb))nb.push({p:'EIGRP',a:d.name,b:name(x.a),i:x.i});
  if(d.rip&&d.rip.db){const src=new Set();for(const r of Object.values(d.rip.db))if(r.nh!=null)src.add(r.nh);src.forEach(a=>nb.push({p:'RIP',a:d.name,b:name(a),i:''}))}}
 return{nets:[...nets.values()],rts,nb}}
function openL3(){const box=$('#smDg'),M=l3Model(net),ip=S.ip;
 const devs=Object.values(net.devs);if(!devs.length){toast('Le réseau est vide.');return}
 const xs=devs.map(d=>d.x),ys=devs.map(d=>d.y),x0=Math.min(...xs)-90,y0=Math.min(...ys)-70,W=Math.max(...xs)-x0+90,H=Math.max(...ys)-y0+70;
 const pos=g=>{const P=[...g.m.map(m=>m.d),...g.h.map(h=>h.d)];const cx=P.reduce((s,d)=>s+d.x,0)/P.length,cy=P.reduce((s,d)=>s+d.y,0)/P.length;
  if(g.m.length===1&&g.h.length){const r=g.m[0].d;return{x:(r.x+cx)/2+(cx-r.x)*.4,y:(r.y+cy)/2+(cy-r.y)*.4}}return{x:cx,y:cy+(g.m.length>=2&&!g.h.length?0:0)}};
 const G=M.nets.map(g=>Object.assign(g,{xy:pos(g)}));
 const col=g=>g.p>=30?'var(--sm-ser,#b07a2a)':g.h.length?'var(--sm-lan,#2f7d5b)':'var(--sm-tr,#4a6fa5)';
 let svg=`<svg class="l3-svg" style="aspect-ratio:${W}/${H};height:auto" viewBox="${x0} ${y0} ${W} ${H}" role="img" aria-label="Vue couche 3 : réseaux IP et routeurs">`;
 for(const g of G)for(const m of g.m)svg+=`<line x1="${m.d.x}" y1="${m.d.y}" x2="${g.xy.x}" y2="${g.xy.y}" class="l3-ln"/><text x="${(m.d.x*2+g.xy.x)/3}" y="${(m.d.y*2+g.xy.y)/3-4}" class="l3-if">${esc(m.i.n)} .${m.i.a&255}${m.i.up?'':' ✗'}</text>`;
 for(const g of G){const t=`${ip.s(g.n)}/${g.p}`,w=Math.max(96,t.length*7.4+16);svg+=`<g class="l3-net"><rect x="${g.xy.x-w/2}" y="${g.xy.y-17}" width="${w}" height="${g.h.length?44:34}" rx="17" style="stroke:${col(g)}"/><text x="${g.xy.x}" y="${g.xy.y+3}" class="l3-nt">${t}</text>${g.h.length?`<text x="${g.xy.x}" y="${g.xy.y+19}" class="l3-hs">${g.h.length} poste${g.h.length>1?'s':''}</text>`:''}</g>`}
 for(const R of M.rts)svg+=`<g class="l3-rt"><circle cx="${R.d.x}" cy="${R.d.y}" r="20"/><text x="${R.d.x}" y="${R.d.y+4}">${esc(R.d.name)}</text></g>`;
 svg+='</svg>';
 const rows=G.slice().sort((a,b)=>a.n-b.n).map(g=>`<tr><td><b>${ip.s(g.n)}/${g.p}</b></td><td>${g.m.map(m=>`${esc(m.d.name)} ${esc(m.i.n)} = ${ip.s(m.i.a)}`).join('<br>')||'—'}</td><td>${g.h.map(h=>`${esc(h.d.name)} = ${ip.s(h.a)}`).join('<br>')||'—'}</td></tr>`).join('');
 const nbs=M.nb.length?`<ul class="l3-nb">${M.nb.map(x=>`<li><b>${x.p}</b> : ${esc(x.a)} ↔ ${esc(x.b)}${x.i?` (${esc(x.i)})`:''}</li>`).join('')}</ul>`:'<p class="sm-mut">Aucun voisin de routage dynamique pour l’instant (pas de RIP, OSPF ou EIGRP, ou pas encore de Hello échangés).</p>';
 const lone=G.filter(g=>g.h.length&&!g.m.length);
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"></div><div class="sm-wh"><strong>🗺 Vue couche 3 (réseaux IP)</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="sm-mut">La carte normale montre les câbles (couche 1-2). Ici, on voit les <b>réseaux IP</b> : chaque bulle est un réseau (adresse/préfixe), chaque rond un routeur ; un trait = une interface du routeur dans ce réseau, avec son nom et le dernier nombre de son adresse. Les switchs disparaissent : ils ne font que relier les appareils d’un même réseau.</p>
  ${svg}${lone.length?`<p class="dg-warn">⚠ ${lone.map(g=>ip.s(g.n)+'/'+g.p).join(', ')} : des postes, mais aucun routeur dans ce réseau. Ils ne peuvent parler qu’entre eux (passerelle absente ou mal configurée).</p>`:''}
  <h4>Plan d’adressage lu sur le réseau</h4><table class="l3-tb"><thead><tr><th>Réseau</th><th>Routeurs (interface = adresse)</th><th>Postes</th></tr></thead><tbody>${rows}</tbody></table>
  <h4>Voisins de routage dynamique</h4>${nbs}</div>`;
 openOv(box);box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]'))closeOv(box)}}
/* Étape 15 : comparer ma config à la solution */
function openCmp(D,title,note){const box=$('#smDg');const tot={m:0,x:0};D.forEach(d=>{tot.m+=d.miss;tot.x+=d.extra});
 const ic={'=':['✓','pareil'],'-':['✗','manque'],'+':['➕','en trop'],'~':['≈','bloc à compléter']};
 const dev=d=>{const bad=d.miss+d.extra;const rows=d.rows.map(r=>`<div class="cm-r cm-${r.t==='-'?'m':r.t==='+'?'x':r.t==='~'?'p':'e'}${r.in?' cm-in':''}"><span class="cm-i" aria-label="${ic[r.t][1]}">${ic[r.t][0]}</span><code>${esc(r.l)}</code>${r.t==='-'?'<small>à ajouter</small>':r.t==='+'?'<small>pas dans la solution</small>':''}</div>`).join('');
  return`<details class="cm-dev"${bad?' open':''}><summary><b>${esc(d.name)}</b> ${bad?`<span class="dg-ko">✗ ${d.miss} manque${d.miss>1?'nt':''}</span> <span class="dg-warn">➕ ${d.extra} en trop</span>`:'<span class="dg-ok">✓ identique</span>'}${d.gone?' <span class="dg-ko">(appareil absent)</span>':''}</summary>
  <label class="cm-all"><input type="checkbox" data-cmall> Voir aussi les lignes identiques</label><div class="cm-lines">${rows}</div></details>`};
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"></div><div class="sm-wh"><strong>🔍 ${esc(title)}</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="dg-sum">${tot.m+tot.x?`<span class="dg-ko">✗ ${tot.m} ligne${tot.m>1?'s':''} qui manque${tot.m>1?'nt':''}</span><span class="dg-warn">➕ ${tot.x} en trop</span>`:'<span class="dg-ok">✓ Ta configuration est identique.</span>'}</p>
  <p class="sm-mut">✓ = pareil · ✗ = manque chez toi (à ajouter) · ➕ = chez toi mais pas dans la solution · ≈ = bloc (interface, routage…) présent mais incomplet. Les lignes en retrait sont comparées sans tenir compte de l’ordre. ${esc(note||'')}</p>
  ${D.map(dev).join('')}</div>`;
 openOv(box);box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}if(t.matches('[data-cmall]'))t.closest('.cm-dev').classList.toggle('cm-show',t.checked)}}
/* Étape 16 : documentation automatique */
function openDoc(){const box=$('#smDg');if(!Object.keys(net.devs).length){toast('Le réseau est vide.');return}const P=ST.p[ST.cur];const nm=(P&&P.n||'Mon réseau').replace(/^💥 Panne — /,'');
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"></div><div class="sm-wh"><strong>📄 Documenter mon réseau</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="sm-mut">L’appli écrit la documentation technique de ton réseau : schéma, matériel, câblage, plan d’adressage, VLAN, routage, tests de ping, configurations, et une fiche de départ pour ton dossier professionnel (les 5 rubriques du modèle). Ton réseau n’est pas modifié.</p>
  <div class="sm-row"><label>Titre <input id="dcT" value="${esc(nm)}" style="min-width:220px"></label><label><input type="checkbox" id="dcP" checked> Inclure le test des pings (quelques secondes)</label></div>
  <div class="sm-row"><button class="sm-btn sm-go" data-dcgo>📝 Générer</button></div><div id="dcOut"></div></div>`;
 openOv(box);let last=null;
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}
  if(t.closest('[data-dcgo]')){const z=$('#dcOut');z.innerHTML='<p class="sm-mut">⏳ Je prépare le document…</p>';setTimeout(()=>{try{last=S.DOC.build(net,{titre:$('#dcT').value.trim()||nm,pings:$('#dcP').checked})}catch(er){z.innerHTML='<p class="dg-ko">✗ Erreur pendant la génération : '+esc(er.message)+'</p>';return}
    z.innerHTML=`<p class="dg-ok">✓ Document prêt : ${last.info.dev} appareils${last.info.pings?`, ${last.info.pings[0]}/${last.info.pings[1]} pings réussis`:''}.</p>
    <div class="sm-row"><button class="sm-btn sm-go" data-dcdl>⬇️ Télécharger (.html)</button><button class="sm-btn" data-dcpr>🖨️ Imprimer / PDF</button><button class="sm-btn" data-dccp>📋 Copier la fiche du dossier pro</button></div>
    <iframe class="dc-fr" title="Aperçu du document" sandbox="allow-same-origin allow-modals"></iframe>`;$('.dc-fr').srcdoc=last.html},40);return}
  if(!last)return;const fn=($('#dcT').value.trim()||'reseau').replace(/[^\w\- ]+/g,'_').slice(0,60);
  if(t.closest('[data-dcdl]')){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([last.html],{type:'text/html'}));a.download=fn+' - documentation.html';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);return}
  if(t.closest('[data-dcpr]')){const f=$('.dc-fr');try{f.contentWindow.focus();f.contentWindow.print()}catch(er){toast('Impression impossible ici : télécharge le fichier puis imprime-le.')}return}
  if(t.closest('[data-dccp]')){(navigator.clipboard?navigator.clipboard.writeText(last.fiche):Promise.reject()).then(()=>toast('Fiche copiée : colle-la dans ton dossier professionnel, puis complète-la.'),()=>toast('Copie impossible : télécharge le document, la fiche est à la fin.'));return}}}
function openDiag(pa){const box=$('#smDg'),F=S.diag(net),n={ko:0,warn:0,info:0};F.forEach(f=>n[f.lvl]++);
 const it=f=>`<li class="dg-${f.lvl}"><span class="dg-ic" aria-label="${LV[f.lvl][1]}">${LV[f.lvl][0]}</span><div><b>${esc(f.t)}</b>${f.w?`<p>${f.w}</p>`:''}${f.f?`<p class="dg-fix"><span>Pour corriger :</span> ${f.f}</p>`:''}${f.id&&net.devs[f.id]?`<button class="sm-btn dg-open" data-dgo="${f.id}">Ouvrir ${esc(f.dev)}</button>`:''}</div></li>`;
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"></div><div class="sm-wh"><strong>🩺 Diagnostic du réseau</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="dg-sum">${F.length?`<span class="dg-ko">✗ ${n.ko} bloquant${n.ko>1?'s':''}</span><span class="dg-warn">⚠ ${n.warn} à vérifier</span><span class="dg-info">ℹ ${n.info} info</span>`:'<span class="dg-ok">✓ Aucune erreur trouvée dans la configuration.</span>'}</p>
  ${F.length?`<ul class="dg-list">${F.map(it).join('')}</ul>`:''}
  <div class="dg-pa"><div class="sm-row"><button class="sm-btn sm-go" data-pingall>📶 Tester les pings entre tous les PC</button>${S.WHY?'<button class="sm-btn" data-whyo>🤔 Pourquoi mon ping échoue ?</button>':''}</div><div id="smPA">${pa||'<p class="sm-mut">Fait un ping de chaque PC vers chaque autre, sur une copie du réseau (90 s simulées pour laisser DHCP, OSPF, STP… se mettre en place). Ton réseau n’est pas modifié.</p>'}</div></div>
  <p class="sm-mut dg-note">Le diagnostic lit la configuration et cherche les erreurs les plus fréquentes. Il ne voit pas tout : en cas de doute, vérifie avec <code>ping</code>, <code>show ip interface brief</code>, <code>show vlan brief</code>, <code>show ip route</code>.</p></div>`;
 openOv(box);
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}
  const o=t.closest('[data-dgo]');if(o){closeOv(box);openDev(o.dataset.dgo);return}
  if(t.closest('[data-whyo]')){openWhy();return}const wc=t.closest('[data-whyf]');if(wc){openWhy(wc.dataset.whyf,wc.dataset.whyd);return}
  if(t.closest('[data-pingall]')){const z=$('#smPA',box);z.innerHTML='<p class="sm-mut">⏳ Test en cours…</p>';setTimeout(()=>{z.innerHTML=pingTable(S.pingAll(net))},30)}}}
/* ---------- Pourquoi mon ping échoue ? (étape 12) ---------- */
function whyHtml(r){if(r.err)return`<p class="dg-sum"><span class="dg-ko">✗ ${esc(r.err)}</span></p>`;
 const I={ok:'✓',ko:'✗',i:'ℹ'};
 return`<p class="dg-sum">${r.real===true?'<span class="dg-ok">✓ Dans la simulation, ce ping réussit</span>':r.real===false?'<span class="dg-ko">✗ Dans la simulation, ce ping échoue</span>':''}${r.ok?'<span class="dg-ok">✓ Aller et retour possibles</span>':'<span class="dg-ko">✗ Le paquet est bloqué (voir ✗ ci-dessous)</span>'}</p>
 <ol class="wy-l">${r.steps.map(x=>x.lvl==='h'?`<li class="wy-h">${esc(x.t)}</li>`:`<li class="dg-${x.lvl==='i'?'info':x.lvl}"><span class="dg-ic">${I[x.lvl]}</span><div>${x.who?`<b>${esc(x.who)}</b> · `:''}${esc(x.t)}${x.fix?`<p class="dg-fix"><span>Pour corriger :</span> ${x.fix}</p>`:''}</div></li>`).join('')}</ol>
 <p class="sm-mut">Analyse faite sur une copie de ton réseau (60 s simulées). Elle suit les mêmes règles que le simulateur ; vérifie toujours dans le terminal avec la commande proposée.</p>`}
function openWhy(from,dst,N){N=N||net;const box=$('#smDg'),H=Object.values(N.devs).filter(d=>TYPES[d.type].role==='host');from=from||(H[0]&&H[0].id);
 const opts=Object.values(N.devs).flatMap(d=>{const L=d.role.l3?d.role.l3(N,d):[];return L.filter(i=>i.a!=null&&!i.lo).map(i=>[S.ip.s(i.a),d.name+(TYPES[d.type].role==='host'?'':' '+i.n)])});
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"></div><div class="sm-wh"><strong>🤔 Pourquoi mon ping échoue ?</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="sm-mut">Choisis le poste de départ et la destination : je suis le paquet saut par saut, à l’aller puis au retour, et je te dis où il est bloqué et pourquoi.</p>
  <div class="sm-row"><label class="pt-lab">De <select id="wyF">${H.map(d=>`<option value="${d.id}"${d.id===from?' selected':''}>${esc(d.name)}</option>`).join('')}</select></label>
  <label class="pt-lab">Vers <input id="wyD" list="wyL" value="${esc(dst||'')}" placeholder="adresse IP ou nom" autocapitalize="off" spellcheck="false"></label><datalist id="wyL">${opts.map(([a,nm])=>`<option value="${a}">${esc(nm)}</option>`).join('')}</datalist>
  <button class="sm-btn sm-go" data-wygo>Analyser</button></div><div id="wyRes"></div></div>`;
 openOv(box);const go=()=>{const z=$('#wyRes',box),f=$('#wyF',box).value,t=$('#wyD',box).value.trim();if(!t){z.innerHTML='<p class="sm-mut">Indique une destination.</p>';return}z.innerHTML='<p class="sm-mut">⏳ Je suis le paquet…</p>';setTimeout(()=>{let r;try{r=S.WHY(N,f,t)}catch(e){r={err:'Analyse impossible ('+e.message+')'}}z.innerHTML=whyHtml(r)},30)};
 $('#wyD',box).onkeydown=e=>{if(e.key==='Enter')go()};
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}if(t.closest('[data-wygo]'))go()};if(dst)go()}
function pingTable(P){const H=P.hosts;if(H.length<2)return'<p class="sm-mut">Il faut au moins 2 PC ou serveurs avec une adresse IP.</p>';
 const g=(a,b)=>P.R.find(r=>r.a===a&&r.b===b),ko=P.R.filter(r=>!r.ok),nm=id=>esc((H.find(h=>h.id===id)||{}).name);
 return`<p class="dg-sum">${ko.length?`<span class="dg-ko">✗ ${ko.length} ping${ko.length>1?'s':''} sur ${P.R.length} échoue${ko.length>1?'nt':''}</span>`:`<span class="dg-ok">✓ Les ${P.R.length} pings réussissent</span>`}</p>
 <div class="dg-mx"><table><thead><tr><th>de ↓ vers →</th>${H.map(h=>`<th>${esc(h.name)}<small>${h.a}</small></th>`).join('')}</tr></thead><tbody>${H.map(a=>`<tr><th>${esc(a.name)}</th>${H.map(b=>{if(a===b)return'<td class="me">—</td>';const r=g(a.id,b.id);return`<td class="${r.ok?'ok':'ko'}" title="${r.ok?'réussi':esc(r.why)+' — touche pour savoir pourquoi'}"${r.ok?'':` data-whyf="${a.id}" data-whyd="${b.a}" role="button" tabindex="0"`}>${r.ok?'✓':'✗'}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>
 ${ko.length?`<ul class="dg-pko">${ko.slice(0,12).map(r=>`<li>✗ ${nm(r.a)} → ${nm(r.b)} : ${esc(r.why||'échec')}</li>`).join('')}${ko.length>12?`<li>… et ${ko.length-12} autres</li>`:''}</ul><p class="sm-mut">Touche une case ✗ pour suivre le paquet saut par saut (🤔 Pourquoi ?).</p>`:''}`}
const LABS=S.LABS||[];
/* ---------- étape 7 : corriger un travail Packet Tracer (texte collé) ---------- */
const PTEX=`R1#show running-config
Building configuration...
hostname R1
!
interface GigabitEthernet0/0
 ip address 10.20.0.254 255.255.255.0
 duplex auto
 speed auto
!
interface GigabitEthernet0/1
 no ip address
 shutdown
!
end

R1#show arp
Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  10.20.0.254             -   0060.5C2B.1A01  ARPA   GigabitEthernet0/0
Internet  10.20.0.10              1   0001.6471.9C3D  ARPA   GigabitEthernet0/0

PC-X
C:\\>ipconfig /all

FastEthernet0 Connection:(default port)
   Physical Address................: 0001.6471.9C3D
   IPv4 Address....................: 10.20.0.10
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: ::
                                     10.20.0.254`;
function openPT(lid){const box=$('#smDg'),C=curLab();lid=lid!=null?lid:(C&&C.L?C.L.id:'');const txt=ST.ptText||'';const XL=C&&C.L&&C.L.exam?[C.L]:[],ALL=XL.concat(LABS);
 box.innerHTML=`<div class="sm-sheet sm-pts"><div class="sm-grab"></div><div class="sm-wh"><strong>📋 Corriger mon travail Packet Tracer</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="sm-mut">Tu fais le lab dans Packet Tracer, tu colles ici ce qu’affichent ses terminaux, et l’appli reconstruit ton réseau dans le simulateur pour le corriger. Aucun fichier .pkt n’est lu : seulement le texte.</p>
  <label class="pt-lab">Lab à corriger <select id="ptLab"><option value="">Aucun : juste diagnostiquer mon réseau</option>${ALL.map(l=>`<option value="${l.id}"${l.id===lid?' selected':''}>${l.lbl} · ${esc(l.t)}</option>`).join('')}</select></label>
  <details class="pt-guide"${txt?'':' open'}><summary>📝 Quoi copier dans Packet Tracer</summary><ol>
   <li><b>Noms</b> : donne aux équipements les noms du lab (<code>hostname R1</code> sur un routeur ; nom affiché pour un PC).</li>
   <li><b>Un ping depuis chaque PC</b> vers sa passerelle (ou un autre PC) : les switchs et routeurs notent alors où chaque PC est branché.</li>
   <li><b>Sur chaque routeur et switch</b> (onglet CLI) : <code>enable</code>, <code>terminal length 0</code> (pas de « --More-- »), puis
    <ul><li><code>show running-config</code> et <code>show cdp neighbors</code> (les câbles entre équipements Cisco) ;</li><li>switch : <code>show vlan brief</code> et <code>show mac address-table</code> ;</li><li>routeur : <code>show arp</code> ;</li><li>pour vérifier la sauvegarde : <code>show startup-config</code>.</li></ul></li>
   <li>Sélectionne le texte du CLI, copie-le et colle-le ci-dessous, appareil après appareil, <b>en gardant les lignes d’invite</b> (« R1#show running-config ») : c’est grâce à elles que l’appli sait quel appareil a affiché quoi.</li>
   <li><b>Pour chaque PC</b> : écris son nom sur une ligne, puis colle dessous ce qu’affiche <code>ipconfig /all</code> (Desktop → Command Prompt), avec la ligne <code>C:\\>ipconfig /all</code>.</li></ol>
   <details class="pt-ex"><summary>Voir un exemple de ce qu’il faut coller</summary><pre>${esc(PTEX)}</pre></details></details>
  <textarea id="ptTxt" class="pt-txt" spellcheck="false" autocapitalize="off" placeholder="Colle ici le texte de Packet Tracer…">${esc(txt)}</textarea>
  <div class="sm-row"><button class="sm-btn sm-go" data-ptgo>📋 Corriger</button><button class="sm-btn" data-ptclr>Effacer le texte</button></div>
  <div id="ptRes"></div></div>`;
 openOv(box);const ta=$('#ptTxt',box);ta.oninput=()=>{ST.ptText=ta.value;clearTimeout(openPT.h);openPT.h=setTimeout(saveST,600)};
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}
  if(t.closest('[data-ptecf]')&&openPT.res){const C2=curLab();if(C2&&C2.L.exam){closeOv(box);ecfFinish(C2,openPT.res,1)}return}
  if(t.closest('[data-ptclr]')){ta.value='';ST.ptText='';saveST();$('#ptRes',box).innerHTML='';return}
  if(t.closest('[data-ptgo]')){const z=$('#ptRes',box);if(!ta.value.trim()){z.innerHTML='<p class="dg-sum"><span class="dg-ko">✗ Rien à corriger : colle d’abord le texte de Packet Tracer.</span></p>';return}
   z.innerHTML='<p class="sm-mut">⏳ Je reconstruis ton réseau et je le fais tourner 2 minutes (simulées)…</p>';
   setTimeout(()=>{let r;const L=ALL.find(l=>l.id===$('#ptLab',box).value)||null;try{r=S.PT.correct(ta.value,L)}catch(err){z.innerHTML=`<p class="dg-sum"><span class="dg-ko">✗ Je n’arrive pas à lire ce texte (${esc(err.message)}).</span></p>`;return}openPT.r=r;z.innerHTML=ptReport(r,L);
   if(L&&L.exam&&C&&C.L===L&&!C.P.ecf.done&&r.tasks){const res=r.tasks.map(x=>x.st==='ok');z.insertAdjacentHTML('afterbegin',`<p class="ec-note ${S.ECF.note(L,res)>=10?'ok':'ko'}"><b>${S.ECF.note(L,res)}/20</b><span>Note de ton travail Packet Tracer (les critères « ? » comptent 0 : colle le texte qui manque).</span></p><div class="sm-row"><button class="sm-btn sm-go" data-ptecf>Enregistrer cette note et clore l’épreuve</button></div>`);openPT.res=res}z.scrollIntoView({behavior:'smooth',block:'start'})},40);return}
  const hb=t.closest('[data-pth]');if(hb){const li=hb.closest('li');li.querySelectorAll('.lb-h').forEach((x,i)=>{if(x.hidden&&!li.dataset.n)x.hidden=false});return}
  {const wc=t.closest('[data-whyf]');if(wc&&openPT.r){openWhy(wc.dataset.whyf,wc.dataset.whyd,openPT.r.net);return}}
  if(t.closest('[data-ptpa]')){const z=$('#ptPA',box);z.innerHTML='<p class="sm-mut">⏳ Test en cours…</p>';setTimeout(()=>{z.innerHTML=pingTable(S.pingAll(openPT.r.net))},30);return}
  const o=t.closest('[data-ptopen]');if(o&&openPT.r){const L=LABS.find(l=>l.id===o.dataset.ptopen);const id=newProject((L?'PT · '+L.lbl+' — '+L.t:'Packet Tracer · ')+(L?'':new Date().toLocaleDateString('fr-FR')),openPT.r.net.toJSON());closeOv(box);openProject(id);toast('Ton réseau Packet Tracer est ouvert dans le simulateur.')}}}
function ptReport(r,L){const I={ok:'✓',ko:'✗','?':'?',i:'ℹ'};let h=`<h3 class="pt-h">Résultat</h3><p class="dg-sum"><span class="dg-info">${r.count} appareil${r.count>1?'s':''} · ${r.links} câble${r.links>1?'s':''} retrouvé${r.links>1?'s':''}</span>`;
 if(r.tasks){const n=r.tasks.filter(t=>t.st==='ok').length,tot=r.tasks.filter(t=>t.st!=='i').length,q=r.tasks.filter(t=>t.st==='?').length;h+=`<span class="${n===tot?'dg-ok':'dg-ko'}">${n===tot?'✓':'✗'} ${n}/${tot} tâches justes</span>${q?`<span class="dg-warn">? ${q} à vérifier toi-même</span>`:''}`}
 h+='</p>';
 if(r.free&&r.free.length)h+=`<p class="pt-w">⚠ Appareils du lab que je n’ai pas trouvés dans le texte : <b>${r.free.map(esc).join(', ')}</b>. Vérifie leurs noms (hostname / nom du PC) ou colle leur texte.</p>`;
 if(r.miss&&r.miss.length)h+=`<p class="pt-w">⚠ Je ne sais pas où sont branchés : <b>${r.miss.map(esc).join(', ')}</b>. Colle <code>ipconfig /all</code> (adresse physique) et, après un ping depuis ces PC, la table MAC des switchs (<code>show mac address-table</code>) ou <code>show arp</code> du routeur.</p>`;
 if(r.tasks)h+=`<ol class="lb-tk pt-tk">${r.tasks.map(t=>`<li class="${t.st==='ok'?'ok':t.st==='?'?'q':''}"><span class="lb-ck" aria-label="${t.st}">${I[t.st]}</span><div><p>${esc(t.t)}</p>${t.st==='ko'?`<p class="lb-h" hidden>💡 ${esc(t.h)}</p><p class="lb-h lb-s" hidden>🔑 ${t.s}</p><button class="lb-hb" data-pth>Indice et solution</button>`:''}${t.st==='?'?`<p class="lb-h">${esc(t.why)}</p>`:''}</div></li>`).join('')}</ol>`;
 const F=S.diag(r.net).filter(f=>f.lvl!=='info'||!/non sauvegardée/.test(f.t));
 h+=`<h3 class="pt-h">🩺 Ce que le diagnostic voit dans ton réseau</h3>`+(F.length?`<ul class="dg-list">${F.map(f=>`<li class="dg-${f.lvl}"><span class="dg-ic">${LV[f.lvl][0]}</span><div><b>${esc(f.t)}</b>${f.w?`<p>${f.w}</p>`:''}${f.f?`<p class="dg-fix"><span>Pour corriger :</span> ${f.f}</p>`:''}</div></li>`).join('')}</ul>`:'<p class="dg-sum"><span class="dg-ok">✓ Aucune erreur trouvée.</span></p>');
 h+=`<div class="dg-pa"><div class="sm-row"><button class="sm-btn" data-ptpa>📶 Tester les pings entre tous les PC</button><button class="sm-btn sm-go" data-ptopen="${L?L.id:''}">🖧 Ouvrir mon réseau dans le simulateur</button></div><div id="ptPA"></div></div>`;
 if(r.notes.length||r.bad.length)h+=`<details class="pt-notes"><summary>Détails de la lecture (${r.notes.length+r.bad.length})</summary><ul>${r.notes.map(x=>`<li>${esc(x)}</li>`).join('')}${r.bad.slice(0,30).map(x=>`<li>Ligne non reprise : <code>${esc(x)}</code></li>`).join('')}</ul><p class="sm-mut">Une ligne non reprise est une commande que le simulateur ne connaît pas encore : elle est ignorée.</p></details>`;
 return h}

function curLab(){const P=ST.p&&ST.p[ST.cur];if(P&&P.rte&&S.ROUTES)return{P,L:S.ROUTES.gen(P.rte.seed,P.rte.niv)};if(P&&P.casse&&S.CASSE)return{P,L:{casse:1,id:'casse',lbl:'Dépannage',t:P.casse.src,tasks:[]}};if(P&&P.ecf&&S.ECF)return{P,L:S.ECF.gen(P.ecf.seed,P.ecf.size)};return P&&P.lab?{P,L:LABS.find(l=>l.id===P.lab)}:null}
/* ---------- Exercices de routes statiques ---------- */
function startRte(niv){if(!S.ROUTES)return;const seed=(Date.now()%1000000007)>>>0,L=S.ROUTES.gen(seed,niv);const id=newProject(`🛣 Routes — ${L.t}`,L.topo());Object.assign(ST.p[id],{rte:{seed,niv,t0:Date.now(),ck:0},ld:{},lsec:0,lmin:false});saveST();openProject(id);toast('Les interfaces sont prêtes : à toi d’ajouter les routes (ip route) sur chaque routeur.')}
function rteSol(r){return r.solDef?`<div class="rt-sol"><b>🔑 Deux solutions justes sur ${esc(r.nm)} (au bout de la ligne) :</b><p>Solution 1 — une route par réseau :</p>${r.solSpec.map(x=>`<code>${x}</code>`).join('')}<p>Solution 2 — une seule route par défaut :</p><code>${r.solDef[0]}</code></div>`:`<div class="rt-sol"><b>🔑 Ce qu’il fallait taper sur ${esc(r.nm)} :</b>${r.solSpec.map(x=>`<code>${x}</code>`).join('')}<p class="sm-mut">${esc(r.nm)} a deux voisins : une route précise par réseau (une route par défaut seule enverrait tout du même côté).</p></div>`}
function rteRow(x){const ok=x.lvl==='ok';return`<li class="${ok?'dg-ok':'dg-ko'}"><span class="dg-ic">${ok?'✓':'✗'}</span><div><p><b class="rt-b ${ok?'ok':'ko'}">${ok?'JUSTE':'FAUX'}</b> ${x.t}</p>${x.fix?`<p class="lb-h lb-s">🔧 À taper pour corriger : ${x.fix}</p>`:''}${x.alt?`<p class="lb-h">🔀 ${x.alt}</p>`:''}</div></li>`}
function rteHtml(R){const I={ok:'✓',ko:'✗',warn:'⚠',i:'ℹ'},C={ok:'dg-ok',ko:'dg-ko',warn:'dg-warn',i:'dg-info'};const bad=R.filter(r=>!r.ok).length;
 return`<p class="dg-sum">${bad?`<span class="dg-ko">✗ ${bad} routeur${bad>1?'s':''} à corriger</span>`:'<span class="dg-ok">✓ Tous les routeurs envoient chaque réseau du bon côté</span>'}</p>${R.map(r=>`<details class="cm-dev"${r.ok?'':' open'}><summary><b>${esc(r.nm)}</b> ${r.ok?'<span class="dg-ok">✓ JUSTE</span>':'<span class="dg-ko">✗ FAUX</span>'}</summary><ul class="dg-list">${r.rows.map(x=>rteRow(x)).join('')}</ul>${r.ok?'':rteSol(r)}</details>`).join('')}<p class="sm-mut">Pour retirer une route fausse : la même commande précédée de <code>no</code>. Vérifie ensuite avec <code>show ip route</code> (lignes S).</p>`}
function rteHist(){const H=(ST.rteH||[]).slice().reverse();return H.length?`<ul class="ec-hist">${H.slice(0,4).map(h=>`<li>Niveau ${h.n} · ${h.min} min · ${h.ck} correction${h.ck>1?'s':''} demandée${h.ck>1?'s':''} · ${new Date(h.d).toLocaleDateString('fr-FR')}</li>`).join('')}</ul>`:''}
/* ---------- ECF blanc (étape 10) ---------- */
const hm=ms=>{const s=Math.max(0,Math.round(ms/1000));return`${Math.floor(s/3600)} h ${String(Math.floor(s/60)%60).padStart(2,'0')} min`};
function ecfLeft(C){return C.L.dur*60000-(Date.now()-C.P.ecf.t0)}
function startEcf(size){if(!S.ECF)return;const seed=(Date.now()%1000000007)>>>0,L=S.ECF.gen(seed,size);const id=newProject(`ECF blanc — ${L.comp}`,L.topo());ST.p[id].ecf={seed,size,t0:Date.now()};ST.p[id].lmin=false;saveST();openProject(id);toast('ECF blanc lancé : lis tout le sujet avant de commencer. Bon courage !')}
/* 🛣 saisie des routes depuis le panneau (demande du 14/12/2026 : taper ses routes sans ouvrir chaque terminal) */
/* masques : « 255.255.255.128 » affiché avec son /25 (demande de Dimitri : retenir les /N en les voyant) ; le /N est en CSS (::after) pour ne pas être copié avec la commande */
function rteCidr(h){return String(h).replace(/\b255\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b(?![^<]*>)/g,(m)=>{const o=m.split('.').map(Number);if(o.some(x=>x>255))return m;const n=((o[0]<<24)|(o[1]<<16)|(o[2]<<8)|o[3])>>>0;const inv=(~n)>>>0;if(inv&(inv+1))return m;let b=0;for(let x=n;x;x=(x<<1)>>>0)b++;return`${m}<span class="rt-cidr" data-c="/${b}"></span>`})}
function rteNetEx(l){const a=S.ip.s(l.pa).split('.').map(Number),p=l.p,blk=2**(32-p),x=a[3],n=Math.floor(x/blk)*blk,b=n+blk-1,pre=a.slice(0,3).join('.');
 if(p===24)return`<p><b>Exemple avec ton exercice :</b> ${l.nm} a l’adresse ${a.join('.')} /24. En /24, les 3 premiers octets sont le réseau et le dernier octet est la machine : on remplace le dernier octet par 0 → réseau <b>${pre}.0</b>. Diffusion ${pre}.255, PC possibles de ${pre}.1 à ${pre}.254.</p>`;
 return`<p><b>Exemple avec ton exercice :</b> ${l.nm} a l’adresse <b>${a.join('.')} /${p}</b>.</p><ol class="rt-ex"><li>/${p} → masque 255.255.255.${256-blk}.</li><li>Taille du bloc : 256 − ${256-blk} = <b>${blk}</b>. Les réseaux commencent donc à 0, ${blk}, ${2*blk}, ${3*blk}${256/blk>4?'…':''} (on compte de ${blk} en ${blk}).</li><li>Dernier octet de l’adresse : ${x}. Le plus grand multiple de ${blk} qui ne dépasse pas ${x} est <b>${n}</b> (${n/blk} × ${blk}).</li><li>Réseau : <b>${pre}.${n}</b> /${p}. Diffusion : ${pre}.${b} (début du bloc suivant − 1). PC possibles : de ${pre}.${n+1} à ${pre}.${b-1}.</li></ol><p>C’est ce réseau, <b>${pre}.${n}</b>, qu’on écrit dans <code>ip route ${pre}.${n} 255.255.255.${256-blk} …</code>, jamais l’adresse du PC.</p>`}
function rteMemo(L){const R=[24,25,26,27,28,29,30].map(p=>{const blk=2**(32-p),last=256-blk;return`<tr><td><b>/${p}</b></td><td>255.255.255.${last}</td><td>${blk}</td><td>${blk-2}</td></tr>`}).join('');
 return`<details class="rt-bd"><summary>📏 Mémo des masques (/24 à /30)</summary><table class="ec-plan"><thead><tr><th>/N</th><th>Masque</th><th>Adresses</th><th>PC possibles</th></tr></thead><tbody>${R}</tbody></table>
 <p class="sm-mut">/N = nombre de bits à 1 dans le masque. /24 = 3 octets à 255 (3 × 8 = 24). Chaque bit de plus coupe le réseau en deux : /25 = 128 adresses, /26 = 64, /27 = 32… Taille du bloc = 256 − dernier octet du masque (256 − 192 = 64 pour /26). PC possibles = adresses − 2 (l’adresse du réseau et celle de diffusion). /30 = 2 adresses utiles : juste ce qu’il faut pour relier 2 routeurs.</p>
 <p><b>🧭 Trouver le réseau quand on a une adresse et son /N</b></p><ol class="rt-ex"><li>Le /N donne le masque (tableau ci-dessus).</li><li>Taille du bloc = 256 − dernier octet du masque.</li><li>Les réseaux commencent aux multiples de cette taille : 0, taille, 2 × taille…</li><li>Le réseau est le plus grand multiple qui ne dépasse pas le dernier octet de l’adresse. La diffusion est juste avant le réseau suivant.</li></ol>${L&&L.lans.length?rteNetEx(L.lans.find(l=>l.p>24)||L.lans[0]):''}</details>`}
function rteDv(C){const rs=C.L.rs;let v=C.P.rte.dv;if(!rs.some(r=>r.id===v))v=rs[0].id;return v}
function rteCmd(r){return`ip route ${S.ip.s(r.n)} ${S.ip.s(S.ip.pMask(r.p))}${r.ifn?' '+r.ifn:''}${r.nh!=null?' '+S.ip.s(r.nh):''}${r.ad&&r.ad!==1?' '+r.ad:''}`}
function rteList(C){const d=net.devs[rteDv(C)],R=(d&&d.cfg.run.routes)||[];const CK=R.length?S.ROUTES.check(C.L,net).find(r=>r.nm===d.name):null;return R.length?`<ul class="rt-ls">${R.map((r,i)=>{const x=CK&&CK.rows.find(y=>y.k===i),ok=x&&x.lvl==='ok';return`<li><b class="rt-b ${ok?'ok':'ko'}">${ok?'✓ JUSTE':'✗ FAUX'}</b><code>${rteCidr(esc(rteCmd(r)))}</code><button class="lb-hb" data-rtdel="${i}">✕ retirer</button></li>`}).join('')}</ul>`:'<p class="sm-mut">Aucune route tapée sur ce routeur pour l’instant.</p>'}
function rteTy(C){const L=C.L,dv=rteDv(C),R=L.rs.find(r=>r.id===dv);
 const nets=[['0.0.0.0','0.0.0.0','0.0.0.0 — route par défaut (tout le reste)']].concat(L.lans.map(l=>[S.ip.s(l.n),S.ip.s(S.ip.pMask(l.p)),`${S.ip.s(l.n)} /${l.p} — réseau de ${l.nm}`]),L.links.map(l=>[S.ip.s(l.n),'255.255.255.252',`${S.ip.s(l.n)} /30 — liaison ${L.rs[l.i].nm}–${L.rs[l.i+1].nm}`]));
 const nhs=[];for(const r of L.rs)for(const p of Object.keys(r.ifs).sort())nhs.push([r.ifs[p].ip,`${r.ifs[p].ip} — ${r.nm} ${p}`]);
 return`<div class="rt-ty" id="rtTy"><b>⌨️ Taper mes routes</b>
 <div class="rt-tabs" role="tablist">${L.rs.map(r=>`<button class="sm-btn${r.id===dv?' sm-go':''}" data-rtdv="${r.id}" role="tab" aria-selected="${r.id===dv}">${r.nm}</button>`).join('')}</div>
 <p class="sm-mut">Routes de <b>${R.nm}</b> (déjà branché sur : ${Object.keys(R.ifs).sort().map(p=>esc(p+' '+R.ifs[p].ip)).join(', ')}) :</p>
 <div id="rtLs">${rteList(C)}</div>
 <div class="rt-in"><span class="rt-pr">${R.nm}(config)#</span><input id="rtIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ip route réseau masque prochain-saut"><button class="sm-btn sm-go" data-rtadd>Entrée</button></div>
 <details class="rt-bd"><summary>🧱 M’aider à écrire la commande</summary>
  <label>1. Réseau à joindre <select id="rtN">${nets.map(x=>`<option value="${x[0]} ${x[1]}">${esc(x[2])}</option>`).join('')}</select></label>
  <label>2. Prochain saut (adresse du voisin) <select id="rtH">${nhs.map(x=>`<option value="${x[0]}">${esc(x[1])}</option>`).join('')}</select></label>
  <p class="sm-mut">Le masque est mis tout seul (celui du plan d’adressage, regarde son /N dans la liste). Le prochain saut doit être l’adresse du <b>voisin</b>, dans un réseau branché sur ${R.nm}.</p>
  <button class="sm-btn" data-rtbuild>➡ Écrire la commande dans la ligne</button></details>
 <div id="rtOut" aria-live="polite"></div></div>`}
function rteRun(id,line){const d=net.devs[id];if(!d)return null;const old=d.cli,out=[];let r={};d.cli={mode:'off',h:[]};
 const c={net,d,out:s=>out.push(...String(s).split('\n')),ask:(p,cb)=>{c.q=cb},coach:()=>{},busy:()=>{},changed:()=>{}};
 try{IOS.exec(c,'');for(const l of ['enable','configure terminal']){IOS.exec(c,l);if(c.q){c.q('');c.q=null}}out.length=0;r=IOS.exec(c,line)||{};if(c.q){c.q('');c.q=null}IOS.exec(c,'end')}finally{d.cli=old}
 const T=TERM[id];if(T&&T.out){T.out.push(d.name+'(config)#'+line,...out.filter(x=>x.trim()))}
 commit();const o=out.filter(x=>x.trim()&&!/^%SYS|configured from/i.test(x));return{out:o,fr:r.fr||'',ok:!!r.ok&&!o.some(x=>/^\s*%/.test(x))}}
function rteSend(C,line){line=line.trim();if(!line)return;const z=$('#rtOut'),dv=rteDv(C),nm=net.devs[dv].name;
 if(/^(en|enable|conf|configure|end|exit)\b/i.test(line)){z.innerHTML=`<p class="lb-h">ℹ Pas besoin ici : cette ligne est déjà en mode configuration (<code>${esc(nm)}(config)#</code>). Tape directement <code>ip route …</code>.</p>`;return}
 const d=net.devs[dv],before=(d.cfg.run.routes||[]).map(rteCmd);const R=rteRun(dv,line);let h;
 if(!R.ok&&window.TSSRFat)window.TSSRFat(false);if(!R.ok)h=`<div class="rt-v ko"><b class="rt-b ko">✗ FAUX</b> <code>${esc(line)}</code></div><p>${esc(nm)} a refusé la commande (message du routeur ci-dessous).</p>${R.out.length?`<pre class="rt-pre">${esc(R.out.join('\n'))}</pre>`:''}${R.fr?`<p class="lb-h">💬 ${R.fr}</p>`:''}<p class="lb-h">✍ Forme attendue : <code>ip route ADRESSE-DU-RÉSEAU MASQUE ADRESSE-DU-VOISIN</code> (3 valeurs après <code>ip route</code>).</p>`;
 else{const CK=S.ROUTES.check(C.L,net).find(r=>r.nm===nm),now=(d.cfg.run.routes||[]).map(rteCmd);let k=now.findIndex(c=>!before.includes(c));const dup=k<0;if(dup)k=now.findIndex(c=>c.replace(/\s+/g,' ')===line.replace(/\s+/g,' '));
  const x=CK&&CK.rows.find(r=>r.k===k),ok=x&&x.lvl==='ok';if(window.TSSRFat&&!dup)window.TSSRFat(ok);const left=CK?CK.rows.filter(r=>r.k==null&&r.lvl==='ko').length:0,bad=CK?CK.rows.filter(r=>r.k!=null&&r.lvl!=='ok').length:0;
  h=x?`<div class="rt-v ${ok?'ok':'ko'}"><b class="rt-b ${ok?'ok':'ko'}">${ok?'✓ JUSTE':'✗ FAUX'}</b></div>${dup?'<p class="sm-mut">(Cette route était déjà tapée.)</p>':''}<p>${x.t}</p>${x.fix?`<p class="lb-h lb-s">🔧 À taper pour corriger : ${x.fix}</p>`:''}${x.alt?`<p class="lb-h">🔀 ${x.alt}</p>`:''}`:`<p>${esc(line)}</p>`;
  h+=CK?(CK.ok?`<p class="rt-v ok">🎉 ${esc(nm)} est terminé : toutes ses routes sont justes.${C.L.rs.length>1?' Passe au routeur suivant.':''}</p>`:`<p class="sm-mut">${esc(nm)} : ${bad?`${bad} route${bad>1?'s':''} fausse${bad>1?'s':''} à retirer (✕ retirer), `:''}${left?`encore ${left} route${left>1?'s':''} à taper`:'plus aucune route à taper'}.</p>`):''}
 z.innerHTML=rteCidr(h);$('#rtLs').innerHTML=rteList(C);if(R.ok){const i=$('#rtIn');if(i){i.value='';i.focus()}}}
function ecfPlan(L){return`<table class="ec-plan"><thead><tr><th>Appareil</th><th>Interface</th><th>Adresse</th><th>Masque</th><th>Passerelle</th></tr></thead><tbody>${L.plan.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
function ecfPanel(C){const L=C.L,E=C.P.ecf,T=L.ticket,done=E.done,left=ecfLeft(C);
 const head=`<div class="hd"><b>🎓 ECF blanc · ${esc(L.comp)}</b><span class="lb-pr ec-tm">${done?done.note+'/20':left>0?'⏱ '+hm(left):'⏰ temps écoulé'}</span><button class="sm-x" data-lmin aria-label="${C.P.lmin?'Agrandir':'Réduire'} le panneau">${C.P.lmin?'▴':'▾'}</button></div>`;
 const sujet=open=>`<details class="ms-tk"${open?' open':''}><summary>📄 Sujet · ${esc(T.prio)}</summary><p>${esc(T.ctx)}</p><b>Travail demandé</b><ul>${T.demande.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><b>Plan d’adressage</b>${ecfPlan(L)}<b>Consignes</b><ul>${T.contraintes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p class="ms-pt">🖥️ Dans Packet Tracer : ${esc(T.pt)}</p></details>`;
 if(!done)return head+`<div class="lb-body">${sujet(true)}<p class="ms-rc">📋 Barème (${L.tasks.length} critères, note sur 20) — rien ne se coche pendant l’épreuve :</p><ol class="lb-tk ec-bar">${L.tasks.map(t=>`<li><span class="lb-ck">◯</span><div><p>${esc(t.t)} <small class="ec-pt">${t.pts} pt${t.pts>1?'s':''}</small></p></div></li>`).join('')}</ol>
  <div class="sm-row lb-ft"><button class="sm-btn sm-go" data-ecfgo>✅ Terminer et corriger</button><button class="sm-btn" data-lpt>📋 Je l’ai fait dans Packet Tracer</button><button class="sm-btn" data-ecfnew="${L.size}">↺ Autre sujet</button></div></div>`;
 const ok=done.res.filter(Boolean).length;
 return head+`<div class="lb-body"><div class="ec-note ${done.note>=10?'ok':'ko'}"><b>${done.note}/20</b><span>${done.note>=10?'✓ Au-dessus de la moyenne':'✗ En dessous de la moyenne'} · ${ok}/${L.tasks.length} critères · ${done.min} min${done.pt?' · corrigé depuis Packet Tracer':''}</span></div>
  <ol class="lb-tk">${L.tasks.map((t,i)=>`<li class="${done.res[i]?'ok':'ec-ko'}"><span class="lb-ck">${done.res[i]?'✓':'✗'}</span><div><p>${esc(t.t)} <small class="ec-pt">${done.res[i]?t.pts:0}/${t.pts}</small></p>${done.res[i]?'':`<p class="lb-h lb-s">🔑 ${t.h2}</p>`}</div></li>`).join('')}</ol>
  <p>À retenir :</p><ul>${L.recap.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${sujet(false)}
  <div class="sm-row lb-ft">${S.CMP?'<button class="sm-btn" data-cmp>🔍 Comparer ma config à la solution</button>':''}<button class="sm-btn sm-go" data-ecfnew="court">Nouveau sujet court (1 h 30)</button><button class="sm-btn" data-ecfnew="complet">Nouveau sujet complet (3 h 30)</button></div></div>`}
function ecfFinish(C,res,pt){const L=C.L,E=C.P.ecf,note=S.ECF.note(L,res),min=Math.round((Date.now()-E.t0)/60000);E.done={res,note,min,pt:!!pt,at:Date.now()};
 ST.ecfH=(ST.ecfH||[]).concat([{d:Date.now(),c:L.comp,s:L.size,n:note,min}]).slice(-20);saveST();drawLab();toast(`ECF blanc corrigé : ${note}/20`)}
/* ---------- Casse mon réseau (étape 11) ---------- */
function startCasse(src,k){if(!S.CASSE)return;toast('⏳ Je cache les pannes et je vérifie qu’elles cassent bien quelque chose…');
 setTimeout(()=>{let j0,lbl,pw='';if(src==='cur'){const P=ST.p[ST.cur];if(!P){toast('Ouvre d’abord un projet.');return}j0=net.toJSON();lbl=P.n.replace(/^💥 Panne — /,'')}
  else{const L=S.ECF.gen((Date.now()%1000000007)>>>0,src);const N=S.Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);j0=N.toJSON();lbl=L.comp;pw='Mots de passe des équipements : enable secret « cisco », console « tssr ».'}
  const seed=(Date.now()*7%1000000007)>>>0,r=S.CASSE.make(j0,k,seed);
  if(!r){toast('Ton réseau doit d’abord marcher : au moins un ping réussi entre deux appareils, et une panne possible à cacher.');return}
  const id=newProject('💥 Panne — '+lbl,r.j);ST.p[id].casse={src:lbl,F:r.F,base:r.base,t0:Date.now(),h:{},pw,k:r.F.length,sol:S.CMP?S.CMP.snap(S.Net.from(j0)):null};saveST();openProject(id);
  toast(`💥 ${r.F.length} panne${r.F.length>1?'s':''} cachée${r.F.length>1?'s':''}. À toi de les trouver !`)},60)}
function casseSig(C){return C.P.casse.F.map(f=>S.CASSE.fixed(net,f)?1:0).join('')}
function cassePanel(C){const X=C.P.casse,F=X.F,st=F.map(f=>S.CASSE.fixed(net,f)),n=st.filter(Boolean).length,min=Math.round(((X.end||Date.now())-X.t0)/60000);
 return`<div class="hd"><b>💥 Dépannage · ${esc(X.src)}</b><span class="lb-pr">${n}/${F.length}</span><button class="sm-x" data-lmin aria-label="${C.P.lmin?'Agrandir':'Réduire'} le panneau">${C.P.lmin?'▴':'▾'}</button></div>
 <div class="lb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${F.length}" aria-valuenow="${n}"><i style="width:${100*n/F.length}%"></i></div><div class="lb-body">
 ${X.done?`<div class="lb-win"><b>🎉 Réseau réparé !</b><p class="sm-mut">${min} min · ${Object.values(X.h).filter(Boolean).length} indice(s)</p><ul>${F.map(f=>`<li>${esc(S.CASSE.txt(f,'t'))}</li>`).join('')}</ul><div class="sm-row"><button class="sm-btn sm-go" data-casnew>💥 Nouvelles pannes</button><button class="sm-btn" data-lall>Tous les labs</button></div></div>`:''}
 <details class="lb-no"${X.done?'':' open'}><summary>📘 La méthode</summary><p>${F.length} panne${F.length>1?'s':''} ${F.length>1?'ont été cachées':'a été cachée'} dans un réseau qui marchait. Cherche-les comme en entreprise : pars du symptôme (quel ping échoue ?) puis remonte les couches du modèle OSI, du bas vers le haut.</p><ol><li>Câbles et voyants (couche 1)</li><li>Adresse IP, masque, passerelle des postes (ipconfig)</li><li>VLAN et trunks (show vlan brief, show interfaces trunk)</li><li>Interfaces et routes des routeurs (show ip interface brief, show ip route)</li><li>Services : DHCP, NAT</li></ol>${X.pw?`<p class="sm-mut">🔑 ${esc(X.pw)}</p>`:''}<p class="sm-mut">Le compteur ${n}/${F.length} avance quand une panne est réparée.</p></details>
 <ol class="lb-tk">${F.map((f,i)=>{const h=X.h[i]||0,ok=st[i];return`<li class="${ok?'ok':''}"><span class="lb-ck">${ok?'✓':'◯'}</span><div><p>${ok||h>1||X.done?esc(S.CASSE.txt(f,'t')):'Panne '+(i+1)+' : cachée'}</p>${!ok&&!X.done?`${h>0?`<p class="lb-h">💡 ${S.CASSE.txt(f,'h1')}</p>`:''}${h>1?`<p class="lb-h lb-s">🔑 ${S.CASSE.txt(f,'h2')}</p>`:''}${h<2?`<button class="lb-hb" data-cah="${i}">${h?'Voir la panne et la correction':'Indice'}</button>`:''}`:''}</div></li>`}).join('')}</ol>
 <div id="casRes"></div>
 <div class="sm-row lb-ft">${X.done?'':'<button class="sm-btn sm-go" data-casv>🔎 Vérifier mon réseau</button>'}<button class="sm-btn" data-ldiag>🩺 Diagnostiquer</button>${X.sol?`<button class="sm-btn" data-cmp>🔍 Comparer à la config d’origine${X.done?'':' (révèle les pannes)'}</button>`:''}${X.done?'':'<button class="sm-btn" data-casnew>💥 Autres pannes</button>'}</div></div>`}
function casseHist(){const H=(ST.casH||[]).slice().reverse();return H.length?`<ul class="ec-hist">${H.slice(0,4).map(h=>`<li>${h.k} panne${h.k>1?'s':''} · ${h.min} min · ${h.h} indice(s) · ${new Date(h.d).toLocaleDateString('fr-FR')}</li>`).join('')}</ul>`:''}
function ecfHist(){const H=(ST.ecfH||[]).slice().reverse();return H.length?`<ul class="ec-hist">${H.slice(0,6).map(h=>`<li><b>${h.n}/20</b> · ${esc(h.c)} · ${h.s==='complet'?'complet':'court'} · ${h.min} min · ${new Date(h.d).toLocaleDateString('fr-FR')}</li>`).join('')}</ul>`:''}
function openLabs(){const box=$('#smDg'),done=ST.labs||{};let niv='';openLabs.mh=0;
 box.innerHTML=`<div class="sm-sheet sm-labs"><div class="sm-grab"></div><div class="sm-wh"><strong>🎯 Labs guidés</strong><button class="sm-x" data-close aria-label="Fermer">✕</button></div>
  <p class="sm-mut">Chaque lab ouvre un nouveau projet déjà câblé. Tu configures, et chaque tâche se coche toute seule quand elle est juste. Indices et solution si tu bloques.</p><div class="sm-row"><button class="sm-btn sm-go" data-ptopenbox>📋 Corriger mon travail Packet Tracer</button></div>
  ${S.ROUTES?`<div class="ec-box"><b>🛣 Exercices de routes statiques</b><p class="sm-mut">Un réseau de routeurs tiré au hasard, déjà adressé : tu ajoutes les <code>ip route</code> sur chaque routeur. « Corriger mes routes » explique chaque erreur et donne la solution. Un nouveau réseau à chaque fois.</p><div class="sm-row"><label class="pt-lab">Niveau <select id="rteN">${S.ROUTES.NIV.slice(1).map((x,i)=>`<option value="${i+1}"${i+1===(ST.rteN||1)?' selected':''}>${i+1} · ${x.d} — ${x.t}</option>`).join('')}</select></label><button class="sm-btn sm-go" data-rte>Nouvel exercice</button></div>${rteHist()}</div>`:''}
  ${S.CASSE?`<div class="ec-box"><b>💥 Casse mon réseau</b><p class="sm-mut">L’appli cache des pannes dans un réseau qui marche ; tu les retrouves avec ping, ipconfig et les commandes show. Indice possible, puis la solution.</p><div class="sm-row"><label class="pt-lab">Pannes <select id="casK"><option value="1">1</option><option value="2" selected>2</option><option value="3">3</option></select></label><button class="sm-btn sm-go" data-casse="court">Réseau d’entreprise simple</button><button class="sm-btn" data-casse="complet">Réseau à deux sites</button>${ST.p[ST.cur]?'<button class="sm-btn" data-casse="cur">Mon projet ouvert</button>':''}</div>${casseHist()}</div>`:''}
  ${S.ECF?`<div class="ec-box"><b>🎓 ECF blanc</b><p class="sm-mut">Un sujet tiré au hasard, chronométré, sans indice : tu configures (ici ou dans Packet Tracer), puis tu obtiens une note sur 20 et la correction de chaque critère.</p><div class="sm-row"><button class="sm-btn sm-go" data-ecf="court">Sujet court · 1 h 30</button><button class="sm-btn" data-ecf="complet">Sujet complet · 3 h 30</button></div>${ecfHist()}</div>`:''}
  <div class="lb-list">${LABS.map(l=>{let h='';if(l.mission&&!openLabs.mh){openLabs.mh=1;h+=`<h3 class="ms-h">💼 Missions en entreprise</h3><p class="sm-mut">Un ticket ou un cahier des charges, comme au travail : de stagiaire à professionnel. Moins de guidage, des contraintes à respecter, une recette (les tests de validation) et ta fiche d'intervention à rédiger. ★★★ = sans indice et dans le temps conseillé.</p>`}h+=l.niv!==niv?`<h4>${(niv=l.niv)}</h4>`:'';const st=(ST.mst||{})[l.id];return h+`<button class="lb-it${done[l.id]?' done':''}" data-lab="${l.id}"><span class="lb-n">${done[l.id]?'✓':(l.mission?'M'+l.n:l.n)}</span><span class="lb-t"><b>${esc(l.t)}</b><small>${l.mission?esc(l.ticket.de)+' · ':''}${l.tasks.length} ${l.mission?'critères':'tâches'} · ~${l.dur} min${l.hc?' · hors cours':''}${done[l.id]?' · réussi':''}${st?' · '+'★'.repeat(st)+'☆'.repeat(3-st):''}</small></span><span class="lb-go">›</span></button>`}).join('')}</div></div>`;openLabs.mh=0;
 openOv(box);
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}if(t.closest('[data-ptopenbox]')){openPT('');return}if(t.closest('[data-rte]')){const k=+($('#rteN',box)||{}).value||1;ST.rteN=k;closeOv(box);startRte(k);return}const cs=t.closest('[data-casse]');if(cs){const k=+($('#casK',box)||{}).value||2;closeOv(box);startCasse(cs.dataset.casse,k);return}const ef=t.closest('[data-ecf]');if(ef){closeOv(box);startEcf(ef.dataset.ecf);return}const b=t.closest('[data-lab]');if(b){closeOv(box);startLab(b.dataset.lab)}}}
function startLab(lid){const L=LABS.find(l=>l.id===lid);if(!L)return;const id=newProject(`${L.lbl} — ${L.t}`,L.topo());ST.p[id].lab=L.id;ST.p[id].ld={};ST.p[id].lsec=0;ST.p[id].lmin=false;saveST();openProject(id);toast(L.mission?'Mission ouverte : lis le ticket dans le panneau.':'Lab ouvert : suis les tâches dans le panneau.')}
function labOk(C,i){const t=C.L.tasks[i];if(C.P.ld[i])return true;if(t.after!=null&&!C.P.ld[t.after])return false;try{return!!t.ok(net)}catch(e){return false}}
function labTick(){const C=curLab();if(!C||!C.L)return;
 if(C.L.casse){const g=casseSig(C);if(g!==labTick.cs){const prev=labTick.cs;labTick.cs=g;if(prev&&prev.length===g.length&&g.split('').some((x,i)=>x==='1'&&prev[i]==='0'))toast('✓ Une panne est réparée !');drawLab()}return}
 if(C.L.exam){if(!C.P.ecf.done){const m=$('#smLabP .ec-tm'),l=ecfLeft(C);if(m)m.textContent=l>0?'⏱ '+hm(l):'⏰ temps écoulé';if(l<=0&&!C.P.ecf.over){C.P.ecf.over=1;saveST();toast('⏰ Temps écoulé : clique sur « Terminer et corriger ».')}}return}
 C.P.ld=C.P.ld||{};let ch=false;
 if(C.L.mission&&!(ST.labs||{})[C.L.id]&&!document.hidden){C.P.lsec=(C.P.lsec||0)+.5;if(C.P.lsec%30===0){ch=true;const m=$('#smLabP .ms-tm');if(m)m.textContent=msTime(C)}}
 const st=C.L.tasks.map((t,i)=>{const ok=labOk(C,i);if(ok&&t.stick&&!C.P.ld[i]){C.P.ld[i]=1;ch=true}return ok});
 const sig=st.join('');if(sig!==labTick.sig){const prev=labTick.sig;labTick.sig=sig;
  if(prev&&prev.length===sig.length){const k=st.findIndex((x,i)=>x&&prev[i]==='f');if(k>=0)toast('✓ Tâche '+(k+1)+' réussie !')}
  if(C.L.rte&&st.every(Boolean)&&!C.P.rte.done){C.P.rte.done=Date.now();ST.rteH=(ST.rteH||[]).concat([{d:Date.now(),n:C.L.niv,min:Math.round((Date.now()-C.P.rte.t0)/60000),ck:C.P.rte.ck||0}]).slice(-20);ch=true;toast('🎉 Routes justes : tous les PC se joignent !')}
  if(!C.L.rte&&st.every(Boolean)&&!(ST.labs||{})[C.L.id]){ST.labs=ST.labs||{};ST.labs[C.L.id]=1;ch=true;if(C.L.mission){const k=msStars(C);C.P.lstar=k;ST.mst=ST.mst||{};ST.mst[C.L.id]=Math.max(ST.mst[C.L.id]||0,k);toast('🎉 Mission réussie ! '+'★'.repeat(k))}else toast('🎉 Lab réussi !')}
  drawLab(st)}
 if(ch)saveST()}
const msTime=C=>{const m=Math.floor((C.P.lsec||0)/60);return`⏱ ${m} / ${C.L.dur} min`};
/* ★★★ sans indice et dans le temps ; une étoile de moins par solution vue (au-delà d'une) ou si le temps conseillé est dépassé de plus de 50 % */
function msStars(C){const H=C.P.lh||{};const sol=Object.values(H).filter(h=>h>=2).length,ind=Object.values(H).filter(h=>h>=1).length;let k=3;if(ind)k--;if(sol>1)k--;if((C.P.lsec||0)/60>C.L.dur*1.5)k--;return Math.max(1,k)}
const nrm=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function msFiche(C){const L=C.L,v=C.P.lfi||'',r=C.P.lfr;return`<div class="ms-fi"><b>📝 Ta fiche d'intervention</b><p class="sm-mut">Comme en entreprise : on clôture le ticket par écrit (traçabilité, demandée à l'examen). Écris : la demande, ce que tu as vérifié, la cause ou ton choix, ce que tu as fait, comment tu as vérifié, qui tu as informé.</p>
  <textarea data-lfi rows="6" placeholder="Demande : … Constat : … Fait : … Vérifié : … Informé : …">${esc(v)}</textarea><div class="sm-row"><button class="sm-btn sm-go" data-lfc>Comparer avec la fiche modèle</button></div>
  ${r?`<ul class="ms-ck">${L.fiche.map(([lb,kw])=>{const ok=kw.some(k=>nrm(v).includes(k));return`<li class="${ok?'ok':'ko'}">${ok?'✓':'✗'} ${esc(lb)}</li>`}).join('')}</ul><p class="sm-mut">Repérage par mots-clés : c'est une aide, relis la fiche modèle.</p><div class="ms-mod"><b>Fiche modèle</b>${L.modele.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}</div>`}
function msTicket(C,open){const T=C.L.ticket;return`<details class="ms-tk"${open?' open':''}><summary>🎫 ${esc(T.objet)}</summary><p class="ms-meta"><span>De : ${esc(T.de)}</span><span>Priorité : ${esc(T.prio)}</span><span class="ms-tm">${msTime(C)}</span></p><p>${esc(T.ctx)}</p><b>Demande</b><ul>${T.demande.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${T.contraintes.length?`<b>Contraintes</b><ul>${T.contraintes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}<p class="ms-pt">🖥️ Dans Packet Tracer : ${esc(T.pt)}</p></details>`}
function drawLab(st){const P=$('#smLabP');if(!P)return;const C=curLab();P.hidden=!(C&&C.L);if(P.hidden)return;
 if(C.L.exam){P.classList.toggle('min',!!C.P.lmin);P.oninput=null;P.innerHTML=ecfPanel(C);return}
 if(C.L.casse){P.classList.toggle('min',!!C.P.lmin);P.oninput=null;labTick.cs=casseSig(C);P.innerHTML=cassePanel(C);return}
 const L=C.L;st=st||L.tasks.map((t,i)=>labOk(C,i));labTick.sig=st.join('');const n=st.filter(Boolean).length,all=n===L.tasks.length,H=C.P.lh||{};
 P.classList.toggle('min',!!C.P.lmin);P.classList.toggle('big',!!C.P.lbig);
 P.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='rtIn'){e.preventDefault();rteSend(C,e.target.value)}};
 P.oninput=e=>{if(e.target.matches('[data-lfi]')){C.P.lfi=e.target.value;clearTimeout(drawLab.sv);drawLab.sv=setTimeout(saveST,600)}};
 P.innerHTML=`<div class="hd"><b>${L.mission?'💼':'🎯'} ${L.lbl} · ${esc(L.t)}</b>${L.hc?'<span class="lb-hc">hors cours</span>':''}<span class="lb-pr">${n}/${L.tasks.length}</span><button class="sm-x" data-lbig aria-label="${C.P.lbig?'Panneau normal':'Agrandir le panneau'}" title="${C.P.lbig?'Panneau normal':'Agrandir le panneau'}">${C.P.lbig?'⇤':'⇔'}</button><button class="sm-x" data-lmin aria-label="${C.P.lmin?'Agrandir':'Réduire'} le panneau">${C.P.lmin?'▴':'▾'}</button></div>
  <div class="lb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${L.tasks.length}" aria-valuenow="${n}"><i style="width:${100*n/L.tasks.length}%"></i></div>
  <div class="lb-body">
  ${L.mission?msTicket(C,!n):''}
  <details class="lb-no"${n||innerWidth<=640||L.mission?'':' open'}><summary>📘 La notion</summary><p>${esc(L.notion.quoi)}</p><dl>${L.notion.mots.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></details>
  ${L.rte?`<details class="ms-tk" open><summary>📄 Plan d’adressage (déjà configuré)</summary>${rteCidr(ecfPlan(L))}<p class="sm-mut">Liaisons entre routeurs en /30 ; DCE = côté qui donne l’horloge (déjà réglée).</p></details>`:''}
  ${L.rte?rteTy(C)+rteMemo(L):''}
  ${L.mission?'<p class="ms-rc">✅ Critères de recette (se cochent tout seuls) :</p>':''}<ol class="lb-tk">${L.tasks.map((t,i)=>{const h=H[i]||0;return`<li class="${st[i]?'ok':''}"><span class="lb-ck" aria-label="${st[i]?'fait':'à faire'}">${st[i]?'✓':'◯'}</span><div><p>${esc(t.t)}</p>
   ${!st[i]?`${h>0?`<p class="lb-h">💡 ${esc(t.h1)}</p>`:''}${h>1?`<p class="lb-h lb-s">🔑 ${t.h2}</p>`:''}${h<2?`<button class="lb-hb" data-lh="${i}">${h?'Voir la solution':'Indice'}</button>`:''}`:''}</div></li>`}).join('')}</ol>
  ${all&&L.mission?`<div class="lb-win"><b>🎉 Mission réussie ! <span class="ms-st" aria-label="${C.P.lstar||msStars(C)} étoiles sur 3">${'★'.repeat(C.P.lstar||msStars(C))}${'☆'.repeat(3-(C.P.lstar||msStars(C)))}</span></b><p class="sm-mut">${msTime(C)} · ${Object.values(C.P.lh||{}).filter(Boolean).length} indice(s) utilisé(s)</p><p>À retenir :</p><ul>${L.recap.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${msFiche(C)}<div class="sm-row"><button class="sm-btn sm-go" data-lnext>Mission suivante ›</button><button class="sm-btn" data-lall>Toutes les missions</button></div></div>`:''}
  ${L.rte?`<div id="rtRes"></div>`:''}
  ${all&&L.rte?`<div class="lb-win"><b>🎉 Routes justes : tous les PC se joignent !</b><p>À retenir :</p><ul>${L.recap.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="sm-row"><button class="sm-btn sm-go" data-rtnew="${Math.min(5,L.niv+1)}">${L.niv<5?'Niveau suivant ›':'Un autre niveau 5'}</button><button class="sm-btn" data-rtnew="${L.niv}">Même niveau, autre réseau</button></div></div>`:''}
  ${all&&!L.mission&&!L.rte?`<div class="lb-win"><b>🎉 Lab réussi !</b><p>À retenir :</p><ul>${L.recap.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="sm-row"><button class="sm-btn sm-go" data-lnext>Lab suivant ›</button><button class="sm-btn" data-lall>Tous les labs</button></div></div>`:''}
  <div class="sm-row lb-ft">${L.rte?'<button class="sm-btn sm-go" data-rtck>🔎 Corriger mes routes</button><button class="sm-btn" data-rtnew="'+L.niv+'">🛣 Autre réseau</button>':''}<button class="sm-btn" data-ldiag>🩺 Diagnostiquer</button>${L.rte?'':'<button class="sm-btn" data-lpt>📋 Corriger dans Packet Tracer</button>'}<button class="sm-btn" data-lreset>↺ Recommencer</button></div></div>`}
function labClick(t){const C=curLab();if(!t.closest('#smLabP')||!C)return false;
 if(t.closest('[data-cmp]')){if(C.P.casse){const X=C.P.casse;if(!X.done&&!confirm('La comparaison montre directement les lignes changées, donc les pannes. Continuer ?'))return true;openCmp(S.CMP.compare(net,X.sol),'Ta config comparée à la config d’origine (avant les pannes)','Les lignes « manque » ou « en trop » sont les pannes, ou des changements que tu as faits en cherchant.')}
  else if(C.P.ecf){toast('⏳ Je construis la solution du sujet…');setTimeout(()=>openCmp(S.CMP.compare(net,S.CMP.ecfSol(C.L)),'Ta config comparée à la solution du sujet','Une ligne différente n’est pas forcément fausse : plusieurs solutions sont possibles (nom du pool DHCP, numéro d’ACL, réseau annoncé plus large…). Ce qui compte, c’est que le réseau marche et respecte le sujet : le barème fait foi.'),40)}return true}
 if(t.closest('[data-lmin]')){C.P.lmin=!C.P.lmin;saveST();drawLab();return true}
 if(t.closest('[data-lbig]')){C.P.lbig=!C.P.lbig;saveST();drawLab();return true}
 if(C.P.rte){const dv=t.closest('[data-rtdv]');if(dv){C.P.rte.dv=dv.dataset.rtdv;saveST();const y=$('#rtTy');if(y){y.outerHTML=rteTy(C);const i=$('#rtIn');i&&i.focus({preventScroll:true})}return true}
  if(t.closest('[data-rtadd]')){rteSend(C,$('#rtIn').value);return true}
  if(t.closest('[data-rtbuild]')){const i=$('#rtIn');i.value='ip route '+$('#rtN').value+' '+$('#rtH').value;i.focus();return true}
  const rd=t.closest('[data-rtdel]');if(rd){const d=net.devs[rteDv(C)],r=(d.cfg.run.routes||[])[+rd.dataset.rtdel];if(r){const R=rteRun(d.id,'no '+rteCmd(r));$('#rtLs').innerHTML=rteList(C);$('#rtOut').innerHTML=`<p class="${R.ok?'rt-ok':'rt-ko'}">${R.ok?'✓ Route retirée':'✗ Pas retirée'} : <code>no ${esc(rteCmd(r))}</code></p>`}return true}}
 if(t.closest('[data-rtck]')&&C.P.rte){const z=$('#rtRes');C.P.rte.ck=(C.P.rte.ck||0)+1;saveST();z.innerHTML=rteCidr(rteHtml(S.ROUTES.check(C.L,net)));z.scrollIntoView({block:'nearest',behavior:'smooth'});return true}
 const rn=t.closest('[data-rtnew]');if(rn){startRte(+rn.dataset.rtnew);return true}
 const h=t.closest('[data-lh]');if(h){const i=+h.dataset.lh;C.P.lh=C.P.lh||{};C.P.lh[i]=(C.P.lh[i]||0)+1;saveST();drawLab();return true}
 if(t.closest('[data-lfc]')){C.P.lfr=1;saveST();drawLab();return true}
 const ch=t.closest('[data-cah]');if(ch&&C.P.casse){const i=+ch.dataset.cah;C.P.casse.h[i]=(C.P.casse.h[i]||0)+1;saveST();drawLab();return true}
 if(t.closest('[data-casnew]')&&C.P.casse){startCasse('cur',C.P.casse.k||2);return true}
 if(t.closest('[data-casv]')&&C.P.casse){const z=$('#casRes'),X=C.P.casse;z.innerHTML='<p class="sm-mut">⏳ Je rejoue tous les pings qui marchaient avant les pannes…</p>';
  setTimeout(()=>{const bad=S.CASSE.check(net,X.base),left=X.F.filter(f=>!S.CASSE.fixed(net,f)).length;
   if(!bad.length&&!left){X.done=1;X.end=Date.now();ST.casH=(ST.casH||[]).concat([{d:Date.now(),k:X.F.length,min:Math.round((X.end-X.t0)/60000),h:Object.values(X.h).filter(Boolean).length}]).slice(-20);saveST();drawLab();toast('🎉 Réseau réparé !');return}
   z.innerHTML=`<p class="dg-sum">${bad.length?`<span class="dg-ko">✗ ${bad.length} ping${bad.length>1?'s':''} qui marchai${bad.length>1?'ent':'t'} avant échoue${bad.length>1?'nt':''} encore</span>`:'<span class="dg-ok">✓ Tous les pings marchent</span>'}${left?`<span class="dg-warn">? ${left} panne${left>1?'s':''} pas encore réparée${left>1?'s':''} (contournée${left>1?'s':''} peut-être : remets la configuration prévue)</span>`:''}</p>${bad.length?`<ul class="dg-list">${bad.slice(0,8).map(b=>`<li class="dg-ko"><span class="dg-ic">✗</span><div><b>${esc(b.a)} → ${esc(b.b)}</b><p>${esc(b.why||'')}</p></div></li>`).join('')}</ul>`:''}`},40);return true}
 const en=t.closest('[data-ecfnew]');if(en){if(C.P.ecf&&!C.P.ecf.done&&!confirm('Abandonner ce sujet et en tirer un autre ?'))return true;startEcf(en.dataset.ecfnew);return true}
 if(t.closest('[data-ecfgo]')){if(!confirm('Terminer l’épreuve et voir la correction ? Tu ne pourras plus modifier ce sujet.'))return true;const b=t.closest('[data-ecfgo]');b.disabled=true;b.textContent='⏳ Correction en cours…';
  setTimeout(()=>{const res=C.L.tasks.map(x=>{try{return!!x.ok(net)}catch(e){return false}});ecfFinish(C,res)},40);return true}
 if(t.closest('[data-ldiag]')){openDiag();return true}if(t.closest('[data-lpt]')){openPT(C.L.id);return true}if(t.closest('[data-lall]')){openLabs();return true}
 if(t.closest('[data-lnext]')){const k=LABS.indexOf(C.L);if(LABS[k+1])startLab(LABS[k+1].id);else openLabs();return true}
 if(t.closest('[data-lreset]')){if(confirm('Recommencer ce lab depuis le début ? Ta configuration actuelle de ce projet sera remplacée.')){C.P.d=C.L.topo();C.P.ld={};C.P.lh={};C.P.lsec=0;C.P.lstar=0;C.P.lfr=0;C.P.t=Date.now();saveST();openProject(ST.cur)}return true}
 return false}

/* ---------- horloge : temps réel, animation des trames, messages console ---------- */
function loop(){if(!root||root.closest('[hidden]')||root.hidden){clearInterval(loop.h);running=false;return}
 const ts=performance.now(),dt=Math.min(250,ts-(loop.l||ts));loop.l=ts;if(!step.on)net.run(dt*speed);
 const tr=net.trace;if(!step.on)for(let i=tr.length-1;i>=0&&tr[i].n>lastN;i--){if(anims.length<60)anims.push({f:tr[i].from.d,t:tr[i].to.d,k:tr[i].f.type,tag:tr[i].f.tag,t0:ts})}
 if(tr.length)lastN=tr[tr.length-1].n;
 const A=$('#smA',svg);if(A&&(anims.length||A.firstChild)){const D_=a=>a.slow?1100:speed>1?180:450;anims=anims.filter(a=>ts-a.t0<D_(a));
  A.innerHTML=anims.map(a=>{const F=net.devs[a.f],T=net.devs[a.t];if(!F||!T)return'';const u=(ts-a.t0)/D_(a),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,x=F.x+(T.x-F.x)*e,y=F.y+(T.y-F.y)*e;
   const ring=a.tag!=null?`<circle class="sm-pk tag" cx="${x}" cy="${y}" r="10"/>`:'';
   return ring+(a.k==='arp'?`<rect class="sm-pk arp" x="${x-6}" y="${y-6}" width="12" height="12" rx="3"/>`:`<circle class="sm-pk icmp" cx="${x}" cy="${y}" r="6.5"/>`)}).join('')}
 {let tid=W.id;if(tid&&W.tab==='con'){const c=net.conOf(tid);tid=c&&c.dev}if(tid&&TERM[tid]&&TERM[tid].flush)TERM[tid].flush()}
 if(!loop.b||ts-loop.b>250){loop.b=ts;drawBar();if(!loop.lb||ts-loop.lb>500){loop.lb=ts;labTick()}
  /* voyants des nœuds et liens : redessinés si un état a changé (ex. trunk négocié) */
  const sig=Object.values(net.devs).map(d=>(d.dh?d.dh.a:'')+(d.stpS?Object.values(d.stpS).map(v=>Object.keys(v).map(p=>p+v[p].st).join('')).join(''):'')+(d.hsrp?Object.values(d.hsrp).map(x=>x.st).join(''):'')).join(',')+net.links.map(l=>net.cableUp(l)?1:0).join('')+Object.values(net.devs).map(d=>isR(d)?RTR.names(d).join(','):isSw(d)?Object.keys(d.ports).map(p=>d.ports[p].link?SW.eff(net,d,p)[0]:'').join(''):'').join('');
  if(sig!==loop.sig){loop.sig=sig;drawLinks();drawDevs()}}}
function startLoop(){if(running)return;running=true;loop.l=0;loop.h=setInterval(loop,40)}

/* ---------- styles (préfixe sm-) ---------- */
const css=document.createElement('style');css.textContent=`
#simu{--dv-pc:var(--fg);--dv-laptop:var(--fg);--dv-server:var(--fg);--dv-switch:var(--fg);--dv-mls:var(--fg);--dv-router:var(--fg);--sm-r:16px;--sm-ok:#3fb950;--sm-ko:#f85149;--sm-glass:color-mix(in srgb,var(--surface) 82%,transparent);display:flex;flex-direction:column;gap:10px}
:root[data-look="warm"] #simu{--dv-pc:#5b9cf5;--dv-laptop:#8b8ff7;--dv-server:#b48af5;--dv-switch:#2fb6a3;--dv-mls:#3fa0c8;--dv-router:#f0884a}
#simu .sm-top{display:flex;gap:6px;align-items:center;padding:6px;border:1px solid var(--line);border-radius:var(--sm-r);background:var(--sm-glass);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#simu button{font-family:var(--f-ui)}
#simu .sm-top button{min-height:40px;padding:6px 12px;border-radius:12px;border:1px solid transparent;background:transparent;color:var(--fg);cursor:pointer;display:inline-flex;align-items:center;gap:6px;font:500 14px var(--f-ui);touch-action:manipulation;transition:background .15s}
#simu .sm-top button:hover:not(:disabled){background:var(--sunk)}
#simu .sm-top .sm-ibtn{width:40px;padding:0;justify-content:center;font-size:18px}
#simu .sm-proj{max-width:42vw;overflow:hidden;white-space:nowrap;border-color:var(--line)!important;background:var(--surface)!important}
#simu .sm-proj span{overflow:hidden;text-overflow:ellipsis}
#simu .sm-sp{flex:1}
#simu .sm-top .sm-help{background:var(--accent);color:var(--accent-ink);font-weight:600}
#simu .sm-top .sm-help:hover{background:var(--accent)!important;filter:brightness(1.08)}
#simu button:disabled{opacity:.35;cursor:default}
#simu .sm-dock{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px}
#simu{--smz:1}
#simu .sm-link.up .led.wait{fill:#f0b429;stroke:#f0b429;stroke-dasharray:2 2;filter:none}
#simu .sm-link.up .led.blk{fill:var(--surface);stroke:#f0b429;stroke-width:3;filter:none}
#simu .sm-legend i.blk{background:transparent;border:2.5px solid #f0b429;box-sizing:border-box}
#simu #smStep.on{background:var(--accent);color:var(--bg);border-color:var(--accent)}
#simu .sm-stepp{position:absolute;left:10px;bottom:10px;width:min(560px,calc(100% - 70px));max-height:min(62%,520px);overflow:auto;background:var(--sm-glass);backdrop-filter:blur(10px);border:1.5px solid var(--line);border-radius:16px;padding:10px 12px;z-index:5;box-shadow:0 8px 30px rgba(0,0,0,.25);font-size:calc(14px*var(--smz))}
#simu .sm-stepp .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;position:sticky;top:-10px;background:inherit;padding:2px 0 6px}
#simu .sm-stepp .tm{font-family:var(--f-mono,monospace);color:var(--muted);font-size:.9em}
#simu .sm-stepp .fl{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}
#simu .sm-stepp .fl button{font:inherit;font-size:.82em;padding:3px 9px;border-radius:999px;border:1.5px dashed var(--line);background:transparent;color:var(--muted);cursor:pointer}
#simu .sm-stepp .fl button.on{border-style:solid;color:var(--fg);background:var(--sunk)}
#simu .sm-stepp .ti{margin:2px 0;font-size:1.05em}#simu .sm-stepp .ft{margin:0 0 6px;color:var(--muted);font-size:.9em}#simu .sm-stepp .why{margin:0 0 8px;line-height:1.5}
#simu .sm-stepp dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 10px;margin:0;font-size:.92em}#simu .sm-stepp dt{color:var(--muted);font-weight:600}#simu .sm-stepp dd{margin:0;line-height:1.45;overflow-wrap:anywhere}
#simu .sm-stepp .hist{margin-top:8px}#simu .sm-stepp .hist ol{margin:6px 0 0;padding-left:18px;max-height:160px;overflow:auto}#simu .sm-stepp .hist button{font:inherit;font-size:.85em;background:none;border:0;color:var(--fg);text-align:left;cursor:pointer;padding:2px 0}#simu .sm-stepp .hist button.on{font-weight:700;text-decoration:underline}
#simu .sm-fk{display:inline-block;font:700 .72em var(--f-mono,monospace);padding:2px 6px;border-radius:6px;border:1.5px solid var(--line)}
:root[data-look="warm"] #simu .sm-fk.k-icmp{border-color:#58a6ff;color:#58a6ff}:root[data-look="warm"] #simu .sm-fk.k-arp{border-color:#f0b429;color:#c99410}:root[data-look="warm"] #simu .sm-fk.k-stp{border-color:#2fb6a3;color:#2fb6a3}:root[data-look="warm"] #simu .sm-fk.k-hsrp{border-color:#f0884a;color:#f0884a}:root[data-look="warm"] #simu .sm-fk.k-dhcp,:root[data-look="warm"] #simu .sm-fk.k-dns{border-color:#a371f7;color:#a371f7}
#simu .sm-stpc{padding:10px 12px;margin:10px 0;border:1.5px solid var(--line);border-radius:14px}
@media (min-width:900px){#simu .sm-stepp{left:auto;right:10px;top:10px;bottom:auto;width:min(440px,46%);max-height:calc(100% - 80px)}}
#simu .pt-lab{display:flex;flex-direction:column;gap:4px;margin:8px 0;font-weight:600}#simu .pt-lab select{font:inherit;font-weight:400;min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg);padding:4px 8px}
#simu .pt-guide{border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin:8px 0}#simu .pt-guide summary{cursor:pointer;font-weight:600}#simu .pt-guide li{margin:5px 0;line-height:1.45}
#simu .pt-ex pre{white-space:pre-wrap;font-size:12px;background:var(--sunk);padding:8px;border-radius:9px;max-height:240px;overflow:auto}
#simu .pt-txt{width:100%;box-sizing:border-box;min-height:180px;font:13px/1.4 var(--f-mono,monospace);border-radius:12px;border:1.5px solid var(--line);background:var(--surface);color:var(--fg);padding:9px;margin:6px 0;resize:vertical}
#simu .pt-h{margin:14px 0 4px;font-size:16px}#simu .pt-w{padding:8px 11px;border-radius:12px;border:2px dashed #e3a008;line-height:1.45}
#simu .pt-tk li.q{border-style:dotted}#simu .pt-tk li.q .lb-ck{border-style:dotted}#simu .pt-notes{margin-top:10px}#simu .pt-notes summary{cursor:pointer;color:var(--muted)}#simu .pt-notes li{font-size:13px;margin:3px 0}
#simu .md-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin:10px 0}
#simu .md-slot{position:relative;display:flex;flex-direction:column;gap:5px;padding:10px 12px;border-radius:14px;border:1.5px dashed var(--line);background:var(--surface)}
#simu .md-slot.on{border-style:solid;border-color:var(--accent)}#simu label.md-slot{cursor:pointer}#simu .md-slot small{color:var(--muted);font-family:var(--f-mono,monospace);font-size:12px}
#simu .md-slot select{font:inherit;min-height:38px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg);padding:4px 8px}
#simu .md-slot input[type=radio]{position:absolute;opacity:0;width:1px;height:1px}#simu label.md-slot b::before{content:'◯ ';color:var(--muted)}#simu label.md-slot.on b::before{content:'◉ ';color:var(--accent)}
#simu .md-warn{padding:9px 12px;border-radius:12px;border:2px dashed #e3a008;margin:8px 0;line-height:1.45}
#simu .sm-labp{position:absolute;left:10px;top:10px;width:min(400px,calc(100% - 70px));max-height:calc(100% - 70px);overflow:auto;background:var(--sm-glass);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1.5px solid var(--line);border-radius:16px;padding:10px 12px;z-index:4;box-shadow:0 8px 30px rgba(0,0,0,.22);font-size:calc(14px*var(--smz))}
@media (min-width:900px){#simu .sm-labp{width:min(500px,calc(100% - 70px))}#simu .sm-labp.big{width:min(860px,calc(100% - 70px));max-height:calc(100% - 20px)}}
#simu .sm-labp{overscroll-behavior:contain}#simu .sm-labp .ec-plan{display:block;overflow-x:auto;max-width:100%}
#simu .rt-ty{margin:8px 0;padding:8px 10px;border:1.5px solid var(--line);border-radius:12px;background:var(--sunk)}#simu .rt-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
#simu .rt-ls{list-style:none;margin:4px 0;padding:0}#simu .rt-ls li{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:3px 0}#simu .rt-ls code{white-space:normal}
#simu .rt-in{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0}#simu .rt-pr{font-family:ui-monospace,Consolas,monospace;font-size:.9em}#simu .rt-in input{flex:1;min-width:180px;font:inherit;font-family:ui-monospace,Consolas,monospace;font-weight:600;color:#0b5fc4;color:light-dark(#0b5fc4,#ffcf5c);caret-color:currentColor;padding:6px 8px;border-radius:8px;border:1.5px solid var(--line);background:var(--bg)}
#simu .rt-bd label{display:block;margin:4px 0}#simu .rt-bd select{display:block;width:100%;font:inherit;padding:4px;margin-top:2px}
#simu .rt-cidr::after{content:attr(data-c);margin-left:3px;padding:0 4px;border-radius:5px;font-weight:700;font-size:.85em;border:1px solid var(--accent,var(--line));color:var(--accent,var(--fg))}
#simu .rt-ex{margin:4px 0 6px;padding-left:22px}#simu .rt-ex li{margin:2px 0}
#simu .rt-b{display:inline-block;padding:1px 8px;border-radius:6px;font-weight:800;letter-spacing:.03em}#simu .rt-b.ok{border:2px solid var(--sm-ok)}#simu .rt-b.ko{border:2px dashed var(--sm-ko)}#simu .rt-v{margin:6px 0;font-size:1.05em}#simu .rt-sol{margin-top:6px;padding:6px 8px;border-radius:9px;background:var(--sunk)}#simu .rt-sol code{display:block;margin-top:3px}
#simu .rt-ok{border-left:4px solid var(--sm-ok);padding-left:6px}#simu .rt-ko{border-left:4px dashed var(--sm-ko);padding-left:6px}#simu .rt-pre{white-space:pre-wrap;font-size:.85em;margin:4px 0;padding:6px;border-radius:8px;background:var(--bg)}
#simu .sm-labp.min .lb-body{display:none}#simu .sm-labp.min{max-height:none}
#simu .sm-labp .hd{display:flex;align-items:center;gap:6px;flex-wrap:wrap}#simu .sm-labp .hd b{font-size:1em;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#simu .lb-hc,#simu .sm-labs small{color:var(--muted)}#simu .lb-hc{font-size:.78em;border:1px dashed var(--line);border-radius:999px;padding:1px 7px}
#simu .lb-pr{font-family:var(--f-mono,monospace);font-size:.9em;color:var(--muted)}
#simu .lb-bar{height:6px;border-radius:6px;background:var(--sunk);margin:6px 0 8px;overflow:hidden}#simu .lb-bar i{display:block;height:100%;background:var(--sm-ok);transition:width .3s}
#simu .lb-no{margin:0 0 6px;border:1px solid var(--line);border-radius:12px;padding:6px 10px}#simu .lb-no summary{cursor:pointer;font-weight:600}#simu .lb-no p{margin:6px 0}
#simu .lb-no dl{margin:0}#simu .lb-no dt{font-weight:600;margin-top:5px}#simu .lb-no dd{margin:0 0 0 2px;color:var(--muted)}
#simu .lb-tk{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
#simu .lb-tk li{display:flex;gap:8px;align-items:flex-start;padding:7px 9px;border-radius:12px;border:1.5px dashed var(--line)}
#simu .lb-tk li.ok{border-style:solid;border-color:color-mix(in srgb,var(--sm-ok) 55%,var(--line))}#simu .lb-tk li.ok p{color:var(--muted)}
#simu .lb-tk p{margin:0;line-height:1.4}#simu .lb-ck{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-weight:700;border:2px solid var(--muted);color:var(--muted);font-size:13px}
#simu .lb-tk li.ok .lb-ck{background:var(--sm-ok);border-color:var(--sm-ok);color:#fff}
#simu .lb-h{margin-top:5px!important;font-size:.92em;padding:5px 8px;border-radius:9px;background:var(--sunk)}#simu .lb-s code,#simu .dg-fix code,#simu .lb-win code{white-space:normal}
#simu .lb-hb{margin-top:5px;font:inherit;font-size:.85em;padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--fg);cursor:pointer}
#simu .l3-svg{width:100%;max-height:52vh;min-height:180px;display:block;margin:8px 0;background:var(--sm-bg2,rgba(127,127,127,.06));border-radius:10px}#simu .l3-ln{stroke:currentColor;stroke-width:2;opacity:.55}#simu .l3-if{font-size:11px;text-anchor:middle;fill:currentColor;opacity:.85}#simu .l3-net rect{fill:var(--bg,#fff);stroke-width:2.5}#simu .l3-nt{font:600 12px ui-monospace,monospace;text-anchor:middle;fill:currentColor}#simu .l3-hs{font-size:11px;text-anchor:middle;fill:currentColor;opacity:.75}#simu .l3-rt circle{fill:var(--accent,#4a6fa5);stroke:#fff;stroke-width:2}#simu .l3-rt text{font:700 11px system-ui;text-anchor:middle;fill:#fff}#simu .l3-tb{width:100%;border-collapse:collapse;font-size:.92em}#simu .l3-tb td,#simu .l3-tb th{border-bottom:1px solid rgba(127,127,127,.3);padding:4px 6px;text-align:left;vertical-align:top}#simu .l3-nb{margin:6px 0;padding-left:18px}
#simu .dc-fr{width:100%;height:60vh;border:1px solid rgba(127,127,127,.4);border-radius:8px;background:#fff;margin-top:8px}
#simu .cm-dev{border:1px solid rgba(127,127,127,.3);border-radius:10px;padding:6px 10px;margin:8px 0}#simu .cm-dev summary{cursor:pointer;display:flex;gap:8px;flex-wrap:wrap;align-items:center}#simu .cm-all{display:block;font-size:.85em;margin:6px 0;opacity:.85}#simu .cm-r{display:flex;gap:8px;align-items:baseline;padding:1px 4px;border-left:3px solid transparent}#simu .cm-r code{white-space:pre-wrap;word-break:break-word}#simu .cm-r small{opacity:.75;font-size:.8em}#simu .cm-in{padding-left:22px}#simu .cm-e{display:none;opacity:.7}#simu .cm-show .cm-e{display:flex}#simu .cm-m{border-left:3px solid #c0392b;background:rgba(192,57,43,.08)}#simu .cm-x{border-left:3px dashed #b9770e;background:rgba(185,119,14,.08)}#simu .cm-p{font-weight:600}#simu .cm-i{width:1.2em;text-align:center;flex:none}
#simu .wy-l{list-style:none;margin:8px 0;padding:0}#simu .wy-l li{display:flex;gap:8px;padding:6px 0;border-bottom:1px dashed var(--line)}#simu .wy-l li.wy-h{font-weight:700;border-bottom:1.5px solid var(--line);margin-top:6px}#simu .wy-l .dg-ko{border-left:3px dashed var(--line);padding-left:6px}#simu .dg-mx td.ko[data-whyf]{cursor:pointer;text-decoration:underline dotted}
#simu .ec-box{margin:10px 0;padding:10px 12px;border:1.5px solid var(--accent,var(--line));border-radius:12px;background:var(--surface)}#simu .ec-hist{margin:6px 0 0;padding-left:18px;font-size:.85em}#simu .ec-plan{border-collapse:collapse;font-size:.8em;margin:6px 0;width:100%}#simu .ec-plan td,#simu .ec-plan th{border:1px solid var(--line);padding:3px 5px;text-align:left}#simu .ec-pt{color:var(--muted);white-space:nowrap}#simu .ec-note{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;border:2px solid var(--line);margin:6px 0}#simu .ec-note b{font-size:1.8em}#simu .ec-note.ok{border-style:solid}#simu .ec-note.ko{border-style:dashed}#simu .ec-ko .lb-ck{font-weight:700}
#simu .ms-h{margin:16px 0 0;font-size:15px}#simu .ms-tk{margin:6px 0;padding:7px 10px;border:1.5px solid var(--accent,var(--line));border-radius:12px;background:var(--surface)}#simu .ms-tk summary{cursor:pointer;font-weight:700}
#simu .ms-tk p,#simu .ms-tk ul{margin:5px 0}#simu .ms-tk ul{padding-left:18px}#simu .ms-meta{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.85em;color:var(--muted)}#simu .ms-pt{font-size:.85em;color:var(--muted)}
#simu .ms-rc{margin:8px 0 2px;font-weight:600;font-size:.92em}#simu .ms-st{letter-spacing:2px}#simu .ms-fi{margin-top:9px;padding-top:8px;border-top:1px dashed var(--line)}
#simu .ms-fi textarea{width:100%;box-sizing:border-box;margin:6px 0;font:inherit;font-size:16px;padding:7px;border-radius:9px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}
#simu .ms-ck{list-style:none;padding:0;margin:6px 0}#simu .ms-ck li{padding:2px 0}#simu .ms-ck li.ko{color:var(--muted)}#simu .ms-mod{margin-top:6px;padding:7px 9px;border-radius:9px;background:var(--sunk)}#simu .ms-mod p{margin:4px 0}
#simu .lb-win{margin-top:8px;padding:9px 11px;border-radius:12px;border:2px solid var(--sm-ok)}#simu .lb-win p,#simu .lb-win ul{margin:5px 0}
#simu .lb-ft{margin-top:8px}#simu .lb-ft .sm-btn{min-height:34px;font-size:.88em}
#simu .lb-list{display:flex;flex-direction:column;gap:6px;margin-top:6px}#simu .lb-list h4{margin:10px 0 2px;font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
#simu .lb-it{display:flex;align-items:center;gap:10px;text-align:left;padding:9px 11px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer;font:inherit}
#simu .lb-it:hover{background:var(--sunk)}#simu .lb-t{flex:1;display:flex;flex-direction:column}#simu .lb-go{font-size:20px;color:var(--muted)}
#simu .lb-n{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:700;border:1.5px dashed var(--line)}#simu .lb-it.done .lb-n{border:2px solid var(--sm-ok);color:var(--sm-ok)}
#simu .dg-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#simu .dg-sum span{padding:3px 10px;border-radius:999px;font-weight:600;font-size:13px}
#simu .dg-ko{border:2px solid var(--sm-ko)}#simu .dg-warn{border:2px dashed #e3a008}#simu .dg-info{border:1px dotted var(--muted)}#simu .dg-ok{border:2px solid var(--sm-ok)}
#simu .dg-list{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:7px}
#simu .dg-list li{display:flex;gap:10px;padding:9px 11px;border-radius:13px;background:var(--surface)}#simu .dg-list li.dg-ko{border:2px solid var(--sm-ko)}#simu .dg-list li.dg-warn{border:2px dashed #e3a008}#simu .dg-list li.dg-info{border:1px dotted var(--line)}
#simu .dg-list p{margin:4px 0 0;line-height:1.45}#simu .dg-ic{flex:none;font-weight:700;width:22px;text-align:center;font-size:16px}
#simu .dg-fix span{font-weight:600}#simu .dg-mode{font-family:var(--f-mono,monospace);font-size:.85em;color:var(--muted);margin-right:3px}
#simu .dg-open{margin-top:6px;min-height:32px;font-size:13px}#simu .dg-pa{margin-top:14px;padding-top:10px;border-top:1px solid var(--line)}#simu .dg-note{margin-top:12px}
#simu .dg-mx{overflow:auto;margin:6px 0}#simu .dg-mx table{border-collapse:collapse;font-size:13px}#simu .dg-mx th,#simu .dg-mx td{border:1px solid var(--line);padding:4px 7px;text-align:center}
#simu .dg-mx th small{display:block;font-weight:400;color:var(--muted);font-family:var(--f-mono,monospace);font-size:11px}#simu .dg-mx td.ok{color:var(--sm-ok);font-weight:700}#simu .dg-mx td.ko{color:var(--sm-ko);font-weight:700;background:color-mix(in srgb,var(--sm-ko) 10%,transparent)}#simu .dg-mx td.me{color:var(--muted)}
#simu .dg-pko{margin:6px 0;padding-left:18px;font-size:13px}
@media (max-width:640px){#simu .sm-labp{left:6px;right:6px;width:auto;top:auto;bottom:6px;max-height:48%;font-size:13px}#simu.stepping .sm-labp{display:none}}
@media (min-width:900px){#simu.stepping .sm-labp{max-height:calc(100% - 80px)}}
@media (max-width:640px){#simu .sm-stepp{left:6px;right:6px;width:auto;bottom:6px;max-height:46%;font-size:13px}#simu .sm-stepp .hd .sm-btn{padding:7px 10px}}

#simu .sm-link .kb circle{fill:var(--surface);stroke:var(--line);stroke-width:1.5}#simu .sm-link .kb text{font:700 10px var(--f-mono,monospace);fill:var(--fg);pointer-events:none}
#simu .sm-link.bad .kb circle{fill:var(--sm-ko);stroke:var(--sm-ko)}#simu .sm-link.bad .kb text{fill:#fff}
#simu .sm-link.k-serial .w{stroke-width:3}:root[data-look="warm"] #simu .sm-link.k-serial.up .w{stroke:#e5534b}
#simu .sm-link.con .w{stroke:#58a6ff;stroke-width:2.5;stroke-opacity:.85}#simu .sm-link.con .kb circle{stroke:#58a6ff}
:root[data-look="warm"] #simu .sm-link.k-cross .kb circle{stroke:#a371f7}:root[data-look="warm"] #simu .sm-link.k-straight .kb circle{stroke:var(--muted)}
#simu .sm-cks{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
#simu .sm-ck{display:flex;gap:12px;align-items:flex-start;text-align:left;padding:10px 12px;border:1.5px solid var(--line);border-radius:14px;background:var(--surface);color:var(--fg);cursor:pointer;font:inherit}
#simu .sm-ck:hover{background:var(--sunk)}#simu .sm-ck.on{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 35%,transparent)}
#simu .sm-ck .ci{flex:0 0 30px;height:30px;border-radius:50%;display:grid;place-items:center;font:700 14px var(--f-mono,monospace);border:2px solid var(--line);background:var(--bg)}
#simu .sm-ck b{display:block;font-size:15px}#simu .sm-ck small{display:block;color:var(--muted);font-size:12.5px;line-height:1.4;margin-top:2px}
#simu .sm-ck.k-console .ci{border-color:#58a6ff;color:#58a6ff}:root[data-look="warm"] #simu .sm-ck.k-cross .ci{border-color:#a371f7}:root[data-look="warm"] #simu .sm-ck.k-serialDCE .ci,:root[data-look="warm"] #simu .sm-ck.k-serialDTE .ci{border-color:#e5534b}

@media (max-width:420px){#simu .sm-tabs button{padding-left:8px;padding-right:8px;font-size:13px;white-space:nowrap}}
#simu .sm-body{zoom:var(--smz)}
#simu .sm-out{color:#d5dce4;line-height:1.55}
#simu .sm-az{font-weight:700;font-size:14px!important;letter-spacing:-.02em}
#simu .sm-dh{border:1.5px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--surface);display:flex;flex-direction:column;gap:6px}
#simu .sm-dh p{margin:0}#simu .sm-dh.ko{border-style:dashed}#simu .sm-dh.wait{opacity:.85}
#simu .sm-kv{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--line)}#simu .sm-kv span{color:var(--muted)}
#simu .sm-svc{border:1px solid var(--line);border-radius:16px;padding:12px 14px;background:var(--surface);display:flex;flex-direction:column;gap:8px}
#simu .sm-svc h4{margin:0;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:16px}
#simu .sm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
#simu .sm-sw{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:500;cursor:pointer}#simu .sm-sw input{width:20px;height:20px;accent-color:var(--accent);margin:0}
@media (min-width:1100px){#simu .sm-out{font-size:14px}}
body.simfull{padding-left:0!important;overflow:hidden}
body.simfull :is(.side,.scrim,header,main > .wrap > .foot,#ecfTimer,#fatBox){display:none!important}
body.simfull #simu{position:fixed;inset:0;z-index:70;background:var(--bg);padding:calc(env(safe-area-inset-top,0px) + 10px) 12px calc(env(safe-area-inset-bottom,0px) + 8px);box-sizing:border-box;gap:8px}
body.simfull #simu .sm-stage{flex:1;height:auto;min-height:0}
body.simfull #simu .sm-foot-note{display:none}
body.simfull #smFull{background:var(--sunk)}
@media (min-width:1100px){
 body.simfull #simu.simwin{padding-right:calc(min(44vw,720px) + 24px)}
 body.simfull #simu #smWin{left:auto;right:12px;top:10px;bottom:10px;width:min(44vw,720px);background:none;backdrop-filter:none;-webkit-backdrop-filter:none;pointer-events:none;align-items:stretch;animation:none}
 body.simfull #simu #smWin .sm-sheet{pointer-events:auto;max-width:none;height:100%;max-height:none;border-radius:20px;box-shadow:0 12px 40px rgba(0,0,0,.22)}
 body.simfull #simu .sm-out{font-size:15px}
}
/* PC (15/12/2026) : la console d'un appareil s'ouvre en panneau à droite, sans flou, avec ou sans plein écran ;
   les consignes du lab (à gauche) restent visibles et la zone de saisie ne bouge plus. */
@media (min-width:1100px){
 #simu.simwin{padding-right:calc(min(42vw,680px) + 20px)}
 body:not(.simfull) #simu #smWin{left:auto;right:12px;top:72px;bottom:12px;width:min(42vw,680px);background:none;backdrop-filter:none;-webkit-backdrop-filter:none;pointer-events:none;align-items:stretch;animation:none;z-index:80}
 body:not(.simfull) #simu #smWin .sm-sheet{pointer-events:auto;max-width:none;height:100%;max-height:none;border-radius:20px;box-shadow:0 12px 40px rgba(0,0,0,.28)}
 body.simfull #simu.simwin{padding-right:calc(min(42vw,680px) + 24px)}
 body.simfull #simu #smWin{width:min(42vw,680px)}
 #simu #smWin .sm-sheet{padding-top:10px;gap:8px}
 #simu #smWin .sm-sheet:has(.sm-term){overflow:hidden}
 #simu #smWin .sm-body:has(>.sm-term){overflow:hidden}
 #simu #smWin .sm-term{flex:1 1 auto;min-height:0}
 #simu #smWin .sm-out{flex:1;min-height:0}
 #simu #smWin .sm-keys,#simu #smWin .sm-tnote{display:none}
 #simu #smWin .sm-why{flex:none;height:96px;max-height:96px;overflow:auto;font-size:13.5px}
 #simu #smWin .sm-why[hidden],#simu #smWin .sm-why:empty{display:block!important;visibility:hidden}
 #simu #smWin .sm-sugg{min-height:31px}
 #simu #smWin .sm-sugg{flex:none;flex-wrap:nowrap;overflow-x:auto}
 #simu.simwin .sm-labp,#simu.simwin .sm-labp.big{width:min(400px,calc(100% - 70px))}
}
#simu .sm-dock{-webkit-mask-image:linear-gradient(90deg,#000 92%,transparent);mask-image:linear-gradient(90deg,#000 92%,transparent)}
#simu .sm-dock button{flex:1 0 auto;min-width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 6px 6px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--fg);font:500 12px var(--f-ui);cursor:pointer;touch-action:manipulation;transition:transform .12s,border-color .15s,background .15s}
#simu .sm-dock button:hover{border-color:var(--muted)}#simu .sm-dock button:active{transform:scale(.96)}
#simu .sm-dock button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
#simu .sm-dock .sep{flex:0 0 1px;min-width:1px;padding:0;border:0;background:var(--line);margin:6px 2px}
#simu .sm-dock .em{font-size:20px;line-height:24px}
@media (max-width:420px){#simu .sm-dock button{flex:0 0 auto;min-width:56px;padding:6px 3px;font-size:11px}#simu .sm-top .lbl{display:none}#simu .sm-proj{max-width:34vw}#simu .sm-top{gap:2px}#simu .sm-top button{padding:6px 9px}}
#simu .sm-ico .b{fill:none;stroke:currentColor;stroke-width:2}#simu .sm-ico .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.7}#simu .sm-ico .l{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-ico.t-pc,#simu .sm-chip.t-pc{color:var(--dv-pc)}#simu .sm-ico.t-laptop,#simu .sm-chip.t-laptop{color:var(--dv-laptop)}#simu .sm-ico.t-server,#simu .sm-chip.t-server{color:var(--dv-server)}#simu .sm-ico.t-switch,#simu .sm-chip.t-switch{color:var(--dv-switch)}#simu .sm-ico.t-mls,#simu .sm-chip.t-mls{color:var(--dv-mls)}#simu .sm-ico.t-router,#simu .sm-chip.t-router{color:var(--dv-router)}
#simu .sm-dock button.on .sm-ico{color:inherit}
#simu .sm-stage{position:relative;height:max(380px,calc(100dvh - 250px));border:1px solid var(--line);border-radius:20px;background:radial-gradient(120% 90% at 50% 0%,color-mix(in srgb,var(--surface) 70%,transparent),var(--sunk) 70%);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
#simu .sm-stage.grab{cursor:grabbing}
#simu .sm-stage svg{width:100%;height:100%;display:block}
#simu .sm-gd{fill:var(--muted);opacity:.22}
#simu .sm-dev{cursor:pointer;--dv:var(--fg)}#simu .sm-dev .hit{fill:transparent}
#simu .sm-dev.t-pc{--dv:var(--dv-pc)}#simu .sm-dev.t-laptop{--dv:var(--dv-laptop)}#simu .sm-dev.t-server{--dv:var(--dv-server)}#simu .sm-dev.t-switch{--dv:var(--dv-switch)}#simu .sm-dev.t-mls{--dv:var(--dv-mls)}#simu .sm-dev.t-router{--dv:var(--dv-router)}
#simu .sm-dev .tile{fill:var(--surface);stroke:var(--dv);stroke-opacity:.45;stroke-width:1.5;filter:drop-shadow(0 4px 10px rgba(0,0,0,.25));transition:stroke-opacity .15s}
#simu .sm-dev:hover .tile{stroke-opacity:.9}
#simu .sm-dev .ic{color:var(--dv)}#simu .sm-dev .b{fill:none;stroke:currentColor;stroke-width:2.2}#simu .sm-dev .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.6}#simu .sm-dev .l{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-dev .dot{fill:var(--line);stroke:var(--surface);stroke-width:2}#simu .sm-dev .dot.on{fill:var(--sm-ok);filter:drop-shadow(0 0 4px var(--sm-ok))}
#simu .sm-dev.sel .tile{stroke-opacity:1;stroke-width:2.5;stroke-dasharray:6 4}
#simu .sm-dev .pill{fill:var(--surface);stroke:var(--line)}
#simu .sm-dl{font:600 12.5px var(--f-ui);fill:var(--fg)}
#simu .sm-sub{font:11px var(--f-mono);fill:var(--muted)}#simu .sm-note{font:italic 600 11.5px var(--f-ui);fill:var(--fg);opacity:.85;paint-order:stroke;stroke:var(--sunk,#111);stroke-width:3px}
#simu .sm-z .zf{fill-opacity:.07;stroke-width:2.5;stroke-dasharray:10 7}#simu .sm-z .zhit{fill:none;stroke:transparent;stroke-width:22;pointer-events:stroke;cursor:move}
#simu .sm-z .zl{cursor:move}#simu .sm-z .zl rect{fill:var(--surface);stroke-width:2}#simu .sm-z .zl text{font:700 13px var(--f-ui);fill:var(--fg)}
#simu .sm-z .zr{fill:var(--surface);stroke-width:2.5;cursor:nwse-resize}#simu .sm-z .zri{stroke-width:2;pointer-events:none}
#simu .sm-notebox{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted);margin:6px 0}#simu .sm-notebox textarea,#simu .sm-notebox input{font:14px var(--f-ui);background:var(--sunk);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:7px 9px;resize:vertical}
#simu .sm-top{overflow-x:auto;scrollbar-width:thin}#simu .sm-top>*{flex:none}#simu .sm-wh .sm-name{border-color:var(--line);border-style:dashed}#simu .sm-pen{color:var(--muted);margin-left:-4px;font-size:15px}
#simu .sm-zcs{display:flex;gap:8px;flex-wrap:wrap}#simu .sm-zcs button{width:40px;height:40px;border-radius:50%;border:3px solid var(--zc);background:color-mix(in srgb,var(--zc) 25%,transparent);color:var(--fg);font-weight:700;font-size:16px;cursor:pointer}#simu .sm-zcs button.on{outline:2px solid var(--fg);outline-offset:2px}#simu .sm-sub.no{font-style:italic;opacity:.7}
#simu .sm-link .w{stroke:var(--muted);stroke-opacity:.75;stroke-width:2.5;stroke-linecap:round}
#simu .sm-link.down .w{stroke:var(--sm-ko);stroke-opacity:.8;stroke-dasharray:7 6}
#simu .sm-link.trunk .tw{stroke:var(--dv-switch);stroke-opacity:.3;stroke-width:8;stroke-linecap:round}
#simu .sm-link.trunk .w{stroke:var(--dv-switch);stroke-opacity:.95;stroke-width:3}
#simu .sm-link .hit{stroke:transparent;stroke-width:22;cursor:pointer}
#simu .sm-link .led{stroke:var(--sunk);stroke-width:2}#simu .sm-link.up .led{fill:var(--sm-ok);filter:drop-shadow(0 0 3px var(--sm-ok))}#simu .sm-link.down .led{fill:var(--sm-ko);filter:drop-shadow(0 0 3px var(--sm-ko))}
#simu .sm-pl{cursor:grab;touch-action:none;font:10.5px var(--f-mono);fill:var(--muted);paint-order:stroke;stroke:var(--sunk);stroke-width:4px;stroke-linejoin:round}
#simu .sm-pk{pointer-events:none}#simu .sm-pk.icmp{fill:#58a6ff;filter:drop-shadow(0 0 5px #58a6ff)}#simu .sm-pk.arp{fill:#f0b429;filter:drop-shadow(0 0 5px #f0b429)}#simu .sm-pk.tag{fill:none;stroke:var(--dv-switch);stroke-width:2;stroke-dasharray:3 3}
#simu .sm-zoom{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;gap:2px;padding:3px;border:1px solid var(--line);border-radius:14px;background:var(--sm-glass);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#simu .sm-zoom button{width:40px;height:40px;border-radius:11px;border:0;background:transparent;color:var(--fg);font:600 18px var(--f-ui);cursor:pointer}#simu .sm-zoom button:hover{background:var(--sunk)}
#simu .sm-tip{position:absolute;left:10px;right:66px;top:10px;display:flex;gap:8px;align-items:center;background:var(--sm-glass);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid var(--accent);border-radius:14px;padding:6px 6px 6px 14px;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.25)}
#simu .sm-tip span{flex:1}
#simu .sm-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:var(--muted);pointer-events:none;line-height:1.6}
#simu .sm-legend{position:absolute;left:10px;bottom:10px;display:flex;gap:10px;font-size:11.5px;color:var(--muted);background:var(--sm-glass);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid var(--line);border-radius:10px;padding:5px 9px;pointer-events:none}
#simu .sm-legend i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;vertical-align:0}
#simu .sm-stat{display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;color:var(--muted);padding:0 4px}
#simu .sm-x,#simu .sm-ib{min-width:40px;min-height:40px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:12px;font-size:16px;cursor:pointer}
#simu .sm-ib{font-weight:700}
#simu .sm-ov{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.45);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center}
#simu .sm-ov[hidden]{display:none}#simu #smHelp{z-index:85}
#simu .sm-ov.in{animation:smFade .18s ease-out}#simu .sm-ov.in .sm-sheet{animation:smUp .24s cubic-bezier(.2,.9,.3,1)}
@keyframes smFade{from{background:rgba(0,0,0,0)}}@keyframes smUp{from{transform:translateY(40px);opacity:.4}}
@media (prefers-reduced-motion:reduce){#simu .sm-ov.in,#simu .sm-ov.in .sm-sheet{animation:none}}
#simu .sm-sheet{position:relative;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:22px 22px 0 0;width:100%;max-width:680px;max-height:86dvh;overflow:auto;padding:8px 16px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;display:flex;flex-direction:column;gap:10px;box-shadow:0 -10px 40px rgba(0,0,0,.35)}
#simu .sm-grab{width:38px;height:5px;border-radius:3px;background:var(--line);margin:2px auto 0;flex:none}
#simu .sm-big{height:86dvh}
@media (min-width:760px){#simu .sm-ov{align-items:center}#simu .sm-sheet{border-radius:22px;max-height:90vh;padding-top:14px}#simu .sm-grab{display:none}#simu .sm-big{height:min(780px,90vh)}}
@media (max-width:759px){#simu .sm-big{position:fixed;left:0;right:0;top:0;height:100dvh;max-height:none;border-radius:0;padding-top:calc(8px + env(safe-area-inset-top))}#simu .sm-big .sm-grab{display:none}}
#simu .sm-wh{display:flex;align-items:center;gap:8px}#simu .sm-wh strong{flex:1;font-size:17px}
#simu .sm-chip{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:12px;background:var(--surface);border:1px solid var(--line);flex:none}
#simu .sm-name{flex:1;min-width:0;font:600 17px var(--f-ui);background:transparent;color:var(--fg);border:1px solid transparent;border-radius:10px;padding:7px 9px}
#simu .sm-name:hover,#simu .sm-name:focus{border-color:var(--line);background:var(--surface);outline:none}
#simu .sm-tabs{display:flex;gap:4px;padding:4px;border-radius:14px;background:var(--surface);border:1px solid var(--line);overflow-x:auto;scrollbar-width:none;flex:none}
#simu .sm-tabs button{flex:1;font:500 14px var(--f-ui);padding:8px 12px;border:0;border-radius:10px;background:none;color:var(--muted);cursor:pointer;white-space:nowrap;transition:background .15s,color .15s}
#simu .sm-tabs button.on{color:var(--accent-ink);background:var(--accent)}
#simu .sm-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;overflow:auto}
#simu .sm-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex:none}
#simu .sm-btn{font:500 14px var(--f-ui);min-height:40px;padding:6px 13px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#simu .sm-btn:hover{border-color:var(--muted)}
#simu .sm-danger{border-style:dashed!important}
#simu .sm-go{background:var(--accent)!important;color:var(--accent-ink)!important;border-color:var(--accent)!important}
#simu .sm-form{display:flex;flex-direction:column;gap:10px}
#simu .sm-seg{display:flex;padding:3px;border:1px solid var(--line);border-radius:12px;background:var(--surface);align-self:flex-start}
#simu .sm-seg button{border:0;background:none;color:var(--muted);padding:7px 14px;border-radius:9px;font:500 14px var(--f-ui)}#simu .sm-seg button.on{background:var(--accent);color:var(--accent-ink)}
#simu .sm-f{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
#simu .sm-f input,#simu .sm-q,#simu .sm-rn{font:16px var(--f-mono);background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:12px;padding:10px 12px;transition:border-color .15s,box-shadow .15s}
#simu .sm-f input:focus,#simu .sm-q:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 25%,transparent)}
#simu .sm-val p{margin:0 0 5px;padding:8px 11px;border-radius:11px;font-size:14px;line-height:1.45;background:var(--surface)}
#simu .sm-val .ko{border:1px dashed var(--fg)}#simu .sm-val .warn{border:1px dotted var(--muted)}
#simu .sm-mut{color:var(--muted);font-size:13px;margin:0;line-height:1.5}
#simu code{font-family:var(--f-mono);font-size:.92em}
#simu .sm-ok{font-weight:700;color:var(--sm-ok)}#simu .sm-ko{font-weight:700;color:var(--sm-ko);text-decoration:underline dotted}
:root:not([data-look="warm"]) #simu .sm-ok,:root:not([data-look="warm"]) #simu .sm-ko{color:inherit}
#simu .sm-term{flex:1;min-height:170px;display:flex;flex-direction:column;background:#0d1117;border:1px solid #30363d;border-radius:16px;overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.04)}
#simu .sm-th{display:flex;align-items:center;gap:10px;padding:7px 10px;background:#161b22;border-bottom:1px solid #30363d;color:#8b949e;font:12px var(--f-ui)}
#simu .sm-dots{display:flex;gap:5px}#simu .sm-dots i{width:9px;height:9px;border-radius:50%;background:#30363d}
#simu .sm-tt{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#simu .sm-mode{border:1px solid #30363d;background:#0d1117;color:#7ee787;border-radius:999px;padding:3px 10px;font:600 11.5px var(--f-ui);cursor:pointer;white-space:nowrap}
#simu .sm-mode[data-m="off"]{color:#8b949e}#simu .sm-mode[data-m="user"]{color:#79c0ff}#simu .sm-mode[data-m="priv"]{color:#7ee787}#simu .sm-mode[data-m="config"],#simu .sm-mode[data-m="if"],#simu .sm-mode[data-m="range"],#simu .sm-mode[data-m="svi"],#simu .sm-mode[data-m="vlan"],#simu .sm-mode[data-m="line"]{color:#f0b429}
#simu .sm-out{flex:1;margin:0;padding:10px 12px;overflow:auto;font:13px/1.45 var(--f-mono);color:#e6edf3;white-space:pre-wrap;word-break:break-word}
#simu .sm-out .c{color:#7ee787}#simu .sm-out .e{color:#ff7b72}#simu .sm-out .s{color:#79c0ff;opacity:.85}#simu .sm-out .w{color:#f0b429}#simu .sm-out .p{color:#7ee787;letter-spacing:2px}
#simu .sm-in{display:flex;align-items:center;gap:6px;padding:8px 12px;border-top:1px solid #30363d;font:14px var(--f-mono);color:#7ee787;background:#0d1117}
#simu .sm-in span{white-space:nowrap;max-width:60%;overflow:hidden;text-overflow:ellipsis}
#simu .sm-in input{flex:1;min-width:0;background:none;border:0;color:#ffcf5c;font:600 16px var(--f-mono);outline:none;caret-color:#ffcf5c}#simu .sm-out .u{color:#ffcf5c;font-weight:600}
@media (max-width:759px){#simu .sm-tnote{display:none}#simu .sm-out{font-size:12.5px}#simu .sm-term.ios .sm-out{white-space:pre;word-break:normal;overflow-x:auto;font-size:11.5px}}
#simu .sm-sugg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex:none}
#simu .sm-sugg button{flex:none;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:999px;padding:6px 11px;font:12.5px var(--f-mono);cursor:pointer;white-space:nowrap}
#simu .sm-keys{display:flex;gap:6px;flex:none}
#simu .sm-keys button{flex:1;min-height:44px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:12px;font:600 14px var(--f-ui);cursor:pointer;touch-action:manipulation;padding:0 4px}
#simu .sm-keys button:active{transform:scale(.96)}
#simu .sm-why{font-size:14px;line-height:1.55;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--surface);flex:none;max-height:38dvh;overflow:auto}
#simu .sm-why-h{display:block;font:600 11.5px var(--f-ui);letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}
#simu .sm-qt{border-collapse:collapse;width:100%;margin-top:6px;font-size:13.5px}#simu .sm-qt td{padding:4px 6px;border-top:1px solid var(--line);vertical-align:top}#simu .sm-qt td:first-child{white-space:nowrap}
#simu .sm-lnk{background:none;border:0;color:var(--fg);text-decoration:underline;font:inherit;cursor:pointer;padding:0 2px}
#simu .sm-tabwrap{overflow:auto;border:1px solid var(--line);border-radius:14px}
#simu .sm-tab{border-collapse:collapse;width:100%;font-size:13.5px}#simu .sm-tab td,#simu .sm-tab th{border-bottom:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}
#simu .sm-tab th{font:600 12px var(--f-ui);color:var(--muted);background:var(--surface);position:sticky;top:0}
#simu .sm-tab tr:last-child td{border-bottom:0}
#simu .sm-tab code{font:12.5px var(--f-mono);white-space:pre-wrap}
#simu .sm-st{font-size:12.5px;color:var(--muted);white-space:nowrap}#simu .sm-st.up{color:var(--sm-ok)}#simu .sm-st.off{text-decoration:line-through}
#simu .sm-tag{font:600 11px var(--f-ui);border:1px solid var(--dv-switch);color:var(--dv-switch);border-radius:999px;padding:1px 8px;white-space:nowrap}
#simu .sm-vlans{display:flex;flex-direction:column;gap:6px}
#simu .sm-vl{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:14px;padding:8px 10px;background:var(--surface)}
#simu .sm-vl small{display:block;color:var(--muted);font:12px var(--f-mono)}
#simu .sm-vn{min-width:42px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;font:700 13px var(--f-mono);background:var(--sunk);color:var(--fg)}
:root[data-look="warm"] #simu .sm-vn[style*="background"]{color:#111}
#simu .sm-ports{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:6px}
#simu .sm-ports button{min-height:46px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:12px;font:13px var(--f-mono);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center}
#simu .sm-ports button:hover:not(:disabled){border-color:var(--accent)}
#simu .sm-ports small{font:11px var(--f-ui);color:var(--muted)}
#simu .sm-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#simu .sm-plist{display:flex;flex-direction:column;gap:8px}
#simu .sm-prj{border:1px solid var(--line);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;background:var(--surface)}#simu .sm-prj.cur{border-color:var(--accent)}
#simu .sm-prj small{display:block;color:var(--muted)}
#simu .sm-qw{flex:none}#simu .sm-q{width:100%;box-sizing:border-box}
#simu .sm-res{display:flex;flex-direction:column;gap:8px;overflow:auto}
#simu .sm-card{border:1px solid var(--line);border-radius:14px;padding:10px 12px;background:var(--surface)}
#simu .sm-card summary{cursor:pointer;font-weight:600;font-size:15px;line-height:1.4}
#simu .sm-mode{margin:8px 0 4px;font-size:14px}
#simu .sm-ex{font:13px var(--f-mono);background:var(--sunk);border-radius:10px;padding:9px;white-space:pre-wrap;margin:4px 0}
#simu .sm-words{margin:6px 0 0;padding-left:18px;font-size:14px;line-height:1.5}
#simu .sm-hc,#simu .sm-soon{font:500 11px var(--f-ui);border:1px solid var(--line);border-radius:999px;padding:1px 7px;color:var(--muted);white-space:nowrap}#simu .sm-hc{border-style:dashed}
#simu .sm-start{border:1px solid var(--line);border-radius:14px;padding:10px 14px;font-size:14px;line-height:1.55;background:var(--surface)}#simu .sm-start ol{margin:6px 0 0;padding-left:20px}
#simu .sm-h{margin:6px 0 0;font-size:16px}#simu .sm-h4{margin:6px 0 0;font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
#simu .sm-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom));z-index:90;background:var(--accent);color:var(--accent-ink);padding:10px 16px;border-radius:14px;font-size:14px;max-width:92vw;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.3)}
#simu .sm-toast.in{animation:smUp .22s ease-out}
#simu .sm-foot-note{font-size:12.5px;color:var(--muted);margin:0 4px;line-height:1.5}
`;

/* ---------- rendu de la section ---------- */
/* affichage : taille du texte (A− / A+) et plein écran, gardés dans tssr-simu-vue */
const VUE=(()=>{try{return Object.assign({z:1},JSON.parse(localStorage.getItem('tssr-simu-vue')||'{}'))}catch(e){return{z:1}}})();
function vueSave(){try{localStorage.setItem('tssr-simu-vue',JSON.stringify(VUE))}catch(e){}}
function vueApply(){if(!root)return;root.style.setProperty('--smz',VUE.z);const a=$('#smZm',root),b=$('#smZp',root);if(a)a.disabled=VUE.z<=.85;if(b)b.disabled=VUE.z>=1.6}
function zoomText(dir){VUE.z=Math.round(Math.min(1.6,Math.max(.85,VUE.z+dir*.15))*100)/100;vueSave();vueApply();toast(`Taille du texte : ${Math.round(VUE.z*100)} %`)}
function fullToggle(on){on=on==null?!document.body.classList.contains('simfull'):on;document.body.classList.toggle('simfull',on);const b=$('#smFull',root);if(b){b.setAttribute('aria-pressed',on);b.innerHTML=on?'✕ <span class="lbl">Quitter le plein écran</span>':'⛶ <span class="lbl">Plein écran</span>'}
 const fs=document.fullscreenElement;if(on&&!fs&&matchMedia('(min-width:1000px)').matches&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
 if(!on&&fs&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});setTimeout(()=>{fitWin&&fitWin();fit()},120)}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('simfull'))fullToggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('simfull')&&!W.id&&root&&!root.querySelector('.sm-ov:not([hidden])'))fullToggle(false)});
function render(){root=document.getElementById('simu');if(!root)return;
 if(!root.dataset.ok){root.dataset.ok=1;document.head.appendChild(css);
  const solo=document.body.classList.contains('solo');
  root.innerHTML=`${solo?'<div class="solo-ban"><span><b>Simulateur réseau</b> · page à part : garde l’appli ouverte dans l’autre page pour suivre le lab. Tes projets sont enregistrés.</span><button type="button" class="btn" onclick="window.close()">Fermer cette page</button></div>':'<div class="solo-ban"><span>Envie de suivre un lab de l’appli en même temps ?</span><button type="button" class="btn" onclick="SIMU_POPOUT()">↗ Ouvrir le simulateur dans une autre page</button></div>'}<div class="sm-top"><button class="sm-proj" id="smProj" title="Mes projets">📁 <span id="smPname">Projet</span> ▾</button>
   <button id="smUndo" class="sm-ibtn" title="Annuler" aria-label="Annuler">↶</button><button id="smRedo" class="sm-ibtn" title="Rétablir" aria-label="Rétablir">↷</button>
   <button id="smSpeed" title="Vitesse du temps simulé">⏩ <span class="lbl">Vitesse</span> ×1</button><button id="smStep" title="Mode pas à pas : le temps s’arrête, une trame à la fois avec son contenu" aria-pressed="false">⏯ <span class="lbl">Pas à pas</span></button><button id="smDiag" title="Diagnostiquer : trouve les erreurs de configuration et explique comment les corriger">🩺 <span class="lbl">Diagnostiquer</span></button><button id="smDoc" title="Documenter : schéma, plan d’adressage, configurations et fiche pour le dossier professionnel">📄 <span class="lbl">Documenter</span></button><button id="smL3" title="Vue couche 3 : les réseaux IP, les routeurs et leurs voisins">🗺 <span class="lbl">Vue IP</span></button><button id="smLabs" title="Labs guidés, corrigés automatiquement">🎯 <span class="lbl">Labs</span></button><span class="sm-sp"></span><button id="smZm" class="sm-ibtn sm-az" title="Texte plus petit" aria-label="Texte plus petit">A−</button><button id="smZp" class="sm-ibtn sm-az" title="Texte plus grand" aria-label="Texte plus grand">A+</button><button id="smFull" title="Plein écran (Échap pour sortir)" aria-pressed="false">⛶ <span class="lbl">Plein écran</span></button><button id="smHelpB" class="sm-help">❓ Aide</button></div>
  <div class="sm-dock">${['pc','laptop','server','switch','mls','router'].map(t=>`<button data-add="${t}" title="Ajouter : ${TYPES[t].nom}">${svgIcon(t,28)}${TYPES[t].nom}</button>`).join('')}<span class="sep"></span>
   <button data-zone title="Dessiner une zone autour d’un VLAN, d’un réseau, d’un site…"><span class="em">▭</span>Zone</button><button data-mode="cable" title="Relier deux appareils"><span class="em">🔌</span>Câble</button><button data-mode="delete" title="Supprimer"><span class="em">🗑</span>Supprimer</button></div>
  <div class="sm-stage"><svg id="smSvg" aria-label="Carte du réseau"><defs><pattern id="smGrid" width="28" height="28" patternUnits="userSpaceOnUse"><circle class="sm-gd" cx="1.5" cy="1.5" r="1.5"/></pattern></defs>
   <g id="smVP"><rect x="-6000" y="-6000" width="12000" height="12000" fill="url(#smGrid)"/><g id="smZ"></g><g id="smL"></g><g id="smA"></g><g id="smD"></g><g id="smPL"></g></g></svg>
   <div class="sm-empty" id="smEmpty" hidden>Carte vide.<br>Ajoute un PC et un switch avec la barre du haut,<br>ou ouvre 📁 → un exemple.</div>
   <div class="sm-tip" id="smTip" hidden><span></span><button class="sm-x" id="smTipX" aria-label="Arrêter">✕</button></div>
   <div class="sm-legend"><span><i style="background:var(--sm-ok)"></i>actif</span><span><i style="background:var(--sm-ko)"></i>coupé</span><span><i style="background:#58a6ff"></i>ICMP</span><span><i style="background:#f0b429;border-radius:2px"></i>ARP</span><span><i class="blk"></i>bloqué (STP)</span></div>
   <div class="sm-stepp" id="smStepP" hidden></div><div class="sm-labp" id="smLabP" hidden></div>
   <div class="sm-zoom"><button id="smZin" aria-label="Zoomer">＋</button><button id="smZout" aria-label="Dézoomer">－</button><button id="smFit" aria-label="Tout voir">⤢</button></div></div>
  <div class="sm-stat" id="smStat"></div>
  <p class="sm-foot-note">Simulateur original (moteur et dessins faits pour cette appli). Étapes faites : 1 postes, câbles, ping · 2 terminal du switch, VLAN, trunks · 3 routeurs, inter-VLAN, routes statiques, RIP · 4 OSPF, DHCP, relais, DNS · 5 STP, HSRP, mode pas à pas. 6 bouton Diagnostiquer, test des pings, labs corrigés, cartes et modèles · 7 correction de ton travail Packet Tracer (texte collé).</p>
  <div class="sm-ov" id="smWin" hidden></div><div class="sm-ov" id="smPick" hidden></div><div class="sm-ov" id="smHelp" hidden></div><div class="sm-ov" id="smDg" hidden></div><div class="sm-toast" id="smToast" hidden></div>`;
  svg=$('#smSvg',root);vp=$('#smVP',svg);vueApply();
  root.addEventListener('click',e=>{const t=e.target;
   const a=t.closest('[data-add]');if(a){setMode('select');addDev(a.dataset.add);return}
   if(t.closest('.sm-dock [data-zone]')){setMode('select');addZone();return}
   const m=t.closest('.sm-dock [data-mode]');if(m){if(m.dataset.mode==='cable'&&mode!=='cable'){cablePick();return}setMode(mode===m.dataset.mode?'select':m.dataset.mode);return}
   if(t.closest('#smDiag')){openDiag();return}if(t.closest('#smL3')){openL3();return}if(t.closest('#smDoc')){openDoc();return}if(t.closest('#smLabs')){openLabs();return}if(labClick(t))return;if(t.closest('#smFull')){fullToggle();return}if(t.closest('#smStep')||t.closest('#smSX')){stepToggle();return}if(t.closest('#smSNext')){stepNext();return}if(t.closest('#smSAuto')){stepAuto();return}
   {const fk=t.closest('[data-fk]');if(fk){step.f[fk.dataset.fk]=!step.f[fk.dataset.fk];drawStep();return}const sh=t.closest('[data-sh]');if(sh){step.cur=step.list[+sh.dataset.sh];drawStep();return}}if(t.closest('#smZm')||t.closest('#smZp')){zoomText(t.closest('#smZp')?1:-1);return}
   if(t.closest('#smTipX'))setMode('select');else if(t.closest('#smUndo'))undo();else if(t.closest('#smRedo'))redo();
   else if(t.closest('#smProj'))openProjects();else if(t.closest('#smHelpB'))openHelp();
   else if(t.closest('#smSpeed')){speed=speed===1?10:1;$('#smSpeed').innerHTML=`⏩ <span class="lbl">Vitesse</span> ×${speed}`;toast(speed>1?'Temps simulé 10 fois plus rapide (ping, tracert…).':'Temps simulé à vitesse normale.')}
   else if(t.closest('#smZin')||t.closest('#smZout')){const r=$('.sm-stage',root).getBoundingClientRect();zoomAt(t.closest('#smZin')?1.25:.8,r.width/2,r.height/2)}
   else if(t.closest('#smFit'))fit()});
  document.addEventListener('keydown',e=>{if(root.closest('[hidden]')||root.hidden)return;const tg=e.target;if(tg&&/INPUT|TEXTAREA/.test(tg.tagName))return;
   if(e.key==='Escape'){if(!$('#smDg').hidden)closeOv($('#smDg'));else if(!$('#smHelp').hidden)closeOv($('#smHelp'));else if(!$('#smPick').hidden)closeOv($('#smPick'));else if(W.id)closeWin();else setMode('select')}
   else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}});
  wire();
  if(!ST.cur||!ST.p[ST.cur]){const k=Object.keys(ST.p);ST.cur=k[0]||newProject('Mon premier réseau',starter())}
  openProject(ST.cur)}
 else{drawAll()}
 startLoop()}
window.SIMU_RENDER=render;
window.SIMU_UI={get net(){return net},openDoc,openCmp,openL3,l3Model,openDev,openWhy,startCasse,startEcf,openPT,openDiag,openLabs,startLab,labTick,drawLab,curLab,openProject,newProject,starter2,starter3,starter4,starter5,starter6,step:()=>step,stepToggle,stepNext,addDev,commit,undo,redo,openHelp,openDev,setMode,fit,ST:()=>ST,term:id=>TERM[id]};
})();
