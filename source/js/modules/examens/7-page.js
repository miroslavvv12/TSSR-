/* 🎓 Examens blancs ECF (19/12/2026, demande de Dimitri : « dans l'application, que sur le PC »).
   Sujets dans outils/examens/e*.js (window.EXB_DATA). Rendu dans <section id="exb"> par window.EXB_RENDER().
   Épreuve de 2 h 30 d'un bloc : chrono sans repère ni rappel, aucune aide ; la correction n'apparaît qu'une fois l'épreuve rendue
   (ou le temps écoulé). Qualification, priorité et escalade des tickets sont notées automatiquement ; le reste se corrige avec Claude,
   à qui Dimitri envoie ses sorties de commandes et ses captures. État : localStorage 'tssr2-exb'. */
(()=>{
const DATA=(window.EXB_DATA||[]).slice().sort((a,b)=>a.num-b.num), KEY='tssr2-exb', DUR=150, root=document.getElementById('exb');
if(!root||!DATA.length)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const noPar=s=>String(s).replace(/\s*\([^)]*\)/g,'');
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
ST.e=ST.e||{};ST.h=ST.h||[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};PROG.partage(KEY,ST,['cur']);
const ex=id=>ST.e[id]||(ST.e[id]={ans:{},cap:{},notes:''});
const subj=id=>DATA.find(x=>x.id===id);
const left=e=>e.t0?Math.max(0,e.t0+DUR*60000-Date.now()):DUR*60000;
const hm=ms=>{const s=Math.ceil(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h+' h '+String(m).padStart(2,'0')+' min '+String(x).padStart(2,'0')+' s'};
const minUsed=e=>Math.round(Math.min(DUR*60000,(e.end||Date.now())-(e.t0||Date.now()))/60000);
const running=e=>!!(e.t0&&!e.end);
const ticketMax=t=>4+t.bareme.reduce((a,b)=>a+b[0],0);
const p1Max=s=>s.tickets.reduce((a,t)=>a+ticketMax(t),0);
const p2Max=s=>s.ptBareme.reduce((a,b)=>a+b[0],0);
const IMP={fort:'Fort',moyen:'Moyen',faible:'Faible'}, URG={haute:'Haute',moyenne:'Moyenne',basse:'Basse'};
const ESC={non:'Non',fonc:'Oui — fonctionnelle (vers le N2 / N3)',hier:'Oui — hiérarchique (vers un responsable)'};
const GRID={fort:{haute:1,moyenne:2,basse:3},moyen:{haute:2,moyenne:3,basse:4},faible:{haute:3,moyenne:4,basse:4}};
const PLBL={1:'P1 · critique',2:'P2 · haute',3:'P3 · moyenne',4:'P4 · basse'};

/* Note automatique d'un ticket : qualification 1, priorité 2, escalade 1 */
const autoT=(t,a)=>{a=a||{};const r={q:a.q===t.ans.q,p:+a.p===t.ans.p,esc:t.ans.esc.includes(a.esc),i:a.i===t.ans.i,u:a.u===t.ans.u};r.pts=(r.q?1:0)+(r.p?2:0)+(r.esc?1:0);return r};
const autoS=s=>{const e=ex(s.id);return s.tickets.reduce((n,t)=>n+autoT(t,e.ans[t.id]).pts,0)};

const css=document.createElement('style');
css.textContent=`
#exb{display:flex;flex-direction:column;gap:14px}
#exb h2{font-size:var(--t-6);margin:0}#exb h3{font-size:var(--t-5);margin:0}#exb h4{font-size:var(--t-4);margin:0}
#exb p{margin:0;line-height:1.6}#exb ul{margin:0;padding-left:20px;line-height:1.6}
#exb .exb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
#exb .exb-card{display:flex;flex-direction:column;gap:8px;text-align:left;font:inherit;color:inherit;cursor:pointer;margin:0}
#exb .exb-card:hover{border-color:var(--accent)}#exb .exb-card.run{border-color:var(--accent);background:var(--sel)}
#exb .exb-meta{font:500 var(--t-2) var(--f-ui);color:var(--muted)}
#exb .exb-tag{display:inline-block;font:500 var(--t-2) var(--f-ui);color:var(--muted)}#exb .run .exb-tag{color:var(--selfg);font-weight:600}#exb .done .exb-tag{color:var(--ok);font-weight:600}
#exb .exb-bar{position:sticky;top:var(--exbTop,64px);z-index:4;display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-l);padding:10px 14px}
#exb .exb-clock{font:600 var(--t-5) var(--f-mono);min-width:150px}
#exb .exb-sp{flex:1}
#exb .exb-part{display:flex;flex-direction:column;gap:14px}
#exb .exb-part>.exb-ph{font:600 var(--t-5) var(--f-ui)}
#exb .exb-mail{border:1px solid var(--line);border-radius:var(--r-l);overflow:hidden}
#exb .exb-mail .hd{background:var(--sunk);padding:10px 14px;font-size:var(--t-2);line-height:1.6;border-bottom:1px solid var(--line)}
#exb .exb-mail .bd{padding:12px 16px;display:flex;flex-direction:column;gap:8px}
/* ticket façon document Word */
#exb .exb-doc{background:var(--papier);color:var(--papier-fg);border:1px solid var(--papier-line);border-radius:var(--r-s);padding:22px 26px;font:var(--t-3)/1.6 Calibri,"Segoe UI",Arial,sans-serif;box-shadow:var(--pose);display:flex;flex-direction:column;gap:10px}
#exb .exb-doc table{border-collapse:collapse;width:100%;font-size:var(--t-2)}
#exb .exb-doc th,#exb .exb-doc td{border:1px solid var(--papier-line);padding:5px 8px;text-align:left;vertical-align:top}
#exb .exb-doc th{width:150px;font-weight:600;background:var(--papier-bg)}
#exb .exb-doc .tt{font:700 var(--t-4) Calibri,"Segoe UI",Arial,sans-serif;border-bottom:2px solid var(--papier-fg);padding-bottom:4px}
#exb .exb-doc .msg{border-left:3px solid var(--papier-line);padding:2px 0 2px 12px;display:flex;flex-direction:column;gap:6px}
#exb .exb-doc p{margin:0}
#exb .exb-form{display:grid;grid-template-columns:170px 1fr;gap:8px 12px;align-items:center;font-size:var(--t-2)}
#exb .exb-form label.l{font-weight:600}
#exb .exb-form select,#exb .exb-form textarea{font:var(--t-2) Calibri,"Segoe UI",Arial,sans-serif;color:var(--papier-fg);background:var(--papier);border:1px solid var(--papier-line);border-radius:var(--r-s);padding:4px 6px}
#exb .exb-form textarea{width:100%;min-height:70px;resize:vertical;box-sizing:border-box}
#exb .exb-form .rad{display:flex;gap:14px;flex-wrap:wrap}
#exb .exb-form .rad label{display:flex;flex-direction:row;gap:6px;align-items:center;cursor:pointer;margin:0}
#exb .exb-form .rad input{margin:0}
#exb .exb-form .full{grid-column:1/-1}
#exb table.exb-t{border-collapse:collapse;width:100%;font-size:var(--t-2)}
#exb table.exb-t th,#exb table.exb-t td{border:1px solid var(--line);padding:6px 9px;text-align:left;vertical-align:top}
#exb table.exb-t th{background:var(--sunk);font-weight:600}
#exb pre{margin:0;font:var(--t-1)/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:var(--r-l);padding:10px 12px;overflow-x:auto;white-space:pre}
#exb .exb-cons ol{margin:0;padding-left:22px;line-height:1.6}
#exb .exb-caps label{display:flex;gap:8px;align-items:flex-start;line-height:1.5;padding:3px 0;cursor:pointer}
#exb .exb-notes{width:100%;min-height:120px;font:var(--t-2) var(--f-mono);box-sizing:border-box;padding:8px;border:1px solid var(--line);border-radius:var(--r-l);background:var(--surface);color:var(--fg)}
#exb .exb-ok::before{content:"✓ Juste  ";font-weight:700;color:var(--ok)}
#exb .exb-ko::before{content:"✗ Faux  ";font-weight:700;color:var(--ko)}
#exb .exb-ok,#exb .exb-ko{display:block;padding:6px 10px;border-radius:var(--r);line-height:1.55}
#exb .exb-ok{border:2px solid var(--fg)}#exb .exb-ko{border:2px dashed var(--fg)}
#exb .exb-grille{border-collapse:collapse;font-size:var(--t-2)}
#exb .exb-grille th,#exb .exb-grille td{border:1px solid var(--fg);padding:5px 10px;text-align:center}
#exb .exb-grille td.on{outline:3px solid var(--fg);outline-offset:-3px;font-weight:800}
#exb .exb-grille td.on::before{content:"● "}
#exb .exb-why{font-size:var(--t-3);line-height:1.6}
#exb .exb-step{border-left:3px solid var(--fg);padding:2px 0 2px 12px;display:flex;flex-direction:column;gap:4px}
#exb .exb-step .p{font-size:var(--t-2);color:var(--muted)}
#exb .exb-hc{border:1px dashed var(--fg);border-radius:var(--r-l);padding:6px 10px;font-size:var(--t-2)}
#exb .exb-hc::before{content:"HORS COURS · ";font-weight:700;letter-spacing:.4px}
#exb .exb-score{font:700 var(--t-7) var(--f-ui)}
#exb .exb-yours{font-size:var(--t-2);line-height:1.6;border:1px solid var(--line);border-radius:var(--r-l);padding:8px 12px;white-space:pre-wrap}
#exb details.exb-d{border:1px solid var(--line);border-radius:var(--r-l)}
#exb details.exb-d>summary{cursor:pointer;padding:12px 14px;font-weight:600;list-style:none}
#exb details.exb-d>summary::-webkit-details-marker{display:none}
#exb details.exb-d>summary::before{content:"▸ "}#exb details.exb-d[open]>summary::before{content:"▾ "}
#exb details.exb-d>div{padding:0 14px 14px;display:flex;flex-direction:column;gap:12px}
#exb .exb-copy{font:500 var(--t-1) var(--f-ui);margin-left:8px}
#exb .exb-sch{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r-l);background:#fff;padding:6px}
#exb .exb-sch svg{display:block;margin:0 auto;color:#111;font-family:Calibri,"Segoe UI",Arial,sans-serif}
#exb .exb-leg{font-size:var(--t-2);color:var(--muted)}
#exb .exb-pta{width:100%;min-height:110px;font:var(--t-1) var(--f-mono);box-sizing:border-box;padding:8px;border:1px solid var(--line);border-radius:var(--r-l);background:var(--surface);color:var(--fg)}
#exb .exb-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}#exb .exb-kpi div{border:1px solid var(--line);border-radius:var(--r-l);padding:10px;display:flex;flex-direction:column}#exb .exb-kpi b{font-size:var(--t-6)}#exb .exb-kpi span{font-size:var(--t-2);opacity:.8}#exb .exb-hn{width:80px;padding:4px 6px;border:1px solid var(--line);border-radius:var(--r);background:transparent;color:inherit;font:inherit}
#exb .exb-chk{display:flex;flex-direction:column;gap:4px;font-size:var(--t-2)}
#exb .exb-chk .c{padding:3px 8px;border-radius:var(--r-s);line-height:1.5}
#exb .exb-chk .c.ok{border-left:3px solid var(--fg)}#exb .exb-chk .c.ok::before{content:"✓ "}
#exb .exb-chk .c.ko{border-left:3px dashed var(--fg)}#exb .exb-chk .c.ko::before{content:"✗ "}
#exb .exb-chk .c.na{border-left:3px dotted var(--fg);color:var(--muted)}#exb .exb-chk .c.na::before{content:"? "}
#exb .exb-chk .fx{display:block;font:var(--t-1) var(--f-mono);color:var(--muted)}
`;
document.head.appendChild(css);

let timer=null;
const stopTimer=()=>{if(timer){clearInterval(timer);timer=null}};

/* Schéma du réseau (dessiné pour l'appli, noir et blanc) : sch = {w, h, n:[[id, type r|s|pc|srv, x, y]], l:[[a, portA, b, portB, kind eth|ser]], z:[[x, y, w, h, nom]]}.
   Il décrit le réseau donné par le sujet, jamais la réponse (pas de trunk dessiné, pas d'adresse à calculer). */
function drawSch(S){
 const N={};S.n.forEach(n=>N[n[0]]={id:n[0],t:n[1],x:n[2],y:n[3],b:n[4]==='b'});
 const T=(x,y,t,o)=>`<text x="${x}" y="${y}" text-anchor="${(o&&o.a)||'middle'}" font-size="${(o&&o.s)||12}"${o&&o.b?' font-weight="700"':''} fill="currentColor">${esc(t)}</text>`;
 let z=(S.z||[]).map(q=>`<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" rx="10" fill="none" stroke="currentColor" stroke-dasharray="6 5"/>${T(q[0]+10,q[5]==='b'?q[1]+q[3]-9:q[1]+17,q[4],{a:'start',s:13,b:1})}`).join('');
 let L='',P='';
 S.l.forEach(l=>{const A=N[l[0]],B=N[l[2]];if(!A||!B)return;const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,px=-uy,py=ux;
  if(l[4]==='ser'){const m1=[A.x+dx*.44+px*9,A.y+dy*.44+py*9],m2=[A.x+dx*.56-px*9,A.y+dy*.56-py*9];L+=`<polyline points="${A.x},${A.y} ${m1} ${m2} ${B.x},${B.y}" fill="none" stroke="currentColor" stroke-width="1.6"/>`}
  else L+=`<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="currentColor" stroke-width="1.6"/>`;
  const lab=(n,t,txt)=>{if(!txt)return;const d=Math.min(n.t==='s'?70:58,len*.38),x=n.x+ux*d*t+px*11*(Math.abs(uy)>.7?1:-1)*(Math.abs(uy)>.7?1:1),y=n.y+uy*d*t+(Math.abs(uy)>.7?0:-8);P+=`<text x="${x}" y="${y+4}" text-anchor="${Math.abs(uy)>.7?'start':'middle'}" font-size="10.5" fill="currentColor" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(txt)}</text>`};
  lab(A,1,l[1]);lab(B,-1,l[3])});
 const ic=n=>{const{x,y}=n;if(n.t==='r')return `<circle cx="${x}" cy="${y}" r="20" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M${x-10} ${y-5}h20m-5-4l5 4-5 4M${x+10} ${y+5}h-20m5-4l-5 4 5 4" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
  if(n.t==='s')return `<rect x="${x-30}" y="${y-13}" width="60" height="26" rx="3" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M${x-18} ${y-4}h36m-5-4l5 4-5 4M${x+18} ${y+5}h-36m5-4l-5 4 5 4" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
  if(n.t==='srv')return `<rect x="${x-13}" y="${y-20}" width="26" height="40" rx="2" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M${x-8} ${y-11}h16M${x-8} ${y-4}h16M${x-8} ${y+3}h16" stroke="currentColor" stroke-width="1.4"/>`;
  return `<rect x="${x-17}" y="${y-15}" width="34" height="23" rx="2" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M${x} ${y+8}v5M${x-9} ${y+14}h18" stroke="currentColor" stroke-width="2"/>`};
 const nd=Object.values(N).map(n=>ic(n)+(n.t==='r'?T(n.x,n.y-27,n.id,{b:1,s:12}):n.t==='s'&&!n.b?T(n.x-36,n.y+4,n.id,{b:1,s:12,a:'end'}):n.t==='s'?T(n.x,n.y+29,n.id,{b:1,s:12}):T(n.x,n.y+(n.t==='srv'?35:31),n.id,{b:1,s:12}))).join('');
 return `<div class="exb-sch"><svg viewBox="0 0 ${S.w} ${S.h}" width="${S.w}" height="${S.h}" role="img" aria-label="Schéma du réseau">${z}${L}${nd}${P}</svg></div>
 <p class="exb-leg">Légende : rond = routeur · rectangle à flèches = switch · écran = PC · tour = serveur · trait droit = câble Ethernet · trait en zigzag = liaison série · cadre en pointillés = site. Les noms de ports sont écrits au bout de chaque câble.</p>`;
}

/* Correction automatique de la partie Packet Tracer : s.auto = {devs:[[nom, 'ios'|'pc', ce qu'il faut coller]], items:{n° de ligne du barème: [contrôles]}}. */
function runChk(c,txt){
 const t=String(txt||'').replace(/\r/g,'');if(!t.trim())return null;
 let src=t;
 if(c.h){const L=t.split('\n'),h=c.h.toLowerCase();const i=L.findIndex(x=>x.trim().toLowerCase()===h);if(i<0)return c.neg?false:false;const out=[];for(let j=i+1;j<L.length&&/^\s+\S/.test(L[j]);j++)out.push(L[j]);src=out.join('\n');}
 const f=new RegExp(c.re,'im').test(src);return c.neg?!f:f;
}
function autoPT(s,e){
 const A=s.auto;if(!A)return null;const P=e.pt||{};let got=0,max=0,auto=0;
 const rows=s.ptBareme.map((b,i)=>{const C=A.items[i];if(!C||!C.length)return {b,man:1};
  const R=C.map(c=>({c,r:runChk(c,P[c.d])}));const ok=R.filter(x=>x.r===true).length;const pts=Math.round(b[0]*ok/C.length*2)/2;
  got+=pts;auto+=b[0];return {b,R,pts}});
 rows.forEach(r=>{max+=r.b[0]});
 return {rows,got,auto,max};
}


/* Tableau « Où j'en suis » : résumé de chaque épreuve rendue, erreurs qui reviennent. */
const ORD={faible:0,moyen:1,fort:2,basse:0,moyenne:1,haute:2};
function tkErr(s,e){const r={q:0,p:0,esc:0,imp:[0,0],urg:[0,0],clo:0,t:[]};
 s.tickets.forEach(t=>{const a=e.ans[t.id]||{},x=autoT(t,a);if(!x.q)r.q++;if(!x.p)r.p++;if(!x.esc)r.esc++;
  if(a.i&&!x.i)r.imp[ORD[a.i]<ORD[t.ans.i]?0:1]++;if(a.u&&!x.u)r.urg[ORD[a.u]<ORD[t.ans.u]?0:1]++;if(!String(a.clo||'').trim())r.clo++;
  if(!x.q||!x.p||!x.esc)r.t.push(t.id)});return r}
const PTCAT=[['Tests',/^tests?\b/i],['Panne cachée',/panne/i],['NAT / PAT',/NAT|PAT/],['DNS',/DNS/],['Liaison série',/série/i],['Sous-interfaces (router-on-a-stick)',/sous-interface/i],['SVI et passerelle du switch',/SVI/i],['Trunk',/trunk/i],['VLAN et ports',/VLAN|ports? access/i],['Routage (statique, RIP, OSPF, route par défaut)',/route|RIP|OSPF|voisin/i],['DHCP et serveurs',/DHCP|serveur|postes/i],['Configuration de base et mots de passe',/base|vty|distance/i]];
/* Savoir-faire d'une ligne du barème réseau. Un test ou la panne cachée dépend de tout le reste : on ne devine pas. */
const PTSAV={'NAT / PAT':'nat',DNS:'dns','Liaison série':'ios','Sous-interfaces (router-on-a-stick)':'intervlan','SVI et passerelle du switch':'ios',Trunk:'trunk','VLAN et ports':'vlan','DHCP et serveurs':'dhcp','Configuration de base et mots de passe':'ios'};
const ptSav=l=>/^Routage/.test(ptCat(l))?/OSPF|voisin/i.test(l)?'ospf':/RIP/.test(l)?'rip':'routage':PTSAV[ptCat(l)];
const ptCat=l=>{const c=PTCAT.find(c=>c[1].test(l));return c?c[0]:'Autre'};
function ptHist(s,e){const R=autoPT(s,e);if(!R)return;const h=ST.h.find(x=>x.id===s.id);if(!h)return;h.pg=R.got;h.pm=R.auto;h.pc={};
 R.rows.forEach(r=>{if(r.man)return;const c=ptCat(r.b[1]),o=h.pc[c]||(h.pc[c]=[0,0]);o[0]+=r.b[0]-r.pts;o[1]+=r.b[0]})}
function dash(){const H=ST.h.filter(h=>h.id);if(!H.length)return '';
 const n=H.length,nt=H.reduce((a,h)=>a+(h.nt||0),0),sum=k=>H.reduce((a,h)=>a+(h.er?h.er[k]:0),0),sum2=(k,i)=>H.reduce((a,h)=>a+(h.er?h.er[k][i]:0),0);
 const avgMin=Math.round(H.reduce((a,h)=>a+h.min,0)/n),tout=H.filter(h=>h.min>=DUR).length;
 const pct=(x,m)=>m?Math.round(100*x/m):0;
 const tk=[['Qualification (incident / demande)',sum('q')],['Priorité',sum('p')],['Escalade',sum('esc')],['Clôture pas écrite',sum('clo')]].sort((a,b)=>b[1]-a[1]);
 const pc={};H.forEach(h=>{if(h.pc)for(const k in h.pc){const o=pc[k]||(pc[k]=[0,0]);o[0]+=h.pc[k][0];o[1]+=h.pc[k][1]}});
 const pcs=Object.entries(pc).filter(x=>x[1][0]>0).sort((a,b)=>b[1][0]/b[1][1]-a[1][0]/a[1][1]);
 const adv=[];
 if(sum2('urg',0)>=2)adv.push('Tu <b>sous-estimes souvent l\'urgence</b> ('+sum2('urg',0)+' fois) : cherche dans le message l\'échéance (« demain matin », « avant midi », « les camions attendent »).');
 if(sum2('urg',1)>=2)adv.push('Tu <b>surestimes souvent l\'urgence</b> ('+sum2('urg',1)+' fois) : « c\'est embêtant » n\'est pas « c\'est bloquant maintenant ».');
 if(sum2('imp',0)>=2)adv.push('Tu <b>sous-estimes souvent l\'impact</b> ('+sum2('imp',0)+' fois) : compte toutes les personnes bloquées, pas seulement celle qui écrit.');
 if(sum2('imp',1)>=2)adv.push('Tu <b>surestimes souvent l\'impact</b> ('+sum2('imp',1)+' fois) : une seule personne touchée = impact faible.');
 if(sum('esc')>=2)adv.push('L\'<b>escalade</b> revient ('+sum('esc')+' erreurs) : niveau 1 = comptes, groupes, droits, disques ; fonctionnelle = matériel, serveurs, sauvegardes ; hiérarchique = une décision ou une autorisation.');
 if(tout)adv.push('Tu as utilisé <b>tout le temps</b> sur '+tout+' épreuve'+(tout>1?'s':'')+' : traite d\'abord les tickets rapides, puis la partie Packet Tracer, et garde 10 minutes pour les captures.');
 if(pcs.length)adv.push('En Packet Tracer, ton point le plus faible : <b>'+esc(pcs[0][0])+'</b> ('+pct(pcs[0][1][0],pcs[0][1][1])+' % des points perdus).');
 return `<div class="card"><p class="eyebrow">Où j'en suis</p><h3>Mon tableau de bord des examens blancs</h3>
 <div class="exb-kpi"><div><b>${n}</b><span>épreuve${n>1?'s':''} rendue${n>1?'s':''}</span></div><div><b>${avgMin} min</b><span>temps moyen sur 150</span></div><div><b>${pct(H.reduce((a,h)=>a+h.a,0),H.reduce((a,h)=>a+h.m,0))} %</b><span>points automatiques des tickets</span></div>${H.some(h=>h.pm)?`<div><b>${pct(H.reduce((a,h)=>a+(h.pg||0),0),H.reduce((a,h)=>a+(h.pm||0),0))} %</b><span>points automatiques Packet Tracer</span></div>`:''}</div>
 <h4>Mes notes</h4><table class="exb-t"><tr><th>Date</th><th>Sujet</th><th>Temps</th><th>Tickets (auto)</th><th>Packet Tracer (auto)</th><th>Note de Claude /20</th></tr>${H.slice(0,15).map(h=>`<tr><td>${esc(h.d)}</td><td>${esc(h.t)}</td><td>${h.min} min${h.min>=DUR?' (tout)':''}</td><td>${h.a} / ${h.m}</td><td>${h.pm?h.pg+' / '+h.pm:'pas corrigé'}</td><td><input class="exb-hn" data-f="hnote" data-ts="${h.ts}" value="${esc(h.n||'')}" placeholder="ex. 13,5" inputmode="decimal"></td></tr>`).join('')}</table>
 <h4>Mes erreurs qui reviennent</h4>
 <table class="exb-t"><tr><th>Tickets (${nt} traités)</th><th>Erreurs</th></tr>${tk.map(x=>`<tr><td>${x[0]}</td><td>${x[1]} (${pct(x[1],nt)} %)</td></tr>`).join('')}</table>
 ${pcs.length?`<table class="exb-t"><tr><th>Packet Tracer</th><th>Points perdus</th></tr>${pcs.map(x=>`<tr><td>${esc(x[0])}</td><td>${Math.round(x[1][0]*2)/2} / ${x[1][1]} (${pct(x[1][0],x[1][1])} %)</td></tr>`).join('')}</table>`:'<p class="exb-meta">Les points perdus en Packet Tracer apparaîtront ici dès que tu utiliseras « Corriger ma partie Packet Tracer automatiquement ».</p>'}
 ${adv.length?`<h4>Ce qu'il faut travailler</h4><ul>${adv.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="exb-why">Aucune erreur ne revient pour l\'instant. Continue avec le sujet suivant.</p>'}
 <p class="exb-meta">Les notes de Claude se notent à la main : recopie la note sur 20 que je te donne après la correction complète.</p></div>`}
function render(){
 stopTimer();
 const cur=ST.cur&&subj(ST.cur);
 root.innerHTML=`<div class="exb-main" style="display:flex;flex-direction:column;gap:14px">${cur?viewSubj(cur):viewList()}</div>`;
 if(cur&&running(ex(cur.id)))startTimer(cur);
 const h=document.querySelector('header');if(h)root.style.setProperty('--exbTop',(h.offsetHeight+6)+'px');
}

function viewList(){
 const hist=ST.h.slice(0,10);
 return `<div class="card"><p class="eyebrow">Examens blancs · format ECF</p><h2>Mes examens blancs</h2>
 <p>Chaque sujet dure <b>2 h 30</b>, d'un seul bloc : des tickets à traiter sur ta VM Windows, puis un réseau à construire dans Packet Tracer. Pendant l'épreuve : ni indice, ni aide, ni repère de temps. La correction s'affiche quand tu rends ta copie.</p>
 <p>Après l'épreuve, envoie tes sorties de commandes et tes captures à Claude pour la correction complète et ta note sur 20.</p></div>
 <div class="exb-grid">${DATA.map(s=>{const e=ST.e[s.id]||{};const st=e.end?'done':e.t0?'run':'';return `<button class="card exb-card ${st}" data-a="open" data-id="${s.id}">
  <span class="exb-meta">Sujet ${s.num} · ${esc(s.niveau)}</span><h3>${esc(s.titre)}</h3><span class="exb-meta">${esc(s.resume)}</span>
  <span><span class="exb-tag">${e.end?'Rendu · '+autoS(s)+' / '+s.tickets.length*4+' pts automatiques':e.t0?'En cours':'Pas commencé'}</span></span></button>`}).join('')}</div>
 ${dash()}`;
}

function viewSubj(s){
 const e=ex(s.id);
 const head=`<div class="card"><button class="btn" data-a="back" style="align-self:flex-start">← Tous les examens blancs</button>
  <p class="eyebrow">Examen blanc n° ${s.num} · ${esc(s.niveau)} · format ECF</p><h2>${esc(s.titre)}</h2>`;
 if(!e.t0) return head+`<p><b>Durée : 2 h 30.</b> Le sujet s'affiche quand tu démarres. Prépare avant de commencer ta VM Windows 10/11 (avec un 2<sup>e</sup> disque) et Packet Tracer.</p>
  <div class="actions"><button class="btn primary" data-a="start" data-id="${s.id}">${e.arm?'Je confirme : démarrer le chrono de 2 h 30':'Commencer l\'épreuve'}</button>${e.arm?'<button class="btn" data-a="unarm" data-id="'+s.id+'">Annuler</button>':''}</div></div>`;
 if(running(e)) return head+`</div>${bar(s,e)}${sujet(s,e,false)}`;
 return head+`<p>Épreuve rendue · temps utilisé : <b>${minUsed(e)} min</b>${e.tout?' (temps écoulé)':''}.</p></div>${correction(s,e)}`;
}

function bar(s,e){return `<div class="exb-bar"><span class="exb-clock" id="exbClk">${e.hide?'Temps masqué':hm(left(e))}</span>
 <button class="btn" data-a="hide" data-id="${s.id}">${e.hide?'Afficher le temps restant':'Masquer le temps'}</button><span class="exb-sp"></span>
 <button class="btn primary" data-a="end" data-id="${s.id}">${e.arm2?'Je confirme : rendre ma copie':'Terminer et rendre ma copie'}</button>${e.arm2?'<button class="btn" data-a="unarm2" data-id="'+s.id+'">Annuler</button>':''}</div>`}

/* Le sujet. ro = lecture seule (rappel du sujet dans la correction). */
function sujet(s,e,ro){
 const dis=ro?' disabled':'';
 const P=s.pt;
 return `<div class="card"><h3>Contexte</h3>${s.contexte}</div>
 <div class="card"><h3>Cahier des charges</h3><div class="exb-mail"><div class="hd"><b>De :</b> ${esc(s.cdc.de)}<br><b>À :</b> ${esc(s.cdc.a)}<br><b>Objet :</b> ${esc(s.cdc.objet)}</div><div class="bd">${s.cdc.corps}</div></div></div>
 <div class="card exb-part"><span class="exb-ph">Partie 1 — Tickets utilisateurs · ${p1Max(s)} points</span>
  <p>Poste : <b>${esc(s.vm.poste)}</b> (VM ${esc(s.vm.os)}). Pour chaque ticket : qualifie-le (incident ou demande), donne sa priorité avec la grille impact × urgence de ton cours ITIL, indique s'il faut l'escalader, réalise ce qui est demandé sur ta VM, puis rédige la clôture.</p>
  <h4>Situation de départ à reproduire sur ta VM (non notée)</h4><ul>${s.vm.depart.map(x=>`<li>${x}</li>`).join('')}</ul>
  ${s.tickets.map(t=>ticket(t,e.ans[t.id]||{},dis)).join('')}
 </div>
 <div class="card exb-part"><span class="exb-ph">Partie 2 — Réseau sous Cisco Packet Tracer · ${p2Max(s)} points</span>
  ${P.intro}
  ${s.sch?`<h4>Schéma</h4>${drawSch(s.sch)}`:''}
  <h4>Matériel</h4><ul>${P.materiel.map(x=>`<li>${x}</li>`).join('')}</ul>
  <h4>Câblage</h4><table class="exb-t"><tr><th>De</th><th>Vers</th></tr>${P.cablage.map(c=>`<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td></tr>`).join('')}</table>
  <h4>Plan d'adressage</h4><table class="exb-t"><tr>${P.plan.tete.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${P.plan.lignes.map(l=>`<tr>${l.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>
  ${(P.scripts||[]).map((x,i)=>`<h4>${esc(x[0])}<button class="btn exb-copy" data-a="cpscript" data-i="${i}" data-id="${s.id}">Copier</button></h4><pre>${esc(x[1])}</pre>`).join('')}
  <h4>Travail demandé</h4><div class="exb-cons">${P.consignes.map(c=>`<p><b>${esc(c[0])}</b></p><ol>${c[1].map(x=>`<li>${x}</li>`).join('')}</ol>`).join('')}</div>
  <h4>Mes notes (brouillon, plan d'adressage…)</h4><textarea class="exb-notes" data-f="notes" data-id="${s.id}"${dis}>${esc(e.notes)}</textarea>
 </div>
 <div class="card exb-part"><span class="exb-ph">Rendu</span><p>À rendre : les captures d'écran ci-dessous (coche celles que tu as faites) et ton fichier .pkt.</p>
  <div class="exb-caps">${s.captures.map((c,i)=>`<label><input type="checkbox" data-f="cap" data-i="${i}" data-id="${s.id}"${e.cap[i]?' checked':''}${dis}> ${esc(c)}</label>`).join('')}</div></div>
 <div class="card exb-part"><span class="exb-ph">Barème · sur 100, ramené sur 20</span>
  <table class="exb-t"><tr><th>Élément</th><th>Points</th></tr>
  ${s.tickets.map(t=>`<tr><td>Ticket ${t.id} — ${esc(t.objet)} (qualification, priorité, escalade, traitement, clôture)</td><td>${ticketMax(t)}</td></tr>`).join('')}
  ${s.ptBareme.map(b=>`<tr><td>Packet Tracer — ${esc(noPar(b[1]))}</td><td>${b[0]}</td></tr>`).join('')}
  <tr><th>Total</th><th>${p1Max(s)+p2Max(s)}</th></tr></table></div>`;
}

function ticket(t,a,dis){
 const id=t.id, nm=n=>`data-t="${id}" data-f="${n}"`;
 const rad=(n,opts)=>`<span class="rad">${Object.entries(opts).map(([k,v])=>`<label><input type="radio" name="exb_${id}_${n}" value="${k}" ${nm(n)}${a[n]===k?' checked':''}${dis}> ${v}</label>`).join('')}</span>`;
 const sel=(n,opts)=>`<select ${nm(n)}${dis}><option value="">—</option>${Object.entries(opts).map(([k,v])=>`<option value="${k}"${String(a[n])===String(k)?' selected':''}>${v}</option>`).join('')}</select>`;
 const ta=(n,ph)=>`<textarea ${nm(n)} placeholder="${ph}"${dis}>${esc(a[n]||'')}</textarea>`;
 return `<div class="exb-doc"><div class="tt">Ticket ${id} — ${esc(t.objet)}</div>
 <table><tr><th>N° de ticket</th><td>${esc(t.num)}</td></tr><tr><th>Date / heure</th><td>${esc(t.date)}</td></tr><tr><th>Demandeur</th><td>${esc(t.de)}</td></tr><tr><th>Service</th><td>${esc(t.service)}</td></tr><tr><th>Poste concerné</th><td>${esc(t.poste)}</td></tr></table>
 <div class="msg">${t.msg}</div>
 <div class="exb-form">
  <label class="l">Qualification</label>${rad('q',{I:'Incident',D:'Demande'})}
  <label class="l">Impact</label>${sel('i',IMP)}
  <label class="l">Urgence</label>${sel('u',URG)}
  <label class="l">Priorité</label>${sel('p',PLBL)}
  <label class="l">Escalade</label>${rad('esc',ESC)}
  <label class="l full">Diagnostic et actions réalisées</label><div class="full">${ta('act','Ce que tu as constaté, la cause, ce que tu as fait (chemins, fenêtres, commandes)…')}</div>
  <label class="l full">Vérification</label><div class="full">${ta('ver','Comment tu as prouvé que c\'est résolu…')}</div>
  <label class="l full">Clôture / réponse au demandeur</label><div class="full">${ta('clo','Le texte de clôture du ticket…')}</div>
 </div></div>`;
}

function grille(i,u){
 const R=[['fort','Fort'],['moyen','Moyen'],['faible','Faible']], C=[['haute','Haute'],['moyenne','Moyenne'],['basse','Basse']];
 return `<table class="exb-grille"><tr><th>Impact \\ Urgence</th>${C.map(c=>`<th>${c[1]}</th>`).join('')}</tr>${R.map(r=>`<tr><th>${r[1]}</th>${C.map(c=>`<td class="${r[0]===i&&c[0]===u?'on':''}">P${GRID[r[0]][c[0]]}</td>`).join('')}</tr>`).join('')}</table>`;
}


/* Comparer une clôture de ticket à la clôture modèle (indicatif, ne donne pas de points). */
const nrm=x=>String(x||'').replace(/<[^>]+>/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const CLO_R=[
 ['Nature du ticket (incident ou demande)',/\b(incident|demande)\b/],
 ['Action réalisée (ce que tu as fait)',/\b(cree|ajoute|retire|supprime|desactive|reactive|active|initialise|reinitialise|modifie|corrige|remis|coupe|transfere|escalade|restaure|partage|refuse|change)/],
 ['Cause trouvée',/\b(cause|parce|car |a cause|origine|du a|venait)/,t=>t.ans.q==='I'&&/cause/i.test(t.clo)],
 ['Vérification (comment tu as prouvé que ça marche)',/(verifi|teste|test |controle|acces effectif|net user|net localgroup|ping|gestion des disques)/],
 ['Utilisateur informé',/(inform|prevenu|averti|avec l.utilisat|avec m\.|avec mme)/],
 ['Statut final (clôturé, transféré, en attente)',/(clotur|ferme|resolu|transfer|en attente|escalad)/]];
function cloKeys(t){const out=[],seen={},cl=nrm(t.clo);
 const add=w=>{const k=nrm(w).trim();if(k.length<2||seen[k]||!cl.includes(k))return;seen[k]=1;out.push([w.replace(/<[^>]+>/g,'').trim(),k])};
 t.sol.forEach(x=>{(String(x[1]).match(/<b>(.*?)<\/b>/g)||[]).forEach(m=>add(m.slice(3,-4)))});
 return out.slice(0,8)}
function cloCmp(t,txt){const y=nrm(txt);if(!y.trim())return '<p class="exb-why">Tu n\'as pas écrit de clôture : à l\'examen, un ticket sans clôture perd ses points de traçabilité.</p>';
 const R=CLO_R.filter(r=>!r[2]||r[2](t)).map(r=>[r[0],r[1].test(y)]),K=cloKeys(t).map(k=>[k[0],y.includes(k[1])]);
 const n=R.filter(r=>r[1]).length+K.filter(k=>k[1]).length,m=R.length+K.length;
 return `<div class="exb-chk"><p class="exb-meta" style="margin:0">Les rubriques d'une clôture complète :</p>${R.map(r=>`<span class="c ${r[1]?'ok':'ko'}">${esc(r[0])}${r[1]?'':' <span class="fx">absent de ta clôture</span>'}</span>`).join('')}
  ${K.length?`<p class="exb-meta" style="margin:6px 0 0">Les éléments précis du modèle (noms, groupes, réglages) :</p>${K.map(k=>`<span class="c ${k[1]?'ok':'ko'}">${esc(k[0])}${k[1]?'':' <span class="fx">pas cité</span>'}</span>`).join('')}`:''}
  <p class="exb-why" style="margin:6px 0 0"><b>${n} / ${m}</b> éléments retrouvés. C'est une aide : elle cherche des mots, elle ne juge pas le sens. La note de la clôture reste donnée par Claude.</p></div>`}
function correction(s,e){
 const auto=autoS(s), autoMax=s.tickets.length*4, rest=p1Max(s)+p2Max(s)-autoMax;
 const yours=(a,k,map)=>a[k]?(map?map[a[k]]:a[k]):'(pas de réponse)';
 return `<div class="card"><p class="eyebrow">Résultat automatique</p><div class="exb-score">${auto} / ${autoMax}</div>
  <p>Ce sont les points de <b>qualification, priorité et escalade</b> de tes tickets, comptés tout seuls. Les <b>${rest} autres points</b> (traitement des tickets, clôtures, Packet Tracer) se corrigent avec tes preuves${s.auto?' : la partie Packet Tracer d\'abord, dans la carte « Corriger ma partie Packet Tracer automatiquement » ci-dessous ; pour le reste':''} : clique sur « Copier mes réponses pour Claude », colle le texte dans la conversation avec Claude, puis ajoute tes sorties de commandes (Packet Tracer et Windows) et tes captures. Claude corrige ticket par ticket et question par question, et te donne ta note sur 20.</p>
  <div class="actions"><button class="btn primary" data-a="copyans" data-id="${s.id}">Copier mes réponses pour Claude</button><button class="btn" data-a="redo" data-id="${s.id}">${e.arm3?'Je confirme : tout effacer et recommencer':'Recommencer ce sujet'}</button>${e.arm3?'<button class="btn" data-a="unarm3" data-id="'+s.id+'">Annuler</button>':''}</div>
  <p id="exbCopied" class="exb-meta"></p></div>
${s.auto?ptCard(s,e):''}
 <div class="card exb-part"><span class="exb-ph">Correction — Partie 1 · Tickets</span>
  <p>Rappel de la grille de priorité de ton cours ITIL : impact (l'étendue des dégâts) × urgence (le délai avant que ça compte). Chaque organisation définit la sienne ; c'est celle de ton cours qui s'applique ici.</p>
  ${s.tickets.map(t=>{const a=e.ans[t.id]||{}, r=autoT(t,a);return `<details class="exb-d" open><summary>Ticket ${t.id} — ${esc(t.objet)} · automatique ${r.pts} / 4 · total du ticket ${ticketMax(t)} pts</summary><div>
   <h4>Qualification · 1 pt</h4><span class="${r.q?'exb-ok':'exb-ko'}">Ta réponse : ${esc(yours(a,'q',{I:'Incident',D:'Demande'}))} · attendu : <b>${t.ans.q==='I'?'Incident':'Demande'}</b></span><p class="exb-why">${t.why.q}</p>
   <h4>Priorité · 2 pts</h4><span class="${r.p?'exb-ok':'exb-ko'}">Ta réponse : impact ${esc(yours(a,'i',IMP))}, urgence ${esc(yours(a,'u',URG))}, ${esc(a.p?PLBL[a.p]:'pas de priorité')} · attendu : impact <b>${IMP[t.ans.i]}</b> × urgence <b>${URG[t.ans.u]}</b> = <b>${PLBL[t.ans.p]}</b></span>
   <p class="exb-why">${t.why.i} ${t.why.u}</p>${grille(t.ans.i,t.ans.u)}
   ${!r.p&&r.i&&r.u?'<p class="exb-why"><b>Tu avais le bon impact et la bonne urgence</b> : relis la grille, la case se trouve au croisement des deux.</p>':''}
   <h4>Escalade · 1 pt</h4><span class="${r.esc?'exb-ok':'exb-ko'}">Ta réponse : ${esc(yours(a,'esc',ESC))} · attendu : <b>${t.ans.esc.map(x=>ESC[x]).join(' ou ')}</b></span><p class="exb-why">${t.why.esc}</p>
   <h4>Résolution attendue</h4>${t.sol.map(x=>`<div class="exb-step"><b>${esc(x[0])}</b><span>${x[1]}</span>${x[2]?`<span class="p">Pourquoi : ${x[2]}</span>`:''}</div>`).join('')}
   <h4>Résultat attendu de la vérification</h4><pre>${t.verif}</pre>
   <h4>Exemple de clôture</h4><p class="exb-why">${t.clo}</p>
   <h4>Barème du traitement (corrigé par Claude avec tes captures)</h4><table class="exb-t">${t.bareme.map(b=>`<tr><td>${esc(b[1])}</td><td>${b[0]} pt${b[0]>1?'s':''}</td></tr>`).join('')}</table>
   <h4>Ce que tu as écrit</h4><div class="exb-yours"><b>Actions :</b> ${esc(a.act||'—')}\n<b>Vérification :</b> ${esc(a.ver||'—')}\n<b>Clôture :</b> ${esc(a.clo||'—')}</div>
   <h4>Ta clôture comparée à la clôture modèle</h4>${cloCmp(t,(e.clo2&&e.clo2[t.id]!=null)?e.clo2[t.id]:a.clo)}
   <details class="exb-d"><summary>Réécrire ma clôture pour m'entraîner</summary><div><textarea class="exb-pta" style="min-height:90px" data-f="clo2" data-t="${t.id}" data-id="${s.id}" placeholder="Réécris ta clôture ici, puis compare.">${esc((e.clo2&&e.clo2[t.id]!=null)?e.clo2[t.id]:(a.clo||''))}</textarea><div class="actions"><button class="btn" data-a="clocmp" data-id="${s.id}">Comparer à nouveau</button></div></div></details>
  </div></details>`}).join('')}
 </div>
 <div class="card exb-part"><span class="exb-ph">Correction — Partie 2 · Packet Tracer</span>
  <p>Commandes exactes dans l'ordre, pourquoi chaque étape, puis le résultat attendu des vérifications. Les adresses MAC, les numéros de port des traductions et les temps seront différents chez toi.</p>
  ${s.corrPT.map(c=>`<details class="exb-d" open><summary>${esc(c.t)}</summary><div>
   <p class="exb-why"><b>Pourquoi :</b> ${c.why}</p>${c.hc?`<div class="exb-hc">${esc(c.hc)}</div>`:''}
   <pre>${c.cmd}</pre>${c.verif?`<h4>Vérification attendue</h4><pre>${c.verif}</pre>`:''}${c.lire?`<p class="exb-why"><b>Comment lire le résultat :</b> ${c.lire}</p>`:''}
  </div></details>`).join('')}
  <h4>Barème Packet Tracer</h4><table class="exb-t">${s.ptBareme.map(b=>`<tr><td>${esc(b[1])}</td><td>${b[0]} pts</td></tr>`).join('')}<tr><th>Total partie 2</th><th>${p2Max(s)}</th></tr></table>
 </div>
 <details class="exb-d"><summary>Revoir le sujet tel que tu l'as eu</summary><div>${sujet(s,e,true)}</div></details>`;
}

function ptCard(s,e){
 const P=e.pt||{},R=e.ptDone?autoPT(s,e):null;
 return `<div class="card exb-part"><span class="exb-ph">Corriger ma partie Packet Tracer automatiquement</span>
 <p>Dans Packet Tracer, tape les commandes indiquées sur chaque appareil, sélectionne à la souris le texte du terminal, de la commande jusqu'à la fin, copie-le (Ctrl + C) et colle-le dans la case de l'appareil. Pour un PC : onglet Desktop → Command Prompt. Appuie sur Espace à chaque « --More-- » pour avoir la configuration complète.</p>
 ${s.auto.devs.map(d=>`<div><h4>${esc(d[0])}</h4><p class="exb-meta">À coller : ${esc(d[2])}</p><textarea class="exb-pta" data-f="pt" data-dev="${esc(d[0])}" data-id="${s.id}" placeholder="Colle ici ce que tu as obtenu sur ${esc(d[0])}…">${esc(P[d[0]]||'')}</textarea></div>`).join('')}
 <div class="actions"><button class="btn primary" data-a="ptgo" data-id="${s.id}">Corriger ma partie Packet Tracer</button></div>
 ${R?`<div class="card" style="gap:10px"><p class="eyebrow">Résultat Packet Tracer (vérifiable dans ce que tu as collé)</p><div class="exb-score">${R.got} / ${R.auto}</div>
  <p>Note provisoire de l'épreuve : tickets ${autoS(s)} / ${s.tickets.length*4} (qualification, priorité, escalade) + Packet Tracer ${R.got} / ${R.auto} = <b>${autoS(s)+R.got} / ${s.tickets.length*4+R.auto}</b>. Les ${p1Max(s)+p2Max(s)-s.tickets.length*4-R.auto} autres points (traitement des tickets, éléments qu'on ne voit qu'à l'écran) sont corrigés par Claude avec tes captures.</p>
  ${R.rows.map(r=>`<details class="exb-d"${r.R&&r.pts<r.b[0]?' open':''}><summary>${esc(r.b[1])} · ${r.man?'vérifié par Claude sur capture':r.pts+' / '+r.b[0]}</summary><div class="exb-chk">${r.man?'<span class="c na">Ce point ne se voit pas dans les sorties de commandes : envoie la capture demandée à Claude.</span>':r.R.map(x=>`<span class="c ${x.r===true?'ok':x.r===null?'na':'ko'}">${esc(x.c.lbl)}${x.r===null?` — rien de collé pour ${esc(x.c.d)}`:x.r?'':`<span class="fx">Attendu : ${esc(x.c.fix)}</span>`}</span>`).join('')}</div></details>`).join('')}
 </div>`:''}
 </div>`;
}

function answersText(s){
 const e=ex(s.id);
 const L=[`EXAMEN BLANC ECF n° ${s.num} — ${s.titre}`,`Temps utilisé : ${minUsed(e)} min sur 150${e.tout?' (temps écoulé)':''}`,`Points automatiques (qualification, priorité, escalade) : ${autoS(s)} / ${s.tickets.length*4}`,'','=== PARTIE 1 — TICKETS ==='];
 s.tickets.forEach(t=>{const a=e.ans[t.id]||{};L.push('',`--- Ticket ${t.id} — ${t.objet}`,`Qualification : ${a.q==='I'?'Incident':a.q==='D'?'Demande':'—'} · Impact : ${IMP[a.i]||'—'} · Urgence : ${URG[a.u]||'—'} · Priorité : ${a.p?PLBL[a.p]:'—'} · Escalade : ${ESC[a.esc]||'—'}`,`Actions : ${a.act||'—'}`,`Vérification : ${a.ver||'—'}`,`Clôture : ${a.clo||'—'}`)});
 {const R=autoPT(s,e);if(R&&e.ptDone){L.push('','=== PACKET TRACER (correction automatique de l\'appli) : '+R.got+' / '+R.auto+' ===');R.rows.forEach(r=>{if(r.man)return;L.push(`${r.b[1]} : ${r.pts} / ${r.b[0]}`);r.R.filter(x=>x.r!==true).forEach(x=>L.push(`   ✗ ${x.c.lbl}`))})}}
 L.push('','=== RENDU — captures cochées ===');s.captures.forEach((c,i)=>L.push(`${e.cap[i]?'[x]':'[ ]'} ${c}`));
 if(e.notes)L.push('','=== MES NOTES ===',e.notes);
 L.push('','(Je colle ensuite mes sorties de commandes Packet Tracer et Windows, et mes captures.)');
 return L.join('\n');
}
const copy=(txt,done)=>{const fb=()=>{const t=document.createElement('textarea');t.value=txt;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(x){}t.remove();done()};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,fb);else fb()};

function finish(s,tout){const e=ex(s.id);if(e.end)return;e.end=Math.min(Date.now(),e.t0+DUR*60000);e.tout=!!tout;delete e.arm2;
 /* Seuls la qualification, la priorité et l'escalade sont vérifiées par l'appli : les tickets ne prouvent que cela, si 75 % des points automatiques y sont */
 if(autoS(s)>=.75*4*s.tickets.length)s.tickets.forEach(t=>{if(autoT(t,e.ans[t.id]).pts===4)PREUVE('exb',s.id+':'+t.id,0)});
 ST.h.unshift({id:s.id,ts:Date.now(),d:new Date().toLocaleDateString('fr-FR'),t:'Sujet '+s.num+' · '+s.titre,min:minUsed(e),a:autoS(s),m:s.tickets.length*4,er:tkErr(s,e),nt:s.tickets.length});ST.h=ST.h.slice(0,30);save();render();window.scrollTo(0,0)}

function startTimer(s){const e=ex(s.id);timer=setInterval(()=>{if(!root.isConnected||root.hidden&&false)return;const l=left(e);if(l<=0){stopTimer();finish(s,true);return}const c=document.getElementById('exbClk');if(c&&!e.hide)c.textContent=hm(l)},1000)}

root.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a, s=b.dataset.id&&subj(b.dataset.id), e=s&&ex(s.id);
 if(a==='open'){ST.cur=b.dataset.id;save();render();window.scrollTo(0,0)}
 else if(a==='back'){ST.cur=null;save();render()}
 else if(a==='start'){if(!e.arm){e.arm=1;save();render();return}delete e.arm;e.t0=Date.now();e.ans={};e.cap={};e.notes='';save();render();window.scrollTo(0,0)}
 else if(a==='unarm'){delete e.arm;save();render()}
 else if(a==='hide'){e.hide=!e.hide;save();const c=document.getElementById('exbClk');if(c)c.textContent=e.hide?'Temps masqué':hm(left(e));b.textContent=e.hide?'Afficher le temps restant':'Masquer le temps'}
 else if(a==='end'){if(!e.arm2){e.arm2=1;save();const y=window.scrollY;render();window.scrollTo(0,y);return}finish(s,false)}
 else if(a==='unarm2'){delete e.arm2;save();const y=window.scrollY;render();window.scrollTo(0,y)}
 else if(a==='redo'){if(!e.arm3){e.arm3=1;save();render();return}ST.e[s.id]={ans:{},cap:{},notes:''};save();render();window.scrollTo(0,0)}
 else if(a==='unarm3'){delete e.arm3;save();render()}
 else if(a==='clocmp'){const y=window.scrollY;render();window.scrollTo(0,y)}
 else if(a==='ptgo'){e.ptDone=1;ptHist(s,e);
  /* Le corrigé est déjà affiché : la partie réseau prouve « Guidé » au plus, à 90 % des points automatiques */
  {const R=autoPT(s,e);if(R)BLOQUE.note('exb',s.id+':pt',[...new Set(R.rows.filter(r=>!r.man&&r.R.every(x=>x.r!==null)&&r.pts<r.b[0]/2).map(r=>ptSav(r.b[1])).filter(Boolean))]);if(R&&!e.prPt&&R.got>=.9*R.auto){e.prPt=1;PREUVE('exb',s.id+':pt',null)}}save();const y=window.scrollY;render();window.scrollTo(0,y)}
 else if(a==='copyans'){copy(answersText(s),()=>{const p=document.getElementById('exbCopied');if(p)p.textContent='✓ Copié. Colle-le dans la conversation avec Claude, puis ajoute tes sorties de commandes et tes captures.'})}
 else if(a==='cpscript'){const x=s.pt.scripts[+b.dataset.i];copy(x[1],()=>{b.textContent='✓ Copié';setTimeout(()=>b.textContent='Copier',1500)})}
});
const onField=ev=>{const el=ev.target;const f=el.dataset&&el.dataset.f;if(!f)return;
 if(f==='hnote'){const h=ST.h.find(x=>String(x.ts)===el.dataset.ts);if(h){h.n=el.value.trim();save()}return}
 if(f==='clo2'){const e=ex(el.dataset.id);if(!e.end)return;(e.clo2||(e.clo2={}))[el.dataset.t]=el.value;save();return}
 if(f==='pt'){const e=ex(el.dataset.id);if(!e.end)return;(e.pt||(e.pt={}))[el.dataset.dev]=el.value;save();return}
 if(f==='notes'||f==='cap'){const e=ex(el.dataset.id);if(!running(e))return;if(f==='notes')e.notes=el.value;else e.cap[el.dataset.i]=el.checked;save();return}
 const cur=ST.cur&&subj(ST.cur);if(!cur)return;const e=ex(cur.id);if(!running(e))return;const t=el.dataset.t;const A=e.ans[t]||(e.ans[t]={});A[f]=el.value;save()};
root.addEventListener('input',onField);root.addEventListener('change',onField);

window.EXB_RENDER=()=>render();
})();
