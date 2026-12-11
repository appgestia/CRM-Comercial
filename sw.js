/* Trato CRM: guarda la app para abrir sin internet. Los datos viven en el navegador. */
const CACHE='trato-v1';
const ARCHIVOS=['./','./index.html','./css/styles.css','./js/core.js','./js/seed.js','./js/ui.js','./js/stats.js','./js/views1.js','./js/views2.js','./js/views3.js','./js/views4.js','./js/app.js','./icon.svg','./manifest.webmanifest'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARCHIVOS)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{ const r=e.request; if(r.method!=='GET') return; e.respondWith(fetch(r).then(res=>{ if(res.ok&&new URL(r.url).origin===location.origin){ const cp=res.clone(); caches.open(CACHE).then(c=>c.put(r,cp)); } return res; }).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html')))); });
