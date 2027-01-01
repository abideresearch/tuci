const fs=require("fs"),vm=require("vm"),assert=require('node:assert/strict');
const modules=['repository.js','deck-index.js','words.js','language.js','quiz.js','progress.js','memory.js','journal.js','voice.js','speech-pack.js','reading-engine.js','reading.js','sources.js'];
const map=new Map();
const window={localStorage:{getItem:key=>map.get(key),setItem:(k,v)=>map.set(k,v)},scrollTo(){},addEventListener(){}};
function element(){return {classList:{toggle(){},add(){},remove(){}},style:{setProperty(){}},dataset:{},focus(){},scrollIntoView(){},pause(){},append(){},setAttribute(){},removeAttribute(){},querySelectorAll(){return []},close(){this.open=false},showModal(){this.open=true}}}
function mount(home=false){
 const els=new Map(), events={};
 const document={querySelector:k=>{if(!els.has(k))els.set(k,element());return els.get(k)},querySelectorAll:()=>[],body:element(),createElement:element,addEventListener(n,h){events[n]=h}};
 const page=vm.createContext({document,window,localStorage:window.localStorage,setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){}});
 const run=src=>vm.runInContext(src,page);
 for(const src of modules)run(fs.readFileSync(require('node:path').join(__dirname,'..',src),'utf8'));
 const source=f=>fs.readFileSync(require("node:path").join(__dirname,"..",f),"utf8");
 run(source("study.js").split("boot().catch")[0]);
 const unitNames=run("components.slice(1)").filter(x=>x!=="ui/install");
 page.parts=unitNames.map(name=>run("({mount: "+source(name+".mjs").replace("export ","")+"})"));
 page.courseData=JSON.parse(source("course.json"));
 run(`compose(app,{course:courseData,words:words.map(w=>Object.assign(w,{title:Reading.title(w.id)})),groups:DeckIndex.groups,library:Reading.library,
    positions:new Map(words.map((w,i)=>[w.id,i])),need:()=>null},parts);
    for(const k of Object.keys(app))if(!(k in globalThis))
      Object.defineProperty(globalThis,k,{get:()=>app[k],set:v=>app[k]=v});`);
 const click=(act,data={})=>events.click({target:{closest:()=>({dataset:{act,...data}})}});
 const html=()=>document.querySelector('#main').innerHTML;
 const dialog=()=>document.querySelector('#modal').innerHTML;
 const goal=n=>events.submit({target:{id:"goalForm",elements:{daily:{value:n}}},preventDefault(){}});
 if(!home&&run("mode")==="home")click("learn");
 return {run,click,html,dialog,goal};
}
let ui=mount();
assert.match(ui.html(),/photosynthesis.webp/);
ui.click('goal');assert.match(ui.dialog(),/每日目标/);ui.goal('2');
ui.click('save');ui.click('favorites');assert.match(ui.dialog(),/photosynthesis/);ui.click('close');
ui.click('complete');ui.click('complete');assert.match(ui.dialog(),/目标已达成/);
ui.click('resume');ui.click('shuffle');assert.match(ui.html(),/乱序中/);
ui=mount();assert.match(ui.html(),/乱序中/);assert.equal(ui.run('learning.state.done.length'),2);
ui.run("learning.choose(trio(0)[0].id);index=currentIndex()");ui.click('quiz');ui.click('all');
for(let i=0;i<18;i++){
 if(i&&i%3===0)ui.click("again");
 ui.run('questions[step].heard=true;answer(questions[step].answer)');ui.click('advance')
}
ui.run('begin(trio().map((w,i)=>quizEngine.question(w,[4,1,3][i])),"normal")');
for(let i=0;i<3;i++){ui.run('answer(questions[step].kind===4?"bad":questions[step].answer)');ui.click('advance')}
assert.match(ui.html(),/2 \/ 3/);
ui=mount(); ui.click('mistakes');assert.match(ui.dialog(),/补全单词/);
ui.click('review',{pending:"true"});ui.run('answer(questions[step].answer)');ui.click('advance');assert.match(ui.html(),/1 \/ 1/);
ui.click('again');ui.click('corrected');assert.match(ui.dialog(),/累计错 1 次/);
ui.click('close');ui.click('learn');ui.click('about'); assert.doesNotMatch(ui.dialog(),/Grok|OpenAI|GitHub/);
console.log('Passed UI smoke test: setup, bookmarks, progress, shuffle, two reloads, incorrect suffix, saved retry, resolved history.');
map.clear();ui=mount();
ui.click('recall');assert.doesNotMatch(ui.html(),/photosynthesis|光合作用|\.webp/);
assert.equal(ui.run("mode"),"learn");
ui.click("clue");ui.run('submitInline(inPlace.answer)');
assert.equal(ui.run("inPlace.result.assisted"),true);
ui.click("uncover");assert.match(ui.html(),/photosynthesis.webp/);
ui.click("complete");ui.click("quiz");assert.match(ui.dialog(),/最近学过的 1 个词/);
ui.click("recent");assert.equal(ui.run("questions.length"),1);
assert.equal(ui.run("questions[0].word.id"),"photosynthesis");
ui.click("paper");
ui.run('questions.forEach((q,i)=>$("#line"+i).value=i?q.answer:"");checkPaper()');
assert.match(ui.html(),/2 \/ 3/);
ui.click('again');ui.click('direction',{kind:'6'});
ui.run('questions.forEach((q,i)=>$("#line"+i).value=i?q.answer:"近义表达");checkPaper()');
assert.match(ui.html(),/核对词义/);
ui.run('$("#same0").checked=true;finishSheet()');
assert.match(ui.html(),/自行核对 1/);
ui.click("records");assert.match(ui.html(),/隔天独立答对 0 次/);
const review=JSON.parse(map.get("tuci.v5.review"));
for(const r of Object.values(review)){r.due=r.last=r.seen=Date.now()-90000000;}
map.set("tuci.v5.review",JSON.stringify(review));
ui=mount(true);
assert.match(ui.html(),/先复习到期词/);
assert.doesNotMatch(ui.html(),/photosynthesis|pollination|erosion/);
ui.click("due");
for(let i=0;i<3;i++){ui.run('questions[step].heard=true;answer(questions[step].answer)');ui.click('advance')}
assert.match(ui.html(),/3 个词隔天独立答对/);
console.log("Passed blind recall, paper translations, self-assessment and return visit.");
map.clear();ui=mount();
assert.ok(ui.run('words.every(w=>w.form.answer===quizEngine.question(w,7).answer&&w.form.prompt.includes("___")&&w.form.why&&w.discussion.ask&&w.discussion.sample&&w.contexts.length>=2&&w.passages.length>=2&&new Set([...w.contexts,...w.passages]).size===w.contexts.length+w.passages.length)'));
ui.click("shareSet");assert.match(ui.dialog(),/tuci\/#try=1-2-3"/);
ui.click("close");
for(const hash of ["#try=0-1-2","#try=1-1-2","#try=1-2-301","#try=1-2-3&data=bad"]){
 window.location={hash};assert.equal(ui.run("sharedStart()"),false);
}
for(let n=0;n<83;n++){
 window.location={hash:"#try="+[1,2,3].map(i=>(n<32?3*n:96+(n-32)*4)+i).join("-")};
 ui=mount();assert.match(ui.html(),/三词挑战/);
 assert.ok(ui.run('questions.length===3&&questions.every(q=>q.kind===1&&groupIndex(words.indexOf(q.word))==='+n+')'));
}
window.location={hash:"#try=98-99-100"};
ui=mount();assert.equal(ui.run("questions.map(q=>q.word.id).sort().join()"),"measurement,sample,variable");
delete window.location;
map.clear();ui=mount();
ui.click("setLanguage",{key:"challenge"});ui=mount();
ui.click("mini",{type:"forms"});assert.match(ui.html(),/词形运用/);assert.doesNotMatch(ui.html(),/给点提示/);
ui.run('answer("wrong")');assert.match(ui.run("weeklyReport()"),/建议先练「词形」/);
ui.click("weak");assert.equal(ui.run("questions[0].kind"),7);
ui.run("answer(questions[0].answer)");assert.match(ui.run("weeklyReport()"),/词形<\/span><strong>1 \/ 1/);
ui.click("listSheet");assert.equal(ui.dialog().split('class="quickRow"').length,11);
ui.click("mask");assert.match(ui.dialog(),/改遮中文/);
ui.click("listNext");assert.match(ui.dialog(),/2 \/ 30/);
ui.click("onlyErrors");assert.match(ui.dialog(),/当前没有待订正/);
ui.run('journal.set(3)');assert.equal(ui.run('journal.plan(20,5,0).fresh'),1);
ui.run('journal.append({type:"describe",id:words[0].id,time:Date.now()-8*86400000})');
assert.match(ui.run("weeklyReport()"),/看图口述 0 次/);
console.log("Passed 83 shared decks, invalid links, language settings, word formation retries, weekly stats and lists.");
{
  map.clear();
  let a=mount();
  a.click('paper');a.click('size',{count:'10'});
  const pages=new Set();
  for(let i=0;i<30;i++){
    assert.equal(a.run("questions.length"),10);
    for(const id of a.run("questions.map(q=>q.word.id)"))pages.add(id);
    a.click("turnSheet",{step:"1"});
  }
  assert.equal(pages.size,300);
  a.run('questions.forEach((q,i)=>$("#line"+i).value=q.answer);checkPaper()');
  assert.match(a.html(),/10 \/ 10/);
  a.click('again');assert.equal(a.run('questions.length'),10);
  a.click('size',{count:'3'});assert.equal(a.run('questions.length'),3);
  map.clear();a=mount();
  a.click('mini',{type:'contrast'});
  const failed=a.run("questions[0].word.id"),last=a.run("promptFor(questions[0])");
  a.run('answer(questions[0].options.find(o=>o!==questions[0].answer),"choice")');
  a=mount();a.click("mini",{type:"light"});
  assert.equal(a.run("questions.length"),1);
  assert.equal(a.run("questions[0].word.id"),failed);
  assert.equal(a.run("questions[0].kind"),8);
  assert.notEqual(a.run("promptFor(questions[0])"),last);
  a.run('answer(questions[0].answer,"choice")');
  assert.equal(a.run("learning.entries().length"),0);
  assert.match(a.run("weeklyReport()"),/辨析<\/span><strong>1 \/ 1/);
  assert.equal(a.run("questions[0].result.independent"),false);
  for(const k of [1,4,7]){
    const prompts=new Set();
    const n=a.run('words[0].'+(k===1?'contexts.length':k===4?'passages.length':'alternate?2:1'));
    for(let i=0;i<n;i++){
      a=mount();a.run('begin([quizEngine.question(words[0],'+k+')],"review")');
      prompts.add(a.run('promptFor(questions[0])'));
      a.run('answer(questions[0].answer)');
    }
    assert.equal(prompts.size,n);
  }
  a.click('readText',{topic:'erosion'});
  a.run('passage.gaps.forEach((g,i)=>$("#gap"+i).value=g.answer);checkReading()');
  a=mount();a.click('readText',{topic:'erosion'});
  assert.equal(a.run('passage.variant'),1);
  assert.match(a.run("weeklyReport()"),/短文 1 篇次/);
  a.click('swapPass');assert.equal(a.run('passage.variant'),0);
  a.click('learn');a.click('describe');assert.match(a.dialog(),/需要一点线索/);
  assert.match(a.dialog(),/回听后自己核对/);
  a.click('close');a.click('speak');a.click('voiceMode',{part:'repeat'});
  assert.match(a.dialog(),/先听完整示范/);assert.equal(a.run('!!speaking.heard'),false);
  a.click('close');
  console.log("Passed ten-word pages, persistent rotation, lightweight error repair, reading alternation and speaking prompts.");
}

(async()=>{
  const fakeButton=(part,key)=>({dataset:{play:part,accent:key},querySelector:()=>({}),classList:{add(){},remove(){}},setAttribute(){}});
  map.clear();ui=mount();ui.run('player.play=async()=>{}');
  for(const {id} of require('../words.js')){
    for(const a of ['uk','us','uk']){
      for(const part of ['word','daily','lecture']){
        await ui.run('play(('+fakeButton+')("'+part+'",'+(part==='word'?'"'+a+'"':'undefined')+'))');
        assert.equal(ui.run('player.src'), 'audio/'+(a==='uk'?'uk/':'')+id+'-'+part+'.mp3');
      }
    }
    ui.click('roots'); assert.match(ui.dialog(),/练一练词根|练一练词义/);
    ui.click('rootPractice'); assert.match(ui.dialog(),/词根辨义|整词辨义/);
    ui.run('rootAnswer(rootQuiz.options.findIndex(x=>x!==rootQuiz.answer))');ui.click("close");ui.click("next");
  }
  ui=mount();assert.equal(ui.run('accent'),'uk');
  assert.match(ui.html(),/播放日常例句（英音）/);
  ui.click('mistakes');assert.match(ui.dialog(),/词根辨义/);
  ui.click('review',{pending:"true"});assert.equal(ui.run('questions.length'),300);
  for(let i=0;i<300;i++){ui.run('answer(questions[step].answer)');ui.click('advance')}
  ui=mount(); assert.equal(ui.run('learning.entries(false).length'),300);
  ui.click('quiz');assert.match(ui.dialog(),/综合练习/);ui.click('mini',{type:"listening"});ui.run('step=questions.findIndex(q=>q.kind===2);render("quiz");player.play=async()=>{}');
  await ui.run('play(('+fakeButton+')("word","uk"))');
  assert.equal(ui.run('player.src'), 'audio/uk/'+ui.run('questions[step].word.id')+'-word.mp3');
  assert.ok(ui.run("questions[step].heard"));
  console.log('Passed US/UK tracks, accent after reload, quiz listening, all 300 word origins, retry and corrected history.');
})().catch(e=>{console.error(e);process.exitCode=1})
{
  const app=mount();
  const show=(kind,input,method='typed')=>app.run(`(()=>{
    const q=quizEngine.question(words[0],${kind});q.heard=true;
    quizEngine.submit(q,${JSON.stringify(input)},${JSON.stringify(method)});
    return spellingFeedback(q);
  })()`);
  for(const k of [1,2,3]){
    const html=show(k,"Photosynthecis");
    assert.match(html,/Photosynthe<mark class="err-wrong">c<\/mark>is/);
    assert.match(html,/photosynthe<em>s<\/em>is/);
    assert.ok(html.indexOf("你的拼写")<html.indexOf("正确拼写"));
    assert.equal(show(k,"photosynthesis"),"");
    assert.equal(show(k,"","skip"),"");
    assert.equal(show(k,"distractor","choice"),"");
  }
  assert.match(show(4,"thesis"),/漏写 syn.*完整词 photosynthesis/);
  assert.doesNotMatch(show(3,"<img src=x onerror=alert(1)>"),/<img/);
  assert.equal(show(6,"语义不同"),"");
  app.click("paper");
  app.run('questions.forEach((q,i)=>$("#line"+i).value=q.answer+"x");checkPaper()');
  assert.equal(app.html().match(/err-extra/g).length,3);
  console.log("Passed spelling feedback for written quizzes, dictation, paper, missing suffixes and safe rendering.");
}
{
  const app=mount();
  app.click("quiz");assert.match(app.dialog(),/短文补全/);
  app.click("readList");assert.match(app.dialog(),/A Leaf in the Dark/);
  for(const id of ["photosynthesis","pollination","erosion"]){
    app.click("readText",{topic:id});
    assert.equal((app.html().match(/<input /g)||[]).length,10);
    assert.ok(!app.html().includes(id));
    const due=app.run("memory.next()");
    app.run('passage.gaps.forEach((g,i)=>$("#gap"+i).value=i?g.answer:"<bad>");checkReading()');
    assert.match(app.html(),/答对 9 \/ 10/);assert.doesNotMatch(app.html(),/<bad>/);
    assert.equal(app.run("memory.next()"),due);
    assert.equal(map.get("tuci.v1.reading."+id),"9");
  }
  console.log("Passed reading UI, isolated scoring and escaped answers.");
}

{
  const deck=mount();
  deck.run('learning.mode(false);index=currentIndex();render("learn")');
  deck.click("list");
  assert.equal(deck.dialog().match(/class="chapter"/g).length,83);
  deck.click("close");
  for(let n=0;n<83;n++){
    deck.click("changeSet",{area:"learn",set:String(n)});
    assert.equal(deck.run("currentSet()"),n);
    assert.equal(deck.html().match(/data-index=/g).length,n>=32?4:3);
    const ids=deck.run("trio().map(w=>w.id).sort().join()");
    for(const act of ["all","paper"]){
      deck.click(act);
      assert.equal(deck.run("questions.map(q=>q.word.id).sort().join()"),ids);
    }
    deck.click("records");
    assert.equal(deck.html().match(/<article>/g).length,n>=32?4:3);
    deck.click("readList");
    assert.equal(deck.dialog().match(/data-topic=/g).length,300);
    deck.click("close");
  }
  console.log("Passed each illustrated set, quiz, paper, records and grouped reading menu.");
}
{
  map.clear();
  const app=mount();
  assert.equal(app.run("searchDeck('测量')[0].id"),"measurement");
  assert.equal(app.run("searchDeck('refrac')[0].id"),"refraction");
  app.run('learning.choose(words[99].id);index=currentIndex();render("learn")');
  app.click("shareSet");
  assert.match(app.dialog(),/try=100-97-98/);
  for(const act of ["pairTest","compareTest"]){
    app.click("contrast",{n:"32"});
    assert.equal(app.dialog().match(/data-index=/g).length,4);
    app.click(act,{n:"32"});
    assert.equal(app.run("questions.length"),4);
    assert.equal(app.run("questions.some(q=>q.word.id==='measurement')"),true);
  }
}

{
  const app=mount();
  app.click("list");
  assert.match(app.dialog(),/按选词依据筛选/);
  for(const [level,n] of Object.entries({S:10,A:151,B:82,C:57,recent:144})){
    app.click("filterSources",{level});
    assert.equal(app.run('$("#matches").innerHTML.match(/data-index=/g).length'),n);
  }
  app.click("filterSources",{level:""});
  for(const skill of ["阅读","听力","口语","写作"]){
    app.run('$("#skillFilter").value="'+skill+'";$("#skillFilter").onchange()');
    const found=app.run('$("#matches").innerHTML');
    const lib=require("../sources.js");
    for(const [i,w] of require("../words.js").entries())
      assert.equal(found.includes('data-index="'+i+'"'),lib.lookup(w.id).skills.includes(skill));
  }
  app.run('$("#skillFilter").value="";$("#bandFilter").value="1–3";$("#bandFilter").onchange()');
  assert.match(app.run('$("#matches").innerHTML'),/>research</);
  app.run('$("#bandFilter").value=""');
  app.click("filterSources",{level:"S"});
  app.run('$("#deckSearch").value="TRA";$("#deckSearch").oninput()');
  assert.match(app.run('$("#matches").innerHTML'),/>trade</);
  assert.doesNotMatch(app.run('$("#matches").innerHTML'),/transportation/);
  app.run('$("#deckSearch").value="";$("#deckSearch").oninput()');
  app.click("filterSources",{level:""});
  assert.equal(app.run('$("#chapters").hidden'),false);
  app.click("close");
  for(const [i,w] of require("../words.js").entries()){
    app.click("",{index:String(i)});
    assert.match(app.html(),/data-act="sources"/);
    const prior=app.run("JSON.stringify(learning.state)");
    app.click("sources");
    assert.ok(app.dialog().includes(">"+w.id+"<"));
    assert.match(app.dialog(),/rel="noopener noreferrer"/);
    const legend=app.dialog().split('class="levelGuide"')[1];
    for(const key of "SABC")assert.ok(legend.includes("<b>"+key+"</b>"));
    const level=require("../sources.js").lookup(w.id).level;
    assert.ok(legend.includes('aria-current="true"><b>'+level+'</b>'));
    assert.equal(legend.match(/本词<\/em>/g).length,1);
    assert.doesNotMatch(app.dialog(),/本次核对|份材料|份练习|未找到|未计入/);
    if(w.id==="mineral")assert.match(app.dialog(),/minerals[\s\S]*#page=9[\s\S]*#page=14/);
    if(w.id==="erosion")assert.match(app.dialog(),/子表 9 · erode/);
    app.click("close");
    assert.equal(app.run("JSON.stringify(learning.state)"),prior);
  }
  console.log("Passed all source panels, filters, combined search and progress isolation.");
}
{
  map.clear();const a=mount();
  a.click("paper");
  a.run('questions.forEach((q,i)=>$("#line"+i).value="wrong");checkPaper()');
  a.click("again");a.click("listSheet");a.click("close");
  a.run('questions.forEach((q,i)=>$("#line"+i).value=q.answer);checkPaper()');
  assert.match(a.html(),/独立写对 0/);
  assert.equal(a.run("learning.entries().length"),3);
  assert.ok(a.run('journal.week().filter(e=>e.correct).every(e=>e.answerExposed&&!e.independent&&!e.eligibleForCorrection)'));
  assert.match(a.run("weeklyReport()"),/独立拼写<\/span><strong>0 \/ 3/);
  a.click("learn");a.click("speak");
  for(const part of ["repeat","long","repeat"]){
    a.click("voiceMode",{part});
    assert.equal(a.run("speaking.part"),part==="long"?"lecture":"daily");
    assert.ok(a.run("speaking.blind"));
  }
  a.click("voiceAccent");assert.ok(a.run("speaking.blind"));a.click("close");
  const seen=new Set();
  for(let i=0;i<6;i++){
    a.run("startQuiz()");
    seen.add(a.run("questions.find(q=>q.word.id===words[0].id).kind"));
  }
  assert.equal(seen.size,6);
  console.log("Passed answers exposed in quick list, correction and weekly report consistency, blind switching and abandoned rounds.");
}
