"use strict";
importScripts("./offline-list.js");
const root=self.registration.scope;
const prefix="tuci-offline:"+root+":";
const current=prefix+PACKAGE.version;
const files=new Map(Object.entries(PACKAGE.files).map(([f,integrity])=>[new URL(f,root).href,integrity]));
const page=new URL("index.html",root).href;
const byPath=new Map([...files.keys()].map(key=>[key.split("?")[0],key]));
// Only an explicit download message may populate a package. Registration, a
// check, restoring connectivity and activation never start media downloads.
const isMedia=key=>/\.(webp|mp3)$/.test(key);
const packages=async()=>(await caches.keys()).filter(k=>k.startsWith(prefix));
let job=null,removing=false;
async function status(){
  const names=await packages();
  const keys=names.includes(current)?await (await caches.open(current)).keys():[];
  const have=new Set(keys.map(r=>r.url));
  const saved=[...files.keys()].filter(k=>have.has(k)).length;
  return {ready:saved===files.size,saved,total:files.size,previous:names.some(n=>n!==current),downloading:!!job};
}
async function report(done,problem="",finished=false){
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  for(const client of windows)if(client.url.startsWith(root)){
    client.postMessage({type:"tuci:download",done,total:files.size,problem,finished});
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
async function populate(task){
  const cache=await caches.open(current);
  // Only complete, integrity-checked responses enter this version's cache.
  const versions=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==current).reverse();
  const known=new Set((await cache.keys()).map(r=>r.url));
  const pending=[...files.keys()].filter(key=>!known.has(key));
  let done=files.size-pending.length;
  const failed=[];
  await report(done);
  async function load(){
    while(pending.length&&!task.paused&&failed.length<4){
      const key=pending.shift();
      for(let n=0;n<3&&!task.paused;n++){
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
          if(task.paused)return;
          if(n===2)failed.push({key,err});
          else await new Promise(resolve=>setTimeout(resolve,300*(n+1)));
        }
      }
    }
  }
  await Promise.all(Array.from({length:4},load));
  if(task.paused)return;
  if(failed.length){
    await report(done,failed[0].key.slice(root.length).split("?")[0]);
    throw failed[0].err;
  }
  // Keep the last offline copy intact until its replacement is complete.
  if((await status()).ready)for(const name of versions)await caches.delete(name);
}
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
function download(){
  if(!job){
    const task={paused:false};
    job=task;
    task.promise=populate(task).finally(()=>{job=null});
  }
  return job.promise;
}
self.addEventListener("message",e=>{
  if(e.data==="activate"){e.waitUntil(self.skipWaiting());return}
  if(!e.ports[0]||!["status","download","pause","remove","check","repair"].includes(e.data))return;
  e.waitUntil((async()=>{
    let error=false;
    try{
      // "repair" from the old UI could be sent automatically on reconnect.
      if(e.data==="download"&&!removing)await download();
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
  if(!key)return;
  e.respondWith((async()=>{
    // Old releases use versioned JS/CSS. Never substitute newer scripts
    // into a previous offline page. Prefer the network until fully saved.
    const target=isMedia(key)||key===page?key:req.url;
    let response=await caches.match(target,{cacheName:current}).catch(()=>null);
    if(key===page&&response&&!(await status()).ready)response=null;
    if(!response){
      try{return await fetch(req,key===page?{cache:"no-cache"}:undefined)}
      catch(err){
        for(const name of (await packages()).reverse()){
          if(name===current)continue;
          response=await caches.match(target,{cacheName:name});
          if(response)break;
        }
        if(!response)throw err;
      }
    }
    const range=req.headers.get("Range");
    return range&&path.endsWith(".mp3")?audioRange(response,range):response;
  })());
});
