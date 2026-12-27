const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const words = require("../words.js");
const language = require("../language.js");
const engine = require("../quiz.js");
process.chdir(path.join(__dirname,".."));
assert.equal(words.length,3);
assert.equal(new Set(words.map(w=>w.id)).size,words.length);
for (const w of words) {
  assert.ok(w.id.startsWith(w.prefix) && w.id.length > w.prefix.length);
  for (const en of [w.daily[0],w.lecture[0]]) assert.ok(en.includes(w.id));
  for (const text of [w.cloze,w.complete,...w.contexts,...w.passages]) {
    assert.equal(text.split("___").length,2);
    assert.ok(!text.includes(w.id));
  }
  assert.equal(w.roots.parts.map(part=>part[0].replace(/-/g,"")).join(""),w.id);
  assert.ok(w.ipa.uk && w.ipa.us && w.ipa.uk!==w.ipa.us);
  const tracks=["word","daily","lecture"].flatMap(t=>["us","uk"].map(a=>{
    const clip=language.track(w,t,a);
    assert.equal(clip.src,(a==="uk"?"audio/uk/":"audio/")+w.id+"-"+t+".mp3");
    assert.equal(clip.ipa,w.ipa[a]);
    return clip.src;
  }));
  assert.equal(new Set(tracks).size,6);
  assert.equal(language.track(w,"word","bad").key,"us");
  for (const file of [w.image,...tracks]) {
    assert.ok(fs.statSync(file).size > 4000,file);
  }
  for(let n=0;n<60;n++) {
    const quiz=engine.create(words,w,n);
    assert.equal(quiz.length,3);
    assert.equal(new Set(quiz.map(q=>q.word)).size,3);
    assert.deepEqual(quiz.map(q=>q.kind).sort(),n%2?[0,4,5]:[1,2,3]);
    for(const q of quiz) {
      if(q.kind<3||q.kind===5) {
        assert.equal(new Set(q.options).size,4);
        assert.ok(q.options.includes(q.answer));
      }
      if(q.kind===2) {
        assert.equal(engine.submit(q,q.answer),false);
        q.heard=true;
      }
      assert.equal(engine.submit(q,"  "),false);
      assert.equal(engine.submit(q," "+q.answer.toUpperCase()+" "),true);
      assert.ok(q.result.correct);
      assert.equal(engine.submit(q,"wrong"),false);
      assert.ok(q.result.correct);
    }
  }
}
const last = engine.question(words[0],4);
assert.equal(last.answer,"synthesis");
assert.equal(engine.submit(last,"thesis"),true);
assert.equal(last.result.message,"是 synthesis（完整词 photosynthesis）");
assert.equal(last.result.correct,false);
const [retry]=engine.retry([last]);
assert.equal(retry.result,null);
assert.ok(engine.submit(retry,"synthesis") && retry.result.correct);
console.log("Passed: 21 media assets, 180 rounds, first attempts, listening gate, retry and suffix checks.");
// Compare at the letter level, retaining casing and adjacent transpositions.
for(const [typed,target,expected] of [
  ["erasion","erosion",["wrong:a:o"]],
  ["polination","pollination",["missing::l"]],
  ["erossion","erosion",["extra:s:"]],
  ["erosoin","erosion",["swap:oi:io"]],
  ["thesis","synthesis",["missing::syn"]],
  ["PHOTOSYNTHESIS","photosynthesis",[]],
  ["EroSiOnn","erosion",["extra:n:"]],
  ["erosio","erosion",["missing::n"]],
  ["rosion","erosion",["missing::e"]],
  ["eroso","erosion",["missing::i","missing::n"]]
]){
  const parts=engine.align(typed,target);
  assert.equal(parts.map(p=>p.typed).join(""),typed);
  assert.equal(parts.map(p=>p.correct).join(""),target);
  assert.deepEqual(parts.filter(p=>p.kind!=="same").map(p=>[p.kind,p.typed,p.correct].join(":")),expected);
}
console.log("Passed letter alignment for substitutions, omissions, extra letters, swaps, mixed case and suffixes.");
