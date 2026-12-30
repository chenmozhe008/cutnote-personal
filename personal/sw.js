// SPDX-License-Identifier: MPL-2.0
// Bump the build id with each shell change. Only cache these local public assets.
const base=new URL('./',self.location.href),prefix='cutnote-shell-'+base.pathname+'-',build=prefix+'2.1.0-i18n1';
const files=['./','i18n.js','example.js','ink.js','shelf.js','app.js','install.js','exchange.js','style.css','../logo.svg','../poster.jpg','manifest.webmanifest','icon192.png','icon512.png'];
const assets=files.map(f=>new URL(f,base).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(build);
 await cache.addAll(assets.map(u=>new Request(u,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==build)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 if(u.origin!==base.origin)return;
 const key=e.request.mode==='navigate'&&[base.pathname,base.pathname+'index.html'].includes(u.pathname)?base.href:u.href;
 if(!assets.includes(key))return;
 e.respondWith((async()=>{
  const c=await caches.open(build);
  try{const res=await fetch(e.request);if(res&&res.ok)c.put(key,res.clone()).catch(()=>{});return res}
  catch{return await c.match(key)}
 })());
});
