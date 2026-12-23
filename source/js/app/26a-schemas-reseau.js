/* ---------- Schémas de réseau (labs et exercices de l'atelier, QCM, examen blanc) ----------
   Dessin original en SVG. Le schéma montre le réseau décrit par la question, jamais la réponse.
   Spec : {n:[[id, colonne, ligne, type r|s|p|v|i, [lignes de texte]]], l:[[a, b, {a: texte côté a, b: texte côté b, m: texte au milieu, k: 'ser'|'trunk'}]]} */
const NS=window.NS=(()=>{
const NSW=176,NSH=124;
function nsIcon(t,x,y){const s='stroke="currentColor" stroke-width="1.6" fill="var(--surface)"';
  if(t==='r')return`<circle cx="${x}" cy="${y}" r="17" ${s}/><path d="M${x-9} ${y-4}h18m-4-4 4 4-4 4M${x+9} ${y+5}h-18m4-4-4 4 4 4" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
  if(t==='s')return`<rect x="${x-22}" y="${y-12}" width="44" height="24" rx="4" ${s}/><path d="M${x-13} ${y-4}h22m-4-3 4 3-4 3M${x+13} ${y+5}h-22m4-3-4 3 4 3" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
  if(t==='p')return`<rect x="${x-24}" y="${y-14}" width="22" height="16" rx="2" ${s}/><path d="M${x-17} ${y+6}h8" stroke="currentColor" stroke-width="1.6"/><rect x="${x+2}" y="${y-14}" width="22" height="16" rx="2" ${s}/><path d="M${x+9} ${y+6}h8" stroke="currentColor" stroke-width="1.6"/>`;
  if(t==='v')return`<rect x="${x-11}" y="${y-18}" width="22" height="36" rx="3" ${s}/><path d="M${x-6} ${y-10}h12M${x-6} ${y-4}h12M${x-6} ${y+2}h12" stroke="currentColor" stroke-width="1.3"/>`;
  return`<path d="M${x-22} ${y+10}a10 10 0 0 1 2-19a13 13 0 0 1 24-4a10 10 0 0 1 18 8a8 8 0 0 1-2 15z" ${s}/>`}
function nsText(x,y,s,b,anc){return`<text x="${Math.round(x)}" y="${Math.round(y)}" text-anchor="${anc||'middle'}"${b?' font-weight="700"':''}>${esc(s)}</text>`}
function NSVG(sp){if(!sp||!sp.n||!sp.n.length)return'';const CW=sp.w||NSW,RH=sp.h||NSH,P={},NL={};let C=0,Rw=0;sp.n.forEach(([id,c,r,t,ls])=>{P[id]=[c*CW+CW/2,r*RH+46];NL[id]=(ls||[]).length;C=Math.max(C,c+1);Rw=Math.max(Rw,r+1)});
  const W=C*CW,H=Rw*RH+6;let L='',T='';
  (sp.l||[]).forEach(([a,b,o])=>{o=o||{};if(!P[a]||!P[b])return;let A=P[a],B=P[b];
    /* lien vertical : part sous le nom de l'appareil du haut, sans traverser le texte */
    if(A[0]===B[0]){const[h,id]=A[1]<B[1]?[A,a]:[B,b],q=[h[0],h[1]+27+14*NL[id]];if(h===A)A=q;else B=q}
    const dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,nx=-uy,ny=ux;
    if(o.k==='ser'){const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,z=7;L+=`<path d="M${A[0]} ${A[1]}L${mx-ux*10} ${my-uy*10}L${mx-ux*3+nx*z} ${my-uy*3+ny*z}L${mx+ux*3-nx*z} ${my+uy*3-ny*z}L${mx+ux*10} ${my+uy*10}L${B[0]} ${B[1]}" fill="none" stroke="currentColor" stroke-width="2"/>`}
    else L+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="currentColor" stroke-width="${o.k==='trunk'?4.5:2}"/>`;
    /* étiquette d'extrémité : à côté du port, sans chevaucher l'icône ni le nom de l'appareil */
    const lab=(s,Q,id,vx,vy)=>{if(!s)return;
      if(Math.abs(vx)>.7)T+=nsText(Q[0]+vx*24,Q[1]-7+vy*24,s,0,vx>0?'start':'end');
      else if(Math.abs(vy)>.7)T+=nsText(Q[0]+7,vy>0?Q[1]+13:Q[1]-24,s,0,'start');
      else{const t=.32;T+=nsText(Q[0]+vx*d*t+6,Q[1]+vy*d*t,s,0,'start')}};
    lab(o.a,A,a,ux,uy);lab(o.b,B,b,-ux,-uy);
    if(o.m){const w=o.m.length*6.6+10,vt=Math.abs(uy)>.7,x=A[0]+dx/2-(vt?w/2+10:0),y=A[1]+dy/2+(vt?0:16);T+=`<rect x="${x-w/2}" y="${y-11}" width="${w}" height="15" rx="4" fill="var(--surface)" stroke="var(--line)"/>`+nsText(x,y,o.m)}});
  sp.n.forEach(([id,c,r,t,lines])=>{const[x,y]=P[id];L+=nsIcon(t,x,y);(lines||[]).forEach((s,i)=>{T+=nsText(x,y+33+i*14,s,i===0)})});
  return`<figure class="ns-fig"><figcaption><b>${sp.cap||'Schéma du réseau'}</b><button type="button" class="btn mini" data-nszoom>${svgI('full')}Voir en grand</button></figcaption><svg class="ns" viewBox="0 0 ${W} ${H}" role="img" aria-label="Schéma du réseau" data-w="${W}" style="width:${Math.round(W*(sp.z||1))}px">${L}${T}</svg><p class="ns-leg">Trait simple : câble Ethernet. Trait épais : trunk. Zigzag : liaison série.</p></figure>`}
/* QCM : début exact de la question → schéma */
const QS_STAT={n:[['p1',0,0,'p',['PC1','192.168.1.0/24']],['r1',1,0,'r',['R1']],['r2',2,0,'r',['R2']],['p2',3,0,'p',['PC2','192.168.2.0/24']]],l:[['p1','r1'],['r1','r2'],['r2','p2']]};
/* TP Cisco 2.4.3.4 (HSRP et GLBP) : seuls les éléments cités dans les questions (PC-A, S1, R1 192.168.1.1, R3, G0/1, adresse virtuelle) */
const QS_HSRP={n:[['pc',0,0,'p',['PC-A']],['s1',1,0,'s',['S1']],['r1',2,0,'r',['R1','192.168.1.1']],['s3',1,1,'s',['S3']],['r3',2,1,'r',['R3']],['i',3,0,'i',['Internet']]],
  l:[['pc','s1'],['s1','r1',{b:'G0/1'}],['s1','s3'],['s3','r3',{b:'G0/1'}],['r1','i'],['r3','i']],cap:'Schéma simplifié du TP · LAN 192.168.1.0/24 · passerelle virtuelle 192.168.1.254'};
const QS_EIG={n:[['r1',0,0,'r',['R1']],['r2',1,0,'r',['Voisin','10.1.1.2']]],l:[['r1','r2',{a:'Serial0/0/0',m:'liaison série',k:'ser'}]],w:220};
const QSCH=[
 ['Exemple du cours : PC1 (192.168.1.0/24) derrière R1',QS_STAT],['Pourquoi R1 connaît-il déjà 192.168.1.0/24',QS_STAT],
 ['Dans le TP, avant HSRP, PC-A',QS_HSRP],['Que fait la commande standby 1 ip 192.168.1.254',QS_HSRP],['Dans le TP, pourquoi R1 devient-il',QS_HSRP],['À quoi sert standby 1 preempt',QS_HSRP],['Avec GLBP en round-robin',QS_HSRP],
 ['Deux routeurs EIGRP reliés directement',{n:[['r1',0,0,'r',['R1','EIGRP']],['r2',1,0,'r',['R2','EIGRP']]],l:[['r1','r2',{m:'reliés directement'}]]}],
 ['Que signifie la ligne « D*EX',{n:[['r1',0,0,'r',['Ce routeur']],['r2',1,0,'r',['Voisin EIGRP','10.1.1.2']],['i',2,0,'i',['Internet']]],l:[['r1','r2'],['r2','i']]}],
 ['Que signifie le message « %DUAL-5-NBRCHANGE',QS_EIG],
 ['Exemple Cisco : le PC 10.1.1.1',{n:[['pc',0,0,'p',['PC','10.1.1.1']],['r',1,0,'r',['Routeur NAT']],['i',2,0,'i',['Internet']],['sv',3,0,'v',['Serveur','170.1.1.1']]],l:[['pc','r',{m:'inside'}],['r','i',{m:'outside'}],['i','sv']]}],
  ['Deux PC sont branchés sur le même switch, l\'un dans le VLAN 10',{n:[['a',0,0,'p',['PC','VLAN 10']],['sw',1,0,'s',['Switch']],['b',2,0,'p',['PC','VLAN 20']]],l:[['a','sw'],['sw','b']]}],
 ['Quelle différence entre un port d\'accès et un port de liaison',{n:[['a',0,1,'p',['PC VLAN 10']],['s1',0,0,'s',['Switch 1']],['s2',1,0,'s',['Switch 2']],['b',1,1,'p',['PC VLAN 10']]],l:[['a','s1',{b:'port d’accès'}],['s1','s2',{m:'trunk',k:'trunk'}],['s2','b',{a:'port d’accès'}]],w:200}]
];
const pourQ=q=>{const f=q&&QSCH.find(([k])=>q.startsWith(k));return f?NSVG(f[1]):''};
/* Schéma en grand : fenêtre du navigateur (Échap la ferme), taille réglable */
let D=null,k=1,w=0;
const taille=()=>{D.querySelector('svg').style.width=Math.round(w*k)+'px'};
function zoom(svg){if(!svg)return;
  if(!D){D=document.createElement('dialog');D.className='ns-zl';D.setAttribute('aria-label','Schéma en grand');
    D.innerHTML=`<div class="ns-zh"><b></b><button type="button" class="btn mini" data-z="-">Réduire</button><button type="button" class="btn mini" data-z="+">Agrandir</button><button type="button" class="btn mini primary" data-z="x">Fermer</button></div><div class="ns-zb"></div>`;
    document.body.appendChild(D);
    D.onclick=e=>{if(e.target===D)return D.close();const b=e.target.closest('[data-z]');if(!b)return;if(b.dataset.z==='x')return D.close();k=Math.max(.5,Math.min(3,k+(b.dataset.z==='+'?.25:-.25)));taille()}}
  D.querySelector('.ns-zh b').textContent=svg.closest('figure').querySelector('figcaption b').textContent;
  const b=D.querySelector('.ns-zb');b.replaceChildren(svg.cloneNode(true));w=+svg.dataset.w;k=Math.max(1,Math.min(1.8,(innerWidth*.9-60)/w,(innerHeight*.9-110)/(svg.viewBox.baseVal.height)));taille();D.showModal()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-nszoom]');if(b)zoom(b.closest('figure').querySelector('svg.ns'))});
return{svg:NSVG,pourQ,zoom}})();
