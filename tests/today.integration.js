const assert=require("node:assert/strict");
module.exports=async function(browser,engine,click){
  const tab=await browser.newPage({viewport:{width:390,height:784}});
  const errors=[],requests=[];
  tab.on("pageerror",e=>errors.push(e.message));
  tab.on("request",r=>requests.push(r.url()));
  async function check(label){
    for(const [width,height] of [[320,640],[390,784],[1280,860]]){
      await tab.setViewportSize({width,height});
      const w=await tab.evaluate(async()=>{
        await Promise.all([...document.images].filter(i=>i.loading!=="lazy").map(i=>i.decode()));
        return document.documentElement.scrollWidth;
      });
      assert.ok(w<=width+1,label+" overflow "+w+"/"+width);
      if(process.env.TUCI_SCREENSHOTS&&engine==="chromium"&&width!==320){
        await tab.screenshot({path:"preview/"+label+"-"+width+".png",fullPage:true});
      }
    }
  }
  const url="http://127.0.0.1:8123/";
  await tab.goto(url);await tab.locator(".todayDesk").waitFor({timeout:8000});
  await check("home");
  const scripts=requests.filter(u=>/\.m?js(\?|$)/.test(u));
  assert.equal(scripts.length,3,scripts.join(", "));
  assert.ok(!requests.some(u=>u.includes("/plates/")||u.includes("/audio/")),"Cold start should only request preview art");
  assert.equal(requests.filter(u=>u.includes("/packs/")||u.endsWith(".bin")).length,0);
  assert.ok(await tab.evaluate(()=>app.memory.lastSeen("glacier")>0&&app.output.recentCue("glacier")));
  await click(tab,"demo");
  for(let n=0;n<3;n++){
    await tab.locator(".guided .pathWord").waitFor({timeout:6000});
    if(n===0)await check("look");
    await click(tab,"pathSay");
    await tab.locator(".starterHint").first().waitFor({timeout:6000});
    if(n===0){
      await check("say");await click(tab,"pathMic");
      await tab.locator(".speech .describe").waitFor({timeout:5000});
      await click(tab,"close");
    }
    await click(tab,"pathNext");
  }
  for(let n=0;n<3;n++){
    await tab.waitForFunction(n=>app.session==="guided"&&app.step===n&&!app.loading,n,{timeout:8000});
    const value=await tab.evaluate(()=>app.questions[app.step].answer);
    await tab.locator("#answer input").fill(value);
    await tab.locator("#answer input").press("Enter");
    await click(tab,"advance");
  }
  await tab.locator(".finish").waitFor({timeout:6000});
  assert.equal(await tab.evaluate(()=>app.learning.state.done.length),3);
  assert.equal(await tab.evaluate(()=>app.plan().oral),0);
  await click(tab,"home");await tab.locator(".todayDesk").waitFor();
  await tab.goto(url+"#cards");
  await click(tab,"deepWord");
  await tab.locator(".abilities").waitFor({timeout:8000});
  assert.equal(await tab.locator(".abilities b").count(),6);
  await tab.goto(url+"#demo");await tab.locator(".guided").waitFor({timeout:8000});
  await click(tab,"pathSay");await click(tab,"said");
  await tab.waitForFunction(()=>app.route.at===1&&app.pendingRecords===0);
  await tab.reload();await tab.locator(".todayDesk").waitFor();
  assert.equal(await tab.evaluate(()=>app.plan().oral),1);
  assert.equal(await tab.evaluate(()=>app.profile("glacier")[4].solid),false);
  await click(tab,"startDay");await tab.locator(".starterHint").first().waitFor({timeout:5000});
  assert.equal(await tab.evaluate(()=>app.route.kind),"oral");
  await click(tab,"said");
  await tab.waitForFunction(()=>app.session==="guided"&&app.pendingRecords===0);
  assert.equal(await tab.evaluate(()=>app.plan().oral),2);
  assert.equal(await tab.evaluate(()=>app.learning.state.done.length),3);
  await tab.route("https://tucicards.pages.dev/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    await route.fulfill({path:"dist"+path});
  });
  // No secondary network requests should be needed for this shared lesson.
  const hits=[],share=url+"portal/?from=singlemessage&isappinstalled=0";
  await tab.route("**/*",r=>{
    const address=r.request().url();
    if(!address.startsWith("http"))return r.continue();
    hits.push(address);
    return address===share?r.continue():r.abort();
  });
  await tab.goto(share);
  await tab.locator("#look").waitFor({timeout:5000});
  await check("portal");
  await tab.evaluate(async()=>{
    const audio=document.querySelector("audio");
    audio.muted=true;
    await audio.play();
  });
  await tab.waitForFunction(()=>document.querySelector("audio").currentTime>0,null,{timeout:6000});
  await tab.locator('[aria-controls="say"]').click();
  await tab.locator("#say summary").first().click();
  assert.ok(await tab.locator("#say details p").first().isVisible());
  await tab.locator('[aria-controls="recall"]').click();
  assert.ok(await tab.locator(".plate").isHidden());
  assert.ok(await tab.locator("#look").isHidden());
  await tab.locator("#recall summary").click();
  assert.equal(await tab.locator("#recall h2").innerText(),"glacier");
  assert.deepEqual(await tab.locator("nav a").evaluateAll(links=>links.map(a=>a.hash)),["#minute","#frames"]);
  for(const h of ["#speak","#demo","#cards"])assert.equal(await tab.locator('a[href$="'+h+'"]').count(),1);
  assert.deepEqual(hits,[share]);
  console.log("Verified three startup scripts and one-request illustrated lesson including audio.");
  assert.deepEqual(errors,[]);
  await tab.close();
  console.log("Passed daily home, responsive layouts, private three-word lesson, optional speaking, blind recall and routes.");
};
