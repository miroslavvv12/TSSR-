const CACHE='tssr-e6a64cba9e';
const FILES=["./", "index.html", "entrainement.html", "manifest.webmanifest", "manifest-entrainement.webmanifest", "keys.json", "content.enc", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "js/bibliotheque.f41b12aeeb.js", "js/qr.1612bb2cf1.js", "js/appli.7c02fb88b3.js", "js/cisco.9fb7fa2516.js", "js/atelier.3c27149c91.js", "js/natpat.9f2c9dad7f.js", "js/simu.6c9a463d1d.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!k.startsWith('tssr-voix')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).catch(()=>c.match('index.html')))))});
