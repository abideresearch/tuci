// Opening a page or a dialog and coming back online must not opt anyone in.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync(require("node:path").resolve(__dirname,"../ui/install.mjs"),"utf8");
const total=Object.keys(vm.runInNewContext(require("./offline-list.cjs")+"PACKAGE.files")).length;
async function simulate(existing){
  const nodes={},events={},actions=[];
  let registered=0,visible=false;
  const get=id=>nodes[id]??={dataset:{},setAttribute(){},addEventListener(k,f){this[k]=f}};
  const scope="https://example.org/tuci/";
  let ready=false;
  const reg={scope,addEventListener(){},active:{postMessage(action,[port]){
    actions.push(action);
    if(action==="download")ready=true;
    if(action==="remove")ready=false;
    port.postMessage({ready,saved:ready?total:0,total,downloading:false});
  }}};
  const sw={getRegistration:async()=>existing?reg:null,register:async()=>{registered++;return reg},addEventListener(){}};
  const env={window:{isSecureContext:true,addEventListener(k,f){events[k]=f}},location:{href:scope},
    document:{getElementById:id=>id==="offlineInfo"&&!visible?null:get(id),
      querySelectorAll:()=>[get("device")],addEventListener(k,f){events[k]=f}},
    matchMedia:()=>({matches:false}),words:Array(300),navigator:{onLine:true,serviceWorker:sw,userAgent:""},
    URL,setTimeout,clearTimeout,MessageChannel,openModal(){visible=true}};
  vm.runInNewContext("("+code.replace("export ","") + ")(globalThis)",env);
  const settle=()=>new Promise(resolve=>setTimeout(resolve,15));
  await settle();get("device").click();await settle();events.online();await settle();
  assert.equal(get("deviceLabel").textContent,"离线包");
  assert.match(get("offlineInfo").textContent,/直接在线学习/);
  assert.equal(get("downloadPack").disabled,false);
  assert.equal(registered,existing?1:0);
  assert.ok(actions.every(a=>a==="status"));
  await get("downloadPack").onclick();
  assert.equal(get("deviceLabel").textContent,"离线可用");
  assert.match(get("offlineInfo").textContent,/1800/);
  await get("removePack").onclick();
  events.online();await settle();
  assert.equal(get("deviceLabel").textContent,"离线包");
  assert.deepEqual(actions.filter(a=>a!=="status"),["download","remove"]);
}
(async()=>{await simulate(false);await simulate(true);console.log("Passed online default, optional download and no automatic re-download.")})().catch(e=>{console.error(e);process.exitCode=1});
