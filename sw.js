const CACHE='tssr-73120bca2b';
const FILES=["./", "index.html", "manifest.webmanifest", "keys.json", "content.enc", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png"];
async function inst(){const c=await caches.open(CACHE),old=(await caches.keys()).filter(k=>k!==CACHE&&k.startsWith('tssr-')&&!k.startsWith('tssr-voix')&&!k.startsWith('tssr-appli-'));let n=0;
 const tell=async()=>{n++;for(const w of await self.clients.matchAll({includeUncontrolled:true}))w.postMessage({upd:n,tot:FILES.length})};
 await Promise.all(FILES.map(async f=>{const v=VER[f];let r=null;
  if(v)for(const k of old){const o=await caches.open(k),m=await o.match('__v__/'+f);if(m&&(await m.text())===v){r=await o.match(f);if(r)break}}
  if(!r){r=await fetch(new Request(f,{cache:'reload'}));if(!r.ok)throw new Error(f+' '+r.status)}
  await c.put(f,r);if(v)await c.put('__v__/'+f,new Response(v));await tell()}))}
const VER={"./": "d139536b8546", "index.html": "d139536b8546", "manifest.webmanifest": "335648865199", "keys.json": "0b011c3a66f9", "content.enc": "3cc3269ab950", "icons/apple-touch-icon.png": "d5ebe3955c63", "icons/icon-192.png": "7db7300bc427", "icons/icon-512.png": "f778a261e17e"};
/* La page de l'appli a son propre service, sw-appli.js : ici on demande seulement qu'elle soit à jour. */
const FRAIS=u=>/\/entrainement\.html$/.test(new URL(u).pathname)?{cache:'no-cache'}:undefined;
self.addEventListener('install',e=>{e.waitUntil(inst())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!k.startsWith('tssr-voix')&&!k.startsWith('tssr-appli-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request,FRAIS(e.request.url)).catch(()=>c.match('index.html')))))});
