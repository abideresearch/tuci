// Simulated microphone, real course audio, cache, worker, WASM and journal.
const assert=require("node:assert/strict");
module.exports=async function(browser,engine,click){
  const p=await browser.newPage({viewport:{width:360,height:740}});
  async function checkLayout(state){
    for(const [width,height] of [[390,756],[320,604],[360,740]]){
      await p.setViewportSize({width,height});
      const size=await p.locator("#modal").evaluate(el=>[el.scrollWidth,el.clientWidth,el.scrollHeight]);
      assert.ok(size[0]<=size[1]+1,state+" overflow "+width+" "+size.join("/"));
      if(process.env.TUCI_SCREENSHOTS&&engine==="chromium"&&width!==360){
        await p.screenshot({path:"preview/"+state+"-"+width+".png"});
      }
    }
  }
  const errors=[],requests=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("request",r=>requests.push([r.method(),r.url()]));
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,"mediaDevices",{value:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}});
    window.MediaRecorder=class{
      start(){this.state="recording"}
      stop(){this.state="inactive";this.ondataavailable({data:window.sample});this.onstop()}
    };
  });
  await p.goto("http://127.0.0.1:8123/#cards");
  await p.waitForFunction(()=>typeof app!=="undefined"&&app.readyForStudy&&!app.loading);
  await click(p,"deepWord");
  await click(p,"speak");
  const shards=()=>requests.filter(([,url])=>url.endsWith(".bin"));
  assert.equal(shards().length,0);
  await p.locator(".packIntro").waitFor({timeout:5000});
  assert.match(await p.locator(".packIntro").innerText(),/录音不上传/);
  assert.ok(await p.locator(".packExample mark").isVisible());
  assert.ok(await p.locator(".packManage").isHidden());
  await p.locator('.installSpeech').waitFor({timeout:5000});
  assert.equal(await p.locator(".packExample mark").innerText(),"photosynthesis");
  await checkLayout("before");
  let hold;
  const intercepted=new Promise(resolve=>{hold=resolve});
  await p.route("**/vad-0.bin",route=>hold(route),{times:1});
  await click(p,"getSpeech");
  const pending=await Promise.race([intercepted,p.waitForTimeout(10000).then(()=>null)]);
  assert.ok(pending,"The runtime was not downloaded");
  await click(p,"pauseSpeech");
  await p.waitForFunction(()=>!app.speech.state.busy&&app.speech.state.saved>0,null,{timeout:7000});
  await pending.abort().catch(()=>{});
  await p.route("**/vad-0.bin",route=>route.fulfill({status:200,body:"corrupt"}),{times:1});
  await click(p,"getSpeech");
  await p.waitForFunction(()=>!app.speech.state.busy&&app.speech.state.note.includes("未能"),null,{timeout:12000});
  assert.equal(await p.evaluate(()=>app.speech.state.ready),false);
  await click(p,"getSpeech");
  await p.waitForFunction(()=>app.speech.state.ready,null,{timeout:30000});
  assert.equal(shards().length,8);
  assert.ok(await p.locator(".packIntro").isHidden());
  assert.ok(await p.locator("[data-act=removeSpeech]").isHidden());
  assert.match(await p.locator("#oralHint").innerText(),/漏读/);
  await checkLayout("ready");
  await click(p,"toggleLocal");
  await p.waitForFunction(()=>document.querySelector("#oralToggle").getAttribute("aria-checked")==="false");
  await click(p,"toggleLocal");
  await p.waitForFunction(()=>document.querySelector("#oralToggle").getAttribute("aria-checked")==="true");
  await p.evaluate(async()=>{window.sample=await (await fetch("audio/photosynthesis-daily.mp3")).blob()});
  const before=requests.length;
  await click(p,"record");await click(p,"stopVoice");
  await p.waitForFunction(()=>!!app.speaking.last&&!app.pendingRecords,null,{timeout:35000});
  const result=await p.evaluate(()=>[document.querySelector("#voiceStatus").textContent,app.journal.week().at(-1)]);
  assert.equal(result[1].engine,"tinyasr",JSON.stringify(result));
  assert.equal(result[1].targetDetected,true,JSON.stringify(result));
  assert.match(await p.locator("#heard").innerText(),/photosynthesis/i);
  assert.ok(!requests.slice(before).some(([method,url])=>method!=="GET"||!url.startsWith("http://127.0.0.1:8123/")));
  assert.equal(shards().length,8);
  await checkLayout("feedback");
  await click(p,"rateVoice");
  await p.waitForFunction(()=>app.journal.week().at(-1)?.selfAssessment==="again"&&!app.pendingRecords,null,{timeout:5000});
  const attempts=await p.evaluate(()=>app.journal.week());
  assert.equal(attempts.length,1);
  assert.ok(!("text" in attempts[0]||"blob" in attempts[0]||"transcript" in attempts[0]));
  assert.doesNotMatch(await p.locator("#heard").innerText(),/可能漏读了/);
  assert.match(await p.locator("#heard mark").first().innerText(),/photosynthesis/i);
  await p.locator(".packManage summary").click();
  await click(p,"removeSpeech");
  await click(p,"keepSpeech");
  assert.ok(await p.evaluate(()=>app.speech.state.ready));
  await click(p,"removeSpeech");
  await click(p,"confirmRemoveSpeech");
  await p.waitForFunction(()=>!app.speech.state.busy&&!app.speech.state.saved);
  assert.equal(await p.evaluate(()=>app.journal.week().length),1);
  await p.locator('[data-part="recall"]').click();
  await p.locator(".noPlate").waitFor({timeout:5000});
  assert.ok(!await p.locator(".speech").innerText().then(s=>/photosynthesis/i.test(s)));
  assert.ok(await p.evaluate(()=>document.querySelector("#modal").scrollWidth<=document.querySelector("#modal").clientWidth+1));
  await p.locator('[data-part="repeat"]').first().click();
  await p.locator("#repeatGuide").waitFor({timeout:5000});
  assert.ok(await p.locator("#talk").isDisabled());
  await click(p,"close");
  await p.waitForFunction(()=>!app.capture&&!app.speaking);
  await click(p,"records");
  await p.locator(".oralWeek details summary").click({timeout:5000});
  await p.locator(".oralWeek button[data-index]").click({timeout:5000});
  await p.waitForFunction(()=>app.mode==="learn"&&app.words[app.index].id==="photosynthesis",null,{timeout:5000});
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(engine,"opt-in, corrupt part, resume, real English WASM, self-check, deletion and blind recall passed.");
};
