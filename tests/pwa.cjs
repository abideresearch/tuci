const assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const hash=require("node:crypto").createHash;
const words=require("../words.js"), Reading=require("../reading.js");
const expected=require("./offline-list.cjs");
process.chdir(require("node:path").resolve(__dirname,".."));
assert.equal(expected,fs.readFileSync("offline-list.js","utf8"));
assert.deepEqual(Reading.ids,words.map(w=>w.id));
for(const id of Reading.ids){
  const p=Reading.make(id),answers=p.gaps.map(g=>g.answer);
  const alt=Reading.make(id,1);
  assert.equal(p.gaps.length,10);
  assert.equal(alt.gaps.length,10);
  assert.equal(new Set([...p.gaps,...alt.gaps].map(g=>g.start)).size,20);
  assert.ok([...p.gaps,...alt.gaps].every(g=>g.prefix&&g.answer),id);
  assert.ok(Reading.grade(alt,alt.gaps.map(g=>g.answer)).every(r=>r.correct));
  alt.gaps.forEach(g=>assert.equal(alt.text.slice(g.start,g.start+g.word.length),g.prefix+g.answer));
  assert.ok(p.gaps.some(g=>g.word===id),id);
  assert.ok(p.text.split(" ").length>=70&&p.text.split(" ").length<=100);
  p.gaps.forEach(g=>assert.equal(p.text.slice(g.start,g.start+g.word.length),g.prefix+g.answer));
  assert.ok(Reading.grade(p,answers.map(s=>s.toUpperCase())).every(r=>r.correct));
  answers[0]="!";assert.equal(Reading.grade(p,answers).filter(r=>r.correct).length,9);
}
assert.ok(new Set(Reading.ids.map(id=>Reading.make(id).gaps.findIndex(g=>g.word===id))).size>=5);
const manifest=JSON.parse(fs.readFileSync("manifest.webmanifest"));
assert.equal(manifest.display,"standalone");
assert.equal(manifest.start_url,"./");assert.equal(manifest.scope,"./");
for(const n of [180,192,512]){
  const png=fs.readFileSync("leaf-"+n+".png");
  assert.equal(png.readUInt32BE(16),n);assert.equal(png.readUInt32BE(20),n);
}
const root="https://example.org/tuci/";
const listeners={},store=new Map(),bins=new Map([["other-site",new Map()],["tuci-offline:"+root+":old",new Map()]]);
let disconnected=false,broken=false,requests=0,activated=0,unavailable=false;
const caches={
  keys:async()=>[...bins.keys()],delete:async k=>bins.delete(k),
  match:async(k,o)=>bins.get(o.cacheName)?.get(k)?.clone(),
  open:async k=>{
    if(!bins.has(k))bins.set(k,store);const bin=bins.get(k);
    return {delete:async key=>bin.delete(key),put:async(k,v)=>bin.set(k,v),keys:async()=>[...bin.keys()].map(url=>({url}))};
  }
};
const context=vm.createContext({
  btoa,crypto:require("node:crypto").webcrypto,
  self:{skipWaiting:async()=>{activated++},crypto:require("node:crypto").webcrypto,registration:{scope:root},clients:{claim:async()=>{},matchAll:async()=>[]},addEventListener:(k,f)=>listeners[k]=f},
  AbortController,clearTimeout,setTimeout:f=>f(),caches,Response,URL,importScripts:()=>vm.runInContext(expected,context),
  fetch:async (url,options)=>{
    requests++;
    if(typeof url!=="string")url=url.url;
    if(disconnected)throw Error("offline");
    if(unavailable)return new Response("temporarily unavailable",{status:503});
    if(options?.cache==="no-store"){
      assert.ok(!options.integrity);
      return new Response("latest site");
    }
    if(url.includes("index.html"))throw Error("canonical redirect rejected");
    if(broken&&url.split("?")[0]===root)throw Error("interrupted");
    const data=fs.readFileSync(url.slice(root.length).split("?")[0]||"index.html");
    assert.equal("sha256-"+hash("sha256").update(data).digest("base64"),options.integrity);
    return new Response(data);
  }
});
vm.runInContext(fs.readFileSync("sw.js","utf8"),context);
const wait=(name,ev={})=>new Promise((resolve,reject)=>listeners[name]({...ev,waitUntil:p=>p.then(resolve,reject)}));
function request(path,range){
  let result;
  listeners.fetch({request:new Request(root+path,{headers:range?{Range:range}:{}}),respondWith:p=>result=p});
  return result;
}
async function command(data){
  let info;
  await wait("message",{data,ports:[{postMessage:m=>info=m}]});
  return info;
}
async function health(data){return (await command(data)).ready}
(async()=>{
  const old="tuci-offline:"+root+":old";
  const previous=bins.get(old);
  // Check legacy opt-in detection without downloading a package.
  const legacyKey="tuci-offline:"+root+":hRPnKEULaDdn06iTuM";
  bins.set(legacyKey,new Map(Array.from({length:2121},(_,i)=>[root+i,null])));
  assert.equal((await command("status")).canSync,true);
  bins.get(legacyKey).delete(root+1);
  assert.equal((await command("status")).canSync,false);
  bins.delete(legacyKey);
  const image="plates/photosynthesis.webp";
  previous.set(root+image,new Response(fs.readFileSync(image)));
  previous.set(root+"audio/pollination-word.mp3",new Response("stale"));
  previous.set(root+"index.html",new Response("previous offline page"));
  previous.set(root+"install.js?v=11-1",new Response("previous offline client"));
  disconnected=true;
  await wait("install");assert.equal(activated,1);
  await wait("activate");
  for(const op of ["status","check","repair"])assert.equal(await health(op),false);
  assert.equal((await command("sync")).canSync,false);
  assert.equal(requests,0);
  assert.equal(request("index.html?__tuci_check=123"),undefined);
  assert.equal(request("?__tuci_check=123"),undefined);
  assert.equal(bins.size,2);
  await assert.rejects(request(""),/offline/);
  previous.set(root+".tuci-complete",new Response("prior"));
  assert.equal(await (await request("")).text(),"previous offline page");
  assert.equal(await (await request("install.js?v=11-1")).text(),"previous offline client");
  assert.equal(await health("download"),false);
  assert.ok(requests<50); // bound retries after connectivity loss
  assert.equal(await (await request(image)).text(),fs.readFileSync(image,"utf8"));
  assert.ok(bins.has(old));
  disconnected=false;broken=true;requests=0;
  const pause=command("download");
  await command("pause");
  await pause;
  assert.ok(requests<10);
  requests=0;
  const [first,second]=await Promise.all([command("download"),command("download")]);
  assert.ok(first.error&&second.error);
  assert.ok(store.size>30);
  assert.deepEqual(Buffer.from(await (await request(image)).arrayBuffer()),fs.readFileSync(image));
  assert.equal(requests,first.total+1); // one image reused, one request retried twice
  assert.ok(bins.has(old));
  broken=false;requests=0;
  assert.ok(await health("download"));assert.equal(requests,1);
  assert.equal(bins.size,2);assert.ok(bins.has("other-site"));
  assert.equal(await (await request("")).text(),"latest site");
  unavailable=true;
  assert.equal(await (await request("index.html")).text(),fs.readFileSync("index.html","utf8"));
  unavailable=false;
  disconnected=true;assert.ok(await health("check"));
  assert.equal(await (await request("?from=share")).text(),fs.readFileSync("index.html","utf8"));
  assert.equal(request("../unrelated"),undefined);
  assert.equal(request("unknown.js"),undefined);
  assert.ok((await request("plates/erosion.webp?v=6")).ok);
  const tracks=[...store.keys()].filter(k=>k.endsWith(".mp3"));
  assert.equal(tracks.length,6*words.length+52);
  assert.equal(tracks.filter(k=>k.includes("/campus-")).length,52);
  for(const key of tracks){
    const file=key.slice(root.length),data=fs.readFileSync(file);
    for(const [range,slice] of [["bytes=0-1",data.subarray(0,2)],["bytes=7-",data.subarray(7)],["bytes=-32",data.subarray(-32)]]){
      const r=await request(file,range);assert.equal(r.status,206);
      assert.deepEqual(Buffer.from(await r.arrayBuffer()),slice);
    }
    assert.equal((await request(file,"bytes="+data.length+"-")).status,416);
  }
  // Simulate a new app version after a completed download. Only the shell
  // changes. A network failure must retain the last working offline site.
  const previousRelease="tuci-offline:"+root+":prior";
  const currentRelease=vm.runInContext("current",context);
  bins.set(previousRelease,new Map(store));bins.delete(currentRelease);store.clear();
  assert.equal((await command("status")).canSync,true);
  disconnected=false;broken=true;requests=0;
  const interrupted=await command("sync");
  assert.ok(interrupted.error&&interrupted.canSync&&bins.has(previousRelease));
  assert.ok(requests<30);
  disconnected=true;
  assert.equal(await (await request("")).text(),fs.readFileSync("index.html","utf8"));
  disconnected=false;broken=false;requests=0;
  assert.ok(await health("sync"));assert.equal(requests,1);
  assert.ok(!bins.has(previousRelease));
  disconnected=true;
  store.delete(tracks[0]);assert.equal(await health("check"),false);
  const partial=await command("status");
  assert.ok(partial.shellReady&&partial.contentReady&&!partial.mediaComplete&&partial.missingMedia===1);
  assert.equal(await (await request("")).text(),fs.readFileSync("index.html","utf8"));
  const script=[...store.keys()].find(k=>k.includes("/catalog.js?")),copy=store.get(script);
  store.delete(script);
  assert.equal((await command("status")).contentReady,false);
  await assert.rejects(request(""),/offline/);
  store.set(script,copy);
  assert.equal(await health("repair"),false);
  disconnected=false;requests=0;
  assert.equal(await health("repair"),false);assert.equal(requests,0);
  assert.ok(await health("download"));assert.equal(requests,1);
  assert.equal((await command("remove")).saved,0);
  assert.equal((await command("sync")).canSync,false);
  assert.equal(requests,1);
  assert.deepEqual([...bins.keys()],["other-site"]);
  assert.equal(await health("status"),false);
  console.log("Passed opt-in only, reconnect, pause, deduplication, partial resume, old package fallback and scoped removal.");
  console.log("Passed 6000 passage gaps, standalone icons, offline startup, update isolation, repair and all MP3 byte ranges.");
})().catch(e=>{console.error(e);process.exitCode=1});
