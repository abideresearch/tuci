const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const words = require("../words.js");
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
  for (const file of [w.image,...["word","daily","lecture"].map(t=>"audio/"+w.id+"-"+t+".mp3")]) {
    assert.ok(fs.statSync(file).size > 4000,file);
  }
  for(let n=0;n<60;n++) {
    const quiz=engine.create(words,w);
    assert.equal(quiz.length,5);
    assert.equal(new Set(quiz.map(q=>q.word)).size,3);
    assert.equal(new Set(quiz.slice(0,3).map(q=>q.options.indexOf(q.answer))).size,3);
    assert.equal(quiz[4].word,w);
    for(const q of quiz) {
      if(q.kind<3) {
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
const last = engine.create(words,words[0])[4];
assert.equal(last.answer,"synthesis");
assert.equal(engine.submit(last,"thesis"),true);
assert.equal(last.result.message,"是 synthesis（完整词 photosynthesis）");
assert.equal(last.result.correct,false);
const [retry]=engine.retry([last]);
assert.equal(retry.result,null);
assert.ok(engine.submit(retry,"synthesis") && retry.result.correct);
console.log("Passed: 12 media assets, 180 rounds, first attempts, listening gate, retry and suffix checks.");
