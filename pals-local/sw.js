// Pals Local offline shell: cache the page + Transformers.js library.
// Model weights are cached separately by Transformers.js (transformers-cache).
const C='pals-local-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(clients.claim())});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  const cacheable=u.origin===location.origin||u.hostname==='cdn.jsdelivr.net';
  if(e.request.method!=='GET'||!cacheable)return;
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r})));
});
