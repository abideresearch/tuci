const assert=require("node:assert/strict");
const deck=require("../words.js"),groups=require("../deck-index.js").create(deck);
const Progress=global.Progress=require("../progress.js"),quiz=require("../quiz.js");
const Journal=require("../journal.js"),Repo=require("../repository.js");
global.FSRS=require("../fsrs-6.0.1.js");
const Memory=require("../memory.js");
let time=1800000000000,writes=0;
const day=86400000,clock=()=>time,calendar=()=>new Date(time);
const values=new Map(),store={getItem:k=>values.get(k)??null,setItem:(k,v)=>{writes++;values.set(k,v)}};
const [a,b,c]=deck,x=deck[100];
function attempt(w,correct=true,hint=false){
  const q=quiz.question(w,3);
  q.hint=hint;quiz.submit(q,correct?q.answer:"wrong");
  return q;
}
(async()=>{
  await Memory.ready;
  for(let n=0;n<groups.themes.length;n++){
    const first=groups.groupAt(deck,n)[0];
    assert.equal(groups.convert(n,true),Math.floor(deck.indexOf(first)/10));
  }
  for(let n=0;n<30;n++)assert.ok(groups.groupAt(deck,groups.convert(n,false)).includes(deck[n*10]));
  assert.equal(groups.convert(29,false),80);
  assert.deepEqual(groups.groupAt(deck,82),deck.slice(-4));
  // Change deck size in both directions, with actual writes in the smaller edition.
  for(const size of [100,300,100,300]){
    const words=deck.slice(0,size),p=Progress.create(words,store,calendar),m=Memory.create(words,store,clock);
    if(size===100){p.complete(b.id);m.learn(b.id)}
    else if(!p.state.history[x.id]){
      assert.ok(!values.has("seeded"));
      values.set("seeded",true);
      p.complete(x.id);p.record(attempt(x,false));m.learn(x.id);
    }else{
      assert.ok(p.state.done.includes(x.id)&&p.state.cycle.includes(x.id));
      assert.ok(p.review().some(q=>q.word.id===x.id));
      assert.equal(m.get(x.id).learned,time);
    }
  }
  values.clear();
  const j=Journal.create(store,clock),m=Memory.create(deck,store,clock,()=>15,j.append);
  m.learn(a.id);const due=time+day;
  for(const t of [due-day+599999,due-day+600000,due-1]){
    time=t;m.record(attempt(a));assert.equal(m.get(a.id).due,due);assert.equal(m.get(a.id).card,null);
  }
  time=due;const early=attempt(a);m.record(early);
  assert.ok(!early.result.delayed&&early.result.eligibleForScheduling);
  m.learn(b.id);time+=day;
  const assisted=attempt(b,true,true);
  m.record(assisted);assert.ok(!assisted.result.eligibleForScheduling&&!assisted.result.eligibleForCorrection);
  assert.equal(m.get(b.id).card,null);assert.equal(m.get(b.id).due,time);
  m.learn(c.id);time+=day;
  const clean=attempt(c);m.record(clean);assert.ok(clean.result.delayed&&clean.result.independent);
  const p=Progress.create(deck,store,calendar);
  p.record(attempt(b,false));
  m.exposeMany([b.id],true);
  const peek=attempt(b);m.record(peek,"paper");p.record(peek);
  assert.ok(peek.result.answerExposed&&!peek.result.independent&&!peek.result.eligibleForCorrection);
  assert.equal(p.entries().length,1);assert.equal(m.get(b.id).card,null);
  time+=600000;
  const retry=attempt(b);m.record(retry);p.record(retry);
  assert.equal(p.entries().length,0);assert.ok(!retry.result.delayed);
  m.learn(x.id);time+=1;
  m.record(attempt(x,false));assert.equal(m.get(x.id).due,time+600000);
  writes=0;m.exposeMany(deck.map(w=>w.id),true);assert.equal(writes,1);
  const backup=Repo.encode(values),loaded=Repo.decode(backup);
  assert.throws(()=>Repo.decode(backup.replace("photosynthesis","<script>")));
  assert.throws(()=>Repo.decode('{"format":"tuci-learning-1","records":{"tuci.v2.learning":{}}}'));
  values.clear();Repo.merge(store,loaded);const count=j.week().length;
  assert.ok(count>0);Repo.merge(store,loaded);assert.equal(j.week().length,count);
  assert.equal(Memory.create(deck,store,clock).get(x.id).due,time+600000);
  console.log("Passed reversible deck changes, paper boundaries, first due date, peek and hint rules, batch exposure and backup round-trip.");
})().catch(err=>{console.error(err);process.exitCode=1});
