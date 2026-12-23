const CACHE='tssr-{{cache}}';
const FILES={{fichiers}};
async function inst(){const c=await caches.open(CACHE),old=(await caches.keys()).filter(k=>k!==CACHE&&k.startsWith('tssr-')&&!k.startsWith('tssr-voix')&&!k.startsWith('tssr-appli-'));let n=0;
 const tell=async()=>{n++;for(const w of await self.clients.matchAll({includeUncontrolled:true}))w.postMessage({upd:n,tot:FILES.length})};
 await Promise.all(FILES.map(async f=>{const v=VER[f];let r=null;
  if(v)for(const k of old){const o=await caches.open(k),m=await o.match('__v__/'+f);if(m&&(await m.text())===v){r=await o.match(f);if(r)break}}
  if(!r){r=await fetch(new Request(f,{cache:'reload'}));if(!r.ok)throw new Error(f+' '+r.status)}
  await c.put(f,r);if(v)await c.put('__v__/'+f,new Response(v));await tell()}))}
const VER={{versions}};
/* La page de l'appli a son propre service, sw-appli.js : ici on demande seulement qu'elle soit à jour. */
const FRAIS=u=>/\/entrainement\.html$/.test(new URL(u).pathname)?{cache:'no-cache'}:undefined;
self.addEventListener('install',e=>{e.waitUntil(inst())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!k.startsWith('tssr-voix')&&!k.startsWith('tssr-appli-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request,FRAIS(e.request.url)).catch(()=>c.match('index.html')))))});
