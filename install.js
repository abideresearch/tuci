// Installation, package health and upgrades never touch the learning store.
(()=>{
  const item=id=>document.getElementById(id);
  const sw=navigator.serviceWorker, enabled=!!sw&&window.isSecureContext;
  const installed=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  let registration,promptEvent,applying=false,ready=false,busy=enabled,failed=false,attempt=0;
  let home=installed(),detail="";
  const wechat=/MicroMessenger/i.test(navigator.userAgent);
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  const tip=wechat?"请点微信右上角「…」，用系统浏览器打开。":
    ios?"在 Safari 中点「分享」→「添加到主屏幕」。若显示「作为网页 App 打开」，请将它开启。":
    /Android/.test(navigator.userAgent)?"在 Chrome 菜单里选择「安装应用」或「添加到主屏幕」。":
    "电脑可用 Chrome 或 Edge 地址栏中的安装按钮。iPhone 请在 Safari 中点「分享」→「添加到主屏幕」。";
  function paint(){
    const update=!!registration?.waiting;
    const label=update?"有新版":ready?(navigator.onLine?"离线可用":"离线中"):busy?"准备中":failed?"重试离线":"离线学习";
    item("deviceLabel").textContent=label;
    item("device").setAttribute("aria-label",label+"，安装与离线学习");
    item("device").dataset.ok=ready&&!update;
    item("device").hidden=false;
    item("installLink").hidden=home;
    if(!item("offlineInfo"))return;
    item("offlineInfo").textContent=ready?`图册、短文和 ${words.length*6} 段英美音已存到本机。断网也可以看图、听写和复习。`:
      !enabled?"当前浏览器不支持离线保存，请用 Safari 或 Chrome 打开正式网址。":
      busy?"正在保存图册和音频。"+detail:"离线内容未存完整，请检查网络和可用空间后重试。"+detail;
    item("fixCache").hidden=ready||busy||!enabled;
    item("upgrade").hidden=!update;
    item("installTip").hidden=home;
    item("installNow").hidden=home||!promptEvent;
  }
  function panel(){
    openModal("安装与离线学习",`<section class="devicePanel">
      <div><img src="leaf-180.png" alt="" width="52" height="52"><b>图词 · 自然科学图册</b></div>
      <p id="offlineInfo" role="status"></p>
      <button id="fixCache" class="secondary" hidden>重新保存</button>
      <div id="upgrade" hidden><p>新版已准备好。刷新会结束当前练习，已保存的记录会保留。</p>
      <button class="primary" id="applyVersion">更新并重新打开</button></div>
      <div id="installTip"><h3>添加到主屏幕</h3><p>${tip}</p>
        <button class="primary" id="installNow" hidden>安装图词</button>
        <p>首次从桌面图标打开时请保持联网，等到显示「离线可用」。</p></div>
      <small>语音识别可能需要联网。记录保存在当前浏览器或主屏幕应用内，两者可能各自独立。清除网站数据会删除本地记录和离线内容。</small>
    </section>`);
    item("fixCache").onclick=()=>start(true);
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
    if(ready)check(false);
  }
  document.querySelectorAll('[data-act="device"]').forEach(el=>el.addEventListener("click",panel));
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;paint()});
  window.addEventListener("appinstalled",()=>{home=true;promptEvent=null;paint()});
  function check(repair){
    if(!registration?.active)return;
    const id=++attempt,channel=new MessageChannel();
    const finish=ok=>{
      clearTimeout(timer);channel.port1.close();
      if(id!==attempt)return;
      ready=!!ok;busy=false;failed=!ready;paint();
    };
    const timer=setTimeout(()=>finish(false),repair?90000:12000);
    channel.port1.onmessage=e=>finish(e.data?.ready);
    try{registration.active.postMessage(repair?"repair":"check",[channel.port2])}catch{finish(false)}
  }
  const watched=new WeakSet();
  function watch(worker){
    if(!worker||watched.has(worker))return;
    watched.add(worker);
    worker.addEventListener("statechange",()=>{
      if(worker.state==="redundant"&&!registration.active){busy=false;failed=true}
      if(worker.state==="activated")check(false);
      paint();
    });
  }
  async function start(repair=false){
    busy=true;failed=false;detail="";paint();
    try{
      const reg=await sw.register("./sw.js",{scope:"./",updateViaCache:"none"});
      if(reg!==registration)reg.addEventListener("updatefound",()=>watch(reg.installing));
      registration=reg;
      watch(reg.installing);
      if(reg.active)check(repair);
      else if(!reg.installing&&!reg.waiting){busy=false;failed=true}
      paint();
    }catch(err){
      console.warn("Offline registration failed",err.name,err.message);
      detail="（"+err.name+"）";
      busy=false;failed=true;
      if(registration?.active)check(false);
      paint();
    }
  }
  window.addEventListener("offline",paint);
  window.addEventListener("online",()=>{if(enabled&&!ready&&!busy)start(true);else paint()});
  paint();
  if(!enabled)return;
  sw.addEventListener("message",e=>{
    const d=e.data;
    if(d?.type!=="tuci:download"||e.source?.scriptURL!==new URL("./sw.js",location.href).href)return;
    detail="已保存 "+d.done+" / "+d.total+" 项。"+(d.problem?"未能保存 "+d.problem:"");
    paint();
  });
  sw.addEventListener("controllerchange",()=>{
    if(applying)location.reload();
    else check(false);
  });
  document.addEventListener("visibilitychange",()=>{
    if(!document.hidden&&registration?.active&&!busy)check(false);
  });
  start();
})();
