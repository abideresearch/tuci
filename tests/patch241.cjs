const assert=require("node:assert/strict");
const Repo=require("../repository.js"),Voice=require("../voice.js"),Memory=require("../memory.js");
const words=require("../scripts/pack.cjs").attach(require("../words.js"));
const Progress=global.Progress=require("../progress.js"),Journal=require("../journal.js");
(async()=>{
  const rows=new Map(),store={getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v)};
  Progress.create(words,store);
  const app={Voice,words,store,positions:new Map(words.map((w,i)=>[w.id,i])),
    read:k=>JSON.parse(store.getItem("tuci.v1."+k)),save:(k,v)=>store.setItem("tuci.v1."+k,JSON.stringify(v)),
    journal:Journal.create(store)};
  for(const module of ["expression","output"])(await import("../core/"+module+".mjs")).mount(app);
  const x=app.expression,start=Date.now()-604820000,due=start+604800000;
  x.start("glacier",start);
  assert.equal(x.open("glacier",due-1),null);
  assert.ok(x.open("glacier",due+1500));
  assert.ok(x.finish("glacier","clear",false,due+500));
  const key="tuci.v1.transfer.glacier";
  const valid=Repo.decode(Repo.encode(rows));
  assert.equal(valid[key].end,valid[key].shown);
  const past=x.summary(due-2000);
  assert.deepEqual([past.done,past.mature,past.clear,past.due.length,past.next],[1,1,1,0,undefined]);
  const legacy=JSON.parse(Repo.encode(rows));
  legacy.records[key].end-=1000;
  assert.deepEqual(Repo.decode(JSON.stringify(legacy))[key],valid[key]);
  legacy.records[key].end=start;
  assert.throws(()=>Repo.decode(JSON.stringify(legacy)));
  x.start("theory",start);x.open("theory",due);
  assert.ok(x.finish("theory","clear",false,due-1000));
  assert.equal(x.get("theory").end,due);
  app.memory=Memory.create(words,store,()=>due);
  x.start("erosion",start);
  app.memory.expose("erosion");
  app.memory=Memory.create(words,store,()=>due+5000);
  assert.equal(app.memory.get("erosion"),undefined);
  assert.ok(app.output.recentCue("erosion",due+599999));
  assert.ok(!app.output.recentCue("erosion",due+600000));
  assert.ok(!Repo.encode(rows).includes("tuci.local."));
  for(const [id,form] of Object.entries({analysis:"analyses",hypothesis:"hypotheses",thesis:"theses",criterion:"criteria",
    phenomenon:"phenomena",nucleus:"nuclei",spectrum:"spectra",index:"indices",research:"researched",crisis:"crises",symbiosis:"symbioses"})){
    const r=Voice.evaluate(id,id,form);
    assert.ok(r.variant&&!r.exact&&!r.detected,form);
  }
  assert.ok(!Voice.evaluate("analysis","","analysises").variant);
  assert.ok(!Voice.evaluate("erosion","","erodes").variant);
  assert.match(x.feedback("erosion",null,"Rain erodes the soil."),/同词族/);
  assert.match(x.feedback("erosion",null,"中文","draft"),/输入/);
  assert.match(x.feedback("erosion",null,""),/听清/);
  for(const [n,phrase] of [[22,"I'd prefer a lecture on ice."],[25,"I’d suggest a new strategy."],
    [16,"The data suggests a trend."],[1,"One reason is erosion removes soil."],
    [28,"Do you mean the project is due today?"],[20,"The professor explained that friction slows the sled."]]){
    const f=x.frames[n-1];
    assert.match(x.feedback(f.word,f,phrase),/找到了练习句型/,phrase);
  }
  assert.doesNotMatch(x.feedback("lecture",x.frames[21],"I'd attended a lecture before."),/找到了练习句型/);
  assert.doesNotMatch(x.feedback("trend",x.frames[15],"The data has a trend."),/找到了练习句型/);
  const stems=new Set();
  for(const w of words){
    const [question,answer,stem]=w.transfer;
    assert.ok(stem&&stem!=="I think"&&!stem.toLowerCase().includes(w.id),w.id);
    stems.add(stem);
    assert.equal(new Set(x.framesFor(w)).size,3);
    assert.ok(answer.toLowerCase().includes(w.id));
    if(w.id==="magnetism")assert.doesNotMatch(question+" "+stem,/magnet/i);
    if(w.id==="deforestation")assert.doesNotMatch(question+" "+stem,/forest/i);
    if(w.id==="welfare")assert.doesNotMatch(question+" "+stem,/well.being/i);
  }
  assert.ok(stems.size>150);
  console.log("Passed clock rollback, legacy recovery, recent cues, academic forms, pattern variants and "+stems.size+" distinct first hints.");
})().catch(e=>{console.error(e);process.exitCode=1});
