/* ---------- Second écran ----------
   « Second écran » est un vrai lien vers cette appli, sur la page affichée (#ecran-cisco, #ecran-cisco-lab-vlan…) : c'est la seule façon
   d'ouvrir une fenêtre depuis Claude. La fenêtre ouverte ainsi garde sa propre page et ne change pas celle de la première.
   Si elle est déjà ouverte, la page lui est envoyée au lieu d'en ouvrir une autre. Les fenêtres se parlent par BroadcastChannel. */
const Ecran=(()=>{
  const PRE='#ecran-',VUE={cisco:'ciView',linux:'lxView',netlab:'nlView',winsrv:'wsView'},moi=Math.random().toString(36).slice(2,9);
  const ici=window.claude||/claudeusercontent\.com$/.test(location.hostname)?'https://claude.ai/artifact/GXvby1DYXEJd367ti3sapm':location.href.split('#')[0];
  let second=false,autre=null,att=0,pose=false;
  const lab=k=>{const v=VUE[k]&&document.getElementById(VUE[k]);return v&&!v.hidden&&!v.closest('section').hidden&&/^[a-z0-9]+$/i.test(v.dataset.lab||'')?v.dataset.lab:''};
  const nom=k=>{const l=lab(k);return PRE+k.replace(':','-')+(l?'-lab-'+l:'')};
  const lire=h=>{const m=/^#ecran-([a-z]+)(?:-(?!lab-)([a-z]+))?(?:-lab-([a-z0-9]+))?$/i.exec(h||'');if(!m)return null;const k=m[1]+(m[2]?':'+m[2]:'');return navGrp(k)&&navBtn(k)?{k,l:m[3]||''}:null};
  /* affiche une page, et son lab s'il y en a un */
  function va(c){navBtn(c.k).click();if(c.l&&VUE[c.k])Mod.quand(c.k==='winsrv'?'winsrv':'labs',()=>setTimeout(()=>{const s=document.getElementById(VUE[c.k]).parentNode.querySelector(`.labpick .sc:is([data-v="${c.l}"],[data-id="${c.l}"])`);if(s)s.click()},0))}
  let ch=null;try{ch=new BroadcastChannel('tssr-ecran')}catch(e){}
  const dit=m=>{try{ch&&ch.postMessage({...m,de:moi})}catch(e){}};
  const lien=$('#ecranBtn'),T={ouvre:'Ouvrir cette page dans une autre fenêtre, à glisser sur ton second écran',envoie:'Envoyer cette page dans l’autre fenêtre'};
  function maj(){const k=Volet.cle(Volet.act)||'home';
    if(second){const h=nom(k);if(pose&&location.hash!==h)try{history.replaceState(history.state,'',h)}catch(e){}return}
    lien.href=ici+nom(k);lien.title=autre?T.envoie:T.ouvre;
    $$('.ptools a[data-o="ecran"]').forEach(a=>{const c=Volet.cle(a.closest('.pane').dataset.p);if(c)a.href=ici+nom(c);a.title=lien.title;a.setAttribute('aria-label',a.title)})}
  function clic(e){const a=e.target.closest&&e.target.closest('#ecranBtn,.ptools a[data-o="ecran"]');if(!a)return;
    maj();if(!autre||e.ctrlKey||e.shiftKey||e.metaKey)return;   /* le lien s'ouvre normalement */
    e.preventDefault();envoie(a.href.slice(a.href.indexOf('#')))}
  function envoie(h){dit({t:'va',a:autre,h});clearTimeout(att);
    att=setTimeout(()=>{autre=null;maj();toast('L’autre fenêtre ne répond plus. Reclique pour en ouvrir une.')},900)}
  document.addEventListener('click',clic,true);
  if(ch)ch.onmessage=({data:m})=>{if(!m||m.de===moi)return;
    if(m.t==='la'){if(!second){autre=m.de;maj()}}
    else if(m.t==='qui'){if(second)dit({t:'la'})}
    else if(m.t==='adieu'){if(autre===m.de){autre=null;dit({t:'qui'});maj()}}
    else if(m.t==='va'&&second&&m.a===moi){const c=lire(m.h);if(c){va(c);dit({t:'recu'});try{focus()}catch(e){}}}
    else if(m.t==='recu'){if(!second){clearTimeout(att);toast('Page envoyée dans l’autre fenêtre.')}}
    /* un même lab ne reste ouvert que dans une fenêtre : la dernière où tu l'ouvres */
    else if(m.t==='lab'&&lab(m.k)===m.l){document.getElementById(VUE[m.k]).querySelector('.labnav .btn').click();toast('Ce lab continue dans l’autre fenêtre.')}};
  for(const k in VUE){let der='';new MutationObserver(()=>{const l=lab(k);if(l!==der){der=l;if(l&&(second||autre))dit({t:'lab',k,l})}maj()}).observe(document.getElementById(VUE[k]),{attributes:true,attributeFilter:['hidden','data-lab']})}
  function entre(c){second=true;document.body.classList.add('second','rail');if(Volet.on)Volet.ferme('b');sideEtat();va(c);pose=true;maj();dit({t:'la'})}
  addEventListener('pagehide',()=>{if(second)dit({t:'adieu'})});addEventListener('pageshow',e=>{if(e.persisted&&second)dit({t:'la'})});
  addEventListener('hashchange',()=>{const c=lire(location.hash);if(!c)return;if(!second)entre(c);else if(location.hash!==nom(Volet.cle('a')))va(c)});
  /* depuis le menu du clic droit : même chemin que le lien « Second écran » */
  function ouvre(k){if(autre)return envoie(nom(k));const a=document.createElement('a');a.href=ici+nom(k);a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove()}
  return{maj,ouvre,get second(){return second},debut(){const c=lire(location.hash);if(!c){dit({t:'qui'});maj();return false}entre(c);return true}}})();
$('#duoBtn').onclick=()=>{if(Volet.on)Volet.ferme(Volet.act==='a'?'b':'a');else Pal.ouvre(true)};
$('#fullBtn').onclick=()=>Volet.plein(true);
$('#racBtn').onclick=()=>Raccourcis.ouvre();
/* Clic droit sur une page : dans le menu de gauche ou dans les onglets */
document.addEventListener('contextmenu',e=>{const b=e.target.closest&&e.target.closest('#sideNav .gb[data-grp],.pane [data-p]:is(button,.seul)');if(!b)return;
  const G=b.dataset.grp&&NAVG.find(x=>x.g===b.dataset.grp),k=G?(S.pref.navp||{})[G.g]||G.p[0]:b.dataset.p;if(!k||k==='search'||!navBtn(k))return;e.preventDefault();
  const f=()=>navBtn(k).click(),la=navKey()===k;
  MenuCtx.ouvre(e,navNom(k),[['Ouvrir '+navNom(k),f,'',la],['Ouvrir à côté de cette page',()=>Volet.aCote(f),'',la||!wide.matches],['Ouvrir dans une autre fenêtre',()=>Ecran.ouvre(k),'',Ecran.second]])});
