/* ---------- Mes erreurs deviennent des exercices ----------
   Une erreur reconnue (js/modules/labs/7h-exercices-cibles.js pour les terminaux, 09a-calculs-cibles.js pour les sous-réseaux) est notée ici. Elle « revient » à partir de 3 fois, ou de 2 fois si c'est dans deux exercices ou deux jours différents.
   Elle donne alors un exercice court. Réussi sans ouvrir la réponse, il prépare un cas différent, ERV jours plus tard. Réussi sans aide et sans refaire l'erreur, l'erreur est réglée ; sinon, retour à l'exercice.
   S.er = { 'cisco:cidr': { n: nom, L: [{d: jour, t: heure, a: 'genre:exercice', c: ce qui a été tapé}], no: numéro du tirage, f: 1 si l'exercice est à (re)faire, x: jour de l'exercice réussi, v: jour où l'erreur a été réglée, j: jour du dernier passage terminé, re: nombre de retours } }
   Les questions ratées n'entrent pas ici : elles reviennent déjà dans « À revoir ». */
S.er=S.er||{};
const ERV=3,ERJ=60;
const erVus=e=>(e.L||[]).filter(o=>o.d>=PROG.jour()-ERJ);
const erEtat=e=>{if(e.f)return'faire';if(e.x)return PROG.jour()>=e.x+ERV?'verif':'attend';const L=erVus(e);return L.length>2||L.some(o=>o.a!==L[0].a||o.d!==L[0].d)?'faire':e.v?'ok':''};
/* Ce qu'il y a à faire maintenant : d'abord les vérifications, puis les erreurs les plus fréquentes */
const erDues=()=>Object.keys(S.er).map(k=>({k,e:S.er[k],s:erEtat(S.er[k])})).filter(x=>x.s==='verif'||x.s==='faire').sort((a,b)=>(b.s==='verif')-(a.s==='verif')||erVus(b.e).length-erVus(a.e).length);
window.ERREURS={
  /* muet : dans une variante sans aide, l'erreur est notée mais rien n'est dit, ce serait un indice */
  vu(k,n,a,c,muet){const e=S.er[k]=S.er[k]||{L:[]},d=PROG.jour(),t=Date.now(),av=erEtat(e);c=String(c||'').trim().slice(0,120);e.n=n;
    const m=e.L.find(o=>o.a===a&&o.c===c&&t-o.t<6e5);if(m){m.t=t;save();return}
    e.L=[...e.L,{d,t,a,c}].slice(-8);if(e.x){e.x=0;e.f=1}const ap=erEtat(e);if(ap==='faire'&&e.v){e.v=0;e.re=(e.re||0)+1}save();errCount();
    if(ap==='faire'&&av!=='faire'&&!muet)toast(`Cette erreur revient : ${n.charAt(0).toLowerCase()+n.slice(1)}. Un exercice court est prêt dans « Mes erreurs ».`)},
  /* Fin d'un passage. h : aide (0 aucune, 1 la méthode, 2 la réponse), f : combien de fois l'erreur a été refaite. Renvoie la phrase à afficher */
  fin(k,v,h,f){const e=S.er[k];if(!e)return'';const d=PROG.jour();e.j=d;let t;
    if(v){if(!h&&!f){e.v=d;e.x=0;e.f=0;e.L=[];t='Réussi sans aide, sur un cas différent : cette erreur est réglée. Si elle revient, l\'exercice reviendra aussi.'}
      else{e.x=0;e.f=1;t=`Le cas est réussi, mais ${f?'l\'erreur est revenue':'tu as ouvert une aide'} : elle n'est pas encore réglée. Refais l'exercice, il aura d'autres valeurs.`}}
    else if(h>1){e.f=1;t='Réussi avec la réponse ouverte. Refais l\'exercice sans la regarder : il aura d\'autres valeurs.'}
    else{e.x=d;e.f=0;t=`Exercice réussi${f?` ; l'erreur est revenue ${f>1?f+' fois':'une fois'} en route`:''}. Un cas différent t'attend dans ${ERV} jours, le ${cpJour(d+ERV)}, pour vérifier que c'est acquis.`}
    save();errCount();planCheck();return t},
  ouvre:erOuvre,dues:erDues,etat:erEtat};
function erOuvre(k){const e=S.er[k];if(!e)return;const [o,f]=k.split(':'),v=erEtat(e)==='verif'?1:0;
  if(o==='sr'){if(!SRE[f])return;e.no=(e.no||0)+1;save();navBtn('sr').click();return srCible(f,v)}
  if(o!=='cisco'&&o!=='linux')return;
  navBtn(o).click();Mod.quand('labs',()=>setTimeout(()=>{const no=(+e.no||0)+1,l=Cibles.PAR[f]&&Cibles.PAR[f].o===o&&Cibles.lab(f,v,no);if(!l){toast('Cet exercice n\'existe plus.');delete S.er[k];save();return}
    e.no=no;save();(o==='cisco'?CiscoUI:LinuxUI).cible(l)},0))}
/* Ce que dit la fin d'un exercice ciblé, commun aux pages Cisco et Linux */
window.erBilan=c=>`<h4 aria-level="2">${c.v?'Vérification':'Exercice ciblé'}</h4><p>${typo(esc(c.dit||''))}</p><h4 aria-level="2">La règle</h4><p>${typo(esc(c.f.re))}</p><h4 aria-level="2">Le piège classique</h4><p>${typo(esc(c.f.pi))}</p><h4 aria-level="2">En vrai</h4><p>${typo(esc(c.f.vr))}</p><div class="actions"><button class="btn" data-erf>Retour à mes erreurs</button></div>`;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-er],[data-erf]');if(!b)return;if(b.dataset.er)erOuvre(b.dataset.er);else navBtn('carnet').click()});

/* ---------- En tête de « Mes erreurs » ---------- */
function erRender(){const el=$('#erList'),R={faire:0,verif:0,attend:0,ok:0},L=Object.keys(S.er).map(k=>({k,e:S.er[k],s:erEtat(S.er[k])})).filter(x=>x.s);L.forEach(x=>R[x.s]++);
  const rang={verif:0,faire:1,attend:2,ok:3};L.sort((a,b)=>rang[a.s]-rang[b.s]||erVus(b.e).length-erVus(a.e).length||(b.e.v||0)-(a.e.v||0));
  const ET={verif:['warn','À vérifier'],faire:['ko','À travailler'],attend:['info','Exercice réussi'],ok:['ok','Réglée']};
  const ou=a=>{const i=a.indexOf(':'),g=a.slice(0,i),id=a.slice(i+1);try{return id.startsWith('cible-')?'un exercice ciblé':g==='sr'?'les sous-réseaux':g==='pme'?'L\'entreprise':actNom(g,id)}catch(x){return''}};
  el.innerHTML=!L.length?`<p class="empty">Aucune erreur ne revient pour l'instant. Une erreur de commande ou de calcul faite trois fois, ou deux fois dans des exercices différents, donnera ici un exercice de quelques minutes.</p>`
    :`<ul class="er-l">${L.map(({k,e,s})=>{const V=erVus(e),C=[...new Set(V.map(o=>o.c).filter(Boolean))].slice(-2),d=V[V.length-1],o=d&&ou(d.a);
      return`<li><div class="er-t"><b>${typo(esc(e.n||k))}</b><span class="er-e" data-s="${ET[s][0]}">${ET[s][1]}</span></div>
      <p>${s==='ok'?`Réglée le ${cpJour(e.v)}.`:s==='attend'?`Un cas différent t'attend le ${cpJour(e.x+ERV)}.`:s==='verif'?'Un cas différent est prêt : réussis-le sans aide, sans refaire l\'erreur.':`${V.length?`${V.length} fois ces ${ERJ} derniers jours${o?`, la dernière dans « ${typo(esc(o))} »`:''}.`:'À refaire, avec d\'autres valeurs.'}`}${+e.re?` Elle était réglée, elle est revenue${e.re>1?` ${+e.re} fois`:''}.`:''}</p>
      ${C.length&&s!=='ok'?`<p class="er-c">${C.map(c=>`<code>${esc(c)}</code>`).join('')}</p>`:''}
      ${s==='verif'||s==='faire'?`<div class="actions"><button class="btn${L[0].k===k?' primary':''}" data-er="${esc(k)}">${s==='verif'?'Faire la vérification':'M\'exercer, quelques minutes'}</button></div>`:''}</li>`}).join('')}</ul>`;
  $('#erN').textContent=L.length?[R.verif&&`${R.verif} à vérifier`,R.faire&&`${R.faire} à travailler`,R.attend&&`${R.attend} en attente`,R.ok&&`${R.ok} réglée${R.ok>1?'s':''}`].filter(Boolean).join(', '):''}
