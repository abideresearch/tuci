// The optional cache survives site releases. No model fetch during boot or recording.
export function mount(app){
  const pack=app.SpeechPack;
  let supported=false;
  try{
    supported=!!(app.course.recognition&&window.isSecureContext&&window.caches&&window.Worker&&
      window.crypto?.subtle&&window.DecompressionStream&&window.OfflineAudioContext&&window.WebAssembly&&
      navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
  }catch{}
  if(!supported){app.speech=null;return}
  const root=new URL("./",window.location.href);
  const prefix="tuci-speech:"+root.href+":",cacheName=prefix+pack.version;
  const parts=pack.items.map(p=>({...p,url:new URL(p.name,root).href}));
  const total=parts.reduce((n,p)=>n+p.bytes,0);
  let current=null,worker=null,idle,interrupt;
  const state={ready:false,busy:false,saved:0,total,note:"",checked:false};
  function paint(){app.paintSpeech?.()}
  function dispose(){
    clearTimeout(idle);
    worker?.terminate();worker=null;
    interrupt?.();interrupt=null;
  }
  async function check(){
    if(current)return;
    try{
      const keys=await caches.has(cacheName)?await (await caches.open(cacheName)).keys():[];
      if(current)return;
      const have=new Set(keys.map(k=>k.url));
      state.saved=parts.reduce((n,p)=>n+(have.has(p.url)?p.bytes:0),0);
      state.ready=state.saved===total;
      if(!state.ready)dispose();
    }catch{state.ready=false;state.note="此浏览器无法保存语音包，仍可回听。"}
    state.checked=true;paint();
  }
  function pause(){current?.abort()}
  async function remove(){
    if(current)return;
    dispose();
    state.ready=false;state.busy=true;paint();
    try{
      for(const key of await caches.keys())if(key.startsWith(prefix))await caches.delete(key);
      state.note="识别包已删除，学习记录已保留。";
    }catch{state.note="未能删除，请检查浏览器存储设置。"}
    finally{state.busy=false;await check()}
  }
  async function valid(bytes,item){
    if(bytes.byteLength!==item.bytes)return false;
    const sum=await crypto.subtle.digest("SHA-256",bytes);
    return Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,"0")).join("")===item.sha256;
  }
  async function download(){
    if(current||state.busy)return;
    const run=current=new AbortController();
    dispose();
    Object.assign(state,{busy:true,ready:false,saved:0,note:"正在检查识别包…"});paint();
    try{
      const cache=await caches.open(cacheName);
      for(const p of parts){
        if(run.signal.aborted)throw Error();
        let buf=await (await cache.match(p.url))?.arrayBuffer();
        if(!buf||!await valid(buf,p)){
          if(buf)await cache.delete(p.url);
          // GitHub Pages serves the source tree. Only the production build has the shards.
          const url=root.hostname==="abideresearch.github.io"?new URL(p.name,app.course.origin):p.url;
          const timer=setTimeout(()=>run.abort("timeout"),90000);
          try{
            state.note="正在下载英语识别包…";paint();
            const r=await fetch(url,{cache:"no-store",redirect:"error",credentials:"omit",signal:run.signal});
            if(!r.ok||!await valid(buf=await r.arrayBuffer(),p))throw Error("validation");
          }finally{clearTimeout(timer)}
          if(run.signal.aborted)throw Error();
          await cache.put(p.url,new Response(buf));
        }
        if(p.role==="runtime"&&!WebAssembly.validate(buf)){
          await cache.delete(p.url);
          throw Error("unsupported");
        }
        state.saved+=p.bytes;paint();
      }
      state.note="";
    }catch(error){
      state.note=error.message==="unsupported"?"设备不支持此识别引擎，可继续录音回听。":
        error.name==="QuotaExceededError"?"存储空间不足。请释放空间后继续。":
        run.signal.aborted&&run.signal.reason!=="timeout"?"已暂停，已下载的部分会保留。":"未能完成下载，请联网后继续。";
    }finally{
      current=null;state.busy=false;await check();
    }
  }
  async function recognize(blob,single,session){
    let audio;
    try{audio=await new OfflineAudioContext(1,1,16000).decodeAudioData(await blob.arrayBuffer())}
    catch{return {text:"",duration:0,notice:"无法解码这段录音，请回听原声。"}}
    if((app.speaking!==session&&app.training?.current()!==session)||!state.ready)throw Error("closed");
    const notice=audio.duration>35?"超过 35 秒，仅支持回听。":audio.sampleRate!==16000?"设备采样率不兼容，请回听原声。":audio.duration<0.25?"录音太短，请再试一次。":"";
    if(notice)return {text:"",duration:audio.duration,notice};
    const margin=single?8000:0;
    const pcm=new Float32Array(audio.length+2*margin);
    for(let c=0;c<audio.numberOfChannels;c++){
      const samples=audio.getChannelData(c);
      for(let i=0;i<samples.length;i++)pcm[i+margin]+=samples[i]/audio.numberOfChannels;
    }
    clearTimeout(idle);
    const release=document.documentElement.dataset.release;
    worker??=new Worker(new URL("speech-worker.js?v="+release,root));
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(dispose,25000);
      interrupt=()=>{clearTimeout(timer);reject(Error("unavailable"))};
      worker.onerror=worker.onmessageerror=dispose;
      worker.onmessage=({data})=>{
        if(data.failed){dispose();return}
        clearTimeout(timer);interrupt=null;
        idle=setTimeout(dispose,45000);
        resolve({text:data.text,duration:audio.duration});
      };
      try{worker.postMessage({cacheName,parts,pcm},[pcm.buffer])}catch{dispose()}
    });
  }
  app.speech={state,version:pack.version,check,download,pause,remove,recognize,dispose};
}
