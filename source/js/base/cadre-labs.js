/* Cadre commun aux quatre labs : l'objectif en cours toujours affiché, la taille du texte, le menu de l'appli rangé ou non.
   Réglages gardés dans tssr2-lab-vue : z texte, np menu affiché, c trois colonnes (trois-colonnes.js). */
(function(){
  var KEY='tssr2-lab-vue',V={z:1};
  try{var o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object')V=o}catch(e){}
  V.z=+V.z||1;
  var B=document.body,$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))},ic=function(n){return '<svg class="i" aria-hidden="true"><use href="#i-'+n+'"/></svg>'};
  function garde(){try{localStorage.setItem(KEY,JSON.stringify(V))}catch(e){}}
  window.LabVue={V:V,garde:garde};
  function borne(x,a,b){return Math.min(b,Math.max(a,x))}
  function apply(){
    V.z=borne(Math.round(V.z*10)/10,.8,1.6);
    B.style.setProperty('--labz',V.z);
    $$('.labtools .lzv').forEach(function(e){e.textContent=Math.round(V.z*100)+' %'});
    $$('.labtools [data-lz]').forEach(function(b){b.disabled=(+b.dataset.lz<0?V.z<=.8:V.z>=1.6)});
  }
  $$('.labview').forEach(function(v){
    var nav=v.querySelector('.labnav'),brief=v.querySelector('.ci-brief,.nl-brief'),outils=v.querySelector('.labtools');
    var t=document.createElement('button');t.type='button';t.className='ltask';t.innerHTML='<b></b><span></span>';t.title='Voir cet objectif dans les consignes';nav.insertBefore(t,outils);
    var sv=document.createElement('button');sv.type='button';sv.className='btn mini primary lnext';sv.innerHTML='Suivant'+ic('right');sv.hidden=true;nav.insertBefore(sv,outils);
    var pick=v.parentNode.querySelector('.labpick'),vu='',nn=-1;
    var suivant=function(){var L=$$('.sc',pick),i=L.findIndex(function(b){return (b.dataset.v||b.dataset.id)===v.dataset.lab});return i<0?null:L.slice(i+1).find(function(b){return !/^(libre|defi)$/.test(b.dataset.v||b.dataset.id)})||null};
    /* amène la tâche en cours sous les yeux, sans bouger si elle s'y trouve déjà */
    function montre(li,fort){if(!li||!li.offsetParent||brief.scrollHeight<=brief.clientHeight+2)return;var a=li.getBoundingClientRect(),r=brief.getBoundingClientRect();
      if(fort||a.top<r.top||a.bottom>r.bottom-8)brief.scrollTop+=a.top-r.top-r.height*.3}
    function maj(){
      if(v.hidden)return;
      var T=$$('.ci-tasks>li:not(.free),.nl-goals>li',brief),f=T.filter(function(l){return !l.classList.contains('ok')})[0],n=T.filter(function(l){return l.classList.contains('ok')}).length,x='';
      if(f){var e=f.querySelector('.tx,summary');x=(e&&e.children.length&&e.firstChild.nodeType===3?e.firstChild:e||f).textContent.replace(/^[○✓\s]+/,'').trim()}
      t.hidden=!T.length;t.classList.toggle('fini',!!T.length&&!f);
      var a=f?'Objectif '+(T.indexOf(f)+1)+' sur '+T.length:'Réussi',m=f?x:'Tous les objectifs sont validés.',b=t.firstChild,s=t.lastChild;
      if(b.textContent!==a)b.textContent=a;if(s.textContent!==m)s.textContent=m;
      sv.hidden=!T.length||!!f||!suivant();
      var id=v.dataset.lab+'/'+T.length;
      if(id!==vu){vu=id;nn=n;brief.scrollTop=0;if(n)montre(f)}
      else if(n!==nn){nn=n;montre(f||T[T.length-1])}}
    var att=0,plus=function(){if(!att)att=requestAnimationFrame(function(){att=0;maj()})};
    new MutationObserver(plus).observe(brief,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
    new MutationObserver(plus).observe(v,{attributes:true,attributeFilter:['hidden','data-lab']});
    t.onclick=function(){v.dispatchEvent(new Event('voircons'));var f=$$('.ci-tasks>li:not(.free,.ok),.nl-goals>li:not(.ok)',brief)[0];if(!f)f=$$('.ci-done,.nl-done,.ws-fin',brief)[0];montre(f,true);
      if(f){f.classList.remove('vise');void f.offsetWidth;f.classList.add('vise')}};
    sv.onclick=function(){var b=suivant();if(b)b.click()};
    outils.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
      if(b.dataset.lz){V.z+= +b.dataset.lz*.1;apply();garde()}else if(b.classList.contains('lfull'))Volet.plein(!Volet.full)});
  });
  /* La notion se referme à la première commande : place aux tâches. Tu peux la rouvrir, elle reste alors ouverte. */
  {var not=document.getElementById('ciNot'),lu='',vue=document.getElementById('ciView');
   document.getElementById('ciIn').addEventListener('keydown',function(e){if(e.key!=='Enter'||!e.target.value.trim()||lu===vue.dataset.lab||!not.open)return;lu=vue.dataset.lab;not.open=false;not.closest('.ci-brief').scrollTop=0})}
  /* Un clic n'importe où dans le terminal place le curseur (sauf si tu sélectionnes du texte) */
  $$('.termw,#nlWin').forEach(function(w){w.addEventListener('click',function(e){
    if(e.target.closest('button,input,textarea,select,label')||!e.target.closest('.termw')||String(w.ownerDocument.getSelection()))return;
    var i=$$('.term-in :is(input,textarea)',w).filter(function(x){return x.offsetParent})[0];if(i)i.focus({preventScroll:true})})});
  /* Taper au clavier écrit dans le terminal, même après un clic dans les consignes */
  document.addEventListener('keydown',function(e){
    if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.key.length!==1||e.key===' ')return;
    var a=document.activeElement;if(a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.closest('dialog,[role=dialog],.ws-win')))return;
    var v=$$('.pane.act .labview').filter(function(x){return x.offsetParent})[0];if(!v)return;
    var i=$$('.term-in :is(input,textarea)',v).filter(function(x){return x.offsetParent&&!x.disabled})[0];if(i)i.focus()});

  /* Un lab ouvert : le menu de l'appli laisse sa place aux trois colonnes. */
  {var majP=function(){B.classList.toggle('sanspp',!!V.np);$$('.tpp').forEach(function(p){p.lastChild.textContent=V.np?'Pleine page':'Afficher le menu';p.setAttribute('aria-pressed',!V.np)})};
   $$('.labview .labtools').forEach(function(ou){var pp=document.createElement('button');pp.type='button';pp.className='tb tpp';pp.innerHTML=ic('full')+'<span></span>';
     pp.onclick=function(){V.np=V.np?0:1;majP();garde()};ou.insertBefore(pp,ou.firstChild)});majP()}
  apply();
})();
