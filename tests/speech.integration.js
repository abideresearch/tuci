// Simulated microphone, real course audio, cache, worker, WASM and journal.
const assert=require("node:assert/strict");
module.exports=async function(browser,engine,click){
  const p=await browser.newPage({viewport:{width:360,height:740}});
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
  await p.goto("http://127.0.0.1:8123/");
  await p.waitForFunction(()=>typeof app!=="undefined"&&app.readyForStudy&&!app.loading);
  await click(p,"speak");
  const shards=()=>requests.filter(([,url])=>url.endsWith(".bin"));
  assert.equal(shards().length,0);
  await p.locator('#speechPack summary').click({timeout:5000});
  await p.locator('[data-act=getSpeech]').waitFor({timeout:5000});
  await p.route("**/vad-0.bin",route=>route.fulfill({status:200,body:"corrupt"}),{times:1});
  await click(p,"getSpeech");
  await p.waitForFunction(()=>!app.speech.state.busy&&app.speech.state.note.includes("未能"),null,{timeout:12000});
  assert.equal(await p.evaluate(()=>app.speech.state.ready),false);
  await click(p,"getSpeech");
  await p.waitForFunction(()=>app.speech.state.ready,null,{timeout:30000});
  assert.equal(shards().length,7);
  await p.evaluate(async()=>{window.sample=await (await fetch("audio/photosynthesis-daily.mp3")).blob()});
  const before=requests.length;
  await click(p,"record");await click(p,"stopVoice");
  await p.waitForFunction(()=>!!app.speaking.last&&!app.pendingRecords,null,{timeout:35000});
  const result=await p.evaluate(()=>[document.querySelector("#voiceStatus").textContent,app.journal.week().at(-1)]);
  assert.equal(result[1].engine,"tinyasr",JSON.stringify(result));
  assert.equal(result[1].targetDetected,true,JSON.stringify(result));
  assert.match(await p.locator("#heard").innerText(),/photosynthesis/i);
  assert.ok(!requests.slice(before).some(([method,url])=>method!=="GET"||!url.startsWith("http://127.0.0.1:8123/")));
  assert.equal(shards().length,7);
  await click(p,"rateVoice");
  await p.waitForFunction(()=>app.journal.week().at(-1)?.selfAssessment==="again"&&!app.pendingRecords,null,{timeout:5000});
  const attempts=await p.evaluate(()=>app.journal.week());
  assert.equal(attempts.length,1);
  assert.ok(!("text" in attempts[0]||"blob" in attempts[0]||"transcript" in attempts[0]));
  await click(p,"removeSpeech");
  await p.waitForFunction(()=>!app.speech.state.busy&&!app.speech.state.saved);
  assert.equal(await p.evaluate(()=>app.journal.week().length),1);
  await p.locator('[data-part="recall"]').click();
  await p.locator(".noPlate").waitFor({timeout:5000});
  assert.ok(!await p.locator(".noPlate").innerText().then(s=>/photosynthesis/i.test(s)));
  assert.ok(await p.evaluate(()=>document.querySelector("#modal").scrollWidth<=document.querySelector("#modal").clientWidth+1));
  await p.locator('[data-part="repeat"]').first().click();
  await p.locator("#repeatGuide").waitFor({timeout:5000});
  assert.ok(await p.locator("#talk").isDisabled());
  await click(p,"close");
  await p.waitForFunction(()=>!app.capture&&!app.speaking);
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(engine,"opt-in, corrupt part, resume, real English WASM, self-check, deletion and blind recall passed.");
};
