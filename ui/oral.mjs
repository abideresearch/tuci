export function mount(app){
const {Language,Voice,speech}=app;
app.speaking=null;app.capture=null;
let localOff=false;
function releaseVoice(){
  if(app.speaking){
    app.$("#heard")?.replaceChildren?.();
    app.player.removeAttribute("src");
  }
  app.capture?.cancel();
  speech?.dispose();
  app.capture=null;app.speaking=null;
}
function paintSpeech(){
  const box=app.$("#speechPack");
  if(!box||!speech||!app.speaking)return;
  const {ready,busy,saved,total,note,checked}=speech.state;
  const size=(total/1048576).toFixed(1);
  const state=busy?"正在准备":ready?"已下载":saved?"已暂停":size+" MiB";
  const controls=busy?'<button data-act="pauseSpeech">暂停</button>':
    `<button data-act="getSpeech">${ready?"校验并修复":saved?"继续下载":"下载英语包"}</button>
    ${saved?'<button data-act="removeSpeech">删除语音包</button>':""}`;
  box.innerHTML=`<summary>本机英语识别 <span>${checked?state:"检查中"}</span></summary>
    <p>可选 · ${size} MiB。只下载模型，声音不上传。断网重开网页还需另存图册离线包。</p>
    ${busy||saved&&!ready?`<progress max="${total}" value="${saved}"></progress> 已保存 ${(saved/1048576).toFixed(1)} MiB`:""}
    <div class="packButtons">${checked?controls:""}</div><p role="status">${note}</p>`;
  const on=ready&&!localOff;
  app.$("#oralBadge").textContent=on?"本机核对已开启":"仅录音回听";
  const toggle=app.$("#oralToggle");
  toggle.hidden=!ready;toggle.textContent=on?"只回听":"开启本机核对";
  for(const b of box.querySelectorAll("button"))b.disabled=!!app.speaking.busy;
}
function speak(part="daily",blind=false){
  releaseVoice();app.silence();
  const word=app.words[app.index],describe=part==="describe",recall=part==="recall";
  const text=describe?word.discussion.sample:recall||part==="word"?word.id:word[part][0];
  const session=app.speaking={word,text,part,blind,describe,recall};
  app.capture=Voice.create(window,(kind,v)=>{if(app.speaking===session)voiceFeedback(kind,v)});
  const voice=Language.accents[app.accent].name;
  const track=(name,label,slow=false)=>`<button data-play="${name}" ${slow?'data-rate="slow"':""}>${app.icon("speaker")}${label}</button>`;
  const mode=blind?"repeat":part;
  const tabs=[["daily","跟读"],["repeat","复述"],["describe","看图说"],["recall","无图说"]];
  app.openModal("开口练习",`<section class="speech">
    <div class="switcher oralTabs">${tabs.map(([id,label])=>`<button data-act="voiceMode" data-part="${id}" aria-pressed="${mode===id||id==="daily"&&["word","lecture"].includes(mode)}">${label}</button>`).join("")}</div>
    ${describe||recall?`<div class="describe ${recall?"noPlate":""}">
      ${describe?`<img src="${app.plateURL(word)}" width="150" height="150" alt="本课插图"><p lang="en">${word.discussion.ask}</p>`:`<small>根据英文释义，回想这个词</small><p lang="en">${word.definition}</p>`}
      <small>${describe?"用一两句英语描述画面，试着用上刚学的词。":"试着说完整句子，例如 The word is …"}</small>
      <details data-clue><summary>需要一点线索</summary><p lang="en">${recall?word.id[0]+"… · "+word.id.length+" letters":word.id+" · "+word.cue}</p></details>
      <details data-clue><summary>${recall?"查看答案":"看看参考说法"}</summary><p lang="en">${text}</p>${track("word","听目标词")}</details></div>`:`
    <div class="voiceChoice">${(blind?[["repeat","日常短句"],["long","讲座挑战"]]:[["daily","日常短句"],["academic","学术例句"],["word","单词"]]).map(([id,label])=>
      `<button data-act="voiceMode" data-part="${id}" aria-pressed="${(id==="long"||id==="academic"?"lecture":id==="repeat"?"daily":id)===part}">${label}</button>`).join("")}</div>
    ${blind?'<p class="dictate" id="repeatGuide">先听完整示范，再用自己的话复述。</p>':""}
    <p id="speakText" class="${part==="word"?"spokenWord":"spokenLine"}" lang="en" ${blind?"hidden":""}>${text}</p>
    <div class="demos modelAudio">${track(part,"听"+voice)}${track(part,"0.8 倍",true)}
    ${blind?'<button data-act="revealSpoken">显示原句</button>':'<button data-act="voiceAccent">切换为'+(app.accent==="us"?"英音":"美音")+'</button>'}</div>
    ${part==="word"?`<p class="coach">${word.coach}</p>`:""}`}
    <div class="lab">
      ${speech?'<div class="localState"><span id="oralBadge">仅录音回听</span><button data-act="toggleLocal" id="oralToggle" hidden></button></div>':""}
      <div class="demos">
      ${app.capture.local?`<button class="primary" id="talk" data-act="record" ${blind?"disabled":""}>${app.icon("mic")}开始录音</button>`:""}
      <button id="playBack" class="secondary" data-act="myVoice" hidden>回听自己</button>
      <button class="primary" id="stop" data-act="stopVoice" hidden>停止</button></div>
      <p id="voiceStatus" role="status">${app.capture.local?"录音仅留在本机，关闭练习后清除。":"此环境无法录音。请在 Safari 或 Chrome 允许麦克风访问。"}</p></div>
    <div id="heard" aria-live="polite" hidden></div>
    <div id="selfCheck" hidden>
      <strong>回听后自己核对</strong>
      <p>${describe||recall?"用上了目标词，意思也表达清楚了吗？":blind?"主要意思和关键词都说到了吗？":"哪些地方值得再听一次？"}</p>
      <div class="voiceChoice"><button data-act="rateVoice" data-level="again">想再练</button><button data-act="rateVoice" data-level="clear">说清楚了</button></div>
      <small id="rated">只记录练习，不影响错词和复习间隔。</small>
    </div>
    ${speech?'<details id="speechPack" class="optIn"></details>':app.capture.local&&app.course.recognition?'<p class="smallNote">此环境暂不支持离线识别，可以录音回听。</p>':""}
    ${!describe&&!recall&&app.course.recognition&&app.capture.canRecognize?`<details class="optIn"><summary>其他方式 · 浏览器识别</summary>
      <p>另读一遍。浏览器可能向其服务商发送声音，图词不会自动切换到此方式。</p>
      <button class="secondary" data-act="recognize" ${blind?"disabled":""}>同意并开始识别</button></details>`:""}
    <button data-act="close" class="backCard">完成，回到词卡</button>
  </section>`);
  for(const clue of app.modal.querySelectorAll("[data-clue]"))clue.ontoggle=()=>{if(clue.open)session.revealed=true};
  paintSpeech();speech?.check();
}
function controls(busy,processing=false){
  app.speaking.busy=busy;
  app.modal.querySelectorAll(".speech button:not(#stop):not([data-act=close])").forEach(el=>el.disabled=busy);
  app.$("#stop").hidden=!busy||processing;
  if(app.$("#talk"))app.$("#talk").hidden=busy;
  if(speech&&app.$("#speechPack"))paintSpeech();
}
function feedback(s,transcript,event){
  const {word,part,blind,describe,recall}=s;
  const r=Voice.evaluate(word.id,s.text,transcript);
  const open=describe||recall;
  if(!open){event.matches=r.count;event.total=r.length;event.coverage=r.coverage}
  event.targetDetected=r.empty||r.ambiguous?null:r.detected;
  const heard=app.$("#heard");
  heard.hidden=false;heard.replaceChildren();
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;heard.append(el);return el};
  add("strong",r.empty?"这次没有听清":r.detected?"听到了目标词 · "+word.id:r.ambiguous?"听起来像同音词，试试放进句子":r.variant?"听到了相关词形":"暂未识别到目标词");
  if(!r.empty)add("p",transcript).lang="en";
  if(r.empty||part==="word"&&!r.detected)add("small","可以说 The word is …，或改用短句再练一次。");
  else if(open||blind)add("small","可以有不同说法。回听一下，检查意思是否表达完整。");
  else if(r.exact)add("small","识别文字与示范一致。");
  else if(r.missing.length)add("small","对照原句再听 · "+r.missing.slice(0,3).join(" / "));
  else add("small","有额外的词，可以对照示范再听一次。");
  if(!open&&!r.empty){
    app.$("#speakText").hidden=false;
    const reveal=app.$('[data-act="revealSpoken"]');
    if(reveal){s.revealed=true;reveal.textContent="隐藏原句"}
  }
  if(part!=="word"&&(!open||r.detected)){
    const b=add("button","听目标词");b.dataset.play="word";b.insertAdjacentHTML("afterbegin",app.icon("speaker"));
  }
}
async function voiceFeedback(kind,value){
  const s=app.speaking;
  if(!s)return;
  const status=app.$("#voiceStatus");
  if(kind==="busy"||kind==="error"){
    controls(kind==="busy");status.textContent=value;
    if(kind==="busy"){app.$("#heard").hidden=true;app.$("#selfCheck").hidden=true}
    return;
  }
  const {part,word,blind}=s;
  const event={type:s.describe?"describe":"voice",part,id:word.id,courseId:app.course.id,time:Date.now(),accent:app.accent,
    attemptId:Date.now().toString(36)+"-"+Math.random().toString(36).slice(2),mode:kind,blind,assisted:!!s.revealed,
    practiceType:blind?"repeat":s.describe||s.recall?part:"read",engine:kind==="clip"?"playback":"browser"};
  let transcript=kind==="text"?value:null;
  if(kind==="clip"){
    s.clip=value;app.$("#playBack").hidden=false;
    app.$("#talk").textContent="重新录音";
    if(s.started)event.duration=Math.round((Date.now()-s.started)/100)/10;
    if(s.useModel&&speech?.state.ready){
      controls(true,true);status.textContent="正在本机核对…";
      try{
        const out=await speech.recognize(app.capture.blob,part==="word"||s.recall,s);
        transcript=out.text;
        Object.assign(event,{engine:"tinyasr",modelVersion:speech.version,duration:Math.round(out.duration*10)/10});
      }catch{
        if(app.speaking!==s)return;
        speech.dispose();speech.state.note="识别未完成。可校验语音包或继续回听。";speech.check();
        event.unavailable=true;
      }
    }
  }
  if(app.speaking!==s)return;
  controls(false);s.last=event;
  status.textContent=event.unavailable?"本机识别暂不可用，可回听录音。":transcript===null?"录好了。回听后与示范对照。":"只核对用词，识别可能有偏差，不评口音。";
  if(transcript!==null)feedback(s,transcript,event);
  app.$("#selfCheck").hidden=false;
  app.$("#rated").textContent="只记录练习，不影响错词和复习间隔。";
  for(const b of app.modal.querySelectorAll("[data-level]"))b.setAttribute("aria-pressed","false");
  app.transact(()=>app.journal.append(event));
}
function voiceAction(b){
  const {act,part}=b.dataset;
  if(act==="speak"){speak();return true}
  const s=app.speaking;
  if(!s)return false;
  if(s.blind&&!s.heard&&["recognize","record"].includes(act)){app.toast("请先听完一次示范。");return true}
  const limit=s.part==="word"?7000:s.part==="daily"?15000:30000;
  switch(act){
    case "voiceMode":speak(["long","academic"].includes(part)?"lecture":part==="repeat"?"daily":part,["repeat","long"].includes(part));break;
    case "voiceAccent":app.selectAccent(app.accent==="us"?"uk":"us");speak(s.part,s.blind);break;
    case "revealSpoken":s.revealed=true;app.$("#speakText").hidden=!app.$("#speakText").hidden;
      b.textContent=app.$("#speakText").hidden?"显示原句":"隐藏原句";break;
    case "getSpeech":if(!speech?.state.ready)localOff=false;speech?.download();break;
    case "pauseSpeech":speech?.pause();break;
    case "removeSpeech":speech?.remove();break;
    case "toggleLocal":localOff=!localOff;paintSpeech();break;
    case "rateVoice":
      if(app.journal.assess(s.last,b.dataset.level)){
        for(const el of app.modal.querySelectorAll("[data-level]"))el.setAttribute("aria-pressed",el===b);
        app.$("#rated").textContent="已记入本机学习记录，不影响复习间隔。";
      }
      break;
    case "record":
      app.silence();s.useModel=!!speech?.state.ready&&!localOff;s.started=Date.now();
      app.capture.record(limit);break;
    case "stopVoice":app.capture.stop();break;
    case "myVoice":app.silence();app.player.src=s.clip;app.player.playbackRate=1;
      app.player.play().catch(()=>app.toast("回听失败，请重新录音。"));break;
    case "recognize":if(!app.course.recognition)break;
      if(window.navigator?.onLine===false){app.toast("离线时请用本机录音和回听。");break}
      app.silence();app.capture.recognize(Language.accents[app.accent].lang,limit);break;
    default:return false;
  }
  return true;
}
app.modal.addEventListener?.("close",()=>{if(app.speaking&&!app.modal.open){app.silence();releaseVoice()}});
window.addEventListener("pagehide",()=>{speech?.pause();app.silence();releaseVoice();if(app.modal.open)app.closePanel()});
Object.assign(app,{releaseVoice,speak,voiceFeedback,voiceAction,paintSpeech});
}
