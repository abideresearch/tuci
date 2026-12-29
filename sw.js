"use strict";
importScripts("./offline-list.js");
const root=self.registration.scope;
const prefix="tuci-offline:"+root+":";
const current=prefix+PACKAGE.version;
const files=new Map(Object.entries(PACKAGE.files).map(([f,integrity])=>[new URL(f,root).href,integrity]));
const page=new URL("index.html",root).href;
const byPath=new Map([...files.keys()].map(key=>[key.split("?")[0],key]));
// Never mark a partial or mixed release ready. The previous worker stays active on failure.
async function report(done,problem=""){
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of windows)if(client.url.startsWith(root)){
    client.postMessage({type:"tuci:download",done,total:files.size,problem});
  }
}
// Reuse unchanged pictures and recordings across releases, verifying their bytes first.
async function reusable(key,versions){
  if(!/\.(webp|mp3)$/.test(key)||!self.crypto?.subtle)return;
  for(const cacheName of versions){
    try{
      const match=await caches.match(key,{cacheName});
      if(match?.status!==200)continue;
      const digest=await self.crypto.subtle.digest("SHA-256",await match.clone().arrayBuffer());
      if("sha256-"+btoa(String.fromCharCode(...new Uint8Array(digest)))===files.get(key))return match;
    }catch{} // A missing or unreadable item falls back to a fresh download.
  }
}
async function populate(){
  const cache=await caches.open(current);
  // Only complete, integrity-checked responses enter this version's cache.
  const versions=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==current).reverse();
  const known=new Set((await cache.keys()).map(r=>r.url));
  const pending=[...files.keys()].filter(key=>!known.has(key));
  let done=files.size-pending.length;
  const failed=[];
  await report(done);
  async function load(){
    while(pending.length){
      const key=pending.shift();
      for(let n=0;n<3;n++){
        try{
          const url=new URL(key);
          if(n)url.searchParams.set("rev",PACKAGE.version+"-"+n);
          const response=(!n&&versions.length&&await reusable(key,versions))||await fetch(url.href,{cache:n?"reload":"default",integrity:files.get(key),redirect:"error"});
          if(response.status!==200)throw Error("HTTP "+response.status);
          await cache.put(key,response);
          done++;
          if(done%8===0||done===files.size)await report(done);
          break;
        }catch(err){
          if(n===2)failed.push({key,err});
          else await new Promise(resolve=>setTimeout(resolve,300*(n+1)));
        }
      }
    }
  }
  await Promise.all(Array.from({length:4},load));
  if(failed.length){
    await report(done,failed[0].key.slice(root.length).split("?")[0]);
    throw failed[0].err;
  }
}
self.addEventListener("install",e=>e.waitUntil(populate()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  await self.clients.claim();
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==current)await caches.delete(key);
})()));
self.addEventListener("message",e=>{
  if(e.data==="activate"){e.waitUntil(self.skipWaiting());return}
  if(!e.ports[0]||!["check","repair"].includes(e.data))return;
  e.waitUntil((async()=>{
    let ready=false;
    try{
      if(e.data==="repair")await populate();
      const have=new Set((await (await caches.open(current)).keys()).map(r=>r.url));
      ready=[...files.keys()].every(key=>have.has(key));
    }catch{}
    e.ports[0].postMessage({ready});
  })());
});
// Safari and other media players may request the first two bytes before playing an MP3.
async function audioRange(response,range){
  const m=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if(!m||(!m[1]&&!m[2]))return response;
  const data=await response.arrayBuffer(),size=data.byteLength;
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  if(start>end||start>=size)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+size}});
  return new Response(data.slice(start,end+1),{status:206,headers:{
    "Content-Type":"audio/mpeg","Accept-Ranges":"bytes","Content-Length":String(end-start+1),
    "Content-Range":"bytes "+start+"-"+end+"/"+size
  }});
}
self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const path=req.url.split("?")[0];
  const key=path===root?page:byPath.get(path);
  if(!key)return;
  e.respondWith((async()=>{
    const response=await caches.match(key,{cacheName:current}).catch(()=>null);
    if(!response)return fetch(req);
    const range=req.headers.get("Range");
    return range&&path.endsWith(".mp3")?audioRange(response,range):response;
  })());
});
