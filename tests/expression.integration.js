const assert=require("node:assert/strict");
module.exports=async function(browser,engine,click){
  const p=await browser.newPage({viewport:{width:390,height:800}});
  const base="http://127.0.0.1:8123/";
  const errors=[],sends=[],packs=[];
  p.on("request",r=>{if(r.url().includes("/packs/"))packs.push(r.url())});
  p.on("pageerror",e=>errors.push(e.message));
  p.on("request",r=>{if(r.method()!=="GET"||r.url().includes(".bin"))sends.push(r.url())});
  const ready=s=>p.locator(s).first().waitFor({timeout:8000});
  async function layout(name){
    for(const width of [320,390,1280]){
      await p.setViewportSize({width,height:820});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow "+width);
      if(width===390&&engine==="chromium"&&process.env.TUCI_SCREENSHOTS)
        await p.screenshot({path:"preview/"+name+".png",fullPage:true});
    }
    await p.setViewportSize({width:390,height:800});
  }
  await p.goto(base+"#today");await ready(".todayDesk");await layout("first24");
  await click(p,"minute");await ready(".firstMinute");await layout("minute24");
  for(const key of ["us","uk"]){
    const play=p.locator('.firstMinute .pathSound[data-accent="'+key+'"]');
    await play.click();
    await p.waitForFunction(key=>app.accent===key&&app.player.ended&&!app.active,key,{timeout:18000});
    assert.equal(await play.getAttribute("aria-pressed"),"true");
    assert.ok((await p.evaluate(()=>app.player.src)).endsWith((key==="uk"?"audio/uk/":"audio/")+"glacier-daily.mp3"));
  }
  await click(p,"minuteNext");await ready(".starterHint");
  await click(p,"minuteNext");await ready(".talkStage");
  assert.equal(await p.locator(".talkCard img").count(),0);
  assert.ok(!(await p.locator(".talkCard").innerText()).toLowerCase().includes("glacier"));
  await click(p,"talkSaid");await ready("#talkMark");await click(p,"talkClear");await ready(".minuteDone");
  assert.deepEqual(packs,[]);
  await click(p,"frames");await ready(".frameRows");await layout("frames24");
  assert.equal(await p.locator(".patternTabs button").count(),6);
  await p.locator('[data-group="5"]').click();await ready('[data-frame="26"]');
  await p.locator('[data-frame="26"]').click();await ready(".talkStage");
  await click(p,"talkSaid");await ready("#talkMark");
  await p.locator(".checkDraft summary").click();
  await click(p,"checkDraft");await p.locator("#draftResult").getByText(/输入/).waitFor({timeout:5000});
  await p.locator("#talkDraft").fill("Could you explain how this theory works in Boston?");
  await click(p,"checkDraft");await p.locator("#draftResult").getByText(/找到了练习句型/).waitFor({timeout:5000});
  await click(p,"talkClear");await ready('[data-act="restartTalk"]');
  await click(p,"report");await ready(".weekPanel");
  const record=await p.evaluate(()=>app.Repository.encode(app.repo.snapshot()));
  assert.ok(!record.includes("Boston"));
  assert.deepEqual(await p.evaluate(()=>[app.expression.summary().started,app.expression.summary().due.length]),[2,0]);
  await p.goto(base+"#talk=scene-3");await ready(".talkStage");
  assert.ok((await p.locator(".talkStage").innerText()).includes("___"));
  await click(p,"talkSkip");await ready('[data-act="restartTalk"]');
  await p.evaluate(async()=>app.transact(()=>{
    for(const id of ["glacier","theory"])app.save("transfer."+id,{start:Date.now()-605000000});
  }));
  await p.reload();await ready(".weekDue");
  await click(p,"report");await ready(".weekPanel");
  await p.locator('.talkSet [data-act="weekDue"]').first().click();await ready(".talkStage");await layout("week24");
  assert.equal(await p.locator('[data-act="sendTalk"]').count(),0);
  await p.locator(".talkHelp summary").first().click();
  const scaffold=await p.locator(".talkHelp details").first().innerText();
  assert.equal(scaffold.split("…").length,3);
  assert.ok(!scaffold.toLowerCase().includes(await p.evaluate(()=>app.training.current().id)));
  await click(p,"talkSkip");await ready(".talkStage");await click(p,"talkSaid");await ready("#talkMark");
  await click(p,"talkAgain");await ready('[data-act="report"]');await click(p,"report");await ready(".weekPanel");
  await click(p,"weekDue");await ready(".talkStage");
  assert.equal(await p.evaluate(()=>app.training.current().assisted),true);
  await click(p,"talkSaid");await ready("#talkMark");await click(p,"talkClear");await ready('[data-act="report"]');
  await click(p,"report");await ready(".weekPanel");await layout("report24");
  assert.deepEqual(await p.evaluate(()=>{const q=app.expression.summary();return [q.done,q.helped,q.clear,q.again,q.due.length]}),[2,1,0,1,0]);
  await p.goto(base+"#frame=27");await ready(".frameModel");
  await click(p,"talkSaid");await ready("#talkMark");await p.locator(".checkDraft summary").click();
  await p.locator("#talkDraft").fill("I was wondering if we could finish the assignment tomorrow.");
  await click(p,"checkDraft");await p.locator("#draftResult").getByText(/找到了练习句型/).waitFor({timeout:5000});
  await p.goto(base+"#frame=26");await p.waitForFunction(()=>app.training.current()?.frame?.n===26);await ready(".frameModel");
  assert.match(await p.locator(".frameModel").innerText(),/Could you explain how to use this printer/);
  assert.ok(!(await p.locator(".talkCard").innerText()).includes("theory fits the results"));
  await layout("directFrame241");
  await p.goto(base+"#frame=10");await ready(".talkStage");
  await p.waitForFunction(()=>app.training.current()?.frame?.n===10);
  assert.ok((await p.locator(".talkStage").innerText()).includes("ice"));
  await p.goto(base+"#minute");await ready(".firstMinute");
  await p.goto(base+"#talk=class-7");await ready(".talkStage");
  await click(p,"talkSaid");await ready("#talkMark");await p.locator(".checkDraft summary").click();
  await p.locator("#talkDraft").fill("Water evaporates quickly.");
  await click(p,"checkDraft");await p.locator("#draftResult").getByText(/同词族.*evaporates.*evaporation/).waitFor({timeout:5000});
  assert.deepEqual(errors,[]);assert.deepEqual(sends,[]);await p.close();
  console.log("Passed one-minute lesson, frames, local feedback, scene, seven-day test and privacy.");
};
