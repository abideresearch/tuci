const assert=require("node:assert/strict"),Repo=require("../repository.js"),words=require("../words.js");
const Progress=global.Progress=require("../progress.js"),Journal=require("../journal.js");
(async()=>{
  const t=Date.now(),day=86400000,data=new Map();
  const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  Progress.create(words,store).setGoal(4);
  const app={Progress,words,positions:new Map(words.map((w,i)=>[w.id,i])),store,journal:Journal.create(store,()=>t),
    read:(k,v)=>JSON.parse(store.getItem("tuci.v1."+k))??v,save:(k,v)=>store.setItem("tuci.v1."+k,JSON.stringify(v))};
  for(const file of ["speaking","campus","expression","output"])(await import("../core/"+file+".mjs")).mount(app);
  const lab=app.speakingLab;
  assert.equal(Repo.hasHistory(data),false);
  const task={part:"class",ids:["evidence"]};
  const event={attemptId:"test-1",roundId:"round-1",responseMode:"self"};
  app.output.record(task,0,"again",true,false,t-8*day,event);
  assert.equal(app.journal.week().length,0);
  assert(Repo.hasHistory(data));
  const interview=new Map([...data].filter(([k])=>k.includes(".events.")));
  const k=[...interview.keys()].at(-1);
  interview.set(k,JSON.stringify([{...JSON.parse(interview.get(k))[0],id:"campus-3-1",part:"interview",set:3}]));
  assert(Repo.hasHistory(interview));
  lab.toggle("context");assert.deepEqual(lab.known(),["context"]);lab.toggle("context");assert.deepEqual(lab.known(),[]);
  lab.toggle("bias");app.save("studyTrack","exam");
  const first={attemptId:"a",roundId:"x",responseMode:"self",assistSource:"draft"};
  const o=app.output;
  o.record(task,0,"again",true,false,t,first);
  assert.equal(o.record(task,0,"clear",false,false,t+1,{...first,attemptId:"b"}),null);
  assert.equal(o.stats().clear,0);assert.equal(o.stats().total,1);
  const doc=Repo.decode(Repo.encode(data));lab.toggle("criterion");
  Repo.merge(store,doc);Repo.merge(store,doc);
  assert.deepEqual(lab.known(),["bias","criterion"]);
  assert.equal(o.stats().total,1);
  app.save("transfer.bias",{start:t-8*day,shown:t,assisted:true});
  Repo.merge(store,Repo.decode(JSON.stringify({format:"tuci-learning-1",course:"toefl-academic",records:{
    "tuci.v2.learning":{done:[],cycle:[],order:["bias"],history:{}},
    "tuci.v1.transfer.bias":{start:t-8*day,shown:t,end:t+5000,result:"clear",assisted:false,typed:true}
  }})));
  const mergedBias=app.read("transfer.bias",null);
  assert.deepEqual([mergedBias.typed,mergedBias.assisted,mergedBias.result],[true,true,"help"]);
  const signal=new Float32Array(16000*6);
  signal.fill(.2,16000,32000);signal.fill(-.25,56000,80000);
  assert.deepEqual(lab.rhythm(signal,16000),{wait:1,active:2.5,pauses:1,longest:1.5});
  const fluent=new Float32Array(16000*5);
  fluent.fill(.2,3200,76800);
  assert.deepEqual(lab.rhythm(fluent,16000),{wait:.2,active:4.6,pauses:0,longest:0});
  signal.fill(.18);assert.equal(lab.rhythm(signal,16000),null);
  signal.fill(0);assert.equal(lab.rhythm(signal,16000),null);
  console.log("Passed historical migration, reversible known words, merge, first answer lock and rhythm estimation.");
})().catch(e=>{console.error(e);process.exitCode=1});
