const cacheName = 'petal-shell-v1';
const assets = ['./','./index.html','./app.css','./app.js','./art.js','./views.js','./icons.js','./vault.js','./core.js',
  './manifest.webmanifest','./assets/logo.svg','./assets/sans.woff2','./assets/serif.woff2',
  './assets/blossom.webp','./assets/petal-192.png','./assets/petal-512.png'];
const allowed = new Set(assets.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const id of await caches.keys()) if(id.startsWith('petal-shell-') && id!==cacheName) await caches.delete(id);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if (event.request.method!=='GET' || !allowed.has(event.request.url)) return;
  event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(event.request))||fetch(event.request)));
});
