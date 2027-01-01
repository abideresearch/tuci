const assert=require("node:assert/strict"),fs=require("node:fs");
const Repo=require("../repository.js"),words=require("../words.js");
const Progress=global.Progress=require("../progress.js"),Journal=require("../journal.js");
(async()=>{
  const t=Date.now(),day=86400000;
  const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const p=Progress.create(words,store);p.complete(words[0].id);
  const app={Progress,words,positions:new Map(words.map((w,i)=>[w.id,i])),store,journal:Journal.create(store,()=>t),
    read:k=>JSON.parse(store.getItem("tuci.v1."+k))};
  for(const file of ["campus","output"])(await import("../core/"+file+".mjs")).mount(app);
  const o=app.output;
  assert.deepEqual(app.campus.map(x=>x[2].length),[7,7,4,4,4]);
  for(const [i,[,part,items]] of app.campus.entries()){
    const task=o.parse("#talk=set-"+(i+1));
    assert.equal(task.part,part);
    for(const [n,line] of items.entries()){
      assert.ok(part==="repeat"?typeof line==="string":line.length===4);
      for(const dir of ["audio/","audio/uk/"])assert.ok(fs.statSync(dir+"campus-"+(i+1)+"-"+(n+1)+".mp3").size>5000);
    }
    o.record(task,0,"again",false,true,t);
  }
  for(const w of words){
    assert.ok(w.lecture[0]&&w.discussion.sample&&w.definition&&!w.definition.toLowerCase().includes(w.id));
    for(const part of ["class","retell"]){
      const task={part,ids:[w.id]};
      assert.deepEqual(o.parse(o.encode(task)),task);
    }
  }
  for(const hash of ["#talk=class-0","#talk=retell-1-1","#talk=set-6","#talk=class-301","#talk=class-1-2-3-4","#talk=set-3?name=hidden"])assert.equal(o.parse(hash),undefined);
  const a={part:"class",ids:["glacier"]};
  o.record(a,0,"clear",false,false,t);
  assert.equal(o.recentCue("glacier",t+60000),true);
  assert.equal(o.recentCue("glacier",t+600001),false);
  assert.equal(o.stats().total,6);
  assert.equal(o.stats().clear,1);
  assert.deepEqual(o.queue(t+day-1).due,[]);
  assert.equal(o.get("glacier").due,t+day);
  o.record(a,0,"clear",false,true,t+360000);
  assert.deepEqual(o.queue(t+day).due,a.ids);
  o.record({...a,part:"retell"},0,"clear",false,true,t+day);
  assert.equal(o.get("glacier").due,t+day);
  assert.ok(o.record(a,0,"clear",true,false,t+day).review);
  assert.equal(o.get("glacier").due,t+2*day);
  let due=t+2*day;
  for(const gap of [3,7,14,30,30]){
    assert.ok(o.record(a,0,"clear",false,true,due).review);
    due+=gap*day;
    assert.equal(o.get("glacier").due,due);
  }
  o.record(a,0,"again",false,false,due);
  assert.equal(o.get("glacier").step,0);
  assert.ok(!data.has("tuci.v5.review"));
  const backup=Repo.encode(data),copy=Repo.decode(backup);
  assert.deepEqual(copy["tuci.v1.oral.glacier"],o.get("glacier"));
  assert.ok(!/transcript|blob:|audio\/|"question":|"reference":/.test(backup));
  assert.throws(()=>Repo.decode(backup.replace('"step":0','"step":100')));
  console.log("Passed five speaking sets, 52 clips, 600 private links, delayed oral review and backup isolation.");
})().catch(e=>{console.error(e);process.exitCode=1});
