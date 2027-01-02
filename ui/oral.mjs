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
function guide(s){
  if(s.recall)return "想好单词后录音。点「停止」，看看有没有说出目标词。";
  if(s.describe)return "用英语描述这幅图。点「停止」，看看有没有用上目标词。";
  if(s.blind)return "听完再录音复述。点「停止」，看识别文字和目标词。";
  if(s.part==="word")return "录下这个词，点「停止」看结果。没听清时，试着放进句子里说。";
  return "先听示范，再录音跟读。点「停止」看英文，核对有没有漏读。";
}
function speechPanel(session){
  const size=(speech.state.total/1048576).toFixed(1)+" MiB";
  const free=session.blind||session.describe||session.recall;
  // A short excerpt illustrates the highlight without revealing a blind answer.
  const words=session.text.match(/[a-zA-Z’']+/g)||[];
  const at=words.findIndex(w=>w.toLowerCase()===session.word.id);
  const sample=free||at<0?(session.word.id==="pollen"?"Plants need <mark>sunlight</mark>.":"Bees carry <mark>pollen</mark>."):
    (at>2?"… ":"")+words.slice(Math.max(0,at-2),at+1).map(w=>
      w.toLowerCase()===session.word.id?"<mark>"+w+"</mark>":w).join(" ")+(at<words.length-1?" …":"");
  return `<section id="speechPack" aria-label="离线英语识别">
    <div class="packIntro" hidden>
      <div class="packTitle"><span class="soundGlyph">${app.icon("wave")}</span>
        <h3>录音转英文，自动核对用词</h3></div>
      <p>下载一次，四种练习都能用。录音后点「停止」，${free?"看看有没有用上目标词。":session.part==="word"?"看看识别出了哪个词。":"查看目标词和可能漏读的词。"}</p>
      <div class="packExample"><small>识别示例</small><span lang="en">${sample}</span></div>
      <button class="installSpeech" data-act="getSpeech">${app.icon("download")}下载英语识别包 · ${size}</button>
      <small class="packPrivacy">${app.icon("shield")}免费 · 可离线识别 · 录音不上传</small>
    </div>
    <div class="packProgress" hidden>
      <div><strong></strong><button data-act="pauseSpeech">暂停</button></div>
      <progress max="${speech.state.total}" value="0" aria-label="已保存的识别包"></progress>
      <small></small>
    </div>
    <p class="packMessage" role="status" hidden></p>
    <details class="packManage" hidden>
      <summary>${app.icon("sliders")}<span>管理英语识别包</span><small>${size}</small>${app.icon("down")}</summary>
      <p>识别在本机完成，录音不会上传。四种练习都能用，换词或切换英美音无需重新下载。</p>
      <p>断网也能识别。想在离线时重新打开网页，请另存首页的「离线包」。</p>
      <div class="packButtons"><button data-act="getSpeech">检查并修复</button>
        <button data-act="removeSpeech">删除识别包</button></div>
      <div class="packConfirm" hidden>
        <p>删除后仍可录音回听，学习记录会保留。再次使用自动识别需要重新下载。</p>
        <div class="packButtons"><button data-act="keepSpeech">保留</button>
        <button data-act="confirmRemoveSpeech">确认删除</button></div>
      </div>
    </details>
  </section>`;
}
function paintSpeech(){
  const box=app.$("#speechPack"),s=app.speaking;
  if(!box||!speech||!s)return;
  const {ready,busy,saved,total,note,checked}=speech.state;
  const find=q=>box.querySelector(q);
  const intro=find(".packIntro"),manage=find(".packManage"),progress=find(".packProgress");
  intro.hidden=!checked||ready||busy;
  const install=intro.querySelector("button");
  const size=n=>(n/1048576).toFixed(1);
  install.innerHTML=app.icon("download")+(saved?"继续下载 · 剩余 "+size(total-saved):"下载英语识别包 · "+size(total))+" MiB";
  progress.hidden=!busy;
  if(busy){
    progress.querySelector("progress").value=saved;
    progress.querySelector("strong").textContent=note;
    progress.querySelector("small").textContent="已保存 "+size(saved)+" / "+size(total)+" MiB · 可暂停续传";
  }
  manage.hidden=busy||!(ready||saved);
  manage.querySelector("small").textContent=size(saved)+" MiB";
  manage.querySelector("[data-act=getSpeech]").hidden=!ready;
  const message=find(".packMessage");
  message.hidden=busy||!note;
  message.textContent=busy?"":note;
  const on=ready&&!localOff;
  const toggle=app.$("#oralToggle");
  toggle.hidden=!ready;
  toggle.setAttribute("aria-checked",String(on));
  app.$("#oralBadge").textContent=on?"离线英语识别已开启":ready?"离线英语识别已关闭":"";
  app.$(".localState").hidden=!ready;
  const hint=app.$("#oralHint");
  hint.textContent=on?guide(s):ready?"当前只录音回听。打开识别，录完就能看英文。":"无需下载，录完就能回听。";
  hint.hidden=!!s.busy||!!s.last&&!ready;
  for(const b of box.querySelectorAll("button"))b.disabled=!!s.busy;
}
function speak(part="daily",blind=false){
  releaseVoice();app.silence();
  const word=app.words[app.index],describe=part==="describe",recall=part==="recall";
  const text=describe?word.discussion.sample:recall||part==="word"?word.id:word[part][0];
  const session=app.speaking={word,text,part,blind,describe,recall,revealed:app.mode==="path"&&!!app.$(".starterHint[open]")};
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
      ${speech?'<div class="localState" hidden><span id="oralBadge"></span><button data-act="toggleLocal" id="oralToggle" role="switch" aria-label="离线英语识别" aria-checked="false" hidden></button></div><p id="oralHint">无需下载，录完就能回听。</p>':""}
      <div class="demos">
      ${app.capture.local?`<button class="primary" id="talk" data-act="record" ${blind?"disabled":""}>${app.icon("mic")}开始录音</button>`:""}
      <button id="playBack" class="secondary" data-act="myVoice" hidden>回听自己</button>
      <button class="primary" id="stop" data-act="stopVoice" hidden>停止</button></div>
      <p id="voiceStatus" role="status">${app.capture.local?"录音仅保留到练习结束。":"此环境无法录音。请在 Safari 或 Chrome 允许麦克风访问。"}</p></div>
    <div id="heard" aria-live="polite" hidden></div>
    <div id="selfCheck" hidden>
      <strong>回听后自己核对</strong>
      <p>${describe||recall?"用上了目标词，意思也表达清楚了吗？":blind?"主要意思和关键词都说到了吗？":"哪些地方值得再听一次？"}</p>
      <div class="voiceChoice"><button data-act="rateVoice" data-level="again">想再练</button><button data-act="rateVoice" data-level="clear">说清楚了</button></div>
      <small id="rated">只记录练习，不影响错词和拼写复习。</small>
    </div>
    ${speech?speechPanel(session):app.capture.local&&app.course.recognition?'<p class="smallNote">此环境暂不支持离线识别，可以录音回听。</p>':""}
    ${!describe&&!recall&&app.course.recognition&&app.capture.canRecognize?`<details class="optIn"><summary>其他方式 · 浏览器联网识别</summary>
      <p>另读一遍。浏览器可能向其服务商发送声音，图词不会自动切换到此方式。</p>
      <button class="secondary" data-act="recognize" ${blind?"disabled":""}>同意并开始识别</button></details>`:""}
    ${app.mode==="path"?'<button class="primary wide" id="pathFinish" data-act="pathNext" hidden>完成本词，继续练习</button>':""}
    <button data-act="close" class="backCard">${app.mode==="path"?"返回本词":"完成，回到词卡"}</button>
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
  const r=Voice.evaluate(word.id,s.text,transcript,word.familyTerms||word.family);
  const open=describe||recall;
  if(!open){event.matches=r.count;event.total=r.length;event.coverage=r.coverage}
  event.targetDetected=r.empty||r.ambiguous?null:r.detected;
  const heard=app.$("#heard");
  heard.hidden=false;heard.replaceChildren();
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;heard.append(el);return el};
  add("strong",r.empty?"这次没有听清":r.detected?"听到了目标词 · "+word.id:r.ambiguous?"听起来像同音词，试试放进句子":r.variant?"听到了相关词形":r.related?"听到了关联表达 "+r.related+"，再试试 "+word.id:"暂未识别到目标词");
  if(!r.empty){
    const line=add("p","");line.lang="en";
    for(const token of transcript.split(/([a-zA-Z]+)/)){
      if(r.detected&&token.toLowerCase()===word.id){
        const hit=document.createElement("mark");hit.textContent=token;line.append(hit);
      }else line.append(token);
    }
  }
  if(r.empty||part==="word"&&!r.detected)add("small","可以说 The word is …，或改用短句再练一次。");
  else if(open||blind)add("small","可以有不同说法。回听一下，检查意思是否表达完整。");
  else if(r.exact)add("small","识别文字与示范一致。");
  else if(r.missing.length)add("small","可能漏读了 · "+r.missing.slice(0,3).join(" / "));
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
      controls(true,true);status.textContent="正在把录音转成英文…";
      try{
        const out=await speech.recognize(app.capture.blob,part==="word"||s.recall,s);
        transcript=out.notice?null:out.text;
        s.decodeNotice=out.notice;
        Object.assign(event,{engine:"tinyasr",modelVersion:speech.version,duration:Math.round(out.duration*10)/10});
      }catch{
        if(app.speaking!==s)return;
        speech.dispose();speech.state.note="识别未完成。请展开「管理英语识别包」检查并修复，或继续回听。";speech.check();
        event.unavailable=true;
      }
    }
  }
  if(app.speaking!==s)return;
  s.last=event;controls(false);
  status.textContent=s.decodeNotice|| (event.unavailable?"本机识别暂不可用，可回听录音。":transcript===null?"录好了。回听后与示范对照。":"识别结果仅供对照，不评发音。");s.decodeNotice=null;
  if(transcript!==null)feedback(s,transcript,event);
  app.$("#selfCheck").hidden=false;
  if(app.mode==="path"){
    if(kind==="clip"&&["describe","recall"].includes(part))app.route.recorded=true;
    app.$("#pathFinish").hidden=false;
  }
  app.$("#rated").textContent="只记录练习，不影响错词和拼写复习。";
  for(const b of app.modal.querySelectorAll("[data-level]"))b.setAttribute("aria-pressed","false");
  app.transact(()=>{
    app.journal.append(event);
    if(kind==="clip"&&(s.describe||s.recall))app.output.schedule(word.id,"tried");
  });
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
    case "removeSpeech":case "keepSpeech":case "confirmRemoveSpeech":{
      const confirm=act==="removeSpeech";
      app.$(".packConfirm").hidden=!confirm;
      app.$(".packManage > .packButtons").hidden=confirm;
      if(act==="confirmRemoveSpeech"){
        app.$(".packManage").open=false;speech?.remove();
      }else app.$(confirm?"[data-act=keepSpeech]":"[data-act=removeSpeech]").focus();
      break;
    }
    case "toggleLocal":localOff=!localOff;paintSpeech();break;
    case "rateVoice":
      if(app.journal.assess(s.last,b.dataset.level)){
        for(const el of app.modal.querySelectorAll("[data-level]"))el.setAttribute("aria-pressed",el===b);
        if(s.describe||s.recall)app.output.schedule(s.word.id,b.dataset.level,true);
        app.$("#rated").textContent="已记入本机学习记录，不影响拼写复习。";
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
