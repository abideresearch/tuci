const assert=require("node:assert/strict");
const Progress=require("../progress.js");
const words=require("../words.js").slice(0,3);
const quiz=require("../quiz.js");
const store=new Map();
const storage={getItem:key=>store.get(key),setItem:(key,v)=>store.set(key,v)};
let date=new Date(2026,11,26,23,59);
const open=()=>Progress.create(words,storage,()=>date);
let p=open();
const [a,b,c]=words.map(w=>w.id);
assert.equal(p.state.goal,3);
assert.equal(p.setGoal(4),false);
assert.equal(p.setGoal(0),false);
assert.ok(p.setGoal(2));
assert.equal(p.complete(a).next,b);
assert.equal(p.complete(a).added,false);
assert.deepEqual(p.state.done,[a]);
assert.equal(p.complete(c).reached,true);
assert.equal(p.complete(b).next,undefined);
p=open();
assert.equal(p.state.done.length,3);
assert.equal(p.state.goal,2);
for(let i=0;i<150;i++){
  const before=p.state.current;
  p.mode(true);
  assert.notEqual(p.state.current,before);
  assert.equal(new Set(p.state.order).size,3);
  assert.deepEqual(open().state.order,p.state.order);
  assert.equal(open().state.current,p.state.current);
}
p.mode(false);
assert.deepEqual(p.state.order,[a,b,c]);
function answer(kind,value,word=words[0]){
  const q=quiz.retry([{word,kind}])[0];
  if(kind===2) q.heard=true;
  assert.equal(quiz.submit(q,value),true);
  p.record(q);
}
answer(4,"thesis");answer(4,"theSis");answer(3,"ps");
answer(3,"xyz",words[1]);
assert.equal(open().entries().length,2);
assert.equal(open().review().length,3);
assert.equal(open().review(true,a).length,2);
assert.equal(p.entries().find(e=>e.word.id===a).count,3);
answer(0,"光合作用");
assert.equal(p.review(true,a).length,2);
answer(4," synthesis ");
assert.equal(p.review(true,a).length,1);
assert.equal(p.entries(false).length,0);
answer(3,a);
assert.equal(p.entries(false).length,1);
assert.equal(p.review(false,a).length,2);
answer(4,"thesis");
assert.equal(p.entries(false).length,0);
assert.equal(p.review(true,a).length,1);
date=new Date(2026,11,27,0,1);
assert.ok(p.rollover());
assert.equal(p.rollover(),false);
p=open();
assert.equal(p.state.done.length,0);
assert.equal(p.state.goal,2);
assert.equal(p.entries().length,2);
answer(5,"热");
p=open();
assert.deepEqual(p.review(true,a).map(q=>q.kind),[4,5]);
answer(5,"光");
assert.deepEqual(open().review(true,a).map(q=>q.kind),[4]);
answer(4,"synthesis");
assert.equal(open().review(true,a).length,0);
assert.ok(open().review(false,a).some(q=>q.kind===5));
const blocked=Progress.create(words,{getItem(){throw Error()},setItem(){throw Error()}});
assert.equal(blocked.persistent,false);
assert.ok(blocked.complete(b).added);
assert.equal(blocked.state.done.length,1);
store.set(p.key,'{"history":{"photosynthesis":[{"kind":99}]},"order":["fake","fake"],"goal":-1}');
assert.deepEqual(open().entries(),[]);
assert.deepEqual(open().state.order,[a,b,c]);
for(const deck of [words.slice(0,1),words.slice(0,2),words]) {
  assert.equal(quiz.create(deck,deck[0]).length,deck.length);
}
console.log("Passed daily goals, repeat visits, midnight reset, 150 shuffles, saved order, error groups, partial corrections, retries, recurrence, private storage fallback.");

const full=require("../words.js");
p.mode(true);
const old=JSON.parse(JSON.stringify(p.state));
const migrated=Progress.create(full,storage,()=>date);
assert.deepEqual(migrated.state.order.slice(0,3),old.order);
assert.equal(new Set(migrated.state.order).size,300);
for(const key of ["current","done","history","goal","random"])assert.deepEqual(migrated.state[key],old[key]);
for(const random of [false,true]){
  store.clear();
  const deck=Progress.create(full,storage,()=>date);
  deck.mode(random);
  assert.ok(deck.setGoal(30));assert.ok(!deck.setGoal(301));deck.setGoal(3);
  const seen=new Set();
  for(let day=0;day<33;day++){
    for(let i=0;i<3;i++){
      seen.add(deck.state.current);
      const {next,reached}=deck.complete(deck.state.current);
      assert.equal(reached,i===2);
      if(!reached)deck.choose(next);
    }
    date=new Date(+date+86400000);
    deck.rollover();
  }
  assert.equal(seen.size,99);
  seen.add(deck.state.current);
  assert.equal(seen.size,100);
}
console.log("Passed expansion from three words, retained history, and 33 distinct study days.");
for(const random of [true,false]){
  store.clear();
  for(const size of [30,100]){
  store.clear();
  const prior=Progress.create(full.slice(0,size),storage,()=>date);
  prior.mode(random);prior.setGoal(8);
  const w=full[size-1];
  prior.choose(w.id);prior.complete(w.id);
  const wrong=quiz.question(w,3);quiz.submit(wrong,"miss");prior.record(wrong);
  const after=Progress.create(full,storage,()=>date);
  for(const key of ["current","done","history","goal","random","cycle"])
    assert.deepEqual(after.state[key],prior.state[key]);
  assert.deepEqual(after.state.order.slice(0,size),prior.state.order);
  assert.equal(new Set(after.state.order).size,300);
  assert.equal(after.review().length,1);
}
}
console.log("Passed upgrade from 30 and 100 to 300 with order, history, daily goal and pending mistake intact.");
