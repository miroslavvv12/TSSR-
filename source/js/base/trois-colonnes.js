/* Un lab en trois colonnes : consignes à gauche, schéma au centre, appareils (CLI) à droite sur toute la hauteur.
   - La CLI ne passe jamais sous le schéma. Si la place manque, les consignes se replient en premier.
   - Chaque séparation se règle à la souris ou aux flèches ; double-clic : taille de départ.
   - « Détacher » met les consignes ou la CLI dans une autre fenêtre. C'est le même élément qui change de fenêtre, pas une copie :
     il n'y a rien à synchroniser. Fermer cette fenêtre le remet à sa place.
   Réglages gardés avec ceux du cadre (tssr2-lab-vue), dans c : g et d largeurs en %, h consignes repliées, p place des fenêtres.
   Options : quand(nom) après une ouverture ou une fermeture ; cle : largeurs à part pour cette page ; G, D : largeurs de départ ; nom : celui de la CLI. */
window.Colonnes=(()=>{
  const {V,garde}=LabVue,C=V.c=V.c&&typeof V.c==='object'?V.c:{};C.p=C.p||{};
  const MIN={g:240,m:300,d:320},RAIL=44,SEP=12;
  const borne=(x,a,b)=>Math.max(a,Math.min(b,x)),ic=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const bouton=(cls,html,titre)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.innerHTML=html;if(titre){b.title=titre;if(!/<span/.test(html))b.setAttribute('aria-label',titre)}return b};
  const vues=[];
  /* Où ouvrir une fenêtre : à sa dernière place, sinon au milieu du second écran, si Windows en a un et que tu autorises l'appli à le voir.
     l, h : taille de départ ; plein : tout le second écran. Rend s (le second écran, ou null) et f (les réglages pour window.open). */
  async function place(n,l,h,plein){
    let s=null;if(screen.isExtended&&window.getScreenDetails)try{const d=await getScreenDetails();s=d.screens.find(s=>s!==d.currentScreen)||null}catch(e){}
    const p=C.p[n]||{},la=s&&!(p.x>=s.availLeft&&p.x<s.availLeft+s.availWidth&&p.y>=s.availTop&&p.y<s.availTop+s.availHeight);
    l=p.w||(plein&&s?s.availWidth:l);h=p.h||(plein&&s?s.availHeight:h);
    const x=la?s.availLeft+Math.max(0,(s.availWidth-l)/2):p.x,y=la?s.availTop+Math.max(0,(s.availHeight-h)/2):p.y;
    return{s,f:`popup=yes,width=${Math.round(l)},height=${Math.round(h)}`+(x!=null?`,left=${Math.round(x)},top=${Math.round(y)}`:'')}}
  function note(n,p){if(p&&p.w>200&&p.h>200){C.p[n]={x:p.x,y:p.y,w:p.w,h:p.h};garde()}}

  function monte(v,o){
    const R=o.cle?(C[o.cle]=C[o.cle]&&typeof C[o.cle]==='object'?C[o.cle]:{}):C,G=o.G||22,D=o.D||36,cn=o.nom||'CLI',lacli=o.nom||'la CLI',NOM={cons:'les consignes',cli:lacli},TITRE={cons:'Consignes',cli:cn};
    const grid=v.querySelector('.tri'),E={cons:grid.querySelector('.col-cons'),cli:grid.querySelector('.col-cli')},ext={cons:null,cli:null};
    const T=v.querySelector('.labtools'),quand=o.quand||(()=>{});let ouvert=false,etroit=false,tiroir=false;
    /* poignées */
    const poignee=(cle,nom)=>{const s=document.createElement('div');s.className='tri-sep s-'+cle;s.tabIndex=0;s.setAttribute('role','separator');s.setAttribute('aria-orientation','vertical');s.setAttribute('aria-label',nom);s.title='Glisse pour régler la largeur. Double-clic : largeur de départ.';
      const B=document.body,regle=px=>{R[cle]=Math.round(px/grid.clientWidth*1000)/10;pose()};
      s.onpointerdown=e=>{if(e.button)return;s.setPointerCapture(e.pointerId);s.classList.add('on');B.classList.add('resize');e.preventDefault();s.focus({preventScroll:true})};
      s.onpointermove=e=>{if(!s.classList.contains('on'))return;const r=grid.getBoundingClientRect();regle(cle==='g'?e.clientX-r.left-SEP/2:r.right-e.clientX-SEP/2)};
      s.onpointerup=s.onpointercancel=()=>{if(!s.classList.contains('on'))return;s.classList.remove('on');B.classList.remove('resize');retient()};
      s.ondblclick=()=>{delete R[cle];pose();garde()};
      s.onkeydown=e=>{const d={ArrowLeft:-24,ArrowRight:24}[e.key];if(!d)return;e.preventDefault();regle(E[cle==='g'?'cons':'cli'].offsetWidth+(cle==='g'?d:-d));retient()};
      return s};
    const sg=poignee('g','Largeur des consignes'),sd=poignee('d','Largeur de '+lacli);grid.append(sg,sd);
    const rail=bouton('tri-rail',ic('list')+'<span>Consignes</span>','Afficher les consignes');grid.append(rail);
    /* boutons des en-têtes et de la barre du haut */
    const det={},bas={};
    for(const n of ['cons','cli']){const z=E[n].querySelector('.col-o');
      det[n]=bouton('tb col-det',ic('ecran')+'<span></span>');det[n].onclick=()=>ext[n]?ramene(n):detache(n);z.append(det[n]);
      const x=bouton('tb col-x',ic(n==='cons'?'side':'x'),n==='cons'?'Replier les consignes':'Fermer '+lacli);x.onclick=()=>n==='cons'?replie():ferme();z.append(x);
      bas[n]=bouton('tb tri-b b-'+n,ic(n==='cons'?'side':'term')+'<span>'+TITRE[n]+'</span>');T.insertBefore(bas[n],T.querySelector('[data-lz]'))}
    bas.cons.onclick=()=>ext.cons?ramene('cons'):consVues()?replie():deplie();
    bas.cli.onclick=()=>ext.cli?ramene('cli'):ouvert?ferme():ouvre();
    rail.onclick=()=>deplie();
    const consVues=()=>etroit?tiroir:!C.h;
    function replie(){if(etroit)tiroir=false;else C.h=1;pose();garde();rail.focus({preventScroll:true})}
    function deplie(){if(etroit)tiroir=true;else delete C.h;pose();garde();E.cons.querySelector('.col-x').focus({preventScroll:true})}
    function ouvre(){if(ouvert)return;ouvert=true;pose();quand('cli')}
    function ferme(){if(!ouvert||ext.cli)return;ouvert=false;pose();quand('cli')}
    /* La largeur gardée est celle qu'on voit, pas celle demandée au-delà des limites. */
    function retient(){const w=grid.clientWidth;for(const [c,n] of [['g','cons'],['d','cli']])if(R[c]&&E[n].offsetWidth&&!(c==='g'&&(etroit||C.h)))R[c]=Math.round(E[n].offsetWidth/w*1000)/10;garde()}

    function pose(){
      const w=grid.clientWidth;if(!w)return;
      const cli=ouvert&&!ext.cli,cons=!ext.cons;
      etroit=w<MIN.g+MIN.m+SEP+(cli?MIN.d+SEP:0);if(!etroit||!cons)tiroir=false;
      const r=cons&&(etroit||!!C.h);let g=0,d=0;
      if(cli){const reste=w-SEP-(cons?SEP+(r?RAIL:MIN.g):0);d=etroit?borne(w*(R.d||D)/100,Math.min(MIN.d,reste*.52),reste-Math.min(MIN.m,reste*.42)):borne(w*(R.d||D)/100,MIN.d,reste-MIN.m)}
      if(cons)g=r?RAIL:borne(w*(R.g||G)/100,MIN.g,w-SEP-MIN.m-(cli?d+SEP:0));
      grid.style.gridTemplateColumns=`${g}px ${cons?SEP:0}px minmax(0,1fr) ${cli?SEP:0}px ${d}px`;
      E.cli.hidden=!cli&&!ext.cli;sd.hidden=!cli;rail.hidden=!r;sg.hidden=!cons||r;
      E.cons.hidden=r&&!tiroir&&!ext.cons;E.cons.classList.toggle('tiroir',tiroir);E.cons.style.width=tiroir?Math.min(340,w-RAIL-SEP-(cli?d+SEP:0))+'px':'';
      if(cons&&!r)sg.setAttribute('aria-valuenow',Math.round(g/w*100));if(cli)sd.setAttribute('aria-valuenow',Math.round(d/w*100));
      const etat=(n,vu)=>{const b=bas[n],t=ext[n]?'Ramener '+NOM[n]:TITRE[n];b.setAttribute('aria-pressed',!!vu&&!ext[n]);b.classList.toggle('dehors',!!ext[n]);b.lastChild.textContent=t;b.title=ext[n]?'Remet '+NOM[n]+' dans cette fenêtre':vu?(n==='cons'?'Replier les consignes':'Fermer '+lacli):n==='cons'?'Afficher les consignes':'Ouvrir '+lacli;
        const e=det[n];e.lastChild.textContent=ext[n]?'Ramener':'Détacher';e.title=ext[n]?'Remet '+NOM[n]+' à côté du schéma':'Ouvre '+NOM[n]+' dans une autre fenêtre, pour ton second écran'};
      etat('cons',consVues());etat('cli',ouvert)}

    /* ---------- Autre fenêtre ---------- */
    async function detache(n){
      const {s,f}=await place(n,n==='cli'?900:560,760),w=window.open('','tssr-'+v.id+'-'+n,f);
      if(!w){toast(s?'Second écran autorisé. Clique encore une fois sur « Détacher ».':'Le navigateur a bloqué la fenêtre. Autorise les fenêtres pour cette appli, puis recommence.');return}
      installe(n,w);if(!s)toast('Glisse la nouvelle fenêtre sur ton second écran : sa place sera retenue.')}
    function installe(n,w){
      const d=w.document,el=E[n],y=el.querySelector('.nl-brief,.ci-brief'),haut=y?y.scrollTop:0;
      d.title=TITRE[n]+' · Entraînement TSSR';d.documentElement.lang='fr';d.head.querySelectorAll('style,link').forEach(e=>e.remove());
      document.querySelectorAll('style,link[rel=stylesheet]').forEach(e=>d.head.append(d.importNode(e,true)));
      d.body.className='fen';d.body.innerHTML='<div class="pane act labo"><div class="pbody"><div class="labview seule"></div></div></div><p class="fen-att" role="status" hidden>Choisis un exercice dans la fenêtre principale : il s\'affichera ici.</p>';
      d.body.prepend(d.importNode(document.getElementById('i-menu').closest('svg'),true));
      ext[n]=w;if(n==='cli')ouvert=true;d.querySelector('.labview').append(el);el.hidden=false;pose();habille();attend();if(y)y.scrollTop=haut;
      w.addEventListener('pagehide',()=>ramene(n));
      w.addEventListener('keydown',Terminal.touche);
      w.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||e.key.length!==1||e.key===' ')return;const a=d.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;const i=[...d.querySelectorAll('.term-in :is(input,textarea)')].find(x=>x.offsetParent);if(i)i.focus()});
      quand(n);w.focus()}
    function ramene(n){
      const w=ext[n];if(!w)return;ext[n]=null;const y=E[n].querySelector('.nl-brief,.ci-brief'),haut=y?y.scrollTop:0;
      try{if(!w.closed&&w.innerWidth)C.p[n]={x:w.screenX,y:w.screenY,w:w.innerWidth,h:w.innerHeight}}catch(e){}
      n==='cons'?grid.prepend(E[n]):grid.append(E[n]);if(n==='cons')delete C.h;pose();if(y)y.scrollTop=haut;garde();quand(n);
      try{w.close()}catch(e){}}
    /* thème, taille du texte : les mêmes que dans la fenêtre principale */
    function habille(){for(const n in ext)if(ext[n]){const d=ext[n].document;for(const [a,b] of [[document.documentElement,d.documentElement],[document.body,d.body]]){for(const k in b.dataset)if(!(k in a.dataset))delete b.dataset[k];Object.assign(b.dataset,a.dataset);b.style.cssText=a.style.cssText}}}
    function attend(){for(const n in ext)if(ext[n]){const d=ext[n].document;d.querySelector('.pane').hidden=v.hidden;d.querySelector('.fen-att').hidden=!v.hidden}}
    const mo=new MutationObserver(habille);for(const e of [document.documentElement,document.body])mo.observe(e,{attributes:true,attributeFilter:['style','data-theme','data-look']});
    new MutationObserver(()=>{attend();if(!v.hidden)pose()}).observe(v,{attributes:true,attributeFilter:['hidden']});
    setInterval(()=>{for(const n in ext)if(ext[n]&&ext[n].closed)ramene(n)},1000);   /* fenêtre fermée sans prévenir */
    addEventListener('pagehide',()=>{for(const n in ext)if(ext[n]){const w=ext[n];ramene(n);try{w.close()}catch(e){}}});

    if(window.ResizeObserver)new ResizeObserver(pose).observe(grid);
    v.addEventListener('voircons',()=>{if(!ext.cons&&!consVues())deplie()});
    v.addEventListener('keydown',e=>{if(e.key==='Escape'&&tiroir&&!e.defaultPrevented){e.preventDefault();replie()}});
    pose();
    const x={ouvre,ferme,pose,detache,ramene,racines:()=>['cons','cli'].filter(n=>ext[n]).map(n=>ext[n].document),get ouvert(){return ouvert},get ext(){return ext},get etroit(){return etroit},devant(){if(ext.cli)try{ext.cli.focus()}catch(e){}}};
    vues.push(x);return x}
  /* Un onglet par appareil ouvert. L : [{k,t,titre}] ; o.choisit(k), o.ferme(k) ; sans o.ferme, les onglets ne se ferment pas. Flèches, Entrée, Suppr et clic du milieu. */
  function onglets(T,L,actif,o){
    const e=LabUI.esc,h=L.map(({k,t,titre})=>`<span class="ong${k===actif?' on':''}" role="presentation"><button role="tab" data-o="${e(k)}" aria-selected="${k===actif}" tabindex="${k===actif?0:-1}" title="${e(titre)}">${e(t)}</button>${o.ferme?`<button class="ox" data-x="${e(k)}" tabindex="-1" aria-label="Fermer ${e(t)}" title="Fermer ${e(t)}">${ic('x')}</button>`:''}</span>`).join('');
    if(T._h!==h){T._h=h;T.innerHTML=h;const a=T.querySelector('.on');if(a&&T.scrollWidth>T.clientWidth)T.scrollLeft=a.offsetLeft-T.offsetLeft-20}
    if(T._o){T._o=o;return}T._o=o;
    T.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;b.dataset.x?T._o.ferme(b.dataset.x):T._o.choisit(b.dataset.o)});
    T.addEventListener('auxclick',ev=>{const s=ev.target.closest('.ong');if(s&&ev.button===1&&T._o.ferme){ev.preventDefault();T._o.ferme(s.querySelector('.ox').dataset.x)}});
    T.addEventListener('keydown',ev=>{const b=[...T.querySelectorAll('[role=tab]')],i=b.indexOf(ev.target);if(i<0)return;const d={ArrowLeft:-1,ArrowRight:1}[ev.key];
      if(d){ev.preventDefault();b[(i+d+b.length)%b.length].focus()}else if(ev.key==='Delete'&&T._o.ferme){ev.preventDefault();T._o.ferme(b[i].dataset.o)}})}
  return{monte,vues,onglets,place,note}})();
