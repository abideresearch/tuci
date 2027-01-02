// Run against a clean, temporary browser profile and local server only.
const playwright=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
  const engine=process.env.ENGINE||"chromium";
  const browser=await playwright[engine].launch(engine==="chromium"?{channel:"chrome"}:{});
  console.log("Testing",engine,browser.version());
  try{
    const errors=[];
    const context=await browser.newContext({viewport:{width:390,height:844}});
    async function open(){
      const page=await context.newPage();
      page.on("pageerror",e=>errors.push(e.message));
      await page.goto("http://127.0.0.1:8123/#cards");
      await page.waitForFunction(()=>typeof app!=="undefined"&&app.readyForStudy&&!app.temporary&&!app.loading,null,{timeout:10000});
      return page;
    }
    const [a,b]=await Promise.all([open(),open()]);
    const slices=await a.evaluate(()=>performance.getEntriesByType("resource").map(r=>r.name).filter(u=>u.includes("/packs/")));
    assert.equal(slices.length,1);
    assert.equal(await a.evaluate(()=>app.words.filter(w=>w.roots).length),24);
    assert.equal(await a.evaluate(()=>app.words.length),300);
    const click=(page,act)=>page.locator('[data-act="'+act+'"]:visible').first().click({timeout:5000});
    await click(b,"next");
    await b.waitForFunction(()=>app.index===1);
    await Promise.all([a,b].map(async p=>{
      await click(p,"complete");
      await p.waitForFunction(()=>app.learning.state.done.length>0);
    }));
    const page=await open();
    assert.equal(await page.evaluate(()=>app.learning.state.done.length),2);
    await click(page,"atlas");await click(page,"paper");await click(page,"listSheet");await click(page,"close");
    await page.locator("#modal").waitFor({state:"hidden"});
    await page.waitForFunction(()=>app.mode==="paper"&&app.pendingRecords===0);
    await page.locator("#sheetForm").waitFor();
    const solutions=await page.evaluate(()=>app.questions.map(q=>q.answer));
    for(const [n,value] of solutions.entries())await page.locator("#line"+n).fill(value);
    await page.locator("#sheetForm button.primary").scrollIntoViewIfNeeded();
    await page.locator("#sheetForm button.primary").click();
    await page.locator(".finish").waitFor({timeout:15000}).catch(async error=>{
      console.error("Paper state",await page.evaluate(()=>[app.mode,app.session,app.step,app.pendingRecords,app.modal.open,document.querySelector("#temporary").hidden]),errors);
      throw error;
    });
    assert.match(await page.locator("main").innerText(),/独立写对 0/);
    await click(page,"records");
    await page.locator('[data-act="exportBackup"]').waitFor();
    assert.equal(await page.evaluate(()=>Repository.decode(Repository.encode(app.repo.snapshot()))["tuci.v2.learning"].done.length),2);
    assert.ok(await page.locator("#temporary").isHidden());
    assert.deepEqual(errors,[]);
    console.log("parallel tabs, saved progress, mobile paper, answer exposure, records and backup passed.");
    // Force the native media request to fail, while a full fetch still works.
    if(engine==="chromium"){
    const audioPage=await browser.newPage({viewport:{width:390,height:844}});
    await audioPage.goto("http://127.0.0.1:8123/#cards");
    await audioPage.waitForFunction(()=>typeof app!=="undefined"&&app.readyForStudy&&!app.temporary&&!app.loading);
    let fetches=0;
    await audioPage.route("**/audio/*.mp3",route=>{
      if(route.request().resourceType()==="media")return route.abort();
      fetches++;
      return route.continue();
    });
    await audioPage.locator('[data-play="word"][data-accent="us"]').click();
    await audioPage.waitForFunction(()=>app.player.currentSrc.startsWith("blob:")&&app.player.ended&&!app.active,null,{timeout:15000});
    assert.equal(fetches,1);
    assert.ok(await audioPage.evaluate(()=>!app.playbackBlob&&!app.trackRequest));
    await audioPage.close();
    console.log("full-file audio fallback played once and released the blob.");
    }
    const boundary=await browser.newPage({viewport:{width:390,height:844}});
    boundary.on("pageerror",e=>errors.push(e.message));
    await boundary.route("**/packs/*.json?*",route=>route.fulfill({status:503,body:"retry"}),{times:1});
    await boundary.goto("http://127.0.0.1:8123/#try=1-150-300");
    await boundary.locator('[data-act="packRetry"]').waitFor({timeout:12000});
    await click(boundary,"packRetry");
    await boundary.locator("#answer").waitFor({timeout:12000});
    for(let n=0;n<3;n++){
      await boundary.waitForFunction(n=>app.step===n&&!app.loading&&!app.questions[n].pending,n);
      const answer=await boundary.evaluate(()=>app.questions[app.step].answer);
      await boundary.locator('#answer input').fill(answer);
      await boundary.locator('#answer input').press("Enter");
      await click(boundary,"advance");
    }
    await boundary.locator(".finish").waitFor();
    assert.equal(await boundary.evaluate(()=>app.questions.filter(q=>q.result.correct).length),3);
    await boundary.evaluate(()=>app.transact(()=>app.startReading(app.words[50].id)));
    await boundary.locator("#passForm").waitFor({timeout:10000});
    assert.equal(await boundary.locator("#passForm input").count(),10);
    await boundary.close();
    console.log("interrupted pack, retry, three distant words and separate reading pack passed.");
    assert.deepEqual(errors,[]);
    await require("./speaking25.integration.js")(browser,engine,click);
    await require("./expression.integration.js")(browser,engine,click);
    await require("./training.integration.js")(browser,engine,click);
    await require("./today.integration.js")(browser,engine,click);
    await require("./speech.integration.js")(browser,engine,click);
    if(engine!=="chromium")return;
    // Use two isolated, intercepted origins and the local artifact. Never make
    // requests to a live deployment or touch an existing user's data.
    const mock=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:844}});
    const fs=require("node:fs"),path=require("node:path");
    const old="https://abideresearch.github.io/tuci/";
    const next="https://tucicards.pages.dev/";
    await mock.route("**/*",async route=>{
      const url=route.request().url();
      const prefix=[old,next].find(base=>url.startsWith(base));
      if(!prefix)return route.abort();
      const name=url.slice(prefix.length).split(/[?#]/)[0]||"index.html";
      const file=path.resolve("dist",name);
      if(!file.startsWith(path.resolve("dist")+"/")||!fs.existsSync(file))return route.fulfill({status:404});
      return route.fulfill({path:file});
    });
    const original=await mock.newPage();
    await original.goto(old+"#cards");
    await original.waitForFunction(()=>typeof app!=="undefined"&&app.readyForStudy&&!app.temporary&&!app.loading);
    await click(original,"save");
    await click(original,"complete");
    await original.waitForFunction(()=>app.learning.state.done.length===1&&app.saved.size===1);
    const fresh=await mock.newPage();
    await fresh.goto(next);
    await fresh.waitForFunction(()=>typeof app!=="undefined"&&app.readyForStudy&&!app.temporary&&!app.loading);
    assert.equal(await fresh.evaluate(()=>app.learning.state.done.length),0);
    await click(fresh,"records");
    await click(fresh,"transferHelp");
    const popup=fresh.waitForEvent("popup",{timeout:10000});
    await click(fresh,"openLegacy");
    const source=await popup;
    // The popup event may fire in about:blank, before the old origin commits.
    await source.waitForURL(old+"#copy-tuci",{waitUntil:"domcontentloaded",timeout:10000});
    await source.waitForFunction(()=>typeof app!=="undefined"&&!app.loading&&app.readyForStudy&&!app.temporary,null,{timeout:10000});
    assert.equal(await fresh.evaluate(()=>app.saved.size),0);
    await click(source,"sendLegacy");
    await fresh.waitForFunction(()=>app.learning.state.done.length===1&&app.saved.size===1&&app.pendingRecords===0,null,{timeout:10000});
    await fresh.reload();
    await fresh.waitForFunction(()=>app.readyForStudy&&app.learning.state.done.length===1&&app.saved.size===1);
    assert.ok(await original.evaluate(()=>app.learning.state.done.length===1&&app.saved.size===1));
    await mock.close();
    console.log("opt-in migration between isolated origins retained original data and survived reload.");
    // Real service worker + the staged artifact, including every media file.
    const offline=await browser.newContext({viewport:{width:390,height:844}});
    const reader=await offline.newPage();
    const local="http://127.0.0.1:8123/";
    await reader.goto(local);
    await reader.waitForFunction(()=>typeof app!=="undefined"&&app.readyForStudy&&!app.temporary&&!app.loading);
    assert.equal(await reader.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0);
    await reader.locator("#device").click();
    await reader.locator("#downloadPack").click();
    await reader.waitForFunction(()=>document.querySelector("#device").dataset.ok==="true"||
      document.querySelector("#offlineInfo").textContent.includes("下载未完成"),null,{timeout:150000});
    assert.equal(await reader.locator("#device").getAttribute("data-ok"),"true",await reader.locator("#offlineInfo").innerText());
    assert.ok(await reader.evaluate(async()=>!(await caches.keys()).some(k=>k.startsWith("tuci-speech:"))));
    await reader.evaluate(()=>app.speech.download());
    assert.ok(await reader.evaluate(()=>app.speech.state.ready));
    await offline.setOffline(true);
    await reader.goto(local+"?from=offline#try=10-11-12");
    await reader.waitForFunction(()=>typeof app!=="undefined"&&!app.loading&&app.readyForStudy&&app.session==="challenge",null,{timeout:10000});
    assert.equal(await reader.evaluate(()=>app.questions.length),3);
    for(const track of ["audio/glacier-word.mp3","audio/uk/glacier-word.mp3"]){
      const result=await reader.evaluate(async url=>{
        const r=await fetch(url,{headers:{Range:"bytes=0-1"}});
        return [r.status,(await r.arrayBuffer()).byteLength];
      },track);
      assert.deepEqual(result,[206,2]);
    }
    assert.ok(await reader.evaluate(async()=>{const im=new Image();im.src="plates/glacier.webp";await im.decode();return im.naturalWidth>0}));
    const english=await reader.evaluate(async()=>{
      await app.speech.check();
      const blob=await (await fetch("audio/photosynthesis-daily.mp3")).blob();
      return (await app.speech.recognize(blob,false,app.speaking)).text;
    });
    assert.match(english,/photosynthesis/i);
    await offline.close();
    console.log("optional full package, offline challenge, decoded picture and both accent ranges passed.");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
