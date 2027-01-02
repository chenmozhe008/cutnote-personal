// This cache holds public launch assets only. Never intercept membership or project traffic.
const name='cutnote-launch-2f289e726fd76c97';
const paths=['/app/','/app/boot.js','/app/workbench.json','/app/app.webmanifest','/app/icon192.png','/app/icon512.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(name);
  await cache.addAll(paths.map(path=>new Request(path,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  for(const id of await caches.keys()){
    if(id.startsWith('cutnote-launch-')&&id!==name)await caches.delete(id);
  }
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==location.origin||!paths.includes(u.pathname)||u.search)return;
  event.respondWith((async()=>{
    const cache=await caches.open(name);
    const refresh=fetch(req).then(res=>{
      if(res&&res.ok)cache.put(u.pathname,res.clone()).catch(()=>{});
      return res;
    });
    if(req.cache!=='reload'&&req.cache!=='no-store'&&req.cache!=='no-cache'){
      const cached=await cache.match(u.pathname);
      if(cached){
        event.waitUntil(refresh.catch(()=>{}));
        return cached;
      }
    }
    try{
      return await refresh;
    }catch{
      return await cache.match(u.pathname);
    }
  })());
});
