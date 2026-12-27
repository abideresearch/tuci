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
  for (const text of [w.cloze,w.complete]) {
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
    const quiz=engine.create(words,w);
    assert.equal(quiz.length,6);
    assert.equal(new Set(quiz.map(q=>q.word)).size,3);
    assert.equal(new Set(quiz.slice(0,3).map(q=>q.options.indexOf(q.answer))).size,3);
    assert.equal(quiz[5].word,w);
    assert.deepEqual(quiz.map(q=>q.kind),[0,1,2,3,5,4]);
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
const last = engine.create(words,words[0])[5];
assert.equal(last.answer,"synthesis");
assert.equal(engine.submit(last,"thesis"),true);
assert.equal(last.result.message,"是 synthesis（完整词 photosynthesis）");
assert.equal(last.result.correct,false);
const [retry]=engine.retry([last]);
assert.equal(retry.result,null);
assert.ok(engine.submit(retry,"synthesis") && retry.result.correct);
console.log("Passed: 21 media assets, 180 rounds, first attempts, listening gate, retry and suffix checks.");
