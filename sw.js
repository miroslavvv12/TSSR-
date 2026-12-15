const CACHE='tssr-781e1bf9fb';
const FILES=["./", "index.html", "entrainement.html", "manifest.webmanifest", "manifest-entrainement.webmanifest", "keys.json", "content.enc", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "js/bibliotheque.f41b12aeeb.js", "js/qr.1612bb2cf1.js", "js/appli.4d96a8004b.js", "js/cisco.c1d28c00e7.js", "js/atelier.6271d45575.js", "js/natpat.d47a7165dd.js", "js/simu.9685e1a972.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!k.startsWith('tssr-voix')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).catch(()=>c.match('index.html')))))});
