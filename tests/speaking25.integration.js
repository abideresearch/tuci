const assert=require("node:assert/strict");
module.exports=async function(browser,engine,click){
  const p=await browser.newPage({viewport:{width:320,height:640}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  await p.addInitScript(()=>{
    window.micCalls=0;
    Object.defineProperty(navigator,"mediaDevices",{value:{getUserMedia:async()=>{
      if(++window.micCalls===1)throw new DOMException("denied","NotAllowedError");
      return {getTracks:()=>[{stop(){}}]};
    }}});
    window.MediaRecorder=class{
      start(){this.state="recording"}
      stop(){this.state="inactive";this.ondataavailable({data:new Blob(["mock"])});this.onstop()}
    };
  });
  const go=act=>click(p,act),visible=selector=>p.locator(selector).first().waitFor();
  await p.goto("http://127.0.0.1:8123/#speak");await visible(".pilotWord");
  assert.equal(await p.locator(".pilotWord").count(),12);
  assert.equal(await p.locator(".mast nav button").count(),4);
  await p.locator('[data-id="inference"].pilotWord').click();
  await visible("#quiet25");
  assert.match(await p.locator(".talkStage").innerText(),/chairs/);
  await p.locator("#quiet25 summary").click();
  await p.fill("#ideas25","private draft test");
  assert.equal(await p.evaluate(()=>window.micCalls),0);
  await go("saveDraft");await visible(".startPath");
  assert.equal(await p.evaluate(()=>app.expression.summary().started),0);
  await go("resumeDraft");await visible("#quiet25");
  assert.equal(await p.inputValue("#ideas25"),"");
  assert.match(await p.locator("#listenState").innerText(),/草稿热身/);
  await go("talkMic");
  await p.waitForFunction(()=>document.querySelector("#talkStatus").textContent.includes("权限"));
  for(let i=1;i<=3;i++){
    await go("talkMic");await visible("#talkStop");await go("talkStop");await visible("#talkReplay");
    assert.equal(await p.locator("#talkReplay svg").count(),1);
    assert.equal(await p.locator("#model25").isVisible(),false);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(i<3){await go("retryTalk");await visible("#talkMic")}
  }
  await visible("#firstReplay");
  assert.equal(await p.locator("#retryTalk").isVisible(),false);
  await go("talkClear");await visible('[data-act="restartTalk"]');
  const result=await p.evaluate(()=>{
    const log=app.journal.week(),backup=Repository.encode(app.repo.snapshot());
    Repository.decode(backup);
    return [log.filter(e=>e.type==="attempt").length,app.output.stats().total,app.output.stats().clear,
      log.find(e=>e.type==="training").assistSource,/private draft test|blob:/.test(backup)];
  });
  assert.deepEqual(result,[3,1,0,"draft",false]);
  await p.goto("http://127.0.0.1:8123/#speak");await visible(".pilotWord");
  await p.locator('[data-id="bias"].pilotWord').click();await visible("#quiet25");
  await p.locator("#quiet25 summary").click();
  await p.fill("#ideas25","temp note");await p.fill("#ideas25","");
  await go("talkMic");await visible("#talkStop");await go("talkStop");await visible("#talkReplay");
  assert.equal(await p.evaluate(()=>app.training.current().first.help),false);
  await go("retryTalk");await visible("#talkSaid");await go("talkSaid");await visible("#firstReplay");
  await go("firstReplay");
  assert.ok((await p.evaluate(()=>app.player.src)).startsWith("blob:"));
  await go("talkClear");await visible('[data-act="restartTalk"]');
  await p.setViewportSize({width:390,height:784});
  await p.evaluate(()=>app.transact(()=>app.begin([app.quizEngine.question(app.words[app.positions.get("bias")],1)],"guided")));
  await visible("#answer");assert.equal(await p.evaluate(()=>app.read("bookTab","quiz")),"quiz");
  await go("home");await visible(".todayDesk");
  const starterWord=await p.locator(".todayDesk").getAttribute("data-word");
  assert.ok(await p.evaluate(id=>app.memory.lastSeen(id)>0&&app.output.recentCue(id),starterWord));
  await p.locator('.cardDock [data-act="next"]').click();
  await p.waitForFunction(w=>document.querySelector(".todayDesk")?.dataset.word!==w,starterWord);
  await visible('.cardDock [data-act="prev"]');
  await go("list");await visible("#deckSearch");
  await p.fill("#deckSearch","evidence");await p.locator('#matches button[data-index]').first().click();
  await p.waitForFunction(()=>document.querySelector(".todayDesk")?.dataset.word==="evidence");
  await go("home");await p.waitForFunction(()=>document.querySelector(".todayDesk")?.dataset.word==="evidence");
  await go("shuffle");await p.waitForFunction(()=>app.learning.state.random&&!app.loading&&!!document.querySelector(".todayDesk"));
  const shuffledWord=await p.locator(".todayDesk").getAttribute("data-word");
  await go("home");await p.waitForFunction(w=>!app.loading&&document.querySelector(".todayDesk")?.dataset.word===w,shuffledWord);
  await go("translate");await go("zoom");await visible("#modalTitle");
  assert.equal(await p.locator("#modalTitle").innerText(),shuffledWord);
  await go("close");await p.locator("#modal").waitFor({state:"hidden"});await go("translate");
  await go("deepWord");await visible(".deepStudio");
  await go("complete");await go("complete");
  assert.equal(await p.evaluate(id=>app.journal.week().filter(e=>e.type==="learn"&&e.id===id).length,shuffledWord),1);
  await go("recall");await visible("#inlineForm");await go("uncover");await visible(".deepStudio");
  assert.equal(await p.evaluate(()=>app.mode),"deep");
  await go("knownWord");await visible("#talkSaid");
  assert.ok(await p.evaluate(()=>!app.plan().list.includes(app.words[app.index].id)));
  await go("home");await visible(".todayDesk");await go("deepWord");await visible(".deepStudio");await go("knownWord");
  await p.waitForFunction(()=>app.speakingLab.known().length===0);
  await go("atlas");await visible(".testHub");await go("atlas");await visible(".testHub");
  assert.equal(await p.evaluate(()=>app.mode),"testHub");
  assert.deepEqual(errors,[]);await p.close();
  console.log("Passed mobile drafts, mic denial, three attempts, private backup and known toggle",engine);
};
