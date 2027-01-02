const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=require("../words.js"),Voice=require("../voice.js"),packer=require("../scripts/pack.cjs");
const words=packer.attach(source);
const byId=id=>words.find(w=>w.id===id);
const check=(id,text)=>Voice.evaluate(id,"",text,byId(id).family);
(async()=>{
  const pilotApp={};
  (await import("../core/speaking.mjs")).mount(pilotApp);
  const banned={bias:/election|poll|party/,consequence:/tree|temperature/,context:/bank|sentence/,inference:/umbrella|rain/,
    approach:/angle|tackling/,alternative:/cycling|driving/,evidence:/footprint|snow|paw/,assumption:/granted|starting conditions/,
    criterion:/scholarship|application/,perspective:/historian|child/,debate:/opposing teams|proposal/,conclusion:/all the results|final judgment/};
  assert.equal(Object.keys(pilotApp.speakingLab.pilots).length,12);
  for(const p of Object.values(pilotApp.speakingLab.pilots)){
    const w=byId(p.id);
    const visible=[p.prompt,p.start,p.idea,p.chunks].join(" ");
    assert.equal(packer.leak(w,visible),null,p.id);
    assert.doesNotMatch((visible+" "+p.model).toLowerCase(),banned[p.id]);
    assert.ok(w.transfer[0]!==p.prompt&&p.model.toLowerCase().includes(p.id));
    assert.ok(p.chunks.split(" · ").length>=2);
  }
  for(const [id,text] of [
    ["evaporation","Water evaporates quickly."],["adaptation","Animals adapt to heat."],
    ["measurement","We measured the distance."],["analysis","They analysed the results."],
    ["observation","She observed the tide."],["erosion","Rain erodes bare soil."],
    ["variation","The sizes varied."],["choice","He chose a course."],["equipment","We equipped the lab."],
    ["welfare","The children's well-being matters."],["transmission","It transmits a signal."],
    ["inference","We inferred a pattern."],["communication","She is communicating her ideas."]]){
    const r=check(id,text);
    assert.ok(r.related&&!r.variant&&!r.detected,id+" "+text);
  }
  for(const [id,text] of [["adaptation","This adapter works."],["cell","I sell books."],["iceberg","We have rice."],
    ["variation","There is a variety."],["measurement","a treasure"],["erosion","corrosion"],["research","researches"]]){
    assert.ok(!check(id,text).related,text);
  }
  assert.equal(check("erosion","Water erodes rock through erosion.").related,null);
  assert.equal(check("analysis","The analyses were clear.").variant,true);
  const catalog=vm.runInNewContext(fs.readFileSync("catalog.js","utf8")+"collection");
  for(const id of Voice.irregularTerms)assert.ok(byId(id),'Unused dictionary rule: '+id);
  let n=0,prefix=0;
  for(const w of words){
    const row=catalog.catalog.find(r=>r.id===w.id);
    for(const [f] of w.family){
      const r=check(w.id,f);
      assert.ok(r.detected||r.variant||r.related,w.id+" / "+f);
      const early=Voice.evaluate(w.id,"",f,row.familyTerms);
      assert.deepEqual(early,r,"Cold link "+w.id+" / "+f);
      n++;
    }
    const [q,a,h]=w.transfer;
    if(a.toLowerCase().startsWith(h.toLowerCase()+" "))prefix++;
    assert.equal(packer.leak(w,q),null,w.id+" prompt");
    assert.equal(packer.leak(w,h),null,w.id+" hint");
    assert.ok(h.includes("…")&&h.split("…").every(s=>s.trim()),w.id);
  }
  assert.equal(prefix,0);
  for(const [id,s] of [["magnetism","a magnet"],["publication","making it public"],["difference","different trains"],
    ["measurement","I measured it"],["deforestation","near the forests"],["welfare","well being"],["iceberg","a sheet of ice"],
    ["adaptation","animals adapted"],["evaporation","Drops evaporate"],["criterion","these criteria"]]){
    assert.ok(packer.leak(byId(id),s),id);
  }
  assert.equal(packer.leak(byId("iceberg"),"Cooked rice"),null);
  const app={Voice,words:catalog.catalog,positions:new Map(words.map((w,i)=>[w.id,i]))};
  (await import("../core/expression.mjs")).mount(app);
  for(const [n,txt] of [[19,"We need to check if the sample is large enough."],[27,"I was wondering if this assignment is due."]]){
    const f=app.expression.frames[n-1];
    assert.match(app.expression.feedback(f.word,f,txt,"draft"),/找到了练习句型/);
  }
  assert.match(app.expression.feedback("adaptation",null,"Animals adapt to heat.","draft"),/同词族/);
  assert.match(app.expression.feedback("evaporation",null,"Water evaporates quickly."),/同词族/);
  assert.doesNotMatch(app.expression.feedback("welfare",null,"Well-being matters."),/同词族/);
  const jpeg=fs.readFileSync("glacier-og.jpg");
  assert.equal(jpeg.readUInt16BE(0),0xffd8);
  assert.equal(jpeg.readUInt16BE(jpeg.length-2),0xffd9);
  for(const file of ["index.html","portal/template.html","portal/index.html"]){
    assert.ok(fs.readFileSync(file,"utf8").includes('property="og:image" content="https://tucicards.pages.dev/glacier-og.jpg"'));
  }
  console.log("Passed "+n+" family entries, cold links, alternate starters, "+words.length+" two-part cues and social metadata.");
})().catch(e=>{console.error(e);process.exitCode=1});
