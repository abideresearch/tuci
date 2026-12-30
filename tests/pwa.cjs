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
let disconnected=false,broken=false,requests=0;
const caches={
  keys:async()=>[...bins.keys()],delete:async k=>bins.delete(k),
  match:async(k,o)=>bins.get(o.cacheName)?.get(k)?.clone(),
  open:async k=>{
    bins.set(k,store);
    return {put:async(k,v)=>store.set(k,v),keys:async()=>[...store.keys()].map(url=>({url}))};
  }
};
const context=vm.createContext({
  btoa,crypto:require("node:crypto").webcrypto,
  self:{crypto:require("node:crypto").webcrypto,registration:{scope:root},clients:{claim:async()=>{},matchAll:async()=>[]},addEventListener:(k,f)=>listeners[k]=f},
  setTimeout:f=>f(),caches,Response,URL,importScripts:()=>vm.runInContext(expected,context),
  fetch:async (url,options)=>{
    requests++;
    if(disconnected)throw Error("offline");
    if(broken&&url.includes("index.html"))throw Error("interrupted");
    const data=fs.readFileSync(url.slice(root.length).split("?")[0]);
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
async function health(data){
  let ok;
  await wait("message",{data,ports:[{postMessage:m=>ok=m.ready}]});
  return ok;
}
(async()=>{
  disconnected=true;
  await assert.rejects(wait("install"),/offline/);
  assert.equal(bins.size,3);
  const previous=bins.get("tuci-offline:"+root+":old");
  const image="plates/pollination.webp";
  previous.set(root+image,new Response(fs.readFileSync(image)));
  previous.set(root+"audio/pollination-word.mp3",new Response("stale"));
  await assert.rejects(wait("install"),/offline/);
  assert.deepEqual([...store.keys()],[root+image]);
  disconnected=false;broken=true;
  await assert.rejects(wait("install"),/interrupted/);
  assert.ok(store.size>30);
  broken=false;requests=0;await wait("install");assert.equal(requests,1);await wait("activate");
  assert.equal(bins.size,2);assert.ok(bins.has("other-site"));
  disconnected=true;assert.ok(await health("check"));
  assert.equal(await (await request("?from=share")).text(),fs.readFileSync("index.html","utf8"));
  assert.equal(request("../unrelated"),undefined);
  assert.equal(request("unknown.js"),undefined);
  assert.ok((await request("plates/erosion.webp?v=6")).ok);
  const tracks=[...store.keys()].filter(k=>k.endsWith(".mp3"));
  assert.equal(tracks.length,600);
  for(const key of tracks){
    const file=key.slice(root.length),data=fs.readFileSync(file);
    for(const [range,slice] of [["bytes=0-1",data.subarray(0,2)],["bytes=7-",data.subarray(7)],["bytes=-32",data.subarray(-32)]]){
      const r=await request(file,range);assert.equal(r.status,206);
      assert.deepEqual(Buffer.from(await r.arrayBuffer()),slice);
    }
    assert.equal((await request(file,"bytes="+data.length+"-")).status,416);
  }
  store.delete(tracks[0]);assert.equal(await health("check"),false);
  assert.equal(await health("repair"),false);
  disconnected=false;assert.ok(await health("repair"));
  console.log("Passed 2000 passage gaps, standalone icons, offline startup, update isolation, repair and all MP3 byte ranges.");
})().catch(e=>{console.error(e);process.exitCode=1});
