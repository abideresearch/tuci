const assert=require("node:assert/strict");
module.exports=async function(browser,engine,click){
  const p=await browser.newPage({viewport:{width:390,height:790}});
  const errors=[],requests=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("request",r=>requests.push([r.method(),r.url()]));
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,"mediaDevices",{value:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}});
    window.MediaRecorder=class{
      start(){this.state="recording"}
      stop(){this.state="inactive";this.ondataavailable({data:new Blob(["mock"])});this.onstop()}
    };
  });
  const base="http://127.0.0.1:8123/";
  const ready=selector=>p.locator(selector).first().waitFor({timeout:7000});
  async function layout(name){
    for(const width of [320,390,1280]){
      await p.setViewportSize({width,height:790});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow "+width);
      if(process.env.TUCI_SCREENSHOTS&&engine==="chromium"&&width!==320)
        await p.screenshot({path:"preview/"+name+"-"+width+".png",fullPage:true});
    }
    await p.setViewportSize({width:390,height:790});
  }
  await p.goto(base+"#speak");await ready(".talkHub");
  assert.equal(await p.locator(".topic").count(),5);await layout("hub");
  await click(p,"campus");await ready(".talkListen");
  assert.ok(await p.locator("#talkSaid").isDisabled());
  const purpose=(await p.locator(".talkListen").innerText()).split(" · ")[0];
  await click(p,"swapTalk");await ready(".talkListen");
  await p.waitForFunction(()=>app.accent==="uk");
  assert.equal((await p.locator(".talkListen").innerText()).split(" · ")[0],purpose);
  await p.locator(".talkListen").click();
  await p.waitForFunction(()=>app.training.current()?.ready,null,{timeout:14000}).catch(async e=>{
    console.error("Playback diagnostic",JSON.stringify(await p.evaluate(()=>[app.player.src,app.player.currentTime,app.player.duration,app.player.error?.message,app.player.readyState,app.player.networkState,app.player.paused,app.player.ended,app.accent,document.querySelector("#listenState")?.textContent])),JSON.stringify(errors));
    throw e;
  });
  assert.match(await p.evaluate(()=>app.player.src),/uk\/campus-1-1/);
  await click(p,"talkMic");await ready("#talkStop");await click(p,"talkStop");await ready("#talkReplay");
  await click(p,"talkClear");await ready(".talkListen");
  await click(p,"lab");await p.locator('[data-set="3"]').click();await ready(".talkListen");
  await layout("interview");
  await p.locator(".transcript summary").click();await click(p,"talkSaid");
  await ready("#talkMark");await click(p,"talkAgain");
  await click(p,"sendTalk");await ready("#shareURL");
  assert.equal(await p.locator("#shareURL").inputValue(),"https://tucicards.pages.dev/#talk=set-3");
  await click(p,"close");
  await p.goto(base+"#talk=class-10");await ready(".talkStage .talkPrompt");
  assert.ok(!(await p.locator(".talkCard").innerText()).toLowerCase().includes("glacier"));
  await click(p,"talkSaid");await ready("#talkMark");await ready(".checkDraft");await click(p,"talkClear");
  await ready('[data-act="restartTalk"]');await click(p,"report");await ready(".talkNumbers");
  await layout("report");
  await click(p,"shareReport");await ready("textarea#shareURL");
  const brief=await p.locator("#shareURL").inputValue();
  assert.match(brief,/3 题次，其中 2 次/);
  assert.ok(brief.endsWith("https://tucicards.pages.dev/#speak")&&!/glacier|blob:|campus-|class-/.test(brief));
  await click(p,"close");
  await p.reload();await ready(".todayDesk");await click(p,"report");await ready(".talkNumbers");
  const stats=await p.evaluate(()=>app.output.stats());
  assert.deepEqual([stats.total,stats.hinted,stats.clear],[3,1,2]);
  assert.equal(await p.evaluate(()=>app.output.get("glacier").step),0);
  await p.goto(base+"#talk=retell-300");await ready(".talkListen");
  await p.locator(".transcript summary").click();
  await click(p,"talkSaid");await ready(".checkDraft");
  await click(p,"talkSkip");await ready('[data-act="restartTalk"]');
  assert.equal(await p.evaluate(()=>app.output.stats().total),3);
  assert.ok(!requests.some(([m,u])=>m!=="GET"||u.endsWith(".bin")));
  assert.deepEqual(errors,[]);await p.close();
  console.log("Passed speaking rounds, real campus audio, mock capture, private share, retention and reports.");
};
