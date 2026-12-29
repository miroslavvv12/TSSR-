/* ---------- Hors ligne et mises à jour ----------
   L'appli installée est servie par sw-appli.js. Une nouvelle version se télécharge en arrière-plan ; elle ne s'affiche que si tu cliques,
   et jamais pendant un lab ou un examen. Dans l'aperçu Claude ou un fichier ouvert directement, il n'y a rien à installer. */
const HL=(()=>{
  const apercu=!!window.claude||/claudeusercontent\.com$/.test(location.hostname);
  const possible=!apercu&&'serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:';
  const seule=matchMedia('(display-mode: standalone)').matches;
  let reg=null,et=null,avance=null,rate='',msg='',invite=null,tard=false,garde=null,occ=false;
  const dem=(w,t)=>new Promise((oui,non)=>{const c=new MessageChannel(),x=setTimeout(()=>non(new Error('pas de réponse')),60000);
    c.port1.onmessage=e=>{clearTimeout(x);e.data.erreur?non(new Error(e.data.erreur)):oui(e.data)};w.postMessage(t,[c.port2])});
  const mo=n=>n<1048576?Math.ceil(n/1024)+' Ko':(n/1048576).toLocaleString('fr-FR',{maximumFractionDigits:1})+' Mo';
  /* Ce qu'une mise à jour couperait */
  function occupe(){
    if($$('.labview').some(v=>!v.hidden))return 'un lab est ouvert';
    if(S.exam&&!S.exam.done&&exLeft()>0)return 'un examen blanc est en cours';
    if(typeof OR!=='undefined'&&OR&&OR.phase==='q')return 'un entretien est en cours';
    try{const E=JSON.parse(localStorage.getItem(PROG.nom('exb'))||'{}').e||{};if(Object.values(E).some(e=>e&&e.t0&&!e.end&&Date.now()-e.t0<150*6e4))return 'un sujet d\'examen est en cours'}catch(e){}
    try{const e=JSON.parse(localStorage.getItem(PROG.nom('sujet'))||'{}').e;if(e&&!e.f&&Date.now()-e.t0<135*6e4)return 'un examen complet est en cours'}catch(e){}
    try{if(Object.values(JSON.parse(localStorage.getItem(PROG.nom('ecf'))||'{}')).some(s=>s&&s.ex&&s.ex.t0&&!s.ex.end&&Date.now()-s.ex.t0<240*6e4))return 'une séance en mode examen est en cours'}catch(e){}
    return ''}
  /* La version prête à être affichée : celle qui attend, ou celle qui est active sans avoir été acceptée */
  const prete=()=>reg&&(reg.waiting||(et&&et.moi.empreinte!==et.empreinte?reg.active:null));

  async function lit(quoi){const w=reg&&reg.active;if(!w)return;et=await dem(w,quoi||'etat');return et}
  async function maj(){
    try{if(navigator.storage&&navigator.storage.persisted)garde=await navigator.storage.persisted()}catch(e){}
    try{await lit()}catch(e){}
    rend();barre()}
  async function applique(){const o=occupe();if(o){msg='Pas maintenant : '+o+'. Termine ou ferme-le, puis réessaie.';rend();toast(msg);return}
    const w=prete();if(!w)return;save();
    try{await dem(w,'applique')}catch(e){msg='La mise à jour n\'a pas pu s\'appliquer. Tu gardes la version actuelle.';rend();toast(msg);return}
    Porte.recharge()}

  function barre(){let e=$('#majE');const o=occupe(),v=prete()&&!tard&&!o;
    if(!v){if(e)e.remove();return}
    if(e)return;e=document.createElement('div');e.id='majE';e.setAttribute('role','status');
    e.innerHTML='<p>Une nouvelle version est prête. Ta progression est gardée.</p><div class="actions"><button class="btn mini primary">Mettre à jour</button><button class="btn mini">Plus tard</button></div>';
    const [a,b]=e.querySelectorAll('button');a.onclick=applique;b.onclick=()=>{tard=true;barre()};document.body.appendChild(e)}

  const lig=(a,b)=>`<div><dt>${a}</dt><dd>${b}</dd></div>`;
  function rend(){const E=$('#hlEtat'),M=$('#hlMaj');if(!E||E.closest('section').hidden)return;
    const prog=mo(Object.entries(PROG.photo()).reduce((a,[k,v])=>a+k.length+v.length,0)*2),net=navigator.onLine;
    const titre=!possible?(apercu?'Aperçu dans Claude : il a besoin d\'Internet':'Ouverte depuis un fichier : rien à installer')
      :!et?(rate?'L\'appli n\'est pas encore enregistrée sur ton PC':'Enregistrement sur ton PC…')
      :et.manque.length?`Il manque ${et.manque.length} fichier${et.manque.length>1?'s':''} sur ton PC`:'Tout est sur ton PC : l\'appli marche sans Internet';
    E.innerHTML=`<h3 class="hlt">${svgI(et&&!et.manque.length?'check':possible?'dl':'info')}<span>${esc(titre)}</span></h3><dl class="hld">`
      +lig('Version affichée',`${esc(PROG.VERSION)} <span class="empty">(${esc(PROG.EMPREINTE)})</span>`)
      +(et?lig('Fichiers de l\'appli',`${et.total-et.manque.length} sur ${et.total}, ${mo(et.taille)}`):avance?lig('Téléchargement',`${avance.n} sur ${avance.tot}`):'')
      +lig('Ta progression',prog)
      +(possible?lig('Protection du stockage',garde?'Oui : le navigateur ne l\'effacera pas tout seul':'Pas encore : si le disque est plein, le navigateur peut faire de la place. Enregistre un fichier de sauvegarde.'):'')
      +lig('Connexion',net?'En ligne':'Hors ligne')+'</dl>'
      +(rate?`<p class="empty">${esc(rate)}</p>`:'')
      +(possible?`<div class="actions">${invite?'<button class="btn primary" data-a="inst">Installer l\'appli</button>':''}<button class="btn" data-a="rep">Vérifier les fichiers</button>${garde===false?'<button class="btn" data-a="prot">Protéger le stockage</button>':''}</div>`:'')
      +(possible&&!seule&&!invite?'<p class="empty">Pour l\'avoir comme une vraie appli, avec son icône : dans Edge, menu … → Applications → Installer ce site en tant qu\'application ; dans Chrome, l\'icône d\'installation dans la barre d\'adresse. Si c\'est déjà fait, ouvre-la depuis le menu Démarrer.</p>':'');
    const p=prete(),o=occupe();
    M.hidden=!possible;M.innerHTML=`<h3>Mises à jour</h3><p>${p?'Une nouvelle version est téléchargée. Elle s\'affichera quand tu cliqueras.':'Elles se téléchargent en arrière-plan. Rien ne change sans ton accord, et jamais pendant un lab ou un examen.'}</p>`
      +(msg?`<p role="status">${esc(msg)}</p>`:'')
      +`<div class="actions">${p?`<button class="btn primary" data-a="app"${o?' disabled':''}>Mettre à jour</button>`:`<button class="btn" data-a="cher"${net?'':' disabled'}>Chercher une mise à jour</button>`}</div>`
      +(p&&o?`<p class="empty">Pas maintenant : ${esc(o)}.</p>`:!p&&!net?'<p class="empty">Chercher une mise à jour demande Internet.</p>':'');
    for(const b of [...E.querySelectorAll('[data-a]'),...M.querySelectorAll('[data-a]')])b.onclick=()=>FAIT[b.dataset.a](b)}
  const FAIT={app:applique,
    async inst(){const i=invite;invite=null;i.prompt();await i.userChoice.catch(()=>{});rend()},
    async prot(){try{garde=await navigator.storage.persist()}catch(e){}if(!garde)toast('Le navigateur a refusé pour l\'instant. Il accepte en général une fois l\'appli installée.');rend()},
    async rep(b){b.disabled=true;b.textContent='Vérification…';
      try{const r=await lit('repare');msg='';rate=r.manque.length?(navigator.onLine?'Ces fichiers ne sont plus en ligne dans cette version : fais la mise à jour.':'Reconnecte-toi à Internet pour les télécharger, puis recommence.'):'';toast(r.manque.length?'Il manque encore '+r.manque.length+' fichier(s).':r.repares?r.repares+' fichier(s) réparé(s). Tout est là.':'Tous les fichiers sont là et intacts.')}
      catch(e){if(!reg||!reg.active)await inscrit();else toast('Vérification impossible : '+e.message)}
      rend()},
    async cher(b){b.disabled=true;b.textContent='Recherche…';try{await reg.update();msg=reg.installing||reg.waiting?'Nouvelle version trouvée.':'Tu as la dernière version.'}catch(e){msg='Recherche impossible : vérifie ta connexion.'}maj()}};

  function suit(w){if(!w)return;w.addEventListener('statechange',()=>{
    if(w.state==='redundant'&&w!==reg.active&&avance){avance=null;rate=et?'Le téléchargement de la nouvelle version a échoué. Tu gardes la version actuelle, qui marche toujours. Nouvel essai plus tard.':'Le téléchargement a été coupé. Il reprendra où il en était à la prochaine ouverture, ou avec « Vérifier les fichiers ».';rend()}
    if(w.state==='installed'||w.state==='activated'){avance=null;rate='';maj()}})}
  async function inscrit(){try{
    reg=await navigator.serviceWorker.register('sw-appli.js',{scope:'entrainement.html',updateViaCache:'none'});
    suit(reg.installing);reg.addEventListener('updatefound',()=>suit(reg.installing));await maj()}
    catch(e){if(navigator.onLine)rate='L\'enregistrement a échoué : '+e.message;rend()}}
  if(possible){
    navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.t==='avance'){avance=e.data;rend()}});
    addEventListener('load',()=>setTimeout(inscrit,400));
    const cherche=()=>{if(reg&&navigator.onLine)reg.update().catch(()=>{})};
    setInterval(cherche,4*36e5);addEventListener('online',()=>{cherche();rend()});addEventListener('offline',rend);
    addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;rend()});addEventListener('appinstalled',()=>{invite=null;maj()});
    setInterval(()=>{const o=!!occupe();if(o!==occ||$('#majE')){occ=o;barre()}},2000)}
  /* Hors ligne, un lien vers un site le dit au lieu d'ouvrir une page d'erreur */
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="http"]');if(a&&!navigator.onLine&&new URL(a.href).origin!==location.origin){e.preventDefault();toast('Ce lien a besoin d\'Internet, et tu es hors ligne.')}});
  return{rend(){rend();if(possible)maj()},occupe,get etat(){return et}}})();
