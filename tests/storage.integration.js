// Test-only dependency. Run with fake-indexeddb installed, see the checks workflow.
const assert=require("node:assert/strict");
const {indexedDB}=require("fake-indexeddb");
const Repo=require("../repository.js"),words=require("../words.js");
const Progress=global.Progress=require("../progress.js"),Journal=require("../journal.js");
const Memory=require("../memory.js"),quiz=require("../quiz.js");
const old=new Map(),storage={key:i=>[...old.keys()][i],get length(){return old.size},
  getItem:k=>old.get(k)??null,setItem:(k,v)=>old.set(k,v)};
function open(){
  const store=Repo.create(indexedDB,storage,"test.tuci");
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
  for(const tab of [first,second,final])tab.store.close();
  console.log("Passed one-time migration, parallel tab writes, journal rollover, isolated rollback and retry.");
})().catch(e=>{console.error(e);process.exitCode=1});
