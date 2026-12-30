// Installation, package health and upgrades never touch the learning store.
(()=>{
  const item=id=>document.getElementById(id);
  const sw=navigator.serviceWorker, enabled=!!sw&&window.isSecureContext;
  const installed=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  let registration,promptEvent,applying=false,attempt=0,checking=enabled,failed=false;
  let info={ready:false,saved:0,total:0,previous:false,downloading:false};
  let home=installed(),pending="";
  const wechat=/MicroMessenger/i.test(navigator.userAgent);
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  const tip=wechat?"请点微信右上角「…」，用系统浏览器打开。":
    ios?"在 Safari 中点「分享」→「添加到主屏幕」。若显示「作为网页 App 打开」，请将它开启。":
    /Android/.test(navigator.userAgent)?"在 Chrome 菜单里选择「安装应用」或「添加到主屏幕」。":
    "电脑可用 Chrome 或 Edge 地址栏中的安装按钮。iPhone 请在 Safari 中点「分享」→「添加到主屏幕」。";
  function paint(){
    const update=!!registration?.waiting;
    const {ready,saved,total,previous,downloading}=info;
    const busy=downloading||pending==="download";
    const label=update?"有新版":ready?(navigator.onLine?"离线可用":"离线中"):
      busy?(total?Math.floor(100*saved/total)+"%":"下载中"):"离线包";
    item("deviceLabel").textContent=label;
    item("device").setAttribute("aria-label",label+"，在线学习与离线包");
    item("device").dataset.ok=ready&&!update;
    item("device").hidden=false;
    item("installLink").hidden=home;
    if(!item("offlineInfo"))return;
    const progress=total?"已保存 "+saved+" / "+total+" 项。":"";
    item("offlineInfo").textContent=!enabled?"可以直接在线学习。此浏览器不支持离线包，需要离线时请用 Safari 或 Chrome 打开。":
      checking?"正在检查本机离线包，可直接在线学习。":
      pending==="remove"?"正在移除本机离线包…":
      ready?"已保存 "+words.length+" 幅插图、短文和 "+words.length*6+" 段英美音频。断网也能学习。":
      busy?(pending==="pause"?"正在暂停…":"正在下载离线包，可收起面板继续学习。")+progress:
      failed?"下载未完成。请检查网络和存储空间后重试。"+progress:
      saved?"离线包还没下完。"+progress+"可以继续在线学习。":
      previous?"已保留旧版缓存。新版可直接在线学习，需要断网使用新版时再下载。":
      "现在可以直接在线学习。只有想断网使用时，才需要下载整套图文和音频。";
    const action=item("downloadPack");
    action.hidden=!enabled||ready||busy||update;
    action.disabled=checking||!!pending||!navigator.onLine;
    action.textContent=!navigator.onLine?"联网后可下载":saved?"继续下载":previous?"更新离线包":failed?"重新下载":"下载离线包";
    item("pausePack").hidden=!busy;
    item("pausePack").disabled=pending==="pause"||!info.downloading;
    item("removePack").hidden=busy||checking||!(previous||saved||ready);
    item("removePack").disabled=!!pending;
    item("packProgress").hidden=!busy&&!saved||ready;
    item("packProgress").max=total||1;
    item("packProgress").value=saved;
    item("packSize").hidden=ready||!enabled||busy||update;
    item("upgrade").hidden=!update;
    item("installTip").hidden=home;
    item("installNow").hidden=home||!promptEvent;
  }
  function panel(){
    openModal("在线学习与离线包",`<section class="devicePanel">
      <div><img src="leaf-180.png" alt="" width="52" height="52"><b>图词 · 学术词图册</b></div>
      <p id="offlineInfo" role="status"></p>
      <progress id="packProgress" aria-label="离线包下载进度" hidden></progress>
      <p id="packSize">完整离线包约 70 MB，建议使用 Wi-Fi 下载。</p>
      <div class="packActions">
        <button class="primary" data-act="close">继续学习</button>
        <button id="downloadPack" class="secondary" hidden>下载离线包</button>
        <button id="pausePack" class="secondary" hidden>暂停下载</button>
      </div>
      <button id="removePack" hidden>移除离线包，保留学习记录</button>
      <div id="upgrade" hidden><p>网页版已更新。重新打开会结束当前练习，已保存的记录会保留。</p>
      <button class="primary" id="applyVersion">更新并重新打开</button></div>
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
      try{await p.prompt();await p.userChoice}catch{toast("请使用浏览器菜单安装")}
      paint();
    };
    item("applyVersion").onclick=()=>{
      if(!registration?.waiting)return;
      applying=true;
      registration.waiting.postMessage("activate");
    };
    paint();
    if(!pending&&!checking)run("status");
  }
  document.querySelectorAll('[data-act="device"]').forEach(el=>el.addEventListener("click",panel));
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;paint()});
  window.addEventListener("appinstalled",()=>{home=true;promptEvent=null;paint()});
  async function run(action){
    if(!enabled||pending&&action!=="pause")return;
    if(action==="status"&&!registration&&!checking)return;
    const id=++attempt;
    if(action!=="status"){pending=action;failed=false}
    paint();
    try{
      if(!registration?.active)await connect();
      if(!registration?.active)throw Error("No worker");
      const data=await new Promise((resolve,reject)=>{
        const channel=new MessageChannel();
        const timer=setTimeout(()=>{channel.port1.close();reject(Error("No reply"))},
          action==="download"?900000:30000);
        channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)};
        registration.active.postMessage(action,[channel.port2]);
      });
      if(id!==attempt)return;
      info=data;
      if(action!=="status"||info.ready)failed=!!data.error;
    }catch{
      if(id===attempt){failed=true;info.downloading=false}
    }finally{
      if(id===attempt){checking=false;pending="";paint()}
    }
  }
  const watched=new WeakSet();
  function watch(worker){
    if(!worker||watched.has(worker))return;
    watched.add(worker);
    worker.addEventListener("statechange",()=>paint());
  }
  async function connect(){
    const reg=await sw.register("./sw.js",{scope:"./",updateViaCache:"none"});
    if(reg!==registration)reg.addEventListener("updatefound",()=>watch(reg.installing));
    registration=reg;
    watch(reg.installing);
    if(!reg.active)registration=await sw.ready;
  }
  window.addEventListener("offline",paint);
  window.addEventListener("online",()=>{paint();if(!pending)run("status")});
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
    if(applying)location.reload();
    else if(!checking&&!pending)run("status");
  });
  document.addEventListener("visibilitychange",()=>{
    if(!document.hidden&&!pending&&!checking)run("status");
  });
  // A first visit needs no service worker or offline manifest. Only look for
  // an existing registration so previous installs can upgrade in place.
  sw.getRegistration("./").then(reg=>{
    if(reg?.scope===new URL("./",location.href).href)return run("status");
    checking=false;paint();
  }).catch(()=>{checking=false;paint()});
})();
