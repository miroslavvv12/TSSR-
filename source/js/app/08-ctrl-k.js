/* ---------- Ctrl + K : pages, leçons, labs, commandes, définitions. Sert aussi à choisir la page à mettre à côté. ---------- */
const PDESC={home:'Ce que tu fais maintenant, ce que tu dois revoir, où tu en es.',parc:'Les 8 étapes et leurs 50 leçons : cours, exercices et projets.',plan:'Ce que tu fais ce soir, dans l\'ordre et minute par minute.',search:'Tous les résultats dans les leçons, les fiches, les commandes et les questions.',
 'quiz:qcm':'Une question, quatre réponses, une explication.','quiz:cartes':'Une notion d\'un côté, sa réponse de l\'autre.','quiz:ouv':'Tu rédiges, puis tu compares avec la réponse modèle.','quiz:rev':'Les questions qui reviennent aujourd\'hui, au bon moment pour les retenir.',carnet:'Tes réponses ratées, avec la correction.',
 pme:'Une PME simulée où le réseau, Windows et Linux sont reliés. Tu en es le technicien.',cas:'Des demandes d\'entreprise à traiter de bout en bout, notées comme à l\'examen.',soirs:'Des soirées d\'exercices type ECF, toutes corrigées.',atelier:'Des exercices Packet Tracer guidés.',
 netlab:'Pose les appareils, câble-les, configure-les et regarde passer les paquets.',reseau:'Trouve la panne d\'un réseau, ou suis un paquet saut par saut.',cisco:'Un terminal Cisco simulé : switchs et routeurs, du premier mot de passe au dépannage.',dep:'Un utilisateur t\'appelle : teste, trouve la cause, corrige.',sr:'Masques, plages, diffusion : des calculs corrigés étape par étape.',ports:'Les numéros de port à connaître.',ordre:'Range chaque protocole dans sa couche.',
 winsrv:'Un contrôleur de domaine simulé, à la souris ou en PowerShell.',linux:'Un terminal Linux simulé : fichiers, droits, utilisateurs, processus.',vm:'Des labs sur tes vraies machines virtuelles, vérifiés par l\'appli.',cmd:'Retrouve la bonne commande Cisco, Windows ou Linux.',
 'quiz:fiche':'L\'essentiel de chaque thème sur une page.',notes:'Tes commandes, tes procédures et tes notes, à retrouver et à exporter en PDF.',verif:'Ce que dit le cours et ce qu\'on fait en entreprise, avec les sources.',glo:'Tous les mots du métier, expliqués simplement.',clib:'Les commandes Cisco : syntaxe, exemple, pièges.',dec:'Colle une commande ou un résultat : l\'appli te l\'explique.',simule:'Quelles commandes marchent dans les labs Cisco, et ce qui diffère d\'un vrai appareil.',
 sujets:'Une entreprise, des demandes, 2 h 15 : ta copie est corrigée sur le résultat obtenu.','quiz:exam':'Des questions chronométrées et une note sur 20.','quiz:oral':'Réponds à voix haute, comme devant le jury.',titre:'Les blocs du titre et ta réussite dans chacun.',dp:'Tes exemples de travail, rédigés pour le dossier professionnel.','quiz:bilan':'Ta progression, ta régularité et ce qu\'il faut retravailler.',comp:'Chaque savoir-faire du titre : son niveau, ses preuves, et quoi faire pour monter.',reel:'Ce que tu sais faire seul ou pas, sans détour, pour l\'examen, le stage et l\'entretien.',hors:'Ce qui est enregistré sur ton PC, et les mises à jour.'};
const PMOTS={reel:'niveau réel autonomie cv stage entretien embauche tuteur examen prêt',notes:'carnet technique notes commandes procédures pdf mémo personnel',sr:'masque cidr ip calcul adressage',winsrv:'active directory ad powershell utilisateur groupe ou',netlab:'packet tracer simulateur cable switch routeur',cisco:'ios terminal vlan ospf',linux:'debian ubuntu bash terminal',vm:'virtualbox machine virtuelle',ordre:'couches tcp ip',dp:'dossier professionnel',sujets:'examen blanc complet ecf sujet tirage bloc 2 mise en situation chronomètre note',titre:'examen rncp blocs',pme:'entreprise simulée ticket technicien support intranet panne',cas:'mise en situation entreprise ticket','quiz:bilan':'statistiques progression notes',comp:'maîtrise niveau savoir-faire preuves autonome titre prérequis',hors:'version mise à jour installer internet connexion fichiers place',verif:'erreur cours sources',dec:'traduire expliquer config',simule:'simulateur limites commande cisco manque réalité'};
/* Pages qui vont bien ensemble */
const PDUO={reel:['comp','dp','sujets'],notes:['netlab','cisco','linux','dec'],parc:['netlab','cisco','winsrv','quiz:fiche','glo'],plan:['parc','quiz:fiche','netlab','cisco'],netlab:['parc','clib','sr','quiz:fiche','dec'],reseau:['quiz:fiche','clib','glo','netlab'],cisco:['clib','dec','parc','quiz:fiche','sr'],dep:['quiz:fiche','glo','cmd'],sr:['quiz:fiche','netlab','glo'],ports:['quiz:fiche','glo','ordre'],ordre:['quiz:fiche','ports','glo'],
 winsrv:['parc','quiz:fiche','cmd','glo'],linux:['cmd','parc','quiz:fiche','glo'],vm:['parc','cmd','quiz:fiche','glo'],cmd:['quiz:fiche','clib','glo'],pme:['quiz:fiche','clib','cmd','glo'],sujets:['comp','titre'],cas:['quiz:fiche','netlab','cisco','clib','sr'],soirs:['quiz:fiche','cisco','sr','clib'],atelier:['clib','dec','sr','quiz:fiche'],
 'quiz:qcm':['quiz:fiche','glo','verif','clib'],'quiz:cartes':['quiz:fiche','glo'],'quiz:ouv':['quiz:fiche','glo','verif'],'quiz:rev':['quiz:fiche','glo','verif'],carnet:['quiz:fiche','glo','quiz:qcm'],'quiz:fiche':['quiz:qcm','quiz:cartes','cisco','netlab'],glo:['quiz:qcm','parc','quiz:fiche'],clib:['cisco','netlab','dec'],dec:['cisco','netlab','clib'],simule:['cisco','netlab','clib'],verif:['quiz:fiche','quiz:qcm','parc'],titre:['quiz:exam','dp','quiz:fiche'],dp:['titre','cas','quiz:fiche'],'quiz:exam':['quiz:fiche','titre'],'quiz:oral':['dp','quiz:fiche','titre'],comp:['quiz:bilan','parc','titre'],home:['plan','parc','comp'],'quiz:bilan':['comp','parc','carnet','quiz:fiche'],search:['parc','quiz:fiche']};
const Pal=(()=>{
  const TI={'Mon carnet':'doc','Leçon':'route','Cours ou réalité':'scale','Mise en situation':'case','Glossaire':'abc','Fiche':'sheet','Commande':'term','Bibliothèque Cisco':'lib','Lab Cisco':'router','Lab Linux':'linux','Windows Server':'win','Dépannage':'sos','QCM':'quest','Question ouverte':'pen'};
  let D=null,L=[],i=0,cote=false,rend=null,tq=0;
  const gn=k=>{const G=navGrp(k);return G?$(`#sideNav .gb[data-grp="${G.g}"] .lb`).textContent:''};
  const page=k=>({k,ic:navIco(k),t:navNom(k),s:gn(k)===navNom(k)?'':gn(k),d:PDESC[k]||'',f:()=>navBtn(k).click(),sec:secOf(k)});
  const actions=()=>[
    {ic:'pen',t:'Nouvelle fiche dans mon carnet',d:'Une commande, une procédure ou une note, sans quitter la page.',f:()=>CARNET.neuf({}),x:1},
    {ic:'keyb',t:'Raccourcis clavier et souris',d:'La liste de tous les raccourcis. Elle s\'ouvre aussi avec F1.',f:()=>Raccourcis.ouvre(),x:1},
    {ic:'full',t:'Plein écran',d:'Le menu et l\'en-tête disparaissent. Échap pour en sortir.',f:()=>Volet.plein(true),x:1},
    Volet.on?{ic:'one',t:'Revenir à une seule page',d:'La page active reste, l\'autre se ferme.',f:()=>Volet.ferme(Volet.act==='a'?'b':'a'),x:1}:{ic:'duo',t:'Afficher deux pages côte à côte',d:'Choisis la page à mettre à côté de celle-ci. Tu peux aussi faire glisser une page depuis le menu.',f:()=>ouvre(true),x:1},
    ...Ecran.actions(),
    {ic:'half',t:document.documentElement.dataset.theme==='dark'?'Passer en thème clair':'Passer en thème sombre',d:'Tous les réglages sont dans « Apparence », en bas du menu.',f:()=>{S.pref.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';save();lookApply()},x:1},
    {ic:'side',t:sideOpen()?'Réduire le menu aux icônes':'Agrandir le menu',d:'Le menu réduit laisse plus de place aux labs.',f:()=>sideSet(!sideOpen()),x:1}];
  const dispo=k=>{return !!navBtn(k)};
  function accueil(){const G=[],cur=navKey();
    const libre=k=>dispo(k)&&!(cote&&SEC(k)===SEC(cur))&&k!=='search';
    if(cote)G.push(['À côté de « '+navNom(cur)+' »',(PDUO[cur]||PDUO.home).filter(libre).slice(0,5).map(page)]);
    else{const R=[],o=typeof parcNext==='function'&&parcNext();
      if(o)R.push({ic:'route',t:o.x.t,s:'Prochaine leçon',d:(o.x.sais||[]).join(' · ')||o.x.d||'',f:()=>parcOpen(o.id),sec:'titre'});
      const H=Volet.hist.filter(k=>k!==cur&&libre(k)&&k!=='home').slice(0,3).map(page);G.push([H.length?'Reprendre':'À faire',[...R,...H]])}
    NAVG.forEach(g=>{const P=g.p.filter(libre).map(page);if(P.length)G.push([$(`#sideNav .gb[data-grp="${g.g}"] .lb`).textContent,P.map(p=>({...p,s:''}))])});
    if(!cote&&wide.matches)G.push(['Affichage',actions()]);
    return G.filter(g=>g[1].length)}
  function cherche(q){const W=q.split(/\s+/).filter(Boolean),tout=t=>W.every(w=>t.includes(w)),G=[];
    const P=NAVG.flatMap(g=>g.p).filter(dispo).map(page).filter(p=>p.k!=='search'&&!(cote&&SEC(p.k)===SEC(navKey()))&&tout(nk(p.t+' '+p.s+' '+(PMOTS[p.k]||'')))).sort((a,b)=>nk(b.t).startsWith(q)-nk(a.t).startsWith(q)).slice(0,6);if(P.length)G.push(['Pages',P]);
    if(!cote&&wide.matches){const A=actions().filter(a=>tout(nk(a.t)));if(A.length)G.push(['Affichage',A])}
    if(q.length>1){const R=[],par={},deb=new RegExp('(^|[^a-z0-9])'+W[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
      for(const e of seIndex()){if(!tout(e.n))continue;const t=e.nt||(e.nt=nk(e.ti));R.push([t===q?6:t.startsWith(q)?5:tout(t)&&deb.test(t)?4:tout(t)?3:1,e])}
      R.sort((a,b)=>b[0]-a[0]||ORD.indexOf(a[1].ty)-ORD.indexOf(b[1].ty));
      const T=R.filter(([,e])=>(par[e.ty]=(par[e.ty]||0)+1)<=(e.hide?3:6)).slice(0,28).map(([,e])=>({ic:TI[e.ty]||'doc',t:e.ti,s:e.ty,e,sec:'cours',f:e.go||(e.ty==='Glossaire'?()=>{$('#glIn').value=glQ=e.ti;navBtn('glo').click()}:()=>page_(e.ti))}));
      if(T.length)G.push(['Dans l\'appli',T]);
      if(R.length>T.length)G.push(['',[{ic:'search',t:`Voir les ${R.length} résultats sur une page`,d:'La page de recherche montre tout, rangé par type.',f:()=>page_(D.querySelector('input').value.trim()||q),sec:'titre'}]])}
    return G}
  function page_(q){navBtn('search').click();$('#seIn').value=q;seRun()}
  const marque=(t,W)=>{let h=esc(t);for(const w of W)if(w.length>1)h=h.replace(new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?![^<]*>)','gi'),'<mark>$1</mark>');return h};
  function rendu(){if(!Mod.pret(SEMOD))Mod.quand(SEMOD,()=>{if(!D.hidden&&D.querySelector('input').value.trim())rendu()},()=>{});const brut=D.querySelector('input').value.trim(),q=nk(brut).trim(),W=brut.split(/\s+/).filter(Boolean),G=q?cherche(q):accueil();L=G.flatMap(g=>g[1]);i=0;let n=0;
    D.querySelector('.pall').innerHTML=G.length?G.map(([h,P])=>(h?`<h3>${typo(esc(h))}</h3>`:'')+P.map(p=>`<button class="pali" role="option" id="pal${n}" data-n="${n++}" data-sec="${p.sec||'titre'}" tabindex="-1" aria-selected="false">${svgI(p.ic)}<span>${marque(p.t,W)}</span>${p.s?`<small>${typo(esc(p.s))}</small>`:''}</button>`).join('')).join(''):`<p class="empty" style="padding:14px 12px;margin:0">Rien pour « ${esc(brut)} ». Essaie un autre mot, ou un sigle : DHCP, VLAN, NAT…</p>`;
    D.querySelector('.pall').scrollTop=0;choisit(0)}
  function choisit(n){if(!L.length){D.querySelector('.palv').innerHTML='';return}i=(n+L.length)%L.length;const p=L[i],V=D.querySelector('.palv'),I=D.querySelector('input');
    D.querySelectorAll('.pali').forEach((b,x)=>b.setAttribute('aria-selected',x===i));I.setAttribute('aria-activedescendant','pal'+i);
    const b=D.querySelector('#pal'+i);b&&b.scrollIntoView({block:'nearest'});
    const e=p.e,txt=e?(e.body||''):p.d||'';V.dataset.sec=p.sec||'titre';
    V.innerHTML=`<span class="eyebrow">${esc(e?e.ty+(e.meta?' · '+e.meta:''):p.k?(gn(p.k)||'Page'):p.x?'Affichage':p.s||'')}</span><b>${typo(esc(p.t))}</b>`+(e&&e.hide?`<details><summary>Voir la réponse</summary><p>${typo(esc(txt))}</p></details>`:txt?(e&&e.code?`<code>${esc(txt)}</code>`:`<p>${typo(esc(txt.length>420?txt.slice(0,419)+'…':txt))}</p>`):'')
      +`<div class="actions"><button class="btn primary mini" data-f="${cote?1:0}">${esc(cote?'Ouvrir à côté':e&&e.gl||(p.x?'Faire':'Ouvrir'))}</button>${!cote&&!p.x&&wide.matches?`<button class="btn mini" data-f="1">${svgI('duo')}À côté</button>`:''}</div>`;
    V.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>lance(p,b.dataset.f==='1'))}
  function lance(p,acote){if(!p)return;const c=(acote||cote)&&!p.x;ferme(true);if(c)Volet.aCote(p.f);else p.f()}
  function cree(){D=document.createElement('div');D.className='pal';D.hidden=true;D.setAttribute('role','dialog');D.setAttribute('aria-modal','true');D.setAttribute('aria-label','Rechercher');
    D.innerHTML=`<div class="palb"><div class="palq">${svgI('search')}<input type="search" role="combobox" aria-expanded="true" aria-controls="palL" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button class="tb" data-x aria-label="Fermer">${svgI('x')}</button></div><div class="palm"><div class="pall" id="palL" role="listbox" aria-label="Résultats"></div><div class="palv" aria-live="polite"></div></div><div class="palf"></div></div>`;
    document.body.appendChild(D);const I=D.querySelector('input'),A=D.querySelector('.pall');
    I.oninput=()=>{clearTimeout(tq);tq=setTimeout(rendu,70)};
    D.addEventListener('pointerdown',e=>{if(e.target===D)ferme()});D.querySelector('[data-x]').onclick=()=>ferme();
    A.onpointermove=e=>{const b=e.target.closest('.pali');if(b&&+b.dataset.n!==i&&e.pointerType!=='touch'&&(e.movementX||e.movementY))choisit(+b.dataset.n)};
    A.onclick=e=>{const b=e.target.closest('.pali');if(b)lance(L[+b.dataset.n],e.ctrlKey||e.metaKey)};
    D.addEventListener('keydown',e=>{e.stopPropagation();
      if(e.key==='Escape'){e.preventDefault();ferme()}
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();choisit(i+(e.key==='ArrowDown'?1:-1))}
      else if(e.key==='Enter'&&e.target===I){e.preventDefault();clearTimeout(tq);if(tq&&I.value!==I.dataset.v)rendu();lance(L[i],e.ctrlKey||e.metaKey)}
      else if(e.key==='Tab'){const F=[...D.querySelectorAll('input,[data-x],.palv button,.palv summary')].filter(x=>x.offsetParent),k=F.indexOf(document.activeElement);e.preventDefault();F[(k+(e.shiftKey?-1:1)+F.length)%F.length].focus()}
      else if(e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey)){e.preventDefault();ferme()}})}
  function ouvre(c){if(!D)cree();cote=!!c;rend=document.activeElement;const I=D.querySelector('input');I.value='';I.placeholder=cote?'Quelle page mettre à côté ?':'Une page, une notion, une commande…';I.setAttribute('aria-label',I.placeholder);
    D.querySelector('.palf').innerHTML=`<span><kbd>↑</kbd> <kbd>↓</kbd> choisir</span><span><kbd>Entrée</kbd> ${cote?'ouvrir à côté':'ouvrir'}</span>${cote?'<span>Tu peux aussi faire glisser une page du menu vers la gauche ou la droite.</span>':'<span><kbd>Ctrl</kbd> <kbd>Entrée</kbd> ouvrir à côté</span>'}`;
    D.hidden=false;rendu();I.focus()}
  function ferme(sans){if(!D||D.hidden)return;D.hidden=true;if(!sans&&rend&&rend.isConnected)rend.focus({preventScroll:true})}
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'&&!e.defaultPrevented){e.preventDefault();ouvre()}});
  return{ouvre,ferme,get on(){return !!D&&!D.hidden}}})();
$('#palBtn').onclick=()=>Pal.ouvre();

