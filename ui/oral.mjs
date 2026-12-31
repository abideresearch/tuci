export function mount(app){
const {Language, Voice}=app;
app.speaking=null; app.capture=null;
function releaseVoice(){
  app.capture?.cancel();
  app.capture=null;app.speaking=null;
}
function speak(part="word",blind=false){
  releaseVoice();app.silence();
  const word=app.words[app.index],describe=part==="describe",text=describe?word.discussion.sample:part==="word"?word.id:word[part][0];
  app.speaking={word,text,part,blind};
  app.capture=Voice.create(window,voiceFeedback);
  const voice=Language.accents[app.accent].name;
  app.openModal(describe?"看图说英语":"开口练习",`<section class="speech">
    ${describe?`<div class="describe"><img src="${app.plateURL(word)}" width="178" height="178" alt="本课插图"><p lang="en">${word.discussion.ask}</p>
      <small>先描述画面，再说说原因或结果。尝试说一到两句。</small>
      <details><summary>需要一点线索</summary><p lang="en">${word.id} · ${word.cue}</p></details>
      <details><summary>看看参考说法</summary><p lang="en">${text}</p></details></div>`:`
    <div class="switcher">${[["word","读单词"],["daily","读短句"],["repeat","听句复述"]].map(([id,label])=>
    `<button data-act="voiceMode" data-part="${id}" aria-pressed="${blind?id==="repeat":part===id}">${label}</button>`).join("")}</div>
    ${blind?`<p class="dictate">先听一句，试着原样说出来。</p>
      <div class="voiceChoice"><button data-act="voiceMode" data-part="repeat" aria-pressed="${part==="daily"}">短句</button>
      <button data-act="voiceMode" data-part="long" aria-pressed="${part==="lecture"}">讲座挑战</button></div>`:""}
    <p id="speakText" class="${part==="word"?"spokenWord":"spokenLine"}" lang="en" ${blind?"hidden":""}>${text}</p>
    <div class="demos"><button data-play="${part}" title="听示范" class="secondary">${app.icon("speaker")}听${voice}示范</button>
      ${blind?'<button data-act="revealSpoken">显示原句</button>':'<button data-act="voiceAccent">切换为'+(app.accent==="us"?"英音":"美音")+'</button>'}</div>
    <p class="coach" ${part!=="word"?"hidden":""}>${word.coach}</p>
    `}
    ${blind?`<p class="repeatGuide" id="repeatGuide">第一步　先听完整示范，尽量逐字复述。<br>第二步　录下自己的声音，再对照原句。</p>`:""}
    <div class="lab"><div class="demos">
      ${app.capture.local?`<button class="primary" id="talk" data-act="record" ${blind?"disabled":""}>${app.icon("mic")}开始录音</button>`:""}
      <button id="playBack" class="secondary" data-act="myVoice" hidden>${app.icon("play")}回听自己</button>
      <button class="primary" id="stop" data-act="stopVoice" hidden>停止</button></div>
      <p id="voiceStatus" role="status">${app.capture.local?"本机录音仅供回听，关闭练习即清除。":"当前环境无法录音，请在 Safari 或 Chrome 打开并允许麦克风。"}</p></div>
    ${!describe&&app.course.recognition&&app.capture.canRecognize?`<details class="optIn"><summary>语音识别 · 核对朗读内容</summary>
    <p>需要另读一遍。浏览器可能将声音传给其识别服务。只核对用词和顺序，不评口音。图词不保存录音和识别原文。</p>
    <button class="secondary" data-act="recognize" ${blind?"disabled":""}>同意并开始识别</button></details>`:describe||!app.course.recognition?"":
      '<p class="smallNote">此浏览器不支持自动识别。可以对照示范自行练习。</p>'}
    <div id="heard" aria-live="polite"></div>
    ${describe||blind?`<div id="selfCheck" class="selfCheck" hidden>
      <strong>回听后自己核对</strong>
      <label><input type="checkbox"> ${describe?"说出了目标词":"关键词没有遗漏"}</label>
      <label><input type="checkbox"> ${describe?"用完整句说明了画面":"语序和小词都对上了"}</label>
      <small>自查只供本次练习参考，不计分。</small></div>`:""}
    <button data-act="close" class="backCard">完成，回到词卡</button>
  </section>`);
}
function voiceFeedback(kind,value){
  if(!app.speaking)return;
  const busy=kind==="busy",status=app.$("#voiceStatus");
  app.modal.querySelectorAll(".speech button:not(#stop):not([data-act=close])").forEach(el=>el.disabled=busy);
  app.$("#stop").hidden=!busy;
  if(app.$("#talk"))app.$("#talk").hidden=busy;
  status.textContent=value;
  if(busy||kind==="error")return;
  const {text,part,word}=app.speaking;
  const event={type:part==="describe"?"describe":"voice",part,id:word.id,time:Date.now(),accent:app.accent,mode:kind,blind:app.speaking.blind,assisted:!!app.speaking.revealed};
  if(app.$("#selfCheck")){
    app.$("#selfCheck").hidden=kind!=="clip";
    for(const box of app.modal.querySelectorAll("#selfCheck input"))box.checked=false;
  }
  if(kind==="clip"){
    app.speaking.clip=value;
    app.$("#playBack").hidden=false;
    app.$("#talk").textContent="重新录音";
    status.textContent=part==="describe"?"录好了。回听时留意是否用到了目标词，句子是否完整。":"录好了。对照示范听听哪里不同。";
  }else{
    const result=Voice.compare(text,value);
    event.matches=result.count;event.total=result.length;
    status.textContent=result.exact?"识别内容与示范一致。":"有些词没有匹配，可能是识别偏差。";
    const heard=app.$("#heard");
    heard.textContent="识别到的内容 · "+value;
    if(result.missing.length)heard.textContent+="\n再听一听 · "+result.missing.slice(0,3).join(" / ");
    if(result.extra.length)heard.textContent+="\n额外识别到 · "+result.extra.slice(0,3).join(" / ");
    app.$("#speakText").hidden=false;
    const reveal=app.$('[data-act="revealSpoken"]');if(reveal)reveal.textContent="隐藏原句";
  }
  app.transact(()=>app.journal.append(event));
}
function voiceAction(b){
  const {act,part}=b.dataset;
  if(act==="speak"){speak();return true}
  if(!app.speaking)return false;
  if(app.speaking.blind&&!app.speaking.heard&&["recognize","record"].includes(act)){
    app.toast("请先听完一次示范。");return true;
  }
  const limit=app.speaking.part==="word"?7000:app.speaking.part==="daily"?15000:30000;
  switch(act){
    case "voiceMode":if(part==="repeat"&&app.speaking.blind&&app.speaking.part==="daily")return true;
      speak(part==="long"?"lecture":part==="repeat"?"daily":part,part==="repeat"||part==="long");break;
    case "voiceAccent":app.selectAccent(app.accent==="us"?"uk":"us");speak(app.speaking.part,app.speaking.blind);break;
    case "revealSpoken":app.speaking.revealed=true;app.$("#speakText").hidden=!app.$("#speakText").hidden;
      b.textContent=app.$("#speakText").hidden?"显示原句":"隐藏原句";break;
    case "record":app.silence();app.$("#heard").textContent="";app.capture.record(limit);break;
    case "stopVoice":app.capture.stop();break;
    case "myVoice":app.silence();app.player.src=app.speaking.clip;app.player.playbackRate=1;
      app.player.play().catch(()=>app.toast("回听失败，请重新录音。"));break;
    case "recognize":if(!app.course.recognition)break;if(window.navigator?.onLine===false){app.toast("离线时请用本机录音和回听。");break}app.silence();app.$("#heard").textContent="";app.capture.recognize(Language.accents[app.accent].lang,limit);break;
    default:return false;
  }
  return true;
}
app.modal.addEventListener?.("close",()=>{if(app.speaking&&!app.modal.open){app.silence();releaseVoice()}});
window.addEventListener("pagehide",()=>{app.silence();releaseVoice();if(app.modal.open)app.closePanel()});

Object.assign(app,{releaseVoice, speak, voiceFeedback, voiceAction});
}
