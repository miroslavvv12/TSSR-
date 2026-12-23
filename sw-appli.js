/* Entraînement TSSR hors ligne. Fichier produit par outils/construire.py : ne pas le modifier à la main (source : source/js/hors-ligne/).
   Il ne sert que entrainement.html (portée « entrainement.html ») : le site de cours garde le sien, sw.js.
   Chaque version a sa propre réserve de fichiers, « tssr-appli-<empreinte> ». Une note dit laquelle est affichée (courante).
   Télécharger une version ne l'affiche pas : la note ne change que si tu acceptes. L'ancienne reste donc utilisable quoi qu'il arrive. */
const V={"version": "2.1.0", "empreinte": "e97c4e8e", "fichiers": {"entrainement.html": "e18dc0815a61a588abc71476057d5cdedcfa379114228c49f49ce4759622ea34", "js/clib-41556a0c.js": "41556a0c4233f19e279b5e1eeedff9da0afdcaacbb14969893e95187e8335fe6", "js/winsrv-20fb4b68.js": "20fb4b68db57cec274a6b489def41f04938c581f4a631252c9fbf19d87bc3255", "js/labs-15d8273d.js": "15d8273d553a1f9e00e1c70dafff0a4941b965e22306e06cdfff41d3b47e9ff8", "js/atelier-dea517d2.js": "dea517d27de5ed9fdb3e6e9438be7f81eff294c63f16e96bb7fa55b4c534e1bd", "js/soirs-35422a70.js": "35422a70691b635dbfdb210aed5060c26a9beba2639c485a5283226b4c45c9b3", "js/examens-31ae26ef.js": "31ae26efdccfe415a69f4db4905962def1b043d521aa3ff23c01f3f5519123c0", "js/nat-dfd415c2.js": "dfd415c24e99cef95f0f79da05683152314c9f926b431eecc0a3f045bf727acd", "js/droits-409228a4.js": "409228a498e8816fa926a01dc1233503c57c5cc14f91d85bcc54d84f1994e855", "manifest-entrainement.webmanifest": "6e7cbca8ec79748637b3c65498ae2f270adda93d091c6dff884deaef74a45f2d", "icons/icon-192.png": "3692da99afa374a7ce020b491d75a3ad4803371851223e25c38d1dda1b721af0", "icons/icon-512.png": "82b6a3962bd15cc682dea72b9b30cf0d991806b7d4afa52ba6c97f52c09805d3"}};
const RES='tssr-appli-',MOI=RES+V.empreinte,NOTE=RES+'note',BASE=new URL('./',self.location).href;
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async b=>hex(await crypto.subtle.digest('SHA-256',b));
const lis=async()=>{const r=await (await caches.open(NOTE)).match(BASE+'note');return r?r.json():{}};
const note=async n=>(await caches.open(NOTE)).put(BASE+'note',new Response(JSON.stringify(n)));
const dit=async m=>{for(const w of await self.clients.matchAll({includeUncontrolled:true}))w.postMessage(m)};

/* Télécharge un fichier et vérifie son empreinte : un fichier abîmé ou d'une autre version est refusé. */
async function prend(c,f,h){
  const r=await fetch(BASE+f,{cache:'no-cache'});if(!r.ok)throw new Error(f+' : erreur '+r.status);
  const b=await r.arrayBuffer();if(await sha(b)!==h)throw new Error(f+' : contenu inattendu');
  await c.put(BASE+f,new Response(b,{headers:{'content-type':r.headers.get('content-type')||'application/octet-stream','x-tssr-sha':h,'x-tssr-taille':''+b.byteLength}}))}
/* Les fichiers déjà là, ou inchangés depuis une autre version, ne sont pas retéléchargés : une installation coupée reprend où elle en était. */
async function installe(){
  const c=await caches.open(MOI),F=Object.entries(V.fichiers),autres=(await caches.keys()).filter(k=>k.startsWith(RES)&&k!==MOI&&k!==NOTE);let n=0;
  for(const [f,h] of F){
    const a=await c.match(BASE+f);
    if(!a||a.headers.get('x-tssr-sha')!==h){let ok=false;
      for(const k of autres){const r=await (await caches.open(k)).match(BASE+f);if(r&&r.headers.get('x-tssr-sha')===h){await c.put(BASE+f,r);ok=true;break}}
      if(!ok)await prend(c,f,h)}
    n++;await dit({t:'avance',n,tot:F.length})}
  await c.put(BASE+'liste',new Response(JSON.stringify(V)));
  const o=await lis();if(!o.courante)await note({courante:V.empreinte})}
async function range(){const o=await lis(),garde=[NOTE,MOI,RES+o.courante,RES+o.precedente];
  for(const k of await caches.keys())if(k.startsWith(RES)&&!garde.includes(k))await caches.delete(k)}

/* État de la version affichée. verif : recalcule l'empreinte de chaque fichier. */
async function etat(verif){const o=await lis(),e=o.courante||V.empreinte,c=await caches.open(RES+e),l=await c.match(BASE+'liste'),L=l?await l.json():V,manque=[];let taille=0;
  for(const [f,h] of Object.entries(L.fichiers)){const r=await c.match(BASE+f);
    if(!r||verif&&await sha(await r.clone().arrayBuffer())!==h){manque.push(f);continue}taille+=+r.headers.get('x-tssr-taille')||0}
  return{version:L.version,empreinte:L.empreinte,moi:{version:V.version,empreinte:V.empreinte},total:Object.keys(L.fichiers).length,manque,taille,_L:L,_c:c}}
async function repare(){const e=await etat(true),mal=[];for(const f of e.manque)try{await prend(e._c,f,e._L.fichiers[f])}catch(x){mal.push(f)}
  if(e.manque.length&&!mal.length)await e._c.put(BASE+'liste',new Response(JSON.stringify(e._L)));
  const n=await etat();return{...n,repares:e.manque.length-mal.length}}
async function applique(){const o=await lis();if(o.courante!==V.empreinte)await note({courante:V.empreinte,precedente:o.courante});await self.skipWaiting();return{}}

self.addEventListener('install',e=>e.waitUntil(installe()));
self.addEventListener('activate',e=>e.waitUntil(range().then(()=>self.clients.claim())));
self.addEventListener('message',e=>{const f={etat:()=>etat(),repare,applique}[e.data],p=e.ports[0];if(!f||!p)return;
  e.waitUntil(f().then(r=>{const {_L,_c,...d}=r;p.postMessage(d)},x=>p.postMessage({erreur:x.message})))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!u.href.startsWith(BASE))return;
  const f=u.origin+u.pathname;
  e.respondWith((async()=>{const o=await lis();
    /* la version précédente sert encore les fenêtres restées ouvertes pendant la mise à jour */
    for(const k of [o.courante,o.precedente])if(k){const r=await (await caches.open(RES+k)).match(f);if(r)return r}
    return fetch(e.request)})())});
