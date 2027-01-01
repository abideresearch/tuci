const assert=require("node:assert/strict"),fs=require("node:fs");
const Voice=require("../voice.js"),pack=require("../speech-pack.js");
const v=Voice.evaluate;
assert.equal(v("prey","prey","pray").ambiguous,true);
assert.equal(v("cell","cell","cellular").detected,false);
assert.equal(v("site","site","sites").variant,true);
assert.equal(v("cell","cell","...").empty,true);
assert.equal(v("color","It's a color.","It's a colour").exact,true);
assert.equal(v("labor","I can't find labor.","I cannot find labour").exact,true);
assert.ok(v("pollination","Pollination is common.","Bees aid pollination.").detected);
assert.equal(v("sun","Sun.","Sunday").detected,false);
for(const [written,spoken] of [["windowsill","window sill"],["by-product","byproduct"],["under water","underwater"],["sea water","seawater"]]){
  assert.ok(v("plant","A plant on the "+written,"A plant on the "+spoken).exact);
}
assert.ok(!v("plant","A plant on the windowsill","A plant on the window").exact);
const manifest=require("./offline-list.cjs");
for(const item of pack.items){
  assert.equal(manifest.includes(item.name),false);
  assert.ok(item.name.startsWith("speech/"+pack.version+"/"));
  assert.ok(item.bytes>0&&item.bytes<=8*1024*1024);
  assert.match(item.sha256,/^[a-f0-9]{64}$/);
}
assert.ok(manifest.includes("speech-worker.js?v="));
assert.doesNotMatch(fs.readFileSync("speech-worker.js","utf8"),/fetch\(|XMLHttpRequest|WebSocket/);
(async()=>{
  const {mount}=await import("../core/speech.mjs");
  const a={course:{recognition:false},SpeechPack:pack};
  mount(a);assert.equal(a.speech,null);
  global.window={isSecureContext:false};
  a.course.recognition=true;mount(a);assert.equal(a.speech,null);
  console.log("Passed speech boundaries, spelling variants, homophones, course opt-out and pack isolation.");
})().catch(e=>{console.error(e);process.exitCode=1});
