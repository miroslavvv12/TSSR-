/* ---------- Recherche dans toute l'appli ---------- */
const SEMOD=['clib','labs','winsrv','droits','nat'];let SIDX=null,SIDn=-1;
function seIndex(){const k=SEMOD.filter(Mod.pret).length;if(SIDX&&SIDn===k)return SIDX;SIDn=k;const I=S.nt.filter(e=>NTG[e.k]).map(e=>({ty:'Mon carnet',ti:e.t,tx:ntFoin(e),body:e.x||e.q,meta:NTG[e.k].n,go:()=>ntOuvre(e.id),gl:'Ouvrir ma fiche'}));
  for(const g of gloBuild())I.push({ty:'Glossaire',ti:g.t,tx:g.t+' '+g.d,body:g.d,meta:g.th+(g.hc?' · hors cours':'')});
  for(const f of [METH,...FICHES])I.push({ty:'Fiche',ti:'Fiche · '+f.t,tx:f.t+' '+f.intro+' '+f.blocs.map(([h,L])=>h+' '+L.join(' ')).join(' '),body:f.intro,go:()=>{fiTheme=S.pref.fiTheme=f.t;save();$('#sideNav button[data-qm="fiche"]').click();setTimeout(fiRender,0)},gl:'Ouvrir la fiche'});
  CMDS.forEach(c=>I.push({ty:'Commande',ti:c[1],tx:c[1]+' '+c[2].join(' ')+' '+c[3],body:c[2][0]+(c[3]?' — '+c[3]:''),code:1,meta:CATS[c[0]].n}));
  const labs=(L,sys,tab,pf)=>(L||[]).forEach(l=>{const it=l.intro||((CiscoLabs.NOTIONS||{})[l.id]||{}).quoi||'';I.push({ty:'Lab '+sys,ti:`Lab ${l.n} · ${l.titre}`,tx:l.titre+' '+it+' '+l.tasks.map(t=>t[0]+' '+t[1]).join(' '),body:it,go:()=>{$(`#sideNav button[data-tab="${tab}"]`).click();const b=$(`#${pf}Labs .sc[data-v="${l.id}"]`);b&&b.click()},gl:'Ouvrir le lab'})});
  labs(typeof CiscoLabs!=='undefined'?CiscoLabs.LABS:[],'Cisco','cisco','ci');labs(typeof LinuxLabs!=='undefined'?LinuxLabs.LABS:[],'Linux','linux','lx');
  parcAll().forEach(o=>I.push({ty:'Leçon',ti:o.x.t,tx:o.x.t+' '+(o.proj?o.x.d+' '+o.x.l:o.x.sais.join(' ')+' '+JSON.stringify(o.x.b).replace(/[\[\]{}"*]/g,' ')),body:o.proj?o.x.d:o.x.sais.join(' · '),go:()=>parcOpen(o.id),gl:o.proj?'Ouvrir le projet':'Ouvrir la leçon'}));
  if(typeof TssrCas!=='undefined')TssrCas.forEach(x=>I.push({ty:'Mise en situation',ti:x.t,tx:x.t+' '+x.ctx+' '+x.q.map(q=>q.q).join(' '),body:x.ctx,go:()=>{$('#sideNav button[data-tab="cas"]').click();casOpen(x.id)},gl:'Faire cet exercice'}));
  if(typeof DEP!=='undefined')DEP.forEach((d,i)=>I.push({ty:'Dépannage',ti:d.t,tx:d.t+' '+d.user+' '+d.lesson,body:'« '+d.user+' »',go:()=>{$('#sideNav button[data-tab="dep"]').click();depStart(i)},gl:'Faire ce scénario'}));
  for(const x of QUIZ)I.push({ty:'QCM',ti:x.q,tx:x.q+' '+x.o[0]+' '+x.e,body:'Réponse : '+x.o[0]+'. '+x.e,meta:x.t+(isHC(x)?' · hors cours':''),go:()=>goQuiz(x.t,'qcm'),gl:"S'entraîner sur ce thème",hide:1});
  for(const x of OUV)I.push({ty:'Question ouverte',ti:x.q,tx:x.q+' '+x.r,body:x.r,meta:x.t+(isHC(x)?' · hors cours':''),go:()=>goQuiz(x.t,'ouv'),gl:"S'entraîner sur ce thème",hide:1});
  if(window.CLIB)CLIB.F.forEach(f=>I.push({ty:'Bibliothèque Cisco',cl:f,ti:f.t,tx:f.t+' '+f.k+' '+f.b+' '+(f.s||[]).map(x=>x[1]).join(' '),body:f.b+(f.s&&f.s[0]?' — '+f.s[0][1]:''),meta:CLIB.CN[f.c]||'',go:()=>{$('#sideNav button[data-tab="clib"]').click();CLIB.open(f.id)},gl:'Ouvrir la fiche'}));
  for(const f of VERIF)I.push({ty:'Cours ou réalité',ti:f.th,tx:f.th+' '+(f.c||'')+' '+f.v,body:(f.c?'Ton cours : '+f.c+' ':'')+'En vrai : '+f.v,go:()=>{$('#navPages button[data-tab="verif"]').click()},gl:'Voir les sources'});
  if(typeof WsMis!=='undefined')WsMis.L.forEach(m=>I.push({ty:'Windows Server',ti:m.t,tx:'Windows Server Active Directory '+m.t+' '+m.ctx+' '+m.T.map(t=>t.t).join(' '),body:m.ctx,go:()=>{$('#navPages button[data-tab="winsrv"]').click();WinSrv.open(m.id)},gl:'Ouvrir la mission'}));
  LABT.pme.forEach(e=>I.push({ty:'Entreprise simulée',ti:e.id==='matin'?e.t:'« '+e.t+' »',tx:'Entreprise simulée ticket technicien support intranet panne '+(e.id==='matin'?'priorité impact urgence délai ':'')+(e.id==='changement'?'administrateur fenêtre rollback retour arrière annonce ':e.id==='incident'?'administrateur incident grave bilan post-mortem boucle ':'')+(['agence','internet','coupure'].includes(e.id)?'escalade escalader fournisseur opérateur route pare-feu ':'')+e.t,body:'Un ticket à traiter de bout en bout, dans une PME où le réseau, Windows et Linux sont reliés.',go:()=>navBtn('pme').click(),gl:'Ouvrir l\'entreprise'}));
  if(window.WINSIM_EXT)WINSIM_EXT.MISS.forEach(m=>I.push({ty:'Droits et serveurs',ti:m.t,tx:'Windows droits NTFS DHCP DNS '+m.t+' '+m.ctx,body:m.ctx,go:()=>{$('#navPages button[data-tab="drt"]').click();WINSIM_OPEN(m.id)},gl:'Ouvrir la mission'}));
  if(window.NATG_DATA)NATG_DATA.chap.forEach(c=>I.push({ty:'NAT / PAT',ti:c.titre,tx:'NAT PAT '+c.titre+' '+c.mots.map(x=>x.join(' ')).join(' '),body:c.mots.map(x=>x[0]).join(' · '),go:()=>{$('#navPages button[data-tab="natg"]').click();NATG_OPEN(c.qs[0]?c.qs[0].id:'pt')},gl:'Ouvrir cette partie'}));
  I.forEach(e=>e.n=nk(e.tx));return SIDX=I}
const ORD=['Mon carnet','Leçon','Cours ou réalité','Mise en situation','Entreprise simulée','Glossaire','Fiche','Commande','Bibliothèque Cisco','Lab Cisco','Lab Linux','Windows Server','Droits et serveurs','NAT / PAT','Dépannage','QCM','Question ouverte'];
function seRun(){if(!Mod.pret(SEMOD))Mod.quand(SEMOD,()=>{if($('#seIn').value.trim())seRun()},()=>{});const raw=$('#seIn').value.trim(),q=nk(raw),W=q.split(/\s+/).filter(w=>w.length>1);
  if(!W.length){$('#seRes').innerHTML='';$('#seInfo').hidden=false;return}$('#seInfo').hidden=true;
  const H=seIndex().filter(e=>W.every(w=>e.n.includes(w))),by={};H.forEach(e=>(by[e.ty]=by[e.ty]||[]).push(e));
  const hl=t=>{let h=esc(t);for(const w of W){const re=new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi');h=h.replace(re,'<mark>$1</mark>')}return h};
  let html='',k=0;const keep=[];
  for(const ty of ORD){const L=by[ty];if(!L)continue;html+=`<div class="segrp">${ty} · ${L.length}</div>`;
    L.slice(0,ty==='QCM'?15:8).forEach(e=>{keep.push(e);html+=`<div class="sehit"><b>${hl(e.ti)}</b>${e.meta?`<span class="meta">${esc(e.meta)}</span>`:''}
      ${e.hide?`<button class="link" data-show="${k}">Voir la réponse</button><div class="ans" hidden>${hl(e.body)}</div>`:`<div class="ans">${e.code?`<code>${esc(e.body)}</code>`:hl(e.body.length>260?e.body.slice(0,259)+'…':e.body)}</div>`}
      ${e.go?`<div><button class="btn" data-go="${k}">${esc(e.gl)}</button></div>`:''}</div>`;k++});
    if(L.length>(ty==='QCM'?15:8))html+=`<p class="empty">… et ${L.length-(ty==='QCM'?15:8)} autre(s) : précise ta recherche.</p>`}
  $('#seRes').innerHTML=H.length?`<p class="empty">${H.length} résultat${H.length>1?'s':''}</p>`+html:'<p class="empty">Aucun résultat. Essaie un autre mot (ou un sigle : DHCP, VLAN, NAT…).</p>';
  $$('#seRes [data-show]').forEach(b=>b.onclick=()=>{const a=b.nextElementSibling;a.hidden=!a.hidden;b.textContent=a.hidden?'Voir la réponse':'Cacher la réponse'});
  $$('#seRes [data-go]').forEach(b=>b.onclick=()=>keep[+b.dataset.go].go())}
let seT=null;$('#seIn').oninput=()=>{clearTimeout(seT);seT=setTimeout(seRun,150)};

