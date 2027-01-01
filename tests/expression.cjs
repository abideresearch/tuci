const assert=require("node:assert/strict");
const words=require("../scripts/pack.cjs").attach(require("../words.js"));
const Repo=require("../repository.js"),Voice=require("../voice.js");
const Progress=global.Progress=require("../progress.js"),Journal=require("../journal.js");
(async()=>{
  let now=Date.now(),day=86400000;
  const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  Progress.create(words,store);
  const app={words,Voice,Progress,positions:new Map(words.map((w,i)=>[w.id,i])),
    read:k=>JSON.parse(store.getItem("tuci.v1."+k)),save:(k,v)=>store.setItem("tuci.v1."+k,JSON.stringify(v)),
    store,journal:Journal.create(store,()=>now)};
  for(const file of ["expression","output"])(await import("../core/"+file+".mjs")).mount(app);
  const x=app.expression,o=app.output;
  assert.equal(new Set(x.frames.map(f=>f.stem)).size,30);
  assert.equal(x.minuteLine,words.find(w=>w.id==="glacier").daily[0]);
  for(const f of x.frames){
    assert.ok(f.example.startsWith(f.stem)&&f.example!==f.model);
    assert.equal(o.parse(o.encode({part:"frame",frame:f.n})).ids[0],f.word);
    assert.ok(f.model.startsWith(f.stem)&&f.model.toLowerCase().includes(f.word),f.stem);
    assert.match(x.feedback(f.word,f,f.model),/找到了练习句型/);
  }
  assert.match(x.feedback("glacier",null,"a cold day"),/没找到/);
  for(const h of ["#frame=31","#frame=01","#talk=week-1","#frame=2&name=x"])assert.equal(o.parse(h),undefined);
  for(const w of words){
    assert.ok(x.framesFor(w).length>=2);
    assert.ok(w.contexts[0].includes("___")&&!w.contexts[0].toLowerCase().includes(w.id));
    assert.ok(![...w.contexts,...w.passages,w.definition].includes(w.transfer[0]));
    assert.equal(x.get(w.id),null);
    o.schedule(w.id,"tried",false,now);
    o.schedule(w.id,"clear",true,now+day);
  }
  const start=now;
  now+=7*day-1;
  assert.equal(x.summary(now).due.length,0);
  assert.equal(x.open("erosion",now),null);
  now++;
  assert.equal(x.summary(now).due.length,300);
  const task={part:"week",ids:["glacier","erosion","data"]};
  assert.equal(x.open("glacier",now).seen,false);
  assert.equal(x.open("glacier",now).seen,true);
  assert.equal(x.get("glacier").start,start);
  assert.ok(o.record(task,0,"clear",true,false,now));
  assert.equal(o.record(task,0,"clear",false,true,now),null);
  assert.equal(x.open("glacier",now),null);
  for(const i of [1,2]){
    x.open(task.ids[i],now);
    o.record(task,i,i===1?"clear":"again",false,false,now);
  }
  const s=x.summary(now);
  assert.deepEqual([s.clear,s.done,s.helped,s.again,s.due.length],[1,3,1,1,297]);
  assert.equal(o.stats().total,3);
  const backup=Repo.encode(data),restored=Repo.decode(backup);
  assert.deepEqual(restored["tuci.v1.transfer.erosion"],x.get("erosion"));
  const pending={start:x.get("erosion").start};
  app.save("transfer.erosion",pending);
  Repo.merge(store,restored);
  assert.deepEqual(x.get("erosion"),restored["tuci.v1.transfer.erosion"]);
  Repo.merge(store,{...restored,"tuci.v1.transfer.erosion":pending});
  assert.ok(x.get("erosion").end);
  assert.ok(!/transcript|draft|blob:|audio\/|a cold day/.test(backup));
  assert.throws(()=>Repo.decode(backup.replace('"result":"help"','"result":"bogus"')));
  console.log("Passed 30 expressions and 300 held-out tasks, day-seven boundaries, retries, duplicate submission and backup.");
})().catch(e=>{console.error(e);process.exitCode=1});
