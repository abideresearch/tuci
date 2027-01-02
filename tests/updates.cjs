// Exercise an old page in both ordinary browsers and home-screen installations.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync(require("node:path").join(__dirname,"../ui/install.mjs"),"utf8");
const old="0123456789abcdef",next="abcdef0123456789";
const root="https://example.org/tuci/";
function open({worker=false,release=old,live=next,mode="learn",url=root,canSync=false,saveData=false}={}){
  const events={},requests=[],actions=[],dest=[],nodes={};
  const listen=(name,fn)=>{events[name]=fn};
  const item=id=>nodes[id]??={dataset:{},setAttribute(){},addEventListener:listen};
  let cleaned="";
  const reg={scope:root,addEventListener(){},update:async()=>{},active:{postMessage(action,[port]){
    actions.push(action);
    port.postMessage({release,canSync:action==="status"&&canSync,ready:action==="sync",saved:0,total:2121});
  }}};
  const sw={getRegistration:async()=>reg,register:async()=>reg,addEventListener:listen};
  let time=Date.now();
  const env={
    Date:{now:()=>time},
    mode,session:"challenge",sharedHash:"#try=10-11-12",modal:{open:false},active:null,speaking:null,capture:null,inPlace:null,
    navigator:{onLine:true,userAgent:"",connection:{saveData},serviceWorker:worker?sw:undefined},
    document:{documentElement:{dataset:{release}},getElementById:item,querySelectorAll:()=>[],addEventListener:listen},
    window:{isSecureContext:true,addEventListener:listen,setInterval(fn,ms){events.tick=()=>{time+=ms;fn()}}},history:{replaceState:(_,__,u)=>{cleaned=u}},
    location:{href:url,replace:u=>dest.push(u)},words:Array(300),matchMedia:()=>({matches:false}),
    URL,MessageChannel,AbortController,Response,setTimeout,clearTimeout,
    fetch:async(u,opts)=>{
      requests.push([String(u),opts.cache]);
      if(live==="error")throw Error("offline");
      if(!live)return new Response("Portal");
      return new Response('<html lang="zh-Hans" data-release="'+live+'">');
    }
  };
  vm.runInNewContext("("+code.replace("export ","") + ")(globalThis)",env);
  return {env,events,requests,actions,dest,cleaned:()=>cleaned};
}
const settle=()=>new Promise(r=>setTimeout(r,25));
(async()=>{
  const audio=open();
  audio.env.player={paused:false};
  await settle();assert.equal(audio.dest.length,0);
  audio.env.player.paused=true;audio.env.training={holding:()=>true};
  audio.events.ended();await settle();assert.equal(audio.dest.length,0);
  audio.env.training={holding:()=>false};audio.events.ended();await settle();
  assert.equal(audio.dest.length,1);
  const normal=open({url:root+"?from=chat#try=1-2-3"});
  await settle();
  assert.equal(normal.dest[0],root+"?from=chat&__tuci="+next+"#try=1-2-3");
  assert.equal(normal.requests[0][1],"no-store");
  assert.match(normal.requests[0][0],/\/tuci\/\?__tuci_check=/);
  assert.equal(normal.actions.length,0);
  const arrived=open({url:normal.dest[0],release:next});
  await settle();
  assert.equal(arrived.cleaned(),root+"?from=chat#try=1-2-3");assert.equal(arrived.dest.length,0);
  const challenge=open({mode:"quiz"});
  await settle();assert.ok(challenge.dest[0].endsWith("#try=10-11-12"));
  for(const opts of [{url:normal.dest[0]},{live:old},{live:"error"},{live:""}]){
    const app=open(opts);await settle();
    app.events.online();app.events.pageshow({persisted:true});await settle();
    assert.equal(app.dest.length,0);
  }
  for(const busy of [{mode:"reading"},{mode:"paper"},{mode:"quiz",session:"normal"},{speaking:{}},{active:{}},{inPlace:{}},{modal:{open:true}}]){
    const app=open();Object.assign(app.env,busy);await settle();
    assert.equal(app.dest.length,0);
    Object.assign(app.env,{mode:"learn",speaking:null,active:null,inPlace:null,modal:{open:false}});
    app.events.click();await settle();
    assert.equal(app.dest.length,1);
  }
  const idle=open({live:old});
  await settle();
  idle.events.focus();assert.equal(idle.requests.length,1);
  idle.env.fetch=async()=>new Response('<html data-release="'+next+'">');
  idle.env.document.hidden=true;idle.events.tick();await settle();
  assert.equal(idle.dest.length,0);
  idle.env.document.hidden=false;idle.events.tick();await settle();
  assert.equal(idle.dest.length,1);
  assert.equal(open({saveData:true,live:old}).events.tick,undefined);
  const restored=open();restored.env.document.hidden=true;await settle();
  assert.equal(restored.dest.length,0);restored.env.document.hidden=false;
  restored.events.visibilitychange();await settle();assert.equal(restored.dest.length,1);
  for(const [canSync,saveData,expected] of [[false,false,0],[true,true,0],[true,false,1]]){
    const app=open({worker:true,canSync,saveData,live:old});await settle();
    assert.equal(app.actions.filter(x=>x==="sync").length,expected);
    assert.ok(!app.actions.includes("download"));
  }
  console.log("Passed automatic launch, resume, stale-edge guard, challenge links, active exercises and opt-in pack upgrades.");
})().catch(err=>{console.error(err);process.exitCode=1});
