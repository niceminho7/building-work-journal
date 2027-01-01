const BASE=new URL(self.registration.scope);
const CACHE='building-journal-shell:'+BASE.pathname+':v1';
const SHELL=['./','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'].map(p=>new URL(p,BASE).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);for(const p of SHELL){try{const r=await fetch(p,{cache:'reload'});if(r.ok&&!r.redirected&&new URL(r.url).origin===BASE.origin)await c.put(p,r);}catch{}}await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('building-journal-shell:'+BASE.pathname+':')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!SHELL.includes(e.request.url))return;e.respondWith((async()=>{try{const r=await fetch(e.request);if(r.ok&&!r.redirected){const c=await caches.open(CACHE);await c.put(e.request.url,r.clone());}return r;}catch{return (await caches.match(e.request.url))||new Response('인터넷 연결이 필요합니다.',{status:503});}})());});
