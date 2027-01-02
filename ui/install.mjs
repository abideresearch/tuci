export function mount(app){
// Installation, package health and upgrades never touch the learning store.
(()=>{
  const item=id=>document.getElementById(id);
  const sw=navigator.serviceWorker, enabled=!!sw&&window.isSecureContext;
  const installed=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  let registration,promptEvent,attempt=0,checking=enabled,failed=false;
  let info={ready:false,saved:0,total:0,previous:false,downloading:false};
  let home=installed(),pending="";
  const wechat=/MicroMessenger/i.test(navigator.userAgent);
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  const tip=wechat?"请点微信右上角「…」，用系统浏览器打开。":
    ios?"在 Safari 中点「分享」→「添加到主屏幕」。若显示「作为网页 App 打开」，请将它开启。":
    /Android/.test(navigator.userAgent)?"在 Chrome 菜单里选择「安装应用」或「添加到主屏幕」。":
    "电脑可用 Chrome 或 Edge 地址栏中的安装按钮。iPhone 请在 Safari 中点「分享」→「添加到主屏幕」。";
  function paint(){
    const {ready,saved,total,previous,downloading}=info;
    const busy=downloading||pending==="download"||pending==="sync";
    const readable=info.shellReady&&info.contentReady;
    const label=ready?(navigator.onLine?"离线可用":"离线中"):
      busy?(total?Math.floor(100*saved/total)+"%":"下载中"):readable?"离线可读":"离线包";
    item("deviceLabel").textContent=label;
    item("device").setAttribute("aria-label",label+"，在线学习与离线包");
    item("device").dataset.ok=ready;
    item("device").hidden=false;
    item("installLink").hidden=home;
    if(!item("offlineInfo"))return;
    const progress=total?"已保存 "+saved+" / "+total+" 项。":"";
    item("offlineInfo").textContent=!enabled?"可以直接在线学习。此浏览器不支持离线包，需要离线时请用 Safari 或 Chrome 打开。":
      checking?"正在检查本机离线包，可直接在线学习。":
      pending==="remove"?"正在移除本机离线包…":
      ready?"已保存 "+app.words.length+" 幅插图、短文和 "+app.words.length*6+" 段词卡音频，以及口语专项录音。断网也能学习。":
      busy?(pending==="pause"?"正在暂停…":"正在下载离线包，可收起面板继续学习。")+progress:
      readable?"词卡和短文可离线阅读。"+(info.missingMedia?"还有 "+info.missingMedia+" 项图片或音频待补齐。":"部分附属文件待补齐。"):
      failed?"下载未完成。请检查网络和存储空间后重试。"+progress:
      saved?"离线包还没下完。"+progress+"可以继续在线学习。":
      previous?"联网时自动使用新版。旧离线包已保留，可继续断网学习。":
      "现在可以直接在线学习。需要断网学习时再下载。下载后会自动同步更新。";
    const action=item("downloadPack");
    action.hidden=!enabled||ready||busy;
    action.disabled=checking||!!pending||!navigator.onLine;
    action.textContent=!navigator.onLine?"联网后可下载":readable?"补齐缺少的文件":saved?"继续下载":previous?"下载完整离线包":failed?"重新下载":"下载离线包";
    item("pausePack").hidden=!busy;
    item("pausePack").disabled=pending==="pause"||!info.downloading;
    item("removePack").hidden=busy||checking||!(previous||saved||ready);
    item("removePack").disabled=!!pending;
    item("packProgress").hidden=!busy&&!saved||ready;
    item("packProgress").max=total||1;
    item("packProgress").value=saved;
    item("packSize").hidden=ready||!enabled||busy;
    item("installTip").hidden=home;
    item("installNow").hidden=home||!promptEvent;
  }
  function panel(){
    app.openModal("在线学习与离线包",`<section class="devicePanel">
      <div><img src="leaf-180.png" alt="" width="52" height="52"><b>图词 · 学术词图册</b></div>
      <p id="offlineInfo" role="status"></p>
      <progress id="packProgress" aria-label="离线包下载进度" hidden></progress>
      <p id="packSize">完整离线包约 70 MB，建议用 Wi-Fi 下载。已下载的内容会尽量复用。</p>
      <div class="packActions">
        <button class="primary" data-act="close">继续学习</button>
        <button id="downloadPack" class="secondary" hidden>下载离线包</button>
        <button id="pausePack" class="secondary" hidden>暂停下载</button>
      </div>
      <button id="removePack" hidden>移除离线包，保留学习记录</button>
      <div id="installTip"><h3>添加到主屏幕</h3><p>${tip}</p>
        <button class="primary" id="installNow" hidden>安装图词</button>
        <p>添加图标不会自动下载离线包。需要离线使用时，请从主屏幕打开图词并选择下载。</p></div>
      <small>学习记录保存在当前浏览器或主屏幕应用内，两者可能各自独立。语音识别可能需要联网。</small>
    </section>`);
    item("downloadPack").onclick=()=>run("download");
    item("pausePack").onclick=()=>run("pause");
    item("removePack").onclick=()=>run("remove");
    item("installNow").onclick=async()=>{
      const p=promptEvent;promptEvent=null;
      try{await p.prompt();await p.userChoice}catch{app.toast("请使用浏览器菜单安装")}
      paint();
    };
    paint();
    if(!pending&&!checking)run("status");
  }
  document.querySelectorAll('[data-act="device"]').forEach(el=>el.addEventListener("click",panel));
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;paint()});
  window.addEventListener("appinstalled",()=>{home=true;promptEvent=null;paint()});
  let syncTried=false;
  async function run(action){
    if(!enabled||pending&&action!=="pause")return;
    if(action==="status"&&!registration&&!checking)return;
    const id=++attempt;
    if(action!=="status"){pending=action;failed=false}
    paint();
    try{
      if(!registration?.active)await connect();
      if(id!==attempt)return;
      if(!registration?.active)throw Error("No worker");
      const data=await new Promise((resolve,reject)=>{
        const channel=new MessageChannel();
        const timer=setTimeout(()=>{channel.port1.close();reject(Error("No reply"))},
          (action==="download"||action==="sync")?900000:30000);
        channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)};
        registration.active.postMessage(action,[channel.port2]);
      });
      if(id!==attempt)return;
      info=data;
      if(action!=="status"||info.ready)failed=!!data.error;
    }catch{
      if(id===attempt){failed=true;info.downloading=false}
    }finally{
      if(id===attempt){
        checking=false;pending="";paint();
        if(action==="status"&&release&&info.canSync&&info.release===release&&!syncTried&&navigator.onLine&&!navigator.connection?.saveData){
          syncTried=true;
          run("sync");
        }
        applyWhenIdle();
      }
    }
  }
  const watched=new WeakSet();
  function watch(worker){
    if(!worker||watched.has(worker))return;
    watched.add(worker);
    worker.addEventListener("statechange",()=>{
      if(worker.state==="installed"&&registration?.waiting===worker)worker.postMessage("activate");
      if(worker.state==="activated"&&!pending)run("status");
    });
  }
  async function connect(){
    const reg=await sw.register("./sw.js",{scope:"./",updateViaCache:"none"});
    if(reg!==registration)reg.addEventListener("updatefound",()=>watch(reg.installing));
    registration=reg;
    watch(reg.installing);
    reg.waiting?.postMessage("activate");
    if(!reg.active)registration=await sw.ready;
  }
  // This also works in a normal browser with no service worker or offline pack.
  const release=document.documentElement?.dataset.release;
  const entry=new URL(location.href);
  const previousAttempt=entry.searchParams.get("__tuci");
  if(previousAttempt===release&&release){
    entry.searchParams.delete("__tuci");
    history.replaceState({...history.state,tuciUpdated:Date.now()},"",entry.href);
  }
  let nextRelease="",probing=false,leaving=false,interacted=false,lastProbe=0;
  function applyWhenIdle(){
    if(!nextRelease||leaving||document.hidden||navigator.onLine===false||pending||info.downloading)return;
    if(typeof app.pendingRecords!=="undefined"&&(app.pendingRecords||!app.readyForStudy))return;
    if(typeof app.mode!=="undefined"&&(
      (app.player&&!app.player.paused)||app.training?.holding?.()||app.loading||app.modal.open||app.speech?.state.busy||app.speaking||app.capture||app.active||app.inPlace||
      (!["learn","welcome","records","home"].includes(app.mode)&&!(app.mode==="quiz"&&app.session==="challenge"&&!interacted))
    ))return;
    if(document.activeElement?.matches?.("input,textarea,select,[contenteditable=true]"))return;
    // Replace only the version tag. Keep the challenge fragment and shared URL parameters.
    const dest=new URL(location.href);
    if(typeof app.sharedHash!=="undefined"&&app.sharedHash&&app.mode==="quiz"&&app.session==="challenge")dest.hash=app.sharedHash;
    dest.searchParams.set("__tuci",nextRelease);
    leaving=true;
    location.replace(dest.href);
  }
  async function checkRelease(){
    if(!release||typeof AbortController==="undefined"||probing||leaving||document.hidden||navigator.onLine===false||!/^https?:$/.test(entry.protocol))return;
    // A second edge may still have stale HTML immediately after a switch.
    if(Date.now()-(history.state?.tuciUpdated||0)<60000)return;
    lastProbe=Date.now();
    probing=true;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),6000);
    try{
      const url=new URL("./",entry);
      url.searchParams.set("__tuci_check",Date.now());
      const response=await fetch(url,{cache:"no-store",redirect:"error",signal:controller.signal});
      if(response.status!==200)return;
      const tag=(await response.text()).match(/<html\b[^>]*\bdata-release="([a-f0-9]{16})"/i)?.[1];
      // Do not loop if an edge server still returns the previous HTML.
      if(!tag||tag===release||previousAttempt===tag){nextRelease="";return}
      nextRelease=tag;
      applyWhenIdle();
    }catch{} // Network timeouts leave the current usable page in place.
    finally{clearTimeout(timeout);probing=false}
  }
  function resume(){
    if(document.hidden)return;
    checkRelease();
    if(registration?.update&&navigator.onLine)registration.update().catch(()=>{});
    if(!checking&&!pending&&registration)run("status");
  }
  for(const event of ["click","input","keydown","submit","close"]){
    document.addEventListener(event,()=>{
      interacted=true;
      if(nextRelease)setTimeout(applyWhenIdle,0);
    },true);
  }
  document.addEventListener("tuci:saved",applyWhenIdle);
  item("player")?.addEventListener("ended",()=>setTimeout(applyWhenIdle,0));
  // A tab can stay visible through a deployment, or regain focus without
  // a visibility change. Keep the same guards for drafts, audio and quizzes.
  window.addEventListener("focus",()=>{
    if(Date.now()-lastProbe>=30000)checkRelease();
  });
  if(release&&!navigator.connection?.saveData)window.setInterval?.(()=>{
    if(Date.now()-lastProbe>=60000)checkRelease();
  },5*60*1000);
  document.addEventListener("visibilitychange",resume);
  window.addEventListener("pageshow",e=>{if(e.persisted)resume()});
  checkRelease();

  window.addEventListener("offline",paint);
  window.addEventListener("online",()=>{syncTried=false;paint();resume()});
  paint();
  if(!enabled)return;
  sw.addEventListener("message",e=>{
    const d=e.data;
    if(d?.type!=="tuci:download"||e.source?.scriptURL!==new URL("./sw.js",location.href).href)return;
    if(d.finished){if(!pending)run("status");return}
    info={...info,downloading:true,saved:d.done,total:d.total};
    paint();
  });
  sw.addEventListener("controllerchange",()=>{
    if(!pending)run("status");
  });

  // A first visit needs no service worker or offline manifest. Only look for
  // an existing registration so previous installs can upgrade in place.
  sw.getRegistration("./").then(reg=>{
    if(reg?.scope===new URL("./",location.href).href)return run("status");
    checking=false;paint();
  }).catch(()=>{checking=false;paint()});
})();
}
