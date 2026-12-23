/* Cadre commun aux quatre labs : la tâche en cours toujours affichée, consignes et plan à la largeur que tu veux (ou masqués),
   taille du texte. Réglages gardés dans tssr-lab-vue : z texte, b largeur des consignes (%), h consignes masquées, w part de l'appareil (%). */
(function(){
  var KEY='tssr-lab-vue',V={z:1};
  try{var o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object')V=o}catch(e){}
  V.z=+V.z||1;
  var B=document.body,$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))},ic=function(n){return '<svg class="i" aria-hidden="true"><use href="#i-'+n+'"/></svg>'};
  function garde(){try{localStorage.setItem(KEY,JSON.stringify(V))}catch(e){}}
  function borne(x,a,b){return Math.min(b,Math.max(a,x))}
  function apply(){
    V.z=borne(Math.round(V.z*10)/10,.8,1.6);
    B.style.setProperty('--labz',V.z);
    V.b?B.style.setProperty('--lb',V.b+'%'):B.style.removeProperty('--lb');
    V.w?B.style.setProperty('--lw',V.w+'%'):B.style.removeProperty('--lw');
    B.classList.toggle('sansb',!!V.h);
    $$('.labtools .lzv').forEach(function(e){e.textContent=Math.round(V.z*100)+' %'});
    $$('.labtools [data-lz]').forEach(function(b){b.disabled=(+b.dataset.lz<0?V.z<=.8:V.z>=1.6)});
    $$('.lcons').forEach(function(b){b.setAttribute('aria-pressed',!V.h);b.lastChild.textContent=V.h?'Afficher les consignes':'Masquer les consignes'});
  }
  /* Barre de séparation : souris, flèches du clavier, double-clic pour revenir au réglage de départ */
  function barre(cls,nom,cle,mesure){
    var s=document.createElement('div');s.className=cls;s.tabIndex=0;s.setAttribute('role','separator');s.setAttribute('aria-label',nom);s.title='Glisse pour régler la taille. Double-clic : taille de départ.';
    var pose=function(v){V[cle]=borne(Math.round(v*10)/10,20,cle==='b'?60:75);s.setAttribute('aria-valuenow',Math.round(V[cle]));apply()};
    s.onpointerdown=function(e){if(e.button)return;s.setPointerCapture(e.pointerId);s.classList.add('on');B.classList.add('resize');e.preventDefault();s.focus({preventScroll:true})};
    s.onpointermove=function(e){if(s.classList.contains('on'))pose(mesure(s,e))};
    s.onpointerup=s.onpointercancel=function(){if(!s.classList.contains('on'))return;s.classList.remove('on');B.classList.remove('resize');garde()};
    s.ondblclick=function(){delete V[cle];apply();garde()};
    s.onkeydown=function(e){var d={ArrowLeft:-2,ArrowUp:-2,ArrowRight:2,ArrowDown:2}[e.key];if(!d)return;e.preventDefault();
      var r=s.previousElementSibling.getBoundingClientRect(),p=s.parentNode.getBoundingClientRect();
      pose(cle==='b'?r.width/p.width*100+d:100-r.height/p.height*100-d);garde()};
    return s}
  $$('.labview').forEach(function(v){
    var nav=v.querySelector('.labnav'),grid=v.querySelector('.ci-grid,.nl-grid'),brief=grid.firstElementChild,outils=v.querySelector('.labtools');
    var t=document.createElement('button');t.type='button';t.className='ltask pconly';t.innerHTML='<b></b><span></span>';t.title='Voir cette tâche dans les consignes';nav.insertBefore(t,outils);
    var sv=document.createElement('button');sv.type='button';sv.className='btn mini primary lnext pconly';sv.innerHTML='Suivant'+ic('right');sv.hidden=true;nav.insertBefore(sv,outils);
    var c=document.createElement('button');c.type='button';c.className='tb lcons pconly';c.innerHTML=ic('side')+'<span></span>';outils.insertBefore(c,outils.firstChild);
    grid.insertBefore(barre('lsep','Largeur des consignes','b',function(s,e){var r=grid.getBoundingClientRect();return (e.clientX-r.left)/r.width*100}),brief.nextSibling);
    var pick=v.parentNode.querySelector('.labpick'),vu='',nn=-1;
    var suivant=function(){var L=$$('.sc',pick),i=L.findIndex(function(b){return (b.dataset.v||b.dataset.id)===v.dataset.lab});return i<0?null:L.slice(i+1).find(function(b){return !/^(libre|defi)$/.test(b.dataset.v||b.dataset.id)})||null};
    /* amène la tâche en cours sous les yeux, sans bouger si elle s'y trouve déjà */
    function montre(li,fort){if(!li||!li.offsetParent||brief.scrollHeight<=brief.clientHeight+2)return;var a=li.getBoundingClientRect(),r=brief.getBoundingClientRect();
      if(fort||a.top<r.top||a.bottom>r.bottom-8)brief.scrollTop+=a.top-r.top-r.height*.3}
    function maj(){
      if(v.hidden)return;
      var T=$$('.ci-tasks>li:not(.free),.nl-goals>li',v),f=T.filter(function(l){return !l.classList.contains('ok')})[0],n=T.filter(function(l){return l.classList.contains('ok')}).length,x='';
      if(f){var e=f.querySelector('.tx,summary');x=(e||f).textContent.replace(/^[○✓\s]+/,'').trim()}
      t.hidden=!T.length;t.classList.toggle('fini',!!T.length&&!f);
      var a=f?'Tâche '+(T.indexOf(f)+1)+' sur '+T.length:'Réussi',m=f?x:'Toutes les tâches sont validées.',b=t.firstChild,s=t.lastChild;
      if(b.textContent!==a)b.textContent=a;if(s.textContent!==m)s.textContent=m;
      sv.hidden=!T.length||!!f||!suivant();
      var id=v.dataset.lab+'/'+T.length;
      if(id!==vu){vu=id;nn=n;brief.scrollTop=0;if(n)montre(f)}
      else if(n!==nn){nn=n;montre(f||T[T.length-1])}}
    var att=0,plus=function(){if(!att)att=requestAnimationFrame(function(){att=0;maj()})};
    new MutationObserver(plus).observe(brief,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
    new MutationObserver(plus).observe(v,{attributes:true,attributeFilter:['hidden','data-lab']});
    t.onclick=function(){if(V.h){V.h=0;apply();garde()}var f=$$('.ci-tasks>li:not(.free,.ok),.nl-goals>li:not(.ok)',v)[0];if(!f)f=$$('.ci-done,.nl-done,.ws-fin',brief)[0];montre(f,true);
      if(f){f.classList.remove('vise');void f.offsetWidth;f.classList.add('vise')}};
    sv.onclick=function(){var b=suivant();if(b)b.click()};
    c.onclick=function(){V.h=V.h?0:1;apply();garde()};
    outils.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
      if(b.dataset.lz){V.z+= +b.dataset.lz*.1;apply();garde()}else if(b.classList.contains('lfull'))Volet.plein(!Volet.full)});
  });
  /* La notion se referme à la première commande : place aux tâches. Tu peux la rouvrir, elle reste alors ouverte. */
  {var not=document.getElementById('ciNot'),lu='',vue=document.getElementById('ciView');
   document.getElementById('ciIn').addEventListener('keydown',function(e){if(e.key!=='Enter'||!e.target.value.trim()||lu===vue.dataset.lab||!not.open)return;lu=vue.dataset.lab;not.open=false;vue.querySelector('.ci-brief').scrollTop=0})}
  /* Un clic n'importe où dans le terminal place le curseur (sauf si tu sélectionnes du texte) */
  $$('.termw,#nlWin').forEach(function(w){w.addEventListener('click',function(e){
    if(e.target.closest('button,input,textarea,select,label')||!e.target.closest('.termw')||String(getSelection()))return;
    var i=$$('.term-in :is(input,textarea)',w).filter(function(x){return x.offsetParent})[0];if(i)i.focus({preventScroll:true})})});
  /* Taper au clavier écrit dans le terminal, même après un clic dans les consignes */
  document.addEventListener('keydown',function(e){
    if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.key.length!==1||e.key===' ')return;
    var a=document.activeElement;if(a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.closest('dialog,[role=dialog]')))return;
    var v=$$('.pane.act .labview').filter(function(x){return x.offsetParent})[0];if(!v)return;
    var i=$$('.term-in :is(input,textarea)',v).filter(function(x){return x.offsetParent&&!x.disabled})[0];if(i)i.focus()});

  /* Réseau à monter : deux zones, consignes et simulateur. L'appareil ouvert reste dans la zone du simulateur, sous le plan (ou en grand). */
  {var win=document.getElementById('nlWin'),main=win.parentNode;
   main.insertBefore(barre('nsep','Taille de l’appareil ouvert','w',function(s,e){var r=main.getBoundingClientRect();return (r.bottom-e.clientY)/r.height*100}),win);
   var pp=document.createElement('button');pp.type='button';pp.className='tb pconly';pp.id='nlPP';pp.innerHTML=ic('full')+'<span></span>';
   var majP=function(){B.classList.toggle('sanspp',!!V.np);pp.lastChild.textContent=V.np?'Pleine page':'Afficher le menu';pp.setAttribute('aria-pressed',!V.np)};
   pp.onclick=function(){V.np=V.np?0:1;majP();garde()};
   var ou=document.querySelector('#nlView .labtools');ou.insertBefore(pp,ou.firstChild);majP()}
  apply();
})();
