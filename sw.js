"use strict";
importScripts("./offline-list.js");
const root=self.registration.scope;
const prefix="tuci-offline:"+root+":";
const current=prefix+PACKAGE.version;
const files=new Map(Object.entries(PACKAGE.files).map(([f,integrity])=>[new URL(f,root).href,integrity]));
const page=new URL("index.html",root).href;
const byPath=new Map([...files.keys()].map(key=>[key.split("?")[0],key]));
// A complete, explicitly requested pack opts into incremental upgrades.
// Releases before completion markers are recognized by their exact manifest IDs.
const syncing=new URL(".tuci-sync",root).href;
const completed=new URL(".tuci-complete",root).href;
const legacy=new Map([["hRPnKEULaDdn06iTuM",2121],["4280UxWIpXyXNdPnhK",721],["O6Z7V80zeOJ7KBzEZb",720]]);
async function optedIn(name){
  if(await caches.match(completed,{cacheName:name}))return true;
  const count=legacy.get(name.slice(prefix.length));
  return !!count&&(await (await caches.open(name)).keys()).length===count;
}
const isMedia=key=>/\.(webp|mp3)$/.test(key);
const isContent=key=>/\/(catalog|deck-index|reading-engine|sources)\.js(?:\?|$)/.test(key);
const required=[...files.keys()].filter(k=>!isMedia(k)&&/\.(html|m?js|css)(?:\?|$)/.test(k));
const packages=async()=>(await caches.keys()).filter(k=>k.startsWith(prefix));
let job=null,removing=false;
async function status(){
  const names=await packages();
  const keys=names.includes(current)?await (await caches.open(current)).keys():[];
  const have=new Set(keys.map(r=>r.url));
  const missing=[...files.keys()].filter(k=>!have.has(k));
  const saved=files.size-missing.length;
  const shellReady=required.every(k=>isContent(k)||have.has(k));
  const contentReady=required.every(k=>!isContent(k)||have.has(k));
  const missingMedia=missing.filter(isMedia).length;
  const older=names.filter(n=>n!==current);
  const canSync=!job&&!removing&&saved<files.size&&(!names.includes(current)||have.has(syncing))&&
    (await Promise.all(older.map(optedIn))).some(Boolean);
  return {ready:saved===files.size,shellReady,contentReady,mediaComplete:missingMedia===0,missingMedia,
    saved,total:files.size,previous:older.length>0,
    downloading:!!job,canSync,release:PACKAGE.release};
}
async function report(done,problem="",finished=false){
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of windows)if(client.url.startsWith(root)){
    client.postMessage({type:"tuci:download",done,total:files.size,problem,finished});
  }
}
// Reuse unchanged assets across releases, verifying their bytes first.
async function reusable(key,versions){
  if(key===page||!self.crypto?.subtle)return;
  for(const [cacheName,keys] of versions){
    try{
      const prior=keys.get(key.split('?')[0]);
      if(!prior)continue;
      const match=await caches.match(prior,{cacheName});
      if(match?.status!==200)continue;
      const digest=await self.crypto.subtle.digest("SHA-256",await match.clone().arrayBuffer());
      if("sha256-"+btoa(String.fromCharCode(...new Uint8Array(digest)))===files.get(key))return match;
    }catch{} // A missing or unreadable item falls back to a fresh download.
  }
}
async function populate(task){
  const cache=await caches.open(current);
  if(task.auto)await cache.put(syncing,new Response("resume"));
  // Only complete, integrity-checked responses enter this version's cache.
  const versions=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==current).reverse();
  const previous=await Promise.all(versions.map(async name=>{
    const items=await (await caches.open(name)).keys();
    return [name,new Map(items.map(({url})=>[url.split("?")[0],url]))];
  }));
  const known=new Set((await cache.keys()).map(r=>r.url));
  const pending=[...files.keys()].filter(key=>!known.has(key)).sort((a,b)=>Number(isMedia(a))-Number(isMedia(b)));
  let done=files.size-pending.length;
  const failed=[];
  await report(done);
  async function load(){
    while(pending.length&&!task.paused&&failed.length<4){
      const key=pending.shift();
      for(let n=0;n<3&&!task.paused;n++){
        try{
          // Fetch the canonical directory URL, retaining the old cache key.
          const url=new URL(key===page?root:key);
          if(n)url.searchParams.set("rev",PACKAGE.version+"-"+n);
          const response=(!n&&versions.length&&await reusable(key,previous))||await fetch(url.href,{cache:n?"reload":"default",integrity:files.get(key),redirect:"error"});
          if(response.status!==200)throw Error("HTTP "+response.status);
          await cache.put(key,response);
          done++;
          if(done%8===0||done===files.size)await report(done);
          break;
        }catch(err){
          if(task.paused)return;
          if(n===2)failed.push({key,err});
          else await new Promise(resolve=>setTimeout(resolve,300*(n+1)));
        }
      }
    }
  }
  await Promise.all(Array.from({length:4},load));
  if(task.paused){await cache.delete(syncing);return}
  if(failed.length){
    await report(done,failed[0].key.slice(root.length).split("?")[0]);
    throw failed[0].err;
  }
  // Keep the last offline copy intact until its replacement is complete.
  if((await status()).ready){
    await cache.put(completed,new Response(PACKAGE.version));
    await cache.delete(syncing);
    for(const name of versions)await caches.delete(name);
  }
}
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
function download(auto=false){
  if(!job){
    const task={paused:false,auto};
    job=task;
    task.promise=populate(task).finally(()=>{job=null});
  }
  return job.promise;
}
self.addEventListener("message",e=>{
  if(e.data==="activate"){e.waitUntil(self.skipWaiting());return}
  if(!e.ports[0]||!["status","download","sync","pause","remove","check","repair"].includes(e.data))return;
  e.waitUntil((async()=>{
    let error=false;
    try{
      // "repair" from the old UI could be sent automatically on reconnect.
      if(e.data==="download"&&!removing)await download();
      if(e.data==="sync"&&(await status()).canSync&&!removing)await download(true);
      if(e.data==="pause"&&job){
        job.paused=true;
        await job.promise;
      }
      if(e.data==="remove"&&!job&&!removing){
        removing=true;
        try{for(const name of await packages())await caches.delete(name)}
        finally{removing=false}
      }
    }catch{error=true}
    let info;
    try{info=await status()}catch{info={ready:false};error=true}
    e.ports[0].postMessage({...info,error});
    if(e.data!=="status"&&e.data!=="check"&&e.data!=="repair")await report(info.saved||0,"",true);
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
  if(!key){
    // A prior offline shell may refer to scripts retired by the current release.
    if(req.url.startsWith(root)&&/\.(?:m?js|json)\?v=[\w-]+$/.test(req.url))
      e.respondWith((async()=>{
        for(const name of (await packages()).reverse()){
          const hit=await caches.match(req.url,{cacheName:name});
          if(hit)return hit;
        }
        return fetch(req);
      })());
    return;
  }
  // The tiny live-version probe must never be answered by the offline fallback.
  if(key===page&&new URL(req.url).searchParams.has("__tuci_check"))return;
  e.respondWith((async()=>{
    if(key===page){
      // Do not pin online visitors to the last package they saved.
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),4500);
      let failure;
      try{
        const response=await fetch(req,{cache:"no-store",signal:controller.signal});
        if(response.ok&&response.status===200)return response;
        failure=response;
      }catch(err){failure=err}
      finally{clearTimeout(timer)}
      const names=(await packages()).reverse().filter(n=>n!==current);
      const good=await Promise.all(names.map(optedIn));
      const ordered=names.filter((_,i)=>good[i]);
      const info=await status();
      if(info.shellReady&&info.contentReady)ordered.unshift(current);
      for(const name of ordered){
        const copy=await caches.match(page,{cacheName:name});
        if(copy)return copy;
      }
      if(failure instanceof Response)return failure;
      throw failure;
    }
    // Old releases use versioned JS/CSS. Never substitute newer scripts
    // into a previous offline page. Prefer the network until fully saved.
    const target=isMedia(key)?key:req.url;
    let response=await caches.match(target,{cacheName:current}).catch(()=>null);
    if(!response){
      let failed;
      try{
        const live=await fetch(req);
        if(live.ok)return live;
        failed=live;
      }catch(err){failed=err}
      if(failed){
        for(const name of (await packages()).reverse()){
          if(name===current)continue;
          response=await caches.match(target,{cacheName:name});
          if(response)break;
        }
        if(!response){
          if(failed instanceof Response)return failed;
          throw failed;
        }
      }
    }
    const range=req.headers.get("Range");
    return range&&path.endsWith(".mp3")?audioRange(response,range):response;
  })());
});
