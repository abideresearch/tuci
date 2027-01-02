// Test-only dependency. Run with fake-indexeddb installed, see the checks workflow.
const assert=require("node:assert/strict");
const {indexedDB}=require("fake-indexeddb");
const Repo=require("../repository.js"),words=require("../words.js");
const Progress=global.Progress=require("../progress.js"),Journal=require("../journal.js");
const Memory=require("../memory.js"),quiz=require("../quiz.js");
const old=new Map(),storage={key:i=>[...old.keys()][i],get length(){return old.size},
  getItem:k=>old.get(k)??null,setItem:(k,v)=>old.set(k,v)};
function open(name="test.tuci",course){
  const store=Repo.create(indexedDB,storage,name,course);
  const p=Progress.create(words,store),j=Journal.create(store);
  const m=Memory.create(words,store,Date.now,()=>15,j.append);
  const run=fn=>store.run(fn,()=>{p.restore();j.refresh();m.restore()});
  function answer(w){
    const q=quiz.question(w,1);quiz.submit(q,"wrong");
    m.record(q);p.record(q);p.complete(w.id);
    const key="tuci.v1.item."+w.id+".1";
    store.setItem(key,String(1+Number(store.getItem(key))));
  }
  return {store,p,m,j,run,answer};
}
(async()=>{
  const [a,b,c]=words,x=words[100];
  Progress.create(words,storage).complete(x.id);
  const cueSource=open("oral-cue-only");
  await cueSource.store.open();await cueSource.run(()=>{
    cueSource.store.setItem("tuci.v1.transfer.glacier",JSON.stringify({start:Date.now()-605000000}));
    cueSource.m.expose("glacier");
  });
  cueSource.store.close();
  const cueRestored=open("oral-cue-only");
  await cueRestored.store.open();await cueRestored.run(()=>{
    assert.equal(cueRestored.m.get("glacier"),undefined);
    assert.ok(cueRestored.m.lastSeen("glacier")>Date.now()-600000);
    assert.ok(!Repo.encode(cueRestored.store.snapshot()).includes("tuci.local."));
  });
  cueRestored.store.close();
  const empty=open("zero-errors");
  await empty.store.open();await empty.run(()=>empty.p.complete(a.id));empty.store.close();
  const resumed=open("zero-errors");
  await resumed.store.open();await resumed.run(()=>Repo.decode(Repo.encode(resumed.store.snapshot())));
  resumed.store.close();
  const first=open(),second=open();
  await Promise.all([first.store.open(),second.store.open()]);
  await Promise.all([first.run(()=>first.answer(a)),second.run(()=>second.answer(b))]);
  // A stale older client overwrites all its localStorage keys.
  old.clear();Progress.create(words.slice(0,100),storage).complete(c.id);
  await assert.rejects(second.run(()=>{second.answer(c);throw Error("abort inject")}),/abort inject/);
  await Promise.all(Array.from({length:68},(_,i)=>{
    const tab=i%2?first:second;
    return tab.run(()=>tab.answer(a));
  }));
  const final=open();await final.store.open();
  await final.run(()=>{
    assert.deepEqual(new Set(final.p.state.done),new Set([a.id,b.id,x.id]));
    assert.equal(final.p.state.history[a.id][0].count,69);
    assert.equal(final.p.state.history[b.id][0].count,1);
    assert.equal(final.j.week().length,70);
    assert.ok(final.m.get(a.id)&&final.m.get(b.id)&&!final.m.get(c.id));
    assert.equal(final.store.getItem("tuci.v1.item."+a.id+".1"),"69");
    assert.equal(final.store.getItem("tuci.v1.item."+c.id+".1"),null);
    Repo.decode(Repo.encode(final.store.snapshot()));
  });
  await second.run(()=>second.answer(c));
  await first.run(()=>assert.equal(first.j.week().length,71));
  const request=req=>new Promise((resolve,reject)=>{
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  const name="upgrade.tuci",init=indexedDB.open(name,1);
  init.onupgradeneeded=()=>init.result.createObjectStore("rows",{keyPath:"key"});
  const oldDb=await request(init),seed=oldDb.transaction("rows","readwrite");
  const previous=first.store.snapshot();
  for(const [key,value] of previous)seed.objectStore("rows").put({key,value});
  seed.objectStore("rows").put({key:"@revision",value:99});
  await new Promise(resolve=>{seed.oncomplete=resolve});oldDb.close();
  const upgraded=open(name);await upgraded.store.open();
  await upgraded.run(()=>assert.equal(upgraded.j.week().length,71));
  const inspect=await request(indexedDB.open(name,2));
  const rows=async table=>new Map((await request(inspect.transaction(table).objectStore(table).getAll())).map(r=>[r.key,r.value]));
  const before=await rows("units");
  assert.ok(before.has("tuci.v5.review/"+b.id)&&before.has("tuci.v2.learning/"+a.id));
  assert.equal([...before.keys()].filter(k=>k.includes(".events.")&&k.includes("/")).length,71);
  await upgraded.run(()=>upgraded.answer(a));
  const after=await rows("units");
  assert.equal(after.get("tuci.v5.review/"+b.id),before.get("tuci.v5.review/"+b.id));
  assert.equal((await rows("rows")).get("tuci.v5.review"),previous.get("tuci.v5.review"));
  assert.equal([...after.keys()].filter(k=>k.includes(".events.")&&k.includes("/")&&!before.has(k)).length,1);
  inspect.close();upgraded.store.close();
  for(const course of ["primary","secondary","ielts","scripture"]){
    const other=open(name,course);await other.store.open();
    await other.run(()=>{assert.equal(other.j.week().length,0);assert.equal(other.p.state.done.length,0);other.answer(a)});
    const backup=Repo.encode(other.store.snapshot(),course);
    Repo.decode(backup,course);assert.throws(()=>Repo.decode(backup),/format/);
    assert.throws(()=>Repo.decode(Repo.encode(previous),course),/format/);
    other.store.close();
  }
  const again=open(name);await again.store.open();
  await again.run(()=>assert.equal(again.j.week().length,72));again.store.close();
  const oral=open("speech-attempts");await oral.store.open();
  const attempt={attemptId:"test-1",type:"voice",part:"daily",engine:"tinyasr",id:a.id,time:Date.now()};
  await oral.run(()=>{oral.p.complete(a.id);oral.j.append(attempt)});
  const unrated=Repo.decode(Repo.encode(oral.store.snapshot()));
  await oral.run(()=>assert.ok(oral.j.assess(attempt,"again")));
  await oral.run(()=>assert.ok(oral.j.assess(attempt,"clear")));
  await oral.run(()=>Repo.merge(oral.store,unrated));
  oral.store.close();
  const saved=open("speech-attempts");await saved.store.open();
  await saved.run(()=>{
    const rows=saved.j.week().filter(e=>e.attemptId==="test-1");
    assert.equal(rows.length,1);assert.equal(rows[0].selfAssessment,"clear");
    assert.equal(saved.j.voice(a.id),1);
  });
  saved.store.close();
  for(const tab of [first,second,final])tab.store.close();
  console.log("Passed one-time migration, parallel tab writes, journal rollover, isolated rollback and retry.");
})().catch(e=>{console.error(e);process.exitCode=1});
