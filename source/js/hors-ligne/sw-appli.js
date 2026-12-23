/* Entraînement TSSR hors ligne. Fichier produit par outils/construire.py : ne pas le modifier à la main (source : source/js/hors-ligne/).
   Il ne sert que entrainement.html (portée « entrainement.html ») : le site de cours garde le sien, sw.js.
   Chaque version a sa propre réserve de fichiers, « tssr-appli-<empreinte> ». Une note dit laquelle est affichée (courante).
   Télécharger une version ne l'affiche pas : la note ne change que si tu acceptes. L'ancienne reste donc utilisable quoi qu'il arrive. */
const V={{contenu}};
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
