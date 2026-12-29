/* ---------- Second écran ----------
   Une deuxième fenêtre de l'appli, sur la page de son choix (#ecran-cisco, #ecran-cisco-lab-vlan…). Elle garde sa propre page et ne change pas
   celle de la première. Une seule seconde fenêtre : si elle est ouverte, on lui envoie la page.
   Les fenêtres se parlent par BroadcastChannel. Messages (de : l'expéditeur, a : le destinataire) :
     qui → qui est là ?            la {k, l} → seconde fenêtre présente, page affichée    ici → première fenêtre présente
     va {h, e, rend} → affiche cette page (et, si rend, donne la tienne)                  recu
     prends {h, e} → la première affiche cette page      rends → donne ta page et ferme-toi      ferme
     pratique {o, p} → ouvre cet exercice                lab {k, l} → ce lab est ouvert chez moi          adieu {p: place}
   h : l'adresse #ecran-… ; e : où on en est dans la page (leçon, thème, fiche, défilement).
   Dans Claude, seul un vrai lien peut ouvrir une fenêtre : là, pas de place choisie. */
const Ecran=(()=>{
  const PRE='#ecran-',VUE={cisco:'ciView',linux:'lxView',netlab:'nlView',winsrv:'wsView'},moi=Math.random().toString(36).slice(2,9);
  const claude=window.claude||/claudeusercontent\.com$/.test(location.hostname),ici=claude?'https://claude.ai/artifact/GXvby1DYXEJd367ti3sapm':location.href.split('#')[0];
  let second=false,autre=null,vue=null,fen=null,att=0,pose=false,suite=null,dite='',rendu=false;   /* autre : l'autre fenêtre ; vue : la page de la seconde ; suite : ce qu'elle doit recevoir à l'ouverture */
  const lab=k=>{const v=VUE[k]&&document.getElementById(VUE[k]);return v&&!v.hidden&&!v.closest('section').hidden&&/^[a-z0-9]+$/i.test(v.dataset.lab||'')?v.dataset.lab:''};
  const nom=k=>{const l=lab(k);return PRE+k.replace(':','-')+(l?'-lab-'+l:'')};
  const lire=h=>{const m=/^#ecran-([a-z]+)(?:-(?!lab-)([a-z]+))?(?:-lab-([a-z0-9]+))?$/i.exec(h||'');if(!m)return null;const k=m[1]+(m[2]?':'+m[2]:'');return navGrp(k)&&navBtn(k)?{k,l:m[3]||''}:null};
  const page=()=>Volet.cle(Volet.act)||'home';
  /* où on en est dans la page affichée */
  function etat(k){const e={},p=['a','b'].find(x=>Volet.cle(x)===k&&(x==='a'||Volet.on));if(!p||lab(k))return e;
    if(k==='parc')e.cur=S.parc&&S.parc.cur||'';if(k==='quiz:fiche')e.fi=fiTheme;if(k==='clib'&&window.CLIB)e.cl=CLIB.ouverte||'';if(k==='vm')e.vm=vmCur||'';
    const c=Volet.corps(p),m=c.scrollHeight-c.clientHeight;if(m>0&&c.scrollTop)e.y=+(c.scrollTop/m).toFixed(4);return e}
  /* affiche une page, son lab s'il y en a un, et l'endroit où on en était */
  function va(c,e){e=e||{};if(typeof e.cur==='string'){if(e.cur&&!parcGet(e.cur))e.cur='';parcS().cur=e.cur||null}
    if(e.fi&&(QTHEMES.includes(e.fi)||e.fi===METH.t))fiTheme=S.pref.fiTheme=e.fi;if(typeof e.vm==='string')vmCur=e.vm||null;
    navBtn(c.k).click();if(c.k==='quiz:fiche'&&e.fi)fiRender();
    const y=()=>{if(e.y)requestAnimationFrame(()=>{const b=Volet.corps();b.scrollTop=e.y*(b.scrollHeight-b.clientHeight)})};
    if(c.k==='clib'&&typeof e.cl==='string')Mod.quand('clib',()=>setTimeout(()=>{if(e.cl)CLIB.open(e.cl);y()},0));else y();
    if(c.l&&VUE[c.k])Mod.quand(c.k==='winsrv'?'winsrv':'labs',()=>setTimeout(()=>{const s=document.getElementById(VUE[c.k]).parentNode.querySelector(`.labpick .sc:is([data-v="${c.l}"],[data-id="${c.l}"])`);if(s)s.click()},0))}
  let ch=null;try{ch=new BroadcastChannel('tssr-ecran')}catch(e){}
  const dit=m=>{try{ch&&ch.postMessage({...m,de:moi})}catch(e){}};
  const lien=$('#ecranBtn'),txt=lien.querySelector('.tl'),T={ouvre:'Ouvrir cette page dans une autre fenêtre, pour ton second écran',envoie:'Envoyer cette page dans l’autre fenêtre',rend:'Remettre cette page dans la fenêtre principale et fermer celle-ci'};
  /* dans un lab, l'en-tête est caché : le même bouton est dans la barre du lab */
  const LIENS='#ecranBtn,.ptools a[data-o="ecran"],.labtools .b-ecran',bLab=$$('.labtools').map(T=>{const a=document.createElement('a');a.className='tb b-ecran';a.target='_blank';a.rel='noopener';a.innerHTML=svgI('ecran');T.insertBefore(a,T.querySelector('[data-lz]'));return a});
  const nomDe=()=>vue?navNom(vue.k):'une page';
  function maj(){const k=page();
    if(second){const h=nom(k);if(pose&&location.hash!==h)try{history.replaceState(history.state,'',h)}catch(e){}
      if(pose&&dite!==h){dite=h;dit({t:'la',k,l:lab(k)})}return}
    lien.href=ici+nom(k);txt.textContent=autre?'Second écran : '+nomDe():'Second écran';lien.classList.toggle('la',!!autre);
    lien.title=autre?'Une autre fenêtre affiche « '+nomDe()+' ». Clique pour lui envoyer une page, échanger ou la fermer.':T.ouvre;
    for(const a of [lien,...bLab]){autre?a.setAttribute('aria-haspopup','menu'):a.removeAttribute('aria-haspopup');a.href=lien.href;a.title=lien.title}bLab.forEach(a=>a.setAttribute('aria-label',autre?txt.textContent:'Second écran'));
    $$('.ptools a[data-o="ecran"]').forEach(a=>{const c=Volet.cle(a.closest('.pane').dataset.p);if(c)a.href=ici+nom(c);a.title=autre?T.envoie:T.ouvre;a.setAttribute('aria-label',a.title)})}
  function clic(e){const a=e.target.closest&&e.target.closest(LIENS);if(!a)return;const tete=a.dataset.o!=='ecran',ko=tete?page():Volet.cle(a.closest('.pane').dataset.p);
    if(second){e.preventDefault();tete?rendre():demande({t:'prends',h:nom(ko),e:etat(ko)});return}
    maj();if(e.ctrlKey||e.shiftKey||e.metaKey)return;   /* le lien s'ouvre normalement */
    const k=ko;
    if(autre){e.preventDefault();tete?menu(e,a):envoie(k)}
    else if(!claude){e.preventDefault();neuve(k)}
    else suite={h:nom(k),e:etat(k),t:Date.now()}}
  /* ouvre la seconde fenêtre, à sa dernière place ou sur le second écran */
  async function neuve(k){const h=nom(k);suite={h,e:etat(k),t:Date.now()};
    const {s,f}=await Colonnes.place('page',Math.min(1280,screen.availWidth-80),Math.min(800,screen.availHeight-80),true),w=window.open(ici+h,'tssr-second',f);
    if(!w){suite=null;toast(s?'Second écran autorisé. Clique encore une fois sur « Second écran ».':'Le navigateur a bloqué la fenêtre. Autorise les fenêtres pour cette appli, puis recommence.');return}
    fen=w;if(!s)toast('Glisse la nouvelle fenêtre sur ton second écran : sa place sera retenue.')}
  const devant=()=>{if(fen&&!fen.closed)try{fen.focus()}catch(e){}};
  function parti(){autre=vue=fen=null;maj()}
  function demande(m){dit({...m,a:autre});clearTimeout(att);
    att=setTimeout(()=>{rendu=false;parti();toast(second?'La fenêtre principale est fermée. Tu peux continuer ici.':'L’autre fenêtre ne répond plus. Reclique pour en ouvrir une.')},1500)}
  const envoie=(k,rend)=>{demande({t:'va',h:nom(k),e:etat(k),rend:!!rend});devant()};
  const rendre=()=>{const k=page();if(autre)rendu=true;else{toast('La fenêtre principale est fermée. Tu peux continuer ici.');return}demande({t:'prends',h:nom(k),e:etat(k)})};
  function menu(e,a){const k=page(),n=nomDe();MenuCtx.ouvre(e,'Second écran',[['Y envoyer « '+navNom(k)+' »',()=>envoie(k)],['Échanger les deux pages',()=>envoie(k,true)],['Ramener « '+n+' » ici',()=>demande({t:'rends'})],'-',['Fermer l’autre fenêtre',()=>demande({t:'ferme'})]],a)}
  const quitte=()=>{dit({t:'recu'});adieu();window.close();setTimeout(()=>{if(!closed)toast('Ferme cette fenêtre avec sa croix.')},400)};
  const adieu=()=>{const p=second?{x:screenX,y:screenY,w:innerWidth,h:innerHeight}:null;if(p&&!autre)Colonnes.note('page',p);dit({t:'adieu',p})};
  document.addEventListener('click',clic,true);
  if(ch)ch.onmessage=({data:m})=>{if(!m||m.de===moi||m.a&&m.a!==moi)return;const c=m.h&&lire(m.h);
    if(m.t==='la'){if(second)return;const neuf=autre!==m.de;autre=m.de;vue=navBtn(m.k||'')?{k:m.k,l:m.l}:null;maj();
      if(neuf)dit({t:'ici',a:autre});if(neuf&&suite&&Date.now()-suite.t<3e4&&Object.keys(suite.e).length)dit({t:'va',a:autre,h:suite.h,e:suite.e,muet:1});if(neuf)suite=null}
    else if(m.t==='qui'){if(second){autre=m.de;dite='';maj()}}
    else if(m.t==='ici'){if(second)autre=m.de}
    else if(m.t==='adieu'){if(autre!==m.de)return;if(!second){Colonnes.note('page',m.p);parti();dit({t:'qui'})}else autre=null}
    else if(m.t==='va'&&second&&c){autre=m.de;const k=page(),r=m.rend&&{h:nom(k),e:etat(k)};va(c,m.e);if(!m.muet)dit({t:'recu'});if(r)dit({t:'prends',a:m.de,...r});if(!m.muet)try{focus()}catch(e){}}
    else if(m.t==='prends'&&!second&&c){dit({t:'recu',a:m.de});clearTimeout(att);va(c,m.e);try{focus()}catch(e){}}
    else if(m.t==='rends'&&second){const k=page();dit({t:'prends',a:m.de,h:nom(k),e:etat(k)});quitte()}
    else if(m.t==='ferme'&&second)quitte();
    else if(m.t==='pratique'&&!second){const o=parcGet(m.o);dit({t:'recu',a:m.de});if(o&&(o.x.p||[]).includes(m.p)){pracGo(o,m.p);try{focus()}catch(e){}}}
    else if(m.t==='recu'){clearTimeout(att);if(rendu){rendu=false;adieu();window.close()}}
    /* un même lab ne reste ouvert que dans une fenêtre : la dernière où tu l'ouvres */
    else if(m.t==='lab'&&lab(m.k)===m.l){document.getElementById(VUE[m.k]).querySelector('.labnav .btn').click();toast('Ce lab continue dans l’autre fenêtre.')}};
  for(const k in VUE){let der='';new MutationObserver(()=>{const l=lab(k);if(l!==der){der=l;if(l&&(second||autre))dit({t:'lab',k,l})}maj()}).observe(document.getElementById(VUE[k]),{attributes:true,attributeFilter:['hidden','data-lab']})}
  function entre(c){second=true;document.body.classList.add('second','rail');document.title='Second écran · '+document.title;if(Volet.on)Volet.ferme('b');sideEtat();
    for(const a of [lien,...bLab]){a.removeAttribute('target');a.href='#';a.title=T.rend}bLab.forEach(a=>{a.innerHTML=svgI('ecran')+'<span>Ramener</span>'});txt.textContent='Ramener';lien.classList.add('la');va(c);pose=true;maj()}
  addEventListener('pagehide',adieu);addEventListener('pageshow',e=>{if(e.persisted&&second){dite='';maj()}});
  addEventListener('hashchange',()=>{const c=lire(location.hash);if(!c)return;if(!second)entre(c);else if(location.hash!==nom(Volet.cle('a')))va(c)});
  /* depuis le menu du clic droit et Ctrl+K */
  function ouvre(k){if(second)return demande({t:'prends',h:nom(k),e:{}});if(autre)return envoie(k);if(!claude)return neuve(k);const a=document.createElement('a');a.href=ici+nom(k);a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove()}
  /* vrai si l'exercice s'ouvre dans la première fenêtre */
  function pratique(o,p){if(!second||!autre)return false;demande({t:'pratique',o,p});toast('L’exercice s’ouvre dans la fenêtre principale.');return true}
  /* pour Ctrl+K */
  const actions=()=>{const k=page(),n='« '+navNom(k)+' »';return second?[{ic:'ecran',t:'Ramener '+n+' dans la fenêtre principale',d:'Cette fenêtre se ferme.',f:rendre,x:1}]
    :!autre?[{ic:'ecran',t:'Second écran : y ouvrir '+n,d:'Une autre fenêtre de l’appli, à sa dernière place ou sur ton second écran.',f:()=>ouvre(k),x:1}]
    :[{ic:'ecran',t:'Second écran : y envoyer '+n,d:'Il affiche « '+nomDe()+' ».',f:()=>envoie(k),x:1},{ic:'swap',t:'Second écran : échanger les deux pages',d:n+' part dans l’autre fenêtre, « '+nomDe()+' » vient ici.',f:()=>envoie(k,true),x:1},{ic:'x',t:'Second écran : ramener « '+nomDe()+' » ici',d:'L’autre fenêtre se ferme.',f:()=>demande({t:'rends'}),x:1}]};
  return{maj,ouvre,pratique,actions,get second(){return second},get autre(){return autre},get vue(){return vue},debut(){const c=lire(location.hash);if(!c){dit({t:'qui'});maj();return false}entre(c);return true}}})();
$('#duoBtn').onclick=()=>{if(Volet.on)Volet.ferme(Volet.act==='a'?'b':'a');else Pal.ouvre(true)};
$('#fullBtn').onclick=()=>Volet.plein(true);
$('#racBtn').onclick=()=>Raccourcis.ouvre();
/* Clic droit sur une page : dans le menu de gauche ou dans les onglets */
document.addEventListener('contextmenu',e=>{const b=e.target.closest&&e.target.closest('#sideNav .gb[data-grp],.pane [data-p]:is(button,.seul)');if(!b)return;
  const G=b.dataset.grp&&NAVG.find(x=>x.g===b.dataset.grp),k=G?(S.pref.navp||{})[G.g]||G.p[0]:b.dataset.p;if(!k||k==='search'||!navBtn(k))return;e.preventDefault();
  const f=()=>navBtn(k).click(),la=navKey()===k;
  MenuCtx.ouvre(e,navNom(k),[['Ouvrir '+navNom(k),f,'',la],['Ouvrir à côté de cette page',()=>Volet.aCote(f),'',la||!wide.matches],[Ecran.second?'Ouvrir dans la fenêtre principale':'Ouvrir dans une autre fenêtre',()=>Ecran.ouvre(k)]])});
