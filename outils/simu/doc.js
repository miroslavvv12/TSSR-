/* Simulateur réseau — étape 16 : documentation automatique du réseau (pour le dossier professionnel). Code et dessins originaux.
   S.DOC.build(net, {titre, pings}) → {html (document autonome, imprimable), fiche (texte des 5 rubriques du dossier professionnel), info} */
(function(G){
const S=G.SIMU;if(!S||!S.IOS||!S.IOS._)return;
const {ip,L3,RT,TYPES}=S;const {buildCfg,sVlanBrief}=S.IOS._;
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const isIOS=d=>d.type==='router'||d.type==='switch'||d.type==='mls',isH=d=>d.type==='pc'||d.type==='laptop'||d.type==='server';
const NOM={pc:'PC',laptop:'Portable',server:'Serveur',switch:'Switch (couche 2)',mls:'Switch couche 3',router:'Routeur'};
const KIND={straight:'droit',cross:'croisé',serial:'série',console:'console'};
const model=d=>d.type==='router'?'2911'+(d.cfg.mods?' · cartes : '+Object.entries(d.cfg.mods).map(([s,m])=>m+' (empl. '+s+')').join(', '):''):d.type==='switch'?(d.cfg.model||'2960-24TT'):d.type==='mls'?(d.cfg.model||'3560-24PS'):'—';
function schema(net){const D=Object.values(net.devs);if(!D.length)return'';const xs=D.map(d=>d.x),ys=D.map(d=>d.y);
 const x0=Math.min(...xs)-80,y0=Math.min(...ys)-60,W=Math.max(...xs)-x0+80,H=Math.max(...ys)-y0+70;let g='';
 for(const l of net.links){const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B)continue;const k=l.kind||l.k||'straight';
  g+=`<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="${k==='serial'?'#a0522d':'#555'}" stroke-width="2.2"${k==='cross'?' stroke-dasharray="7 4"':k==='serial'?' stroke-dasharray="2 4"':''}/>`;
  const lab=(P,Q,p)=>{const x=P.x+(Q.x-P.x)*.24,y=P.y+(Q.y-P.y)*.24;return`<text x="${x}" y="${y-5}" font-size="10" text-anchor="middle" fill="#333">${E(p)}</text>`};g+=lab(A,B,l.a.p)+lab(B,A,l.b.p)}
 for(const d of D){const n=`<text x="${d.x}" y="${d.y+36}" font-size="12" font-weight="700" text-anchor="middle" fill="#111">${E(d.name)}</text>`;
  if(d.type==='router')g+=`<circle cx="${d.x}" cy="${d.y}" r="20" fill="#2f5d8a"/><path d="M${d.x-10} ${d.y}h20M${d.x} ${d.y-10}v20" stroke="#fff" stroke-width="2.5"/>`+n;
  else if(d.type==='switch'||d.type==='mls')g+=`<rect x="${d.x-26}" y="${d.y-13}" width="52" height="26" rx="4" fill="${d.type==='mls'?'#5b4a8a':'#2f7d5b'}"/><path d="M${d.x-14} ${d.y-4}h28M${d.x+14} ${d.y+4}h-28" stroke="#fff" stroke-width="2"/>`+n;
  else g+=`<rect x="${d.x-16}" y="${d.y-14}" width="32" height="${d.type==='server'?30:22}" rx="3" fill="${d.type==='server'?'#7a5a2a':'#666'}"/>`+(d.type==='server'?'':`<rect x="${d.x-8}" y="${d.y+9}" width="16" height="4" fill="#666"/>`)+n}
 return`<svg viewBox="${x0} ${y0} ${W} ${H}" style="width:100%;max-height:520px;border:1px solid #ccc;border-radius:8px;background:#fff" role="img" aria-label="Schéma du réseau">${g}</svg>
 <p class="lg">Légende : trait plein = câble droit · tirets longs = câble croisé · pointillés = liaison série · rond = routeur · rectangle vert = switch · rectangle violet = switch couche 3 · petit écran = PC.</p>`}
function hostAddr(d){const a=d.role&&d.role.addr?d.role.addr(d):null;return a}
function plan(net){const R=[];for(const d of Object.values(net.devs)){
  if(isH(d)){const a=hostAddr(d);R.push([d.name,'Fa0',d.cfg.dhcp?(a?ip.s(a.a)+' (DHCP)':'DHCP (pas encore reçue)'):(d.cfg.ip||'—'),a?ip.s(ip.pMask(a.p))+' (/'+a.p+')':(d.cfg.mask||'—'),a&&a.gw!=null?ip.s(a.gw):(d.cfg.gw||'—')]);continue}
  if(!isIOS(d))continue;let I=[];try{I=L3.ifs(net,d)}catch(e){}
  for(const i of I)if(i.a!=null)R.push([d.name,i.n,ip.s(i.a),ip.s(ip.pMask(i.p))+' (/'+i.p+')',d.type==='switch'&&d.cfg.run.gw?d.cfg.run.gw:'—'])}
 return R}
function vlans(net){const o=[];for(const d of Object.values(net.devs)){if(d.type!=='switch'&&d.type!=='mls')continue;try{const t=sVlanBrief({net,d,out:()=>{}});if(t)o.push([d.name,t.replace(/^\n/,'')])}catch(e){}}return o}
function routes(net){const o=[];for(const d of Object.values(net.devs)){if(d.type!=='router'&&!(d.type==='mls'&&d.role.routing&&d.role.routing(d)))continue;let T=[];try{T=RT.table(net,d)}catch(e){}
  o.push([d.name,T.filter(r=>r.c!=='L').sort((a,b)=>a.n-b.n||a.p-b.p).map(r=>[r.c+(r.sub?' '+r.sub:''),ip.s(r.n)+'/'+r.p,r.c==='C'?'branché directement':r.nh!=null?'via '+ip.s(r.nh):'sortie '+(r.ifn||(r.i&&r.i.n)||''),r.i?r.i.n:(r.ifn||'')])])}return o}
const CODE={C:'réseau branché',S:'route statique',R:'RIP',O:'OSPF',D:'EIGRP'};
function feats(net){const F=[],cfg=Object.values(net.devs).filter(isIOS).map(d=>buildCfg(d,d.cfg.run)).join('\n');const has=r=>r.test(cfg);
 const nv=new Set();Object.values(net.devs).forEach(d=>{if(d.cfg.vlans)Object.keys(d.cfg.vlans).forEach(v=>{if(+v>1&&+v<1002)nv.add(v)})});
 if(nv.size)F.push(`création de ${nv.size} VLAN (${[...nv].sort((a,b)=>a-b).join(', ')}) et affectation des ports`);
 if(has(/switchport mode trunk/))F.push('liaisons trunk 802.1Q entre équipements');
 if(has(/encapsulation dot1Q/))F.push('routage inter-VLAN par sous-interfaces (router-on-a-stick)');
 if(has(/^ip routing/m))F.push('routage inter-VLAN sur un switch de couche 3');
 if(has(/^ip route /m))F.push('routes statiques');
 if(has(/^router rip/m))F.push('routage dynamique RIP');if(has(/^router ospf/m))F.push('routage dynamique OSPF');if(has(/^router eigrp/m))F.push('routage dynamique EIGRP');
 const srvD=Object.values(net.devs).filter(d=>d.type==='server'&&d.cfg.svc&&d.cfg.svc.dhcp&&d.cfg.svc.dhcp.on&&(d.cfg.svc.dhcp.pools||[]).length);
 if(srvD.length)F.push('service DHCP sur '+srvD.map(d=>d.name).join(', ')+' (pools du serveur)');else if(has(/^ip dhcp pool/m))F.push('service DHCP');if(has(/ip helper-address/))F.push('relais DHCP (ip helper-address)');
 if(has(/ip nat inside source/))F.push('NAT / PAT vers Internet');if(has(/^(access-list|ip access-list)/m))F.push('listes d’accès (ACL)');
 if(has(/standby \d+ ip/))F.push('redondance de passerelle HSRP');if(has(/transport input ssh/))F.push('accès d’administration à distance en SSH');
 if(has(/port-security/))F.push('sécurisation des ports (port-security)');if(has(/^enable secret/m))F.push('sécurisation des accès (enable secret, mots de passe des lignes)');
 if(has(/^interface Serial/m)&&has(/clock rate/))F.push('liaison série entre routeurs (horloge côté DCE)');
 return F}
function build(net,o){o=o||{};const titre=o.titre||'Mon réseau',date=new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
 const D=Object.values(net.devs),eq=D.filter(isIOS),H=D.filter(isH);
 const cnt=t=>D.filter(d=>d.type===t).length;const parc=[['router','routeur'],['mls','switch de couche 3'],['switch','switch'],['pc','PC'],['laptop','portable'],['server','serveur']].filter(([t])=>cnt(t)).map(([t,n])=>`${cnt(t)} ${n}${cnt(t)>1&&!/(s|PC)$/.test(n)?'s':''}`).join(', ');
 const F=feats(net);let P=null;if(o.pings&&H.length>=2){try{P=S.pingAll(net)}catch(e){P=null}if(P&&!P.R.length)P=null}
 const P_ok=P?P.R.filter(r=>r.ok).length:0;
 const tb=(head,rows)=>`<table><thead><tr>${head.map(h=>`<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${E(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const cab=net.links.map(l=>{const A=net.devs[l.a.d],B=net.devs[l.b.d];return[A?A.name:'?',l.a.p,B?B.name:'?',l.b.p,KIND[l.kind||l.k]||l.kind||l.k||'droit']});
 const fiche=[
  ['1. Décrivez les tâches ou opérations que vous avez effectuées, et dans quelles conditions',`J’ai conçu et configuré le réseau « ${titre} » (${parc}) : ${F.length?F.join(' ; '):'configuration de base des équipements'}. J’ai établi le plan d’adressage, câblé les équipements, puis vérifié le fonctionnement par des tests de connectivité${P?` (${P_ok} pings réussis sur ${P.R.length})`:''}.`],
  ['2. Précisez les moyens utilisés',`Simulateur réseau de mon appli d’entraînement (ou Cisco Packet Tracer) ; équipements de type Cisco (routeur 2911, switchs 2960 / 3560) ; ligne de commande IOS (configure terminal, interface, show running-config, show ip interface brief, show ip route${F.some(x=>/VLAN/.test(x))?', show vlan brief':''}) ; invite de commandes des postes (ipconfig, ping, tracert).`],
  ['3. Avec qui avez-vous travaillé ?','À compléter (seul, en binôme, avec le formateur…).'],
  ['4. Contexte','À compléter : centre de formation, entreprise ou projet, période, objectif du travail.'],
  ['5. Informations complémentaires (facultatif)',`Documentation produite : schéma du réseau, plan d’adressage, câblage, configurations des ${eq.length} équipements${P?', résultats des tests de connectivité':''}.`]];
 const ficheTxt=`${titre} — ${date}\n\n`+fiche.map(([t,x])=>t+'\n'+x).join('\n\n')+'\n\n(À relire et adapter : le jury attend la description de ton travail réel.)';
 const css=`body{font:14px/1.5 system-ui,Segoe UI,Arial,sans-serif;color:#111;max-width:1000px;margin:24px auto;padding:0 18px}h1{font-size:24px;margin:0}h2{font-size:18px;border-bottom:2px solid #2f5d8a;padding-bottom:3px;margin-top:28px}h3{font-size:15px;margin:16px 0 4px}
 table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #bbb;padding:4px 7px;text-align:left;vertical-align:top}th{background:#eef2f6}pre{background:#f6f6f6;border:1px solid #ddd;border-radius:6px;padding:8px 10px;font:12px/1.35 ui-monospace,Consolas,monospace;white-space:pre-wrap}
 .meta{color:#555;margin:4px 0 0}.lg{color:#555;font-size:12px}.ok{font-weight:700}.ko{font-weight:700;text-decoration:underline dotted}.fi p{margin:2px 0 10px}.note{background:#fff8e6;border-left:4px solid #e0a800;padding:6px 10px}
 @media print{h2{break-after:avoid}pre,table,svg{break-inside:avoid}body{margin:0}}`;
 const html=`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${E(titre)} — documentation réseau</title><style>${css}</style></head><body>
<h1>${E(titre)}</h1><p class="meta">Documentation technique du réseau · ${E(date)} · ${E(parc)}</p>
<h2>1. Schéma du réseau</h2>${schema(net)}
<h2>2. Matériel</h2>${tb(['Nom','Type','Modèle'],D.map(d=>[d.name,NOM[d.type]||d.type,model(d)]))}
<h2>3. Câblage</h2>${cab.length?tb(['Appareil','Port','Appareil','Port','Câble'],cab):'<p>Aucun câble.</p>'}
<h2>4. Plan d’adressage</h2>${tb(['Appareil','Interface','Adresse IP','Masque','Passerelle'],plan(net))}
${vlans(net).map(([n,t],i)=>`${i?'':'<h2>5. VLAN</h2>'}<h3>${E(n)} — show vlan brief</h3><pre>${E(t)}</pre>`).join('')||'<h2>5. VLAN</h2><p>Pas de switch.</p>'}
<h2>6. Routage</h2>${routes(net).map(([n,T])=>`<h3>${E(n)}</h3>${T.length?tb(['Code','Réseau','Chemin','Interface'],T.map(r=>[r[0]+' ('+(CODE[r[0][0]]||'')+')',r[1],r[2],r[3]])):'<p>Table de routage vide.</p>'}`).join('')||'<p>Pas de routeur.</p>'}
<h2>7. Tests de connectivité</h2>${P?`<p class="${P_ok===P.R.length?'ok':'ko'}">${P_ok===P.R.length?'✓':'✗'} ${P_ok} ping${P_ok>1?'s':''} réussi${P_ok>1?'s':''} sur ${P.R.length} (chaque poste vers chaque autre).</p>${P.R.some(r=>!r.ok)?tb(['De','Vers','Résultat'],P.R.filter(r=>!r.ok).map(r=>{const h=id=>(P.hosts.find(x=>x.id===id)||{}).name;return[h(r.a),h(r.b),'✗ échec'+(r.why?' : '+r.why:'')]})):''}`:'<p>Tests non inclus : option décochée, ou moins de 2 postes avec une adresse IP.</p>'}
<h2>8. Configurations des équipements</h2>${eq.map(d=>`<h3>${E(d.name)} — show running-config</h3><pre>${E(buildCfg(d,d.cfg.run).replace(/^!\n/,''))}</pre>`).join('')||'<p>Aucun équipement Cisco.</p>'}
<h2>9. Fiche pour le dossier professionnel</h2><p class="note">Texte de départ, généré à partir du réseau : relis-le et complète-le avec ton travail réel (le jury attend tes propres mots).</p><div class="fi">${fiche.map(([t,x])=>`<h3>${E(t)}</h3><p>${E(x)}</p>`).join('')}</div>
<p class="lg">Document produit par le simulateur réseau de l’appli d’entraînement TSSR.</p></body></html>`;
 return{html,fiche:ficheTxt,info:{dev:D.length,eq:eq.length,feats:F,pings:P?[P_ok,P.R.length]:null}}}
S.DOC={build,plan,feats};
})(typeof window!=='undefined'?window:globalThis);
