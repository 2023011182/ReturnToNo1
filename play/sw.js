'use strict';
importScripts('./views.js');
const prefix='fy1-zhuyuan-'+self.registration.scope+'-';
const store=prefix+'v3';
const shell=['index.html','style.css','world.js','views.js','app.js','site.webmanifest','mark.svg','icon.png','gate.jpg'];
const tour=views.flatMap(v=>[...'fblruds'].map(k=>'pano/'+v.id+'/'+k+'.jpg'));
const files=new Set([...shell,'campus.bin',...tour]);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(store);
  await cache.addAll(shell.map(s=>new Request(new URL(s,self.registration.scope),{cache:'reload'})));
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==store)await caches.delete(k);
  await self.clients.claim();
})()));
async function get(cache,file){
  const found=await cache.match(file);
  if(found)return found;
  const res=await fetch(new URL(file,self.registration.scope));
  if(!res.ok||res.type==='opaque')throw Error('无法下载 '+file);
  try{await cache.put(file,res.clone())}catch{}
  return res;
}
self.addEventListener('fetch',e=>{
  const u=e.request.url;
  if(e.request.method!=='GET'||!u.startsWith(self.registration.scope))return;
  const file=u.slice(self.registration.scope.length).split('?')[0]||'index.html';
  if(!files.has(file))return;
  e.respondWith(caches.open(store).then(c=>get(c,file)).catch(()=>new Response('离线资源未保存',{status:503})));
});
self.addEventListener('message',e=>{
  if(e.data?.type!=='cache'||!e.ports[0])return;
  const port=e.ports[0],list=e.data.full?[...files]:[...shell,'campus.bin'];
  e.waitUntil((async()=>{
    try{
      const cache=await caches.open(store);
      for(const [i,file] of list.entries()){
        await get(cache,file);
        if(!(await cache.match(file)))throw Error('quota');
        port.postMessage({i:i+1,n:list.length});
      }
      port.postMessage({done:true});
    }catch{port.postMessage({error:'未能全部保存，请检查网络和可用空间后重试。'})}
  })());
});
