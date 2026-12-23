/* Commun à toutes les pages : icônes au trait (le sprite est en haut du corps de la page) et listes de labs. */
window.svgI=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
/* Remplace, dans une page déjà dessinée, les symboles écrits dans les textes des modules par les icônes de l'appli. */
window.Traits=(()=>{
  const T={'📁':'folder','📂':'folder','🗂':'folder','👤':'user','👥':'users','🖥':'pc','💻':'term','⌨':'term','📋':'copy','📌':'clip','📄':'doc','🔑':'key','💽':'server','🗄':'server','🌐':'globe','⚙':'gear','🔤':'abc','🗑':'trash','📝':'pen','⛔':'lock','⚠':'alert','💡':'bulb','🎓':'grad','⏱':'timer','📘':'book','🔌':'cable','🖨':'dl','✂':'swap','🗗':'layers','⛶':'full','🔻':'alert'};
  const re=new RegExp('('+Object.keys(T).join('|')+')\\ufe0f?\\s?','gu'),vide=/(🎉|✅|🇫🇷)\ufe0f?\s?/gu;
  return el=>{const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())L.push(w.currentNode);
    for(const n of L){if(n.parentNode.closest('textarea,option,pre'))continue;
      const t=n.data.replace(vide,'');re.lastIndex=0;
      if(!re.test(t)){if(t!==n.data)n.data=t;continue}
      re.lastIndex=0;const s=document.createElement('span');
      s.innerHTML=t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(re,(m,k)=>svgI(T[k])+' ');n.replaceWith(...s.childNodes)}}})();
/* Typographie : pas de « : », « ? » ou guillemet seul en début de ligne. S'applique à du texte déjà échappé. */
window.typo=h=>h.replace(/ ([:;?!»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
window.LabUI=(()=>{
  const F={},P={},esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  /* Difficulté sur 5, en points */
  const niv=n=>n?`<span class="niv" title="Niveau ${n} sur 5"><span class="sr-only">Niveau ${n} sur 5. </span>${[1,2,3,4,5].map(i=>`<i${i<=n?' class="on"':''}></i>`).join('')}</span>`:'';
  /* Une carte. x : {at (attributs), n (numéro) ou ic (icône), t, m (ligne du bas), st 'ok'|'run'|'', p (0 à 1), l (niveau 1 à 5)} */
  const carte=(x,nx)=>`<button class="sc${nx?' nx':''}" ${x.at}${x.st?` data-st="${x.st}"`:''}><span class="scn">${x.st==='ok'?svgI('check')+'<span class="sr-only">Réussi. </span>':x.ic?svgI(x.ic):x.n}</span><b>${typo(esc(x.t))}</b><small>${niv(x.l)}${nx?`<em>${x.st==='run'?'À continuer':'À faire ensuite'}</em> · `:''}${x.m||''}</small>${x.st==='run'&&x.p?`<span class="scp"><i style="width:${Math.round(x.p*100)}%"></i></span>`:''}</button>`;
  /* Avancement affiché à droite du titre de la page */
  function prog(id,ok,n){P[id]=[ok,n];const e=document.getElementById(id);if(!e)return;e.textContent=ok+' sur '+n;const b=e.closest('.phk');if(b)b.querySelector('.track i').style.width=(n?Math.round(100*ok/n):0)+'%'}
  const tete=(t,p,id,u)=>`<div class="phd"><div><h2>${typo(esc(t))}</h2><p>${typo(p)}</p></div>${id?`<div class="phk"><span><span>${esc(u)}</span><b id="${id}"></b></span><span class="track"><i style="width:0"></i></span></div>`:''}</div>`;
  /* Une liste de cartes, rangée par groupes (x.g), avec le filtre Tous / À faire / Réussis.
     Les cartes filtrées restent dans la page (cachées) : le parcours et la recherche cliquent dessus. */
  function liste(box,cle,L,o){o=o||{};
    const T=L.filter(x=>!x.libre),ok=T.filter(x=>x.st==='ok').length,nx=o.nx===false?null:T.find(x=>x.st==='run')||T.find(x=>x.st!=='ok'),f=F[cle]=F[cle]||'tous';
    const G=[];L.forEach(x=>{const g=x.g||'';let e=G.find(y=>y.g===g);if(!e)G.push(e={g,L:[]});e.L.push(x)});
    const fil=o.filtre!==false&&T.length>6?`<div class="seg lfil" role="group" aria-label="Afficher">${[['tous','Tous',T.length],['faire','À faire',T.length-ok],['ok',o.fait||'Réussis',ok]].map(([k,t,n])=>`<button data-f="${k}" aria-pressed="${k===f}">${t} <span>${n}</span></button>`).join('')}</div>`:'';
    box.innerHTML=(fil||o.outils?`<div class="lbar">${fil}${o.outils||''}</div>`:'')
      +G.map(e=>{const n=e.L.filter(x=>x.st==='ok').length,m=e.L.filter(x=>!x.libre).length;return `<div class="lgrp">${e.g?`<h3 class="labh">${typo(esc(e.g))}${m?`<small>${n} sur ${m}</small>`:''}</h3>`:''}<div class="sclist">${e.L.map(x=>carte(x,x===nx)).join('')}</div></div>`}).join('')
      +'<p class="empty lvide" hidden></p>';
    const S=[...box.querySelectorAll('.sc')],flat=G.flatMap(e=>e.L);
    const tri=()=>{const f=F[cle];let v=0;S.forEach((b,i)=>{const x=flat[i],on=f==='tous'||(f==='ok'?x.st==='ok':x.st!=='ok'&&!x.libre);b.hidden=!on;if(on)v++});
      box.querySelectorAll('.lgrp').forEach(g=>{g.hidden=!g.querySelector('.sc:not([hidden])')});
      const e=box.querySelector('.lvide');e.hidden=!!v;e.textContent=f==='ok'?'Rien de réussi pour le moment. Commence par le premier de la liste.':'Tout est réussi ici.';
      box.querySelectorAll('.lfil button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===f))};
    box.querySelectorAll('.lfil button').forEach(b=>b.onclick=()=>{F[cle]=b.dataset.f;tri()});tri()}
  /* Terminal : l'invite, la commande tapée et les refus se distinguent du reste. Le texte reste identique (Bip le relit).
     Seule la fin est ajoutée quand l'écran ne fait que s'allonger. */
  const INV=/^([\w.-]+(?:\([\w-]+\))?[>#]|\S+@[^\s:]+:[^$#]*[$#]|[A-Z]:\\[^>]*>)(.*)$/,KO=/^% |commande introuvable|Permission non accordée|Aucun fichier ou dossier de ce type|n'est pas un dossier|opérande manquant|option invalide/,JOURNAL=/^(?:\*\S.*: )?%[A-Z][A-Z0-9_]*-\d/;
  /* Une ligne de tableau (au moins deux grands espaces) : une colonne étroite ne doit pas la couper en deux. */
  const TAB=/\S {2,}\S.* {2,}\S/;
  const lig=l=>{let m;return JOURNAL.test(l)?`<span class="tl">${esc(l)}</span>`:KO.test(l)?`<span class="te">${esc(l)}</span>`:(m=INV.exec(l))?`<span class="tp">${esc(m[1])}</span>`+(m[2]?`<span class="tc">${esc(m[2])}</span>`:''):TAB.test(l)?`<span class="tt">${esc(l)}</span>`:esc(l)};
  /* Le terminal reste calé sur la dernière ligne quand sa hauteur change (Bip qui parle, fenêtre redimensionnée). */
  function cale(p){let bas=true;p.addEventListener('scroll',()=>{bas=p.scrollTop+p.clientHeight>p.scrollHeight-6},{passive:true});if(window.ResizeObserver)new ResizeObserver(()=>{if(bas)p.scrollTop=p.scrollHeight}).observe(p)}
  function term(p,t){t=t||'';const v=p._t;if(v===t)return;if(v===undefined)cale(p);p._t=t;
    if(v&&v.endsWith('\n')&&t.length>v.length&&t.startsWith(v))p.insertAdjacentHTML('beforeend',t.slice(v.length).split('\n').map(lig).join('\n'));
    else p.innerHTML=t.split('\n').map(lig).join('\n')}
  /* Descendre en bas du terminal : une seule fois par image, pour ne pas faire recalculer la page plusieurs fois par commande. */
  function bas(p){if(p._bas)return;p._bas=1;(p.ownerDocument.defaultView||window).requestAnimationFrame(()=>{p._bas=0;p.scrollTop=p.scrollHeight})}
  /* Petit saut de Bip (rien si Windows demande de réduire les animations) */
  const calme=matchMedia('(prefers-reduced-motion:reduce)');
  function saut(b){const s=b.querySelector('.bud-face svg');if(!s||calme.matches||!s.animate)return;
    s.animate([{transform:'translateY(0)'},{transform:'translateY(-6px) rotate(-4deg)',offset:.4},{transform:'translateY(0) rotate(3deg)',offset:.7},{transform:'none'}],{duration:450,easing:'ease'})}
  return{P,niv,carte,prog,tete,liste,term,bas,saut,esc,svg:n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`}})();

/* Une seule porte pour enregistrer. Fermée tant que tu n'as rien touché : ouvrir l'appli n'est pas une progression, et la synchro
   n'a pas à croire que tu as travaillé ici. Refermée quand la progression vient d'être remplacée (synchro, sauvegarde), jusqu'au rechargement :
   la page qui s'en va ne doit pas réécrire l'ancienne par-dessus. */
window.Porte=(()=>{
  const P=Storage.prototype,met=P.setItem,ote=P.removeItem;let ouverte=false,gel=false;
  const local=s=>{try{return s===localStorage}catch(e){return false}};
  P.setItem=function(k,v){if(local(this)&&(gel||!ouverte&&/^tssr2-(?!sync|sauvegardes)/.test(k)))return;if(!local(this))return met.call(this,k,v);
    for(;;)try{return met.call(this,k,v)}catch(e){if(!window.PROG||!PROG.place()){plein();throw e}}};
  let dit=0;const plein=()=>{if(Date.now()-dit<6e4)return;dit=Date.now();window.toast&&toast('La mémoire du navigateur est pleine : ta progression ne s\'enregistre plus. Va dans Mon bilan → Sauvegardes et enregistre un fichier.')};
  P.removeItem=function(k){if(gel&&local(this))return;ote.call(this,k)};
  const ouvre=()=>{ouverte=true};
  for(const t of ['pointerdown','keydown','click','input','change','drop'])addEventListener(t,e=>{if(e.isTrusted)ouvre()},{capture:true,passive:true});
  /* ecrit : pour la synchro, qui passe toujours */
  return{ouvre,ecrit:(k,v)=>v==null?ote.call(localStorage,k):met.call(localStorage,k,v),gele(){gel=true},recharge(){gel=true;location.reload()}}})();
/* Les parties lourdes (labs, bibliothèque, Windows Server, soirées, atelier…) sont dans des fichiers à part.
   La page s'affiche sans elles, puis elles arrivent une par une ; une page ouverte avant son fichier l'attend (attend(), dans tab()). */
window.Mod=(()=>{
  const F={{modules}},P={},OK={};
  const un=n=>P[n]||(P[n]=new Promise((oui,non)=>{const s=document.createElement('script');s.src=F[n];
    s.onload=()=>{OK[n]=true;oui()};s.onerror=()=>{s.remove();delete P[n];non(new Error('Fichier non chargé : '+n))};document.head.appendChild(s)}));
  const charge=L=>Promise.all([].concat(L).map(un)),pret=L=>[].concat(L).every(n=>OK[n]);
  /* f tout de suite si tout est là, sinon à l'arrivée ; rate si la connexion manque */
  const quand=(L,f,rate)=>{if(pret(L))return f();
    charge(L).then(()=>f(),()=>rate?rate():toast('Un fichier de l\'appli manque. Ouvre Mon bilan → Hors ligne pour le retélécharger.'))};
  const repos=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:3000}):setTimeout(f,200);
  const suite=(L,att)=>{const n=L[0];if(!n)document.body.classList.add('pret');else un(n).then(()=>repos(()=>suite(L.slice(1),att)),()=>setTimeout(()=>suite(L,Math.min(att*2,3e5)),att))};
  addEventListener('load',()=>setTimeout(()=>repos(()=>suite(['labs','clib','winsrv','soirs','atelier','droits','nat','examens'],1e4)),300));
  return{charge,pret,quand}})();
