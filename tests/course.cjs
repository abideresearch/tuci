const {pack}=require("../scripts/pack.cjs"),vm=require("node:vm"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto"),quiz=require("../quiz.js");
const base=require("../course.json");
const read=files=>JSON.parse(JSON.stringify(vm.runInNewContext(files.get("catalog.js")+"collection")));
(async()=>{
  const {createCatalog}=await import("../core/catalog.mjs");
  const {roundSkills,defaultGoal,defaultAccent,previousOrigin,...defaults}=base;
  for(const profile of ["primary","secondary","ielts","scripture"]){
    const course={...defaults,id:"sample-"+profile,profile,evidence:"none"};
    const words=["light","earth","water"].map(id=>({id,prefix:"",pair:["glow"],definition:profile+" sense",roots:{answer:"sample"}}));
    const groups=[{title:"a",ids:words.map(w=>w.id)}];
    const files=pack(course,words,{},groups);
    const data=read(files),c=data.course;
    assert.equal(c.recognition,["ielts","scripture"].includes(profile));
    assert.equal(c.defaultAccent,profile==="ielts"?"uk":"us");
    assert.equal(data.catalog[0].definition,profile+" sense");
    const kinds=quiz.create(words,words[0],0,quiz.cycle([],c.roundSkills)).map(q=>q.kind);
    assert.equal(new Set(kinds).size,3);
    assert.throws(()=>pack({...course,evidence:"toefl"},words,{},groups),/Evidence/);
  }
  const words=Array.from({length:10000},(_,i)=>{
    const id="w"+[676,26,1].map(k=>String.fromCharCode(97+Math.floor(i/k)%26)).join("");
    return {id,roots:{answer:id}};
  });
  const files=pack(base,words,{},Array.from({length:2500},(_,i)=>({title:"set",ids:words.slice(i*4,i*4+4).map(w=>w.id)})));
  const data=read(files);
  assert.equal(data.pages.length,417);
  let calls=0,fail=true;
  const c=createCatalog(data,"qa",async (url,opts)=>{
    calls++;
    const text=files.get(url.split("?")[0]);
    assert.equal(opts.integrity,"sha256-"+createHash("sha256").update(text).digest("base64"));
    return new Response(fail?JSON.stringify({course:"wrong",rows:[]}):text);
  });
  const ids=words.map(w=>w.id),first=c.words[0];
  await assert.rejects(c.need([ids[0]]),/Incompatible/);
  assert.equal(first.roots,undefined);fail=false;
  await Promise.all([c.need(ids.slice(0,4)),c.need([ids[0],ids[23]])]);
  assert.equal(calls,2);assert.equal(first,c.words[0]);assert.equal(first.roots.answer,ids[0]);
  assert.equal(c.need([ids[2]]),null);
  await c.need([ids[24],ids[9999]]);
  assert.equal(calls,4);assert.equal(c.words.filter(w=>w.roots).length,64);
  console.log("Passed four profile fixtures and synthetic 10,000-entry pack boundaries, integrity, retry and deduplication.");
})().catch(e=>{console.error(e);process.exitCode=1});
