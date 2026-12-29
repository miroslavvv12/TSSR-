/* La progression : quelles clés, quel format, et comment on ne la perd jamais.
   - Toutes les clés commencent par « tssr2- ». Celles de l'ancienne appli (« tssr- ») ne sont ni lues, ni effacées.
   - tssr2-format : numéro du format. Quand il change, on ajoute une étape dans ETAPES et on augmente FORMAT.
   - Au premier démarrage d'une nouvelle version, tout est copié tel quel dans tssr2-avant-maj avant la moindre écriture.
     Si l'adaptation échoue, on remet l'ancien contenu et l'appli s'arrête sur un message, sans rien écrire.
   - tssr2-sauvegardes : copies datées [{d: jour, date, c: code, note}]. */
window.PROG=(()=>{
  const VERSION='{{version}}',EMPREINTE='{{empreinte}}',FORMAT=1,ETAPES={/* 2: d=>{ modifie d (clé → texte) ; return d } */};
  const P='tssr2-',nom=x=>P+x;
  const cles=['entrainement','cisco','netlab','linux','winsrv','ciscolib-fav','ciscolib-cartes','ciscolib-quiz','ciscolib-erreurs','ecf','ecf-drill','ecf-rep','exb','natg','droits','drt-win'].map(nom);
  const tout=[...cles,...['ecf-colle','winsrv-run','pme','sujet','mestp','lab-vue','lab-fam','bip-voix'].map(nom)];
  const COPIES=nom('sauvegardes'),AVANT=nom('avant-maj'),moi=VERSION+' '+EMPREINTE;
  const lire=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const ecrire=(k,v)=>{Porte.ecrit(k,v)};
  const photo=()=>{const d={};for(const k of tout){const v=lire(k);if(v!=null)d[k]=v}return d};
  const pose=d=>{for(const k of tout)ecrire(k,d[k]==null?null:d[k])};
  /* lab-fam est un simple mot ; tout le reste est du JSON */
  const valide=d=>{for(const k in d){if(!tout.includes(k)||typeof d[k]!=='string')throw new Error('contenu');if(k!==nom('lab-fam'))JSON.parse(d[k])}return d};
  const adapte=(d,f)=>{d={...d};for(let i=f+1;i<=FORMAT;i++)d=ETAPES[i](d)||d;return valide(d)};

  /* ---------- Au démarrage ---------- */
  function arret(titre,txt){Porte.gele();
    const montre=()=>{const e=document.createElement('div');e.id='arret';e.setAttribute('role','alertdialog');e.setAttribute('aria-labelledby','arretT');
      e.innerHTML='<div class="card"><h2 id="arretT"></h2><p></p><div class="actions"><button class="btn primary">Enregistrer ma progression dans un fichier</button><button class="btn">Réessayer</button></div></div>';
      e.querySelector('h2').textContent=titre;e.querySelector('p').textContent=txt;const [a,b]=e.querySelectorAll('button');
      a.onclick=async()=>tssrDownload('progression-tssr-secours.txt',await code());b.onclick=()=>location.reload();document.body.appendChild(e);a.focus()};
    document.readyState==='loading'?document.addEventListener('DOMContentLoaded',montre):montre()}
  function demarre(){
    const f0=lire(nom('format')),f=+f0||0,de=lire(nom('version')),d=photo(),plein=Object.keys(d).length>0;
    try{
      if(f0==null&&!plein){ecrire(nom('format'),String(FORMAT));ecrire(nom('version'),moi);return}
      if(f===FORMAT&&de===moi)return;
      if(f>FORMAT)return arret('Cette version de l\'appli est trop ancienne','Ta progression vient d\'une version plus récente. Elle est intacte : fais la mise à jour de l\'appli, puis rouvre-la.');
      if(plein){const t=JSON.stringify({date:new Date().toISOString().slice(0,10),de,vers:moi,format:f||FORMAT,cles:d});
        try{ecrire(AVANT,t)}catch(e){ecrire(AVANT,null);try{ecrire(AVANT,t)}catch(x){if(f&&f<FORMAT)throw new Error('place')}}}
      if(f&&f<FORMAT){const n=adapte(d,f);try{pose(n)}catch(e){pose(d);throw e}}
      ecrire(nom('format'),String(FORMAT));ecrire(nom('version'),moi);
    }catch(e){if(f&&f<FORMAT)arret('Ta progression n\'a pas pu être adaptée à la nouvelle version','Rien n\'est perdu et rien n\'a été modifié. Enregistre-la dans un fichier, puis réessaie.')}}

  /* ---------- Codes et fichiers ----------
     TSSR2z: (compressé) ou TSSR2: + base64 de {v:2, format, version, date, cles} */
  const b64e=u8=>{let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s)};
  const gz=async(u8,dir)=>new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(dir?new CompressionStream('gzip'):new DecompressionStream('gzip'))).arrayBuffer());
  async function code(over){const d=photo();for(const k in over||{}){if(over[k]==null)delete d[k];else d[k]=over[k]}
    const raw=new TextEncoder().encode(JSON.stringify({v:2,format:+lire(nom('format'))||FORMAT,version:VERSION,date:new Date().toISOString().slice(0,10),cles:d}));
    try{return 'TSSR2z:'+b64e(await gz(raw,true))}catch(e){return 'TSSR2:'+b64e(raw)}}
  /* Renvoie {date, format, cles} ou lève une erreur dont le message peut être affiché tel quel. */
  async function decode(t){t=String(t).replace(/\s+/g,'');
    if(/^TSSRz?1:/.test(t))throw new Error('Ce code vient de l\'ancienne appli. La nouvelle repart de zéro et ne peut pas le lire.');
    const m=/^TSSR2(z?):([A-Za-z0-9+/=]+)$/.exec(t),non='Ce code n\'est pas reconnu. Vérifie qu\'il est complet : il commence par TSSR2.';if(!m)throw new Error(non);
    let d;try{let u8=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));if(m[1])u8=await gz(u8,false);d=JSON.parse(new TextDecoder().decode(u8));if(d.v!==2||!(d.format>=1)||!d.cles)throw 0}catch(e){throw new Error(non)}
    if(d.format>FORMAT)throw new Error('Cette sauvegarde vient d\'une version plus récente de l\'appli. Fais d\'abord la mise à jour.');
    try{adapte(d.cles,d.format)}catch(e){throw new Error('Cette sauvegarde est abîmée : rien n\'a été changé.')}
    return d}

  /* ---------- Deux fenêtres ouvertes ----------
     fondre(a, b) : a devient comme b, en gardant les mêmes objets (les pages ouvertes s'en servent).
     partage(clé, objet, propre, après) : un module garde sa progression en mémoire et l'enregistre en entier. Sans ceci, une fenêtre
     effacerait ce que l'autre vient d'enregistrer. propre : ce qui reste à chaque fenêtre (l'exercice affiché). Tout nouveau module doit l'appeler. */
  const fondre=(a,b)=>{if(a===b)return;if(Array.isArray(a))a.length=b.length;else for(const k of Object.keys(a))if(!(k in b))delete a[k];
    for(const k of Object.keys(b)){const x=a[k],y=b[k];if(x&&y&&typeof x==='object'&&typeof y==='object'&&Array.isArray(x)===Array.isArray(y))fondre(x,y);else a[k]=y}};
  const partage=(k,o,propre,apres)=>addEventListener('storage',e=>{if(e.key!==k||!e.newValue)return;let n;try{n=JSON.parse(e.newValue)}catch(x){return}
    if(!n||typeof n!=='object')return;for(const p of propre||[])if(p in o)n[p]=o[p];else delete n[p];if(apres&&apres(n)===false)return;fondre(o,n)});

  /* ---------- Copies de sécurité ---------- */
  const copies=()=>{try{return JSON.parse(lire(COPIES)||'[]')||[]}catch(e){return[]}};
  const jour=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5)};
  /* On garde les 7 dernières copies du jour et les 3 dernières faites avant un remplacement. Renvoie false si la place manque. */
  async function copie(note,over){const c=await code(over);let L=[{d:jour(),date:new Date().toISOString().slice(0,10),c,...(note?{note}:{})},...copies()],a=0,b=0;
    L=L.filter(x=>x.note?++a<=3:++b<=7);
    for(let n=L.length;n>0;n--)try{ecrire(COPIES,JSON.stringify(L.slice(0,n)));return true}catch(e){}return false}
  /* Remplace toute la progression (sauvegarde, code ou fichier), après en avoir fait une copie. L'adaptation au format se fait au redémarrage. */
  async function remplace(d,note){valide(d.cles);const ici=photo();
    if(Object.keys(ici).length&&!await copie(note||'avant un remplacement'))throw new Error('La mémoire du navigateur est pleine : rien n\'a été changé.');
    const f=lire(nom('format'));
    try{pose(d.cles);ecrire(nom('format'),String(d.format))}catch(e){pose(ici);ecrire(nom('format'),f);throw new Error('La mémoire du navigateur est pleine : rien n\'a été changé.')}
    Porte.recharge()}
  /* Efface la progression ; copiesAussi : sans retour en arrière possible. */
  async function efface(copiesAussi){if(!copiesAussi&&!await copie('avant la remise à zéro'))throw new Error('La copie de sécurité n\'a pas pu être faite : rien n\'a été effacé.');
    pose({});if(copiesAussi){ecrire(COPIES,null);ecrire(AVANT,null)}Porte.recharge()}
  const avantMaj=()=>{try{return JSON.parse(lire(AVANT)||'null')}catch(e){return null}};
  /* La mémoire est pleine : on rend de la place avec les copies les plus anciennes, jamais avec la progression. */
  function place(){if(lire(AVANT)!=null){ecrire(AVANT,null);return true}const L=copies();if(L.length>1){ecrire(COPIES,JSON.stringify(L.slice(0,-1)));return true}return false}

  demarre();
  return{fondre,partage,VERSION,EMPREINTE,FORMAT,cles,tout,nom,photo,code,decode,copies,copie,remplace,efface,avantMaj,place,jour}})();
