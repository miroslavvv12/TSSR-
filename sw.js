const CACHE='tssr-636d072145';
const FILES=["./", "index.html", "entrainement.html", "manifest.webmanifest", "manifest-entrainement.webmanifest", "keys.json", "content.enc", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "js/bibliotheque.f41b12aeeb.js", "js/qr.1612bb2cf1.js", "js/appli.372c5e2523.js", "js/cisco.bd356c4c4a.js", "js/atelier.62843dba42.js", "js/natpat.4d8fc279a3.js", "js/simu.e569dc9d22.js", "js/examens.214d119049.js"];
async function inst(){const c=await caches.open(CACHE),old=(await caches.keys()).filter(k=>k!==CACHE&&k.startsWith('tssr-')&&!k.startsWith('tssr-voix'));let n=0;
 const tell=async()=>{n++;for(const w of await self.clients.matchAll({includeUncontrolled:true}))w.postMessage({upd:n,tot:FILES.length})};
 await Promise.all(FILES.map(async f=>{const v=VER[f];let r=null;
  if(v)for(const k of old){const o=await caches.open(k),m=await o.match('__v__/'+f);if(m&&(await m.text())===v){r=await o.match(f);if(r)break}}
  if(!r){r=await fetch(new Request(f,{cache:'reload'}));if(!r.ok)throw new Error(f+' '+r.status)}
  await c.put(f,r);if(v)await c.put('__v__/'+f,new Response(v));await tell()}))}
const VER={"./": "d139536b8546", "index.html": "d139536b8546", "entrainement.html": "71826a3f4b50", "manifest.webmanifest": "335648865199", "manifest-entrainement.webmanifest": "1ca3dddee9d3", "keys.json": "0b011c3a66f9", "content.enc": "3cc3269ab950", "icons/apple-touch-icon.png": "d5ebe3955c63", "icons/icon-192.png": "7db7300bc427", "icons/icon-512.png": "f778a261e17e", "js/bibliotheque.f41b12aeeb.js": "f41b12aeeb08", "js/qr.1612bb2cf1.js": "1612bb2cf13e", "js/appli.372c5e2523.js": "372c5e252312", "js/cisco.bd356c4c4a.js": "bd356c4c4a43", "js/atelier.62843dba42.js": "62843dba4207", "js/natpat.4d8fc279a3.js": "4d8fc279a3bd", "js/simu.e569dc9d22.js": "e569dc9d22ca", "js/examens.214d119049.js": "214d1190490d"};
self.addEventListener('install',e=>{e.waitUntil(inst())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!k.startsWith('tssr-voix')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).catch(()=>c.match('index.html')))))});
