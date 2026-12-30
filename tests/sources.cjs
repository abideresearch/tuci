const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {createHash}=require("node:crypto");
const words=require("../words.js");
const {entries,lookup,docs,books,awl}=require("../sources.js");
assert.deepEqual(Object.keys(entries).sort(),words.map(w=>w.id).sort());
assert.equal(Object.keys(docs).length,8);
assert.equal(new Set(Object.values(docs).map(d=>d.sha256)).size,8);
for(const d of Object.values(docs)){
  assert.equal(new URL(d.url).hostname,"www.ets.org");
  assert.match(d.sha256,/^[a-f0-9]{64}$/);
  assert.equal(d.year,d.edition==="2026 版"?2025:2023);
}
for(const ref of [...Object.values(books),awl,...Object.values(docs)]){
  assert.equal(new URL(ref.url).protocol,"https:");
  assert.ok(ref.title && (ref.year===null||Number.isInteger(ref.year)));
}
const totals={S:0,A:0,B:0,C:0}, targets=[], positions=new Map();
let uses=0,current=0,omitted=0,listed=0;
for(const w of words){
  const s=lookup(w.id);
  assert.equal(s.sense,w.zh);
  assert.equal(s.level,s.targets?"S":s.count?"A":s.awl?"B":"C",w.id);
  totals[s.level]++;
  if(s.level==="C")assert.ok(books[s.reference] && s.why.length>10,w.id);
  if(s.awl){
    assert.ok(s.awl.head && s.awl.sublist>=1 && s.awl.sublist<=10 && s.awl.page>=1 && s.awl.page<=26);
    listed++;
  }
  uses+=s.count; current+=s.current;
  for(const r of s.records){
    const d=docs[r.doc];
    assert.ok(d && Number.isInteger(r.page) && r.page>0 && r.page<=d.pages && r.note && r.kind);
    assert.equal(r.count,Object.values(r.forms).reduce((a,b)=>a+b,0));
    if(r.excluded)omitted+=r.count;
    if(r.target){
      assert.ok(!r.excluded && r.count===1 && r.target.answerPage<=d.pages);
      targets.push([w.id,r.doc,r.page,r.target.module,r.target.question,r.target.answerPage]);
    }
    for(const [form,n] of Object.entries(r.forms)){
      assert.ok(form===w.id||form===w.id+"s",form);
      assert.ok(Number.isInteger(n)&&n>0);
      const key=[r.doc,r.page,form].join("/");
      positions.set(key,(positions.get(key)||0)+n);
    }
  }
}
assert.deepEqual(totals,{S:3,A:35,B:4,C:58});
assert.deepEqual([uses,current,omitted,listed],[151,86,24,11]);
assert.deepEqual(targets,[["mineral","t5",9,2,5,14],["trade","t1",4,1,10,12],["innovation","t1",10,2,16,13]]);
assert.equal(lookup("current").count,0);
assert.equal(lookup("host").count,0);
assert.equal(lookup("photosynthesis").current,0);
assert.equal(lookup("photosynthesis").hits[0].page,9);
assert.equal(lookup("erosion").awl.head,"erode");
assert.equal(lookup("mineral").hits[0].forms.minerals,1);
assert.equal(lookup("innovation").targets,1);
assert.ok(lookup("innovation").count>1);
assert.ok(lookup("innovation").awl);
console.log("Passed source coverage, document IDs, evidence levels, word forms, exclusions and counts.");

// Optional independent page check with private, locally extracted text. Never publish the PDFs.
if(process.argv[2]){
  const actual=new Map();
  for(const [id,doc] of Object.entries(docs)){
    const file=path.join(process.argv[2],id+".pdf");
    assert.equal(createHash("sha256").update(fs.readFileSync(file)).digest("hex"),doc.sha256,id);
    const pages=fs.readFileSync(file+".txt","utf8").normalize("NFKC").toLowerCase().split("\f");
    assert.equal(pages.length,doc.pages);
    for(const {id:w} of words){
      const forms=new Set([w,w+"s",w+"es",...w.endsWith("y")?[w.slice(0,-1)+"ies"]:[]]);
      for(const f of ({hypothesis:["hypotheses"],spectrum:["spectra"],nucleus:["nuclei"],plateau:["plateaux"],artifact:["artefact","artefacts"]}[w]||[]))forms.add(f);
      for(const form of forms){
        const re=new RegExp("\\b"+[...form].join("\\s*")+"\\b","g");
        pages.forEach((page,i)=>{
          const n=(page.match(re)||[]).length;
          if(n)actual.set([id,i+1,form].join("/"),n);
        });
      }
    }
    for(const [code,prefix,ending,p,keyPage] of [["t1","tr","ade",4,12],["t5","mine","rals",9,14]]){
      if(id!==code)continue;
      assert.match(pages[p-1],new RegExp("\\b"+prefix+"\\s*"+"_\\s*".repeat(ending.length)+"(?!_)"));
      assert.ok(pages[keyPage-1].split(/\s+/).includes(ending));
      actual.set([id,p,prefix+ending].join("/"),1);
    }
  }
  assert.deepEqual(actual,positions);
  console.log("Verified the eight PDF hashes and all 175 candidate occurrences by page, including two reconstructed blanks.");
}
