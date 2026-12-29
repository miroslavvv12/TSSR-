/* Ce que tous les terminaux et tous les labs ont en commun : menu du clic droit, clavier d'un vrai terminal, retour en arrière.
   Un terminal peut être dans une autre fenêtre (trois-colonnes.js) : on passe toujours par le document de l'élément. */

/* ---------- Menu du clic droit ----------
   L : [texte, fonction, raccourci affiché, désactivé] ou '-' pour un trait. Flèches, Entrée, Échap. */
window.MenuCtx=(()=>{
  let M=null,rend=null;
  const ferme=garde=>{if(!M)return;const m=M,r=rend,d=m.ownerDocument;M=rend=null;d.removeEventListener('pointerdown',dehors,true);d.defaultView&&d.defaultView.removeEventListener('blur',perdu);m.remove();if(!garde&&r&&r.isConnected)r.focus({preventScroll:true})};
  const dehors=e=>{if(M&&!M.contains(e.target))ferme(true)},perdu=()=>ferme(true);
  function ouvre(e,titre,L,retour){
    ferme(true);const d=e.target&&e.target.ownerDocument||document,w=d.defaultView,m=M=d.createElement('div');rend=retour||d.activeElement;
    m.className='ws-menu ctx';m.setAttribute('role','menu');m.setAttribute('aria-label',titre);
    L.forEach(x=>{if(x==='-'){m.append(d.createElement('hr'));return}const b=d.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.disabled=!!x[3];b.append(x[0]);if(x[2]){const k=d.createElement('kbd');k.textContent=x[2];b.append(k)}
      b.onclick=()=>{ferme();x[1]()};m.append(b)});
    d.body.append(m);let x=e.clientX,y=e.clientY;if(!x&&!y&&e.target.getBoundingClientRect){const r=e.target.getBoundingClientRect();x=r.left+12;y=r.top+12}
    m.style.left=Math.max(6,Math.min(x,w.innerWidth-m.offsetWidth-6))+'px';m.style.top=Math.max(6,Math.min(y,w.innerHeight-m.offsetHeight-6))+'px';
    const B=()=>[...m.querySelectorAll('button:not(:disabled)')];
    m.addEventListener('keydown',ev=>{ev.stopPropagation();const l=B(),i=l.indexOf(d.activeElement),va={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:l.length-1}[ev.key];
      if(va!=null){ev.preventDefault();l[(va+l.length)%l.length].focus()}else if(ev.key==='Escape'||ev.key==='Tab'){ev.preventDefault();ferme()}});
    m.addEventListener('contextmenu',ev=>ev.preventDefault());
    d.addEventListener('pointerdown',dehors,true);w.addEventListener('blur',perdu);const f=B()[0];if(f)f.focus({preventScroll:true})}
  return{ouvre,ferme,get on(){return !!M}}})();

/* ---------- Clavier et copier-coller d'un terminal ----------
   o : out() l'écran, hist() les commandes tapées, sys() 'cisco' | 'cmd' | 'linux' | 'ps', secret() mot de passe en cours,
       run(ligne), stop() Ctrl+C, efface(), pose(texte) met une commande sur la ligne, retour : voir Retour. */
window.Terminal=(()=>{
  const NOTE={cisco:'Aide de l\'appli : sur un vrai appareil Cisco, Ctrl+R réaffiche seulement la ligne.',cmd:'Aide de l\'appli : dans la vraie invite de commandes Windows, c\'est la touche F7 qui montre l\'historique.'};
  const LIGNES=400,vus=new WeakMap();
  const choisi=d=>String(d.getSelection()||'');
  function monte(inp,o){
    /* Les commandes tapées, pour le carnet (39b-) : jamais pendant une saisie de mot de passe */
    inp.tapees=()=>o.secret()?[]:(o.hist()||[]).map(String);
    const boite=inp.closest('.termw'),d=()=>inp.ownerDocument,out=o.out;let R=null;   /* R : recherche en cours {q, i, n, avant} */
    const pose=(t,ici)=>{if(o.pose)o.pose(t);else inp.value=t;const n=ici==null?inp.value.length:ici;inp.setSelectionRange(n,n)};
    const stop=e=>{e.preventDefault();e.stopImmediatePropagation()};
    /* recherche dans l'historique */
    const barre=document.createElement('div');barre.className='term-r';barre.hidden=true;barre.setAttribute('role','status');boite.append(barre);
    const H=()=>(o.hist()||[]).map(String);
    function cherche(sens){const L=H(),q=inp.value.toLowerCase();let i=sens?R.i:L.length;const deja=sens&&R.i>=0?L[R.i]:null;
      do i--;while(i>=0&&(!q||!L[i].toLowerCase().includes(q)||L[i]===deja));
      if(i<0&&sens&&R.i>=0){R.fin=1}else{R.i=i;R.fin=0}
      const e=document.createElement.bind(document),l=e('div'),t=e('b'),c=e('code'),n=e('small');t.textContent='Historique';l.append(t,c);
      if(R.i<0){c.textContent=q?'aucune commande ne contient ce texte':'tape un morceau de la commande cherchée';c.className='rien'}
      else{const x=L[R.i],k=x.toLowerCase().indexOf(q),m=e('mark');m.textContent=x.slice(k,k+q.length);c.append(x.slice(0,k),m,x.slice(k+q.length))}
      n.textContent=(R.fin?'Pas de commande plus ancienne. ':'')+'Entrée : lancer · Tab : modifier · Ctrl+R : plus ancienne · Échap : quitter'+(NOTE[o.sys()]?'. '+NOTE[o.sys()]:'');
      barre.replaceChildren(l,n)}
    function ouvreR(){if(o.secret())return;inp.focus({preventScroll:true});if(R)return cherche(1);R={i:-1,avant:inp.value};inp.value='';inp.classList.add('cherche');barre.hidden=false;cherche(0);LabUI.bas(out())}
    function fermeR(t){if(!R)return;const v=t==null?R.avant:t;R=null;barre.hidden=true;inp.classList.remove('cherche');pose(v)}
    inp.addEventListener('blur',()=>fermeR());

    const lance=t=>{pose('');o.run(t)};
    /* coller : chaque ligne finie part comme si tu l'avais tapée, la dernière attend Entrée */
    function colle(t){
      t=String(t).replace(/\r\n?/g,'\n').replace(/\t/g,' ');if(R)fermeR();
      const a=inp.selectionStart,b=inp.selectionEnd,L=(inp.value.slice(0,a)+t).split('\n'),fin=inp.value.slice(b);
      if(o.sys()==='ps'||L.length===1){pose(inp.value.slice(0,a)+t+fin,a+t.length);inp.dispatchEvent(new Event('input',{bubbles:true}));return}
      if(L.length>LIGNES){toast(`Ce texte fait ${L.length} lignes : le terminal en accepte ${LIGNES} à la fois.`);return}
      const reste=L.pop();L.forEach(x=>lance(x));if(reste+fin)pose((inp.value||'')+reste+fin)}
    const presse=()=>d().defaultView.navigator.clipboard;
    async function copie(deja){const t=typeof deja==='string'&&deja||choisi(d())||inp.value.slice(inp.selectionStart,inp.selectionEnd);if(!t)return;try{await presse().writeText(t);d().getSelection().removeAllRanges()}catch(e){toast('Copie impossible ici : sélectionne le texte, puis Ctrl+C.')}inp.focus({preventScroll:true})}
    async function prend(){inp.focus({preventScroll:true});let t;try{t=await presse().readText()}catch(e){toast('Le navigateur n\'autorise pas ce bouton à lire le texte copié. Utilise Ctrl+V.');return}if(t)colle(t)}
    inp.addEventListener('paste',e=>{const t=e.clipboardData&&e.clipboardData.getData('text');if(!t||(!R&&o.sys()==='ps')||(!R&&!/[\r\n]/.test(t)))return;stop(e);if(R&&!/[\r\n]/.test(t)){inp.setRangeText(t,inp.selectionStart,inp.selectionEnd,'end');cherche(0)}else colle(t)},true);
    inp.addEventListener('input',e=>{if(R){e.stopImmediatePropagation();cherche(0)}},true);

    function touche(e){
      if(e.isComposing)return;const k=e.key.toLowerCase(),c=(e.ctrlKey||e.metaKey)&&!e.altKey,s=o.sys();
      if(c&&k==='r'&&!e.shiftKey){stop(e);return ouvreR()}
      if(c&&e.shiftKey&&k==='c'){stop(e);copie();return}
      if(R){
        if(k==='enter'){stop(e);const t=R.i>=0?H()[R.i]:null;if(t==null)return;fermeR('');if(s==='ps')pose(t);return s==='ps'?o.run():lance(t)}
        if(k==='tab'||k==='arrowright'&&inp.selectionStart===inp.value.length||k==='end'){stop(e);return fermeR(R.i>=0?H()[R.i]:null)}
        if(k==='escape'||c&&(k==='c'||k==='g')){stop(e);return fermeR()}
        if(k==='arrowup'||k==='arrowdown'||k==='?'||c&&k==='z'){e.stopImmediatePropagation();if(k!=='?')e.preventDefault()}
        return}
      if(c&&!e.shiftKey&&k==='c'){if(choisi(d())||inp.selectionStart!==inp.selectionEnd)return;stop(e);return o.stop()}
      if(c&&!e.shiftKey&&(s==='linux'||s==='cisco')){   /* les mêmes touches dans bash et dans IOS */
        const p=inp.selectionStart,v=inp.value;
        if(k==='a'){stop(e);inp.setSelectionRange(0,0)}
        else if(k==='e'){stop(e);inp.setSelectionRange(v.length,v.length)}
        else if(k==='u'){stop(e);pose(v.slice(p),0)}}}
    inp.addEventListener('keydown',touche,true);
    /* le curseur est dans l'écran du terminal, pas sur la ligne : Ctrl+V, Ctrl+R et Ctrl+C marchent quand même */
    boite.addEventListener('keydown',e=>{if(e.target===inp||!(e.ctrlKey||e.metaKey)||e.altKey||/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;const k=e.key.toLowerCase();
      if(k==='v')inp.focus({preventScroll:true});else if(k==='r'&&!e.shiftKey){e.preventDefault();ouvreR()}
      else if(k==='c'){if(e.shiftKey){e.preventDefault();copie()}else if(!choisi(d())){e.preventDefault();inp.focus({preventScroll:true});o.stop()}}});
    boite.addEventListener('contextmenu',e=>{
      if(e.target.closest('.term-r'))return;e.preventDefault();const sel=choisi(d())||(inp.type!=='password'&&inp.value.slice(inp.selectionStart,inp.selectionEnd)),r=o.retour;
      MenuCtx.ouvre(e,'Terminal',[['Copier',()=>copie(sel),'Ctrl+C',!sel]   /* le texte est lu avant : le menu qui se ferme change la sélection */
        ,['Coller',prend,'Ctrl+V'],['Tout sélectionner',()=>{d().getSelection().selectAllChildren(out());out().focus({preventScroll:true})}],'-',
        ['Chercher une commande déjà tapée',ouvreR,'Ctrl+R',o.secret()||!H().length],['Effacer l\'écran',o.efface,s2()],
        ...(r?['-',['Annuler le dernier changement',r.annule,'',!r.peut],['Rétablir',r.refait,'',!r.peutR]]:[])],inp)});
    const s2=()=>/linux|ps/.test(o.sys())?'Ctrl+L':'';
    const x={ouvreR,colle,copie,get cherche(){return !!R}};vus.set(inp,x);return x}
  /* le terminal affiché dans ce document */
  const visible=doc=>{const i=[...doc.querySelectorAll('.pane.act .labview .term-in :is(input,textarea)')].find(x=>x.offsetParent&&vus.has(x));return i?vus.get(i):null};
  /* Ctrl+R ailleurs dans un lab : cherche dans l'historique au lieu de recharger la page */
  function touche(e){if(e.defaultPrevented)return;const d=(e.target.ownerDocument||e.target);
    if(e.key==='F1'){e.preventDefault();Raccourcis.ouvre(d);return}
    if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='r'&&!d.querySelector('dialog[open]')){const t=visible(d);if(t){e.preventDefault();t.ouvreR()}}}
  document.addEventListener('keydown',touche);
  return{monte,touche,visible}})();

/* ---------- Annuler et rétablir dans un lab ----------
   Un pas par vrai changement : tester, afficher ou changer de dossier n'en crée pas.
   o : hors(clé, objet) vrai pour ce qui ne compte pas, remet(texte) recharge cet état, dit(texte) l'annonce, bar : où poser les boutons.
   Retour.bloque : vrai pendant une matinée au support (5-page.js de l'entreprise), où l'on ne revient en arrière qu'avec une copie. */
window.Retour=(()=>{
  const MAX=40,tous=[];
  const ic=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  function monte(v,o){
    let P=[],F=[],E=null,S='',gel=false;
    const sig=t=>Retour.signe(t,o.hors);
    const z=document.createElement('span');z.className='retour';z.setAttribute('role','group');z.setAttribute('aria-label','Annuler et rétablir');
    z.innerHTML=`<button type="button" class="tb" data-r="a">${ic('undo')}<span>Annuler</span></button><button type="button" class="tb" data-r="r">${ic('refaire')}<span>Rétablir</span></button>`;
    const [a,r]=z.children;o.bar.append(z);
    const maj=()=>{const t=(b,L,n,k)=>{b.disabled=!L.length;b.title=L.length?`${n} : ${L[L.length-1].nom} (${k} quand le curseur n'est pas dans le terminal)`:`Rien à ${n.toLowerCase()}`};t(a,P,'Annuler','Ctrl+Z');t(r,F,'Rétablir','Ctrl+Y')};
    const x={
      /* nouveau lab : l'historique repart de zéro */
      debut(t){P=[];F=[];E=t;S=sig(t);maj()},
      note(t,nom){if(E==null)return x.debut(t);const s=sig(t);if(gel)S=s;   /* l'état qu'on vient de remettre, relu par le simulateur : pas un nouveau changement */
        else if(s!==S){P.push({t:E,nom:String(nom||'dernier changement').slice(0,60)});if(P.length>MAX)P.shift();F=[];S=s;maj()}E=t},
      annule(){va(P,F,'Annulé')},refait(){va(F,P,'Rétabli')},get peut(){return !Retour.bloque&&P.length>0},get peutR(){return !Retour.bloque&&F.length>0},vue:v};
    function va(de,vers,mot){if(Retour.bloque)return;const p=de.pop();if(!p)return;vers.push({t:E,nom:p.nom});E=p.t;S=sig(E);gel=true;try{o.remet(E)}finally{gel=false}o.dit(`${mot} : ${p.nom}`);maj()}
    a.onclick=x.annule;r.onclick=x.refait;maj();tous.push(x);return x}
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase(),av=k==='z'&&!e.shiftKey,ap=k==='y'||k==='z'&&e.shiftKey;if(!av&&!ap)return;
    const f=document.activeElement;if(f&&(f.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)||f.closest('dialog,[role=dialog]')))return;
    const x=tous.find(t=>t.vue.offsetParent&&t.vue.closest('.pane.act'));if(!x)return;e.preventDefault();av?x.annule():x.refait()});
  return{monte,signe:(t,hors)=>JSON.stringify(JSON.parse(t),function(k,x){return hors&&k&&hors(k,this)?undefined:x})}})();

/* ---------- Tous les raccourcis (F1) ---------- */
window.Raccourcis=(()=>{
  const G=[
    ['Partout',[['Ctrl+K','Chercher une page, une leçon, une commande'],['F1','Ouvrir cette liste'],['Échap','Fermer un menu, quitter le plein écran'],['Tab','Passer à l\'élément suivant (Maj+Tab : au précédent)'],['Clic droit','Les actions possibles : menu, terminal, schéma'],['Clic droit sur une page','L\'ouvrir à côté, ou dans une autre fenêtre']]],
    ['Dans tous les terminaux',[['↑ ↓','Reprendre une commande déjà tapée'],['Tab','Compléter le mot commencé'],['Ctrl+R','Chercher dans les commandes déjà tapées'],['Ctrl+C','Copier le texte sélectionné ; sans sélection, abandonner la ligne'],['Ctrl+V','Coller (plusieurs lignes : chacune est lancée, la dernière attend Entrée)'],['Ctrl+Maj+C','Copier, comme dans un terminal Linux']]],
    ['Cisco',[['?','Les commandes possibles ici'],['Ctrl+Z','Revenir en mode privilégié (R1#)'],['Ctrl+C','En configuration : revenir aussi en mode privilégié'],['Ctrl+A / Ctrl+E','Aller au début / à la fin de la ligne'],['Ctrl+U','Effacer du début de la ligne au curseur']]],
    ['Linux',[['Ctrl+L','Effacer l\'écran'],['Ctrl+D','Finir la saisie, ou quitter le shell comme exit'],['Ctrl+A / Ctrl+E','Aller au début / à la fin de la ligne'],['Ctrl+U','Effacer du début de la ligne au curseur']]],
    ['Linux, dans vim',[['i','Écrire (mode insertion)'],['Échap','Revenir au mode normal (Ctrl+C aussi)'],[':w','Enregistrer'],[':q!','Quitter sans enregistrer'],['ZZ','Enregistrer et quitter, comme :wq'],['dd / p / u','Couper la ligne / la coller / annuler'],['/mot','Chercher ; n : le suivant']]],
    ['Linux, dans nano',[['Ctrl+O','Enregistrer'],['Ctrl+X','Quitter'],['F6','Chercher (Ctrl+W dans un vrai terminal ; ici, il fermerait l\'onglet)'],['Ctrl+K / Ctrl+U','Couper la ligne / la coller'],['Ctrl+C','Ligne et colonne du curseur']]],
    ['PowerShell',[['Maj+Entrée','Aller à la ligne sans lancer la commande'],['Ctrl+L','Effacer l\'écran']]],
    ['PowerShell, dans l\'éditeur de script',[['Ctrl+S','Enregistrer'],['F5','Enregistrer et exécuter, comme dans l\'ISE'],['Tab / Maj+Tab','Décaler les lignes vers la droite / vers la gauche'],['Échap','Revenir à la console']]],
    ['Dans un lab',[['Ctrl+Z / Ctrl+Y','Annuler / rétablir un changement, quand le curseur n\'est pas dans le terminal'],['← →','Sur une séparation : régler la largeur des colonnes'],['Suppr','Sur un onglet d\'appareil : le fermer'],['Ctrl+Entrée','Dans « Comparer une vraie configuration » : lancer la comparaison'],['← → dans « Trajet »','Étape précédente / suivante du paquet (Début, Fin : la première, la dernière)']]],
    ['Monter un réseau',[['Ctrl+clic','Ajouter un appareil à la sélection (au clavier : Ctrl+Espace)'],['Maj+glisser','Sélectionner tout ce qui est dans le cadre'],['Ctrl+A','Tout sélectionner'],['Ctrl+C / Ctrl+V','Copier et coller des appareils, avec leurs câbles'],['Suppr','Supprimer la sélection'],['Flèches','Déplacer la sélection'],['Molette','Agrandir ou réduire le plan']]],
    ['Questions',[['1 à 4','Choisir une réponse'],['Entrée','Question suivante'],['I','Indice'],['0','Je ne sais pas']]]];
  let D=null,rend=null;
  function ouvre(doc){
    doc=doc||document;if(D){const d=D;d.close();if(d.ownerDocument===doc)return}
    rend=doc.activeElement;const e=LabUI.esc,touches=t=>t.split(/( \/ | à )/).map(x=>/^( \/ | à )$/.test(x)?`<i>${x}</i>`:x.split('+').map(y=>`<kbd>${e(y)}</kbd>`).join('+')).join('');
    D=doc.createElement('dialog');D.className='rac';D.setAttribute('aria-labelledby','racT');
    D.innerHTML=`<div class="rac-h"><h2 id="racT">Raccourcis clavier et souris</h2><button type="button" class="tb" aria-label="Fermer"><svg class="i" aria-hidden="true"><use href="#i-x"/></svg></button></div><div class="rac-c" tabindex="0" role="group" aria-label="Liste des raccourcis">${G.map(([t,L])=>`<section><h3>${e(t)}</h3><dl>${L.map(([k,x])=>`<div><dt>${touches(k)}</dt><dd>${e(x)}</dd></div>`).join('')}</dl></section>`).join('')}</div>`;
    const d=D;doc.body.append(d);d.querySelector('button').onclick=()=>d.close();d.onclick=ev=>{if(ev.target===d)d.close()};
    d.addEventListener('keydown',ev=>{if(ev.key==='F1'){ev.preventDefault();d.close()}ev.stopPropagation()});
    d.onclose=()=>{d.remove();if(D===d)D=null;if(rend&&rend.isConnected)rend.focus({preventScroll:true})};d.showModal()}
  return{ouvre,get on(){return !!D}}})();
/* Ce qui ne compte pas comme un changement. Réseau : ce que les commandes show et ping remplissent, et le mode où l'on est
   (« mode » existe aussi dans une interface : access ou trunk, et là il compte). Linux : le dossier où l'on est, l'utilisateur, les variables du shell, les journaux. Annuaire : les connexions. */
Retour.reseau=(()=>{const V=new Set(['seen','arp','nd6','vpnm','arpLog','natx','glbpFwd','hist','logq','rsave','remote','sec','refus','pend','pr','t0','tDone','adm','jour','alertes','clkOff','clkBoot']);return(k,o)=>V.has(k)||(k==='mode'||k==='cur')&&!!o.kind})();
Retour.linux=(k,o)=>!!o.fs&&/^(seen|hist|cwd|user|stack|nextPid|sh|dec|sudoT|jobs|jr|vus|cronT|cronS|agent)$/.test(k)||!!o.j&&/^(d|mt)$/.test(k);
Retour.annuaire=(k,o)=>o.c==='user'&&/^(last|bad)$/.test(k);
