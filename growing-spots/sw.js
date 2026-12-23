// Offline support. Pinned CDN files never change, so cache first. Our own files are
// network first, so a new deploy shows up on the next load.
const C='growing-spots-3d-editor-v1797990000';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{ const u=new URL(e.request.url); if(e.request.method!=='GET') return;
  const put=r=>{ if(r.ok){ const c=r.clone(); e.waitUntil(caches.open(C).then(k=>k.put(e.request,c))); } return r; };
  if(u.host==='cdn.jsdelivr.net') e.respondWith(caches.match(e.request).then(h=>h||fetch(e.request).then(put)));
  else if(u.origin===location.origin) e.respondWith(fetch(e.request).then(put).catch(()=>caches.match(e.request).then(h=>h||Response.error()))); });
