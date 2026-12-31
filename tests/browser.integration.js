// Run against a clean, temporary browser profile and local server only.
const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const errors=[];
    const context=await browser.newContext({viewport:{width:390,height:844}});
    async function open(){
      const page=await context.newPage();
      page.on("pageerror",e=>errors.push(e.message));
      await page.goto("http://127.0.0.1:8123/");
      await page.waitForFunction(()=>readyForStudy&&!temporary,null,{timeout:10000});
      return page;
    }
    const [a,b]=await Promise.all([open(),open()]);
    const click=(page,act)=>page.locator('[data-act="'+act+'"]:visible').first().click({timeout:5000});
    await click(b,"next");
    await b.waitForFunction(()=>index===1);
    await Promise.all([a,b].map(async p=>{
      await click(p,"complete");
      await p.waitForFunction(()=>learning.state.done.length>0);
    }));
    const page=await open();
    assert.equal(await page.evaluate(()=>learning.state.done.length),2);
    await click(page,"paper");await click(page,"listSheet");await click(page,"close");
    await page.locator("#sheetForm").waitFor();
    const solutions=await page.evaluate(()=>questions.map(q=>q.answer));
    for(const [n,value] of solutions.entries())await page.locator("#line"+n).fill(value);
    await page.locator("#sheetForm button.primary").click();
    await page.locator(".finish").waitFor({timeout:5000});
    assert.match(await page.locator("main").innerText(),/独立写对 0/);
    await click(page,"records");
    await page.locator('[data-act="exportBackup"]').waitFor();
    assert.equal(await page.evaluate(()=>Repository.decode(Repository.encode(repo.snapshot()))["tuci.v2.learning"].done.length),2);
    assert.ok(await page.locator("#temporary").isHidden());
    assert.deepEqual(errors,[]);
    console.log("Chrome: parallel tabs, saved progress, mobile paper, answer exposure, records and backup passed.");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
