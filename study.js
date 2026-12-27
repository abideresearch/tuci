"use strict";
const paths = {
  target:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.1",
  stats:"M4 3v17h17M9 15V9m5 6V5m5 10v-4",
  wrong:"M6 3h13v18H6a3 3 0 0 1 0-6h13M3 18V6a3 3 0 0 1 3-3m3 4 5 5m0-5-5 5",
  sliders:"M3 7h4m4 0h10M3 17h10m4 0h4M9 5a2 2 0 1 0 0 4 2 2 0 1 0 0-4m6 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4",
  shuffle:"M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-4m4-5c2-3 3-3 5-3h2m-3-3 3 3-3 3",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  pen: "m15 5 4 4M4 20l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L5 15zM13 20h8",
  bookmark: "M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z",
  layers: "m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  down: "m6 9 6 6 6-6", left:"m14 6-6 6 6 6", right:"m10 6 6 6-6 6",
  go:"M4 12h16m-6-6 6 6-6 6",
  speaker:"M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8m3-11q7 7 0 14",
  play:"M7 4v16l12-8z", pause:"M8 5v14m8-14v14",
  expand:"M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6",
  chat:"M20 15a3 3 0 0 1-3 3h-7l-6 4v-4a3 3 0 0 1-2-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3zM7 11h.1m4 0h.1m4 0h.1",
  cap:"m1 9 11-6 11 6-11 6zM5 12v5q7 6 14 0v-5m3-2v7",
  link:"m10 14 4-4m-4-2 4-4a4.3 4.3 0 0 1 6 6l-4 4m-2 2-4 4a4.3 4.3 0 1 1-6-6l4-4",
  plant:"M12 22v-8C7 14 3 11 3 6c6 0 9 3 9 8v-3c0-6 4-9 10-9 0 6-4 9-10 9M6 22h12",
  bulb:"M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4",
  close:"M6 6l12 12M6 18 18 6", tick:"m4 12 5 5L20 6",
  globe:"M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0h18M12 3q-8 9 0 18 8-9 0-18",
  translate:"M2 5h12M8 2v3m3 0Q10 13 3 16m2-8 5 6m1 7 5-12 5 12m-8-4h6"
};
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
}
const $ = selector => document.querySelector(selector);
document.querySelectorAll("[data-icon]").forEach(el => el.outerHTML = icon(el.dataset.icon));
const main = $("#main"), modal = $("#modal"), player = $("#player");
let mode = "learn", index = 0, questions = [], step = 0, active, timer, playback = 0;
function toast(message) {
  const el = $("#notice");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => el.hidden = true, 3000);
}
function read(key, fallback) {
  try {return JSON.parse(localStorage.getItem("tuci.v1." + key)) ?? fallback}
  catch {return fallback}
}
function save(key, value) {
  try {localStorage.setItem("tuci.v1." + key, JSON.stringify(value))}
  catch {toast("浏览器未允许保存，当前页面仍可使用。")}
}
const saved = new Set(words.filter(w => [].concat(read("saved",[])).includes(w.id)).map(w => w.id));
let chinese = read("chinese", true), slow = read("slow",false);
let accent = Language.choice(read("accent","us"));
let store;
try {store=window.localStorage} catch {}
const learning = Progress.create(words,store);
const currentIndex = () => words.findIndex(w=>w.id===learning.state.current);
index=currentIndex();
const memory=Memory.create(words,store);
function meters(){
  const {goal,done}=learning.state;
  const n=done.length;
  $("#today").textContent = (n>=goal?"今日达标 ":"今日 ")+n+" / "+goal;
  $("#plan").setAttribute("aria-label","每日目标，今日已学 "+n+" 词，目标 "+goal+" 词，点击设置");
  $(".ring").style.setProperty("--angle",360*Math.min(1,n/goal)+"deg");
  const count=learning.entries().length;
  $("#errors").textContent=count;
  $("#errors").hidden=count===0;
  $("#temporary").hidden=learning.persistent&&memory.persistent;

}
function refreshSaved() {
  meters();

  const b = $('[data-act="save"]');
  if (b) {
    b.setAttribute("aria-pressed",saved.has(words[index].id));
    b.title = saved.has(words[index].id) ? "移出生词本" : "加入生词本";
    b.setAttribute("aria-label", b.title);
  }
}
const num = n => String(n).padStart(2,"0");
function exampleButton(part, label) {
  const title="播放"+label+"（"+Language.accents[accent].name+"）";
  return `<button class="listen ${part}" data-play="${part}" data-example="${label}" aria-label="${title}" title="${title}">${icon("play")}</button>`;
}
function accentButtons() {
  const buttons = Object.entries(Language.accents).map(([key, a]) =>
    `<button class="listen accent" data-play="word" data-accent="${key}" aria-pressed="${key===accent}"
      aria-label="播放单词${a.name}" title="播放${a.name}，例句与听力同步切换">${icon("speaker")}${a.name}</button>`);
  return `<div class="accents" role="group" aria-label="选择并播放发音">${buttons.join("")}</div>`;
}
function selectAccent(key) {
  accent=Language.choice(key);
  save("accent",accent);
  const a=Language.accents[accent];
  document.querySelectorAll("[data-accent]").forEach(el=>el.setAttribute("aria-pressed",el.dataset.accent===accent));
  const ipa=$("#ipa");
  if(ipa) {
    ipa.textContent="/"+words[index].ipa[accent]+"/";
    ipa.lang=a.lang;
  }
  document.querySelectorAll(".example .listen").forEach(el=>{
    el.title="播放"+el.dataset.example+"（"+a.name+"）";
    el.setAttribute("aria-label",el.title);
  });
}
function silence() {
  playback++;
  player.pause();
  player.onended = player.onerror = null;
  if (active) {
    active.innerHTML = active.dataset.normal;
    active.setAttribute("aria-label", active.title);
    active.classList.remove("playing");
    active = null;
  }
}
async function play(b) {
  const repeat = active === b;
  silence();
  if (repeat) return;
  const token = playback;
  const q = mode === "quiz" ? questions[step] : mode==="paper" ? questions[b.dataset.row] : null;
  if (b.dataset.accent) selectAccent(b.dataset.accent);
  const track = Language.track(q ? q.word : words[index], b.dataset.play, accent);
  const fail = () => {
    if (token !== playback) return;
    silence();
    if(mode==="quiz"&&q?.kind===2&&!q.heard){
      $("#listenHint").innerHTML='未能播放，可以重试或 <button data-act="silentTask">换成释义拼写</button>';
    }
    toast("音频未能播放，请检查网络后重试。");
  };
  active = b;
  b.dataset.normal = b.innerHTML;
  b.querySelector("svg").outerHTML = icon("pause");
  b.classList.add("playing");
  b.setAttribute("aria-label","停止播放");
  player.src = track.src;
  player.playbackRate = slow ? 0.8 : 1;
  player.onerror = fail;
  player.onended = silence;
  try {
    await player.play();
    if (playback === token && q?.kind === 2 && !q.result) {
      q.heard = true;
      if(mode==="paper")return;
      $("#attempt").hidden=false;
      $("#listenHint").textContent = "写出听到的单词，可以重复播放。";
    }
  } catch { fail() }
}
function pairs(rows) {
  return rows.map(([word,zh])=>`<div class="pair"><span lang="en">${word}</span><small class="translation" ${chinese?"":"hidden"}>${zh}</small></div>`).join("");
}
function rootPanel(w) {
  const {parts,origin,note,transfer:[term,meaning,detail]}=w.roots;
  const blocks=parts.map(([part,meaning])=>`<div><b lang="en">${part}</b><small>${meaning}</small></div>`);
  openModal("词根拆解",`<div class="rootLesson">
    <h3 lang="en">${w.id}</h3>
    <div class="morphemes">${blocks.join('<span>+</span>')}</div>
    <p><strong>${origin}词源</strong>　${note}</p>
    <div class="related"><h2>同源联想</h2>
    <p><b lang="en">${term}</b>　${meaning}</p><p>${detail}</p></div>
    <button class="primary" data-act="rootPractice">练一练词根 ${icon("go")}</button>
  </div>`);
}
function lesson(w,key="daily") {
  const [en,zh]=w[key];
  return `<div class="sceneBar">
    ${[["daily","日常例句"],["lecture","学术讲座"]].map(([k,label])=>`<button data-act="context" data-scene="${k}" aria-pressed="${key===k}">${label}</button>`).join("")}
    ${exampleButton(key,key==="daily"?"日常例句":"学术讲座")}
  </div>
  <p class="english" lang="en">${en.replace(w.id,"<mark>"+w.id+"</mark>")}</p>
  <p class="translation" ${chinese?"":"hidden"}>${zh}</p>`;
}
function card() {
  const w=words[index], {order,done,random}=learning.state;
  const position=order.indexOf(w.id)+1, learned=done.includes(w.id);
  memory.expose(w.id);
  const selected=chinese?"隐藏中文":"显示中文";
  main.innerHTML=`<div class="tools">
    <div class="booktools"><button class="deck" data-act="list">${icon("layers")}自然科学图册${icon("down")}</button>
    <button class="shuffle" data-act="shuffle" aria-pressed="${random}">${icon("shuffle")}${random?"乱序中":"乱序"}</button></div>
    <div class="pager"><span class="progress"><b>${num(position)}</b> / ${num(order.length)}</span>
    <button class="round" data-act="prev" aria-label="上一个词">${icon("left")}</button>
    <button class="round" data-act="next" aria-label="下一个词">${icon("right")}</button></div>
  </div>
  <article class="sheet">
    <div class="art">
      <button class="plate" data-act="zoom" aria-label="放大插图，查看图解">
        <img src="${w.image}" alt="${w.alt}" width="1200" height="1200" fetchpriority="high">
        <span class="round">${icon("expand")}</span>
      </button>
      <button class="caption" data-act="zoom">${w.question}<span>看图解 ${icon("right")}</span></button>
    </div>
    <div class="copy">
      <div class="byline"><span>${w.subject}　·　${w.field}</span>
        <button class="toggle" data-act="translate" aria-pressed="${chinese}">${icon("translate")}${selected}</button></div>
      <div class="headline"><h1 lang="en">${w.id}</h1><button class="bookmark" data-act="save">${icon("bookmark")}</button></div>
      <div class="pronounce">${accentButtons()}<span id="ipa" lang="${Language.accents[accent].lang}" aria-live="polite">/${w.ipa[accent]}/</span>
        <button data-act="speed" aria-label="切换播放速度">${slow?"0.8":"1.0"}×</button></div>
      <div class="meaning"><em>n.</em><span class="translation" ${chinese?"":"hidden"}>${w.zh}</span></div>
      <p class="english definition" lang="en">${w.definition}</p>
      <button class="rootLink" data-act="roots" aria-haspopup="dialog">${icon("plant")}<span>词根拆解</span><b lang="en">${w.roots.parts.map(([part])=>part.replace(/-/g,"")).join(" + ")}</b>${icon("right")}</button>
      <section class="example" id="scene">${lesson(w)}</section>
      <div class="dock">
        <button class="secondary" data-act="recall">${icon("target")}遮图回想</button>
        <button class="primary" data-act="complete">${learned?"已学 · 下一词":done.length===order.length-1?"学完本词":"学完 · 下一词"}${icon("go")}</button>
      </div>
    </div>
  </article>
  <div class="indexStrip">
    ${order.map(id=>{
      const item=words.find(x=>x.id===id);
      if(memory.get(id)?.due<=Date.now())return `<button data-act="due">待复测 · 去练习 ${icon("go")}</button>`;
      return `<button data-index="${words.indexOf(item)}" aria-pressed="${item===w}"><img src="${item.image}" width="51" height="51" loading="lazy" alt="">
      <span lang="en">${item.id}</span>${done.includes(id)?icon("tick"):""}</button>`;
    }).join("")}
  </div>
  <section class="notes">
    <div><h2>${icon("link")}常用搭配</h2>${pairs(w.phrases)}</div>
    <div><h2>${icon("plant")}词族</h2>${pairs(w.family)}</div>
    <div><h2>${icon("bulb")}记忆提示</h2><p class="translation" ${chinese?"":"hidden"}>${w.tip}</p>
    <p class="onlyEnglish" ${chinese?"hidden":""}>${w.cloze}</p></div>
  </section>`;
  refreshSaved();
}
function dateLabel(ms){
  const d=new Date(ms);
  return (d.getMonth()+1)+"月"+d.getDate()+"日 "+num(d.getHours())+":"+num(d.getMinutes());
}
function reminder(){
  const due=memory.due();
  return due.length?`<div class="returning"><div><b>有 ${due.length} 个词可以复测</b><p>先不看词卡，试试隔了一段时间还能想起几个。</p></div>
    <button data-act="due" class="primary">无图复测 ${icon("go")}</button></div>`:
    `<p class="when">${memory.next()?"下次复测 · "+dateLabel(memory.next()):"学完一个词或完成练习后，次日就能复测。"}</p>`;
}
function welcome(){
  main.innerHTML=`<section class="practice welcome"><div class="eyebrow">图词　/　自然科学</div><h1>今天还记得吗？</h1>
  ${reminder()}<button class="secondary" data-act="learn">先翻图册</button></section>`;
}
function records(){
  main.innerHTML=`<section class="ledger"><div class="ledgerHead"><h1>学习记录</h1>
    <div class="booktools"><button data-act="favorites">${icon("bookmark")}生词本 ${saved.size}</button>
    <button data-act="mistakes">${icon("wrong")}错词本 ${learning.entries().length}</button></div></div>
    ${reminder()}
    <div class="ledgerGrid">${words.map((w,i)=>{
      const r=memory.get(w.id);
      return `<article><button class="entry" data-index="${i}"><span>${r&&r.due<=Date.now()?"待测词 "+num(i+1):w.id}<small>${r?("隔天独立答对 "+r.passes+" 次"):"尚未安排复测"}</small></span>${icon("right")}</button>
      ${[1,2,3,4,0,5,6].map(k=>`<div class="skill"><span>${quizEngine.labels[k]}</span><b>${r?.skills[k]||"未测"}</b></div>`).join("")}
      <p>${r?(r.due<=Date.now()?"可以复测":"下次 · "+dateLabel(r.due)):"等你开始"}</p></article>`;
    }).join("")}</div>
    <p class="fineprint">各项显示最近一次表现。答对选择题只算辨认。复测到期且距上次看卡或作答至少 24 小时，未用提示写出完整英文才算隔天答对。按 1、3、7 天逐步延长间隔，忘了就次日再试。数据保存在当前浏览器。</p>
  </section>`;
}
let session="normal", paperKind=3;
function sessionTitle(){
  return {normal:"无图自测",single:"遮图回想",review:"错题重练",root:"词根辨义",due:"间隔复测",paper:"白纸默写"}[session];
}
function begin(rows,type){
  questions=rows;step=0;session=type;render("quiz");
}
function startQuiz(missed){
  if(missed)return begin(quizEngine.retry(missed),"review");
  const number=Number(read("round",0));
  begin(quizEngine.create(words,words[index],Number.isSafeInteger(number)&&number>=0?number:0),"normal");
}
function startRoots(w){begin([quizEngine.question(w,5)],"root")}
function startDue(){
  const pending=memory.due();
  if(!pending.length)return render("records");
  begin(quizEngine.shuffle(pending).map((w,i)=>{
    const r=memory.get(w.id);
    const weak=[1,2,3].find(k=>["待复习","提示后答对"].includes(r.skills[k]));
    return quizEngine.question(w,weak??[1,2,3][(r.passes+i)%3],r.passes+1);
  }),"due");
}
function startPaper(k){
  paperKind=k;
  if(k===6)words.forEach(w=>memory.expose(w.id));
  questions=quizEngine.shuffle(words).map(w=>quizEngine.question(w,k));
  session="paper";step=0;render("paper");
}
function paper(){
  const listening=paperKind===2;
  main.innerHTML=`<section class="paper">
    <div class="paperHead"><h1>白纸默写</h1><button class="shuffle" data-act="mix">${icon("shuffle")}重排</button></div>
    <div class="switcher">${[[3,"中译英"],[6,"英译中"],[2,"听写"]].map(([k,t])=>`<button data-act="direction" data-kind="${k}" aria-pressed="${k===paperKind}">${t}</button>`).join("")}</div>
    <p>${listening?"点播放，写出听到的单词。":paperKind===6?"写出自然科学语境中的中文词义。相近说法可以自行核对。":"写出这三个学术词。"}想不起来可以留空。</p>
    ${listening?`<button data-act="paperAccent" class="paperAccent">${Language.accents[accent].name} · 切换口音</button>`:""}
    <form id="sheetForm">
      ${questions.map((q,i)=>`<div class="line"><span>${num(i+1)}</span>
        ${listening?`<button type="button" class="listen" data-play="word" data-row="${i}" title="播放第${i+1}个词" aria-label="播放第${i+1}个词">${icon("speaker")}播放</button>`:
          `<label for="line${i}">${paperKind===6?q.word.id:q.word.zh}</label>`}
        <input id="line${i}" aria-label="第${i+1}个答案" autocomplete="off" autocapitalize="none" spellcheck="false" autocorrect="off">
      </div>`).join("")}
      <button class="primary" type="submit">一起核对 ${icon("tick")}</button>
    </form></section>`;
}
function checkPaper(){
  silence();
  const values=questions.map((q,i)=>$("#line"+i).value.trim());
  if(paperKind===2 && questions.some(q=>!q.heard))return toast("每个词至少听一次，再一起核对。");
  if(!values.some(Boolean)&&!$("#blankConfirm")){
    $("#sheetForm").insertAdjacentHTML("beforeend",'<button id="blankConfirm" class="secondary">全部留空，查看答案并记入错词本</button>');
    return;
  }
  questions.forEach((q,i)=>quizEngine.submit(q,values[i],values[i]?"typed":"skip"));
  if(paperKind===6&&questions.some(q=>!q.result.correct&&q.result.value)){
    main.innerHTML=`<section class="paper"><h1>核对词义</h1><p>勾选意思相同、用词不同的答案。</p>
    <form id="verifySheet">${questions.map((q,i)=>`<div class="checkLine"><b>${q.word.id} · ${q.answer}</b>
      <div><span id="given${i}"></span>${q.result.correct?" ✓":q.result.value?`<label><input type="checkbox" id="same${i}">意思相同</label>`:""}</div></div>`).join("")}
    <button class="primary">确认记录</button></form></section>`;
    questions.forEach((q,i)=>$("#given"+i).textContent=q.result.value||"未填");
    return;
  }
  finishSheet();
}
function finishSheet(){
  questions.forEach((q,i)=>{
    if($("#same"+i)?.checked)Object.assign(q.result,{correct:true,independent:false,message:"自行核对",method:"self"});
    recordAttempt(q);
  });
  step=questions.length;render("quiz");
}
function recordAttempt(q){
  learning.record(q);
  memory.record(q);
  meters();
}
function optionHTML(q){
  return `<div class="options">${q.options.map((opt,i)=>`<button data-choice="${i}"><b>${"ABCD"[i]}</b>${opt}</button>`).join("")}</div>`;
}
function promptFor(q){
  const {word:w,kind:k,variant}=q;
  const gap='<span class="blank">____</span>';
  const sentence=(s,replacement=gap)=>`<p class="sentence" lang="en">${s.replace("___",replacement)}</p>`;
  if(k===0)return `<h2 lang="en">${w.id}</h2><p>先想想它的意思。</p>`;
  if(k===1)return sentence(w.contexts[variant%w.contexts.length]);
  if(k===2)return accentButtons()+'<p id="listenHint">先听发音，再写出单词。</p>';
  if(k===3)return `<p class="sentence" lang="en">${w.definition}</p>`;
  if(k===4)return '<small>Complete the Words · 词汇专项</small>'+sentence(w.passages[variant%w.passages.length],'<span class="prefix">'+w.prefix+gap+'</span>');
  if(k===6)return `<h2 lang="en">${w.id}</h2>`;
  return `<p class="rootPrompt">${w.roots.prompt}</p>`;
}
function showQuiz(){
  const q=questions[step];
  if(!q)return results();
  const k=q.kind, choice=k===0||k===5;
  const label=k===4?"只填缺失的字母":k===6?"写出中文词义":"写出完整单词";
  main.innerHTML=`<div class="tools quiztools"><button data-act="learn">${icon("left")}返回图册</button>
    <span>${sessionTitle()}　${step+1} / ${questions.length}</span></div>
    <section class="practice">
    <div class="meter"><i style="width:${100*(step+1)/questions.length}%"></i></div>
    <h1>${q.label}</h1>${promptFor(q)}
    <div id="attempt" ${k===2?"hidden":""}>
    ${choice?`<button class="secondary reveal" data-act="options">想好了，看选项</button>`:
      `<form id="answer"><input name="answer" required maxlength="70" autocomplete="off" spellcheck="false" autocapitalize="none" autocorrect="off" aria-label="${label}" placeholder="${label}"><button class="primary">检查</button></form>`}
    <div id="support"></div>
    <div class="hints">
      ${!choice?`<button data-act="hint">${icon("bulb")}给点提示</button>`:""}
      <button data-act="skip">想不起来</button>
    </div></div>
    <div role="status" id="feedback"></div>
    <button class="primary" data-act="advance" hidden>${step===questions.length-1?"查看结果":"下一题"}${icon("go")}</button>
    </section>`;
}
function showHint(b){
  const q=questions[step];
  if(!q||q.result)return;
  const w=q.word;
  if(b.dataset.act==="options"){
    b.hidden=true;
    $("#support").innerHTML=optionHTML(q);
    return;
  }
  q.hint=true;
  const box=$("#support");
  if(!q.first){
    q.first=true;
    box.textContent=q.kind===6?w.definition:q.kind===4?"缺少 "+q.answer.length+" 个字母，以 "+q.answer[0]+" 开头。":w.zh+" · "+w.id[0]+"… · "+w.id.length+" 个字母";
    b.textContent=q.options.length?"看选项":"看插图";
  }else{
    b.hidden=true;
    box.innerHTML=q.options.length?optionHTML(q):`<img class="thumb" src="${w.image}" alt="${w.alt}">`;
  }
}
function answer(value,method){
  const q=questions[step];
  if(!q||!quizEngine.submit(q,value,method))return;
  silence();
  recordAttempt(q);
  const w=q.word;
  $("#attempt").hidden=true;
  if (q.kind===4) $(".blank").textContent=q.answer;
  const fb=$("#feedback");
  fb.className=q.result.correct?"good":"bad";
  const hint=q.kind===5?w.roots.hint:w.tip;
  fb.innerHTML=`<strong>${q.result.delayed?"隔天独立答对":q.result.message}</strong>
    <div class="reviewArt"><img src="${w.image}" width="72" height="72" alt="${w.alt}">
    <div><b lang="en">${w.id}</b> · ${w.zh}<p>${hint}</p></div></div>
    ${q.result.correct?"":'<small>已记入错词本</small>'}`;
  const advance=$('[data-act="advance"]');
  advance.hidden=false;
  advance.focus({preventScroll:true});advance.scrollIntoView({block:"nearest"});
}
function results(){
  const missed=questions.filter(q=>!q.result.correct), correct=questions.length-missed.length;
  const self=questions.filter(q=>q.result.method==="self").length;
  const independent=questions.filter(q=>q.result.independent).length;
  const delayed=questions.filter(q=>q.result.delayed).length;
  const options=questions.filter(q=>q.result.recognition&&q.result.correct&&!q.result.assisted).length;
  const assisted=questions.filter(q=>q.result.assisted&&q.result.correct).length;
  main.innerHTML=`<section class="practice finish">
    <div class="eyebrow">${sessionTitle()}</div><h1>本轮回顾</h1>
    <strong>${correct} / ${questions.length}</strong>
    <p>独立写对 ${independent} · 辨认正确 ${options} · 提示后答对 ${assisted}${self?" · 自行核对 "+self:""}</p>
    ${questions.map((q,i)=>`<div class="report"><div><span>${q.word.id}</span><small>${q.word.zh} · ${q.label}</small>
      <small id="reply${i}"></small></div>${q.result.delayed?"隔天答对":q.result.correct?q.result.message:"待复习"}</div>`).join("")}
    <p class="nextReview">${delayed?"本轮有 "+delayed+" 个词隔天独立答对。":"本轮只记录练习表现。"}${memory.next()?"<span>下次复测 · "+dateLabel(memory.next())+"</span>":""}</p>
    <div class="actions">${missed.length?'<button class="primary" data-act="retry">重练错题</button>':""}
    <button class="${missed.length?"secondary":"primary"}" data-act="again">${session==="review"?"回到错词本":session==="paper"?"再默写一轮":session==="root"?"再练一词":"换一轮练习"}</button>
    <button class="secondary" data-act="records">学习记录</button></div></section>`;
  questions.forEach((q,i)=>{if(!q.result.correct)$("#reply"+i).textContent="你的答案 · "+(q.result.value||"未填")+"　参考 · "+q.answer});
}
function openModal(title,body,large=false) {
  modal.classList.toggle("large",large);
  modal.innerHTML = `<div class="dialogHead"><h2 id="modalTitle">${title}</h2>
     <button data-act="close" class="round" aria-label="关闭">${icon("close")}</button></div>${body}`;
  if(!modal.open){
    if(typeof modal.showModal==="function") modal.showModal();
    else modal.setAttribute("open","");
  }
  modal.scrollTop=0;
}
function list(favorites) {
  const items = learning.state.order.map(id=>{
    const i=words.findIndex(w=>w.id===id), w=words[i];
    if(favorites&&!saved.has(w.id))return "";
    memory.expose(id);return `<button class="entry" data-index="${i}"><img src="${w.image}" width="60" height="60" alt=""><span>${w.id}<small>${w.zh}${learning.state.done.includes(w.id)?" · 今日已学":""}</small></span>${icon(i===index && mode==="learn"?"tick":"right")}</button>`;
  });
  openModal(favorites ? "生词本" : "自然科学图册",items.join("") || "<p>点击单词旁的书签，就能把它放进生词本。</p>");
}
function render(nextMode, focus=true) {
  silence();
  mode = nextMode;
  meters();
  document.body.classList.toggle("is-learning",mode==="learn");
  for (const b of document.querySelectorAll("nav [aria-pressed]")) b.setAttribute("aria-pressed",b.dataset.act === (mode==="quiz"&&session==="paper"?"paper":mode));
  if (mode === "learn") card();
  else if(mode==="welcome")welcome();
  else if(mode==="records")records();
  else if(mode==="paper")paper();
  else showQuiz();
  if (focus) {
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
document.addEventListener("submit",event=>{
  event.preventDefault();
  if (event.target.id === "goalForm"){
    const n=Number(event.target.elements.daily.value);
    if(learning.setGoal(n)){
      closePanel();
      meters();
      toast("每天学习 "+n+" 个词");
    }
    return;
  }
  if (event.target.id==="sheetForm")return checkPaper();
  if (event.target.id==="verifySheet")return finishSheet();
  if (event.target.id === "answer") answer(event.target.elements.answer.value);
});
document.addEventListener("click",event => {
  if (event.target === modal) {
    const r=modal.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) closePanel();
    return;
  }
  const b = event.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.play) return play(b);
  if ("choice" in b.dataset) return answer(questions[step].options[b.dataset.choice],"choice");
  if ("index" in b.dataset) {
    index = Number(b.dataset.index);
    learning.choose(words[index].id);
    closePanel();
    return render("learn");
  }
  const w = words[index];
  switch (b.dataset.act) {
    case "silentTask": questions[step]=quizEngine.question(questions[step].word,3);render("quiz");break;
    case "paper": if(mode!=="paper")startPaper(paperKind);break;
    case "direction": if(paperKind!==Number(b.dataset.kind))startPaper(Number(b.dataset.kind));break;
    case "mix": startPaper(paperKind);break;
    case "paperAccent": silence();selectAccent(accent==="us"?"uk":"us");b.textContent=Language.accents[accent].name+" · 切换口音";break;
    case "hint":case "options":showHint(b);break;
    case "skip":answer("","skip");break;
    case "context":
      silence();$("#scene").innerHTML=lesson(w,b.dataset.scene);
      $('[data-scene="'+b.dataset.scene+'"]').focus({preventScroll:true});break;
    case "recall":begin([quizEngine.question(w,3)],"single");break;
    case "due":startDue();break;
    case "records":render("records");break;
    case "shuffle":
      learning.mode(!learning.state.random);
      index=currentIndex(); render("learn");
      toast(learning.state.random?"已打乱顺序，每轮每词出现一次":"已恢复顺序学习");break;
    case "goal": goalPanel(); break;
    case "complete": completeWord(); break;
    case "mistakes": mistakes(); break;
    case "corrected": mistakes(false); break;
    case "review": {
      const rows=learning.review(b.dataset.pending==="true", b.dataset.only);
      if(rows.length) { closePanel(); startQuiz(rows); }
      else mistakes();
      break;
    }
    case "resume": closePanel(); if(b.dataset.id){learning.choose(b.dataset.id);index=currentIndex()} render("learn");break;
    case "practice": closePanel(); startQuiz();break;
    case "learn": if(mode!=="learn") render("learn"); break;
    case "quiz":
      if(mode==="quiz"&&questions[step]&&session==="normal")break;
      startQuiz(); break;
    case "roots": silence();rootPanel(w);break;
    case "rootPractice": closePanel();startRoots(w);break;
    case "again": if(session==="review") mistakes(); else if(session==="paper")startPaper(paperKind); else if(session==="root") startRoots(words[(words.indexOf(questions[0].word)+1)%words.length]); else startQuiz(); break;
    case "retry": startQuiz(questions.filter(q => !q.result.correct)); break;
    case "advance":
      if(!questions[step]?.result)break;
      step++;
      if(session==="normal"&&step===questions.length)save("round",(Number(read("round",0))||0)+1);
      render("quiz");break;
    case "next": case "prev": move(b.dataset.act==="next"?1:-1); break;
    case "list": list(false); break;
    case "favorites": list(true); break;
    case "save":
      if (saved.has(w.id)) saved.delete(w.id);
      else saved.add(w.id);
      toast(saved.has(w.id)?"已加入生词本":"已移出生词本");
      save("saved",[...saved]); refreshSaved(); break;
    case "translate":
      chinese = !chinese;
      document.querySelectorAll(".translation").forEach(el => el.hidden = !chinese);
      document.querySelectorAll(".onlyEnglish").forEach(el=>el.hidden=chinese);
      b.innerHTML = icon("translate")+(chinese?"隐藏":"显示")+"中文";
      b.setAttribute("aria-pressed",chinese); save("chinese",chinese); break;
    case "speed":
      slow = !slow; save("slow",slow);
      b.textContent = slow?"0.8×":"1.0×"; player.playbackRate = slow?0.8:1; break;
    case "zoom": openModal(w.zh,`<img class="largeArt" src="${w.image}" alt="${w.alt}"><p>${w.visual}</p>`,true); break;
    case "close": closePanel(); break;
    case "about": openModal("使用说明",`<p>点图放大看图解，点「美音」或「英音」听发音。音标、例句和听力跟随选择，下次打开会沿用。用左右箭头翻页，或打开乱序学习。</p>
      <p>点「词根拆解」看构词、词源和联想词。点「练一练词根」做单题，答错也会记入错词本。</p>
      <p>点「学完」计入今日进度。同一词每天计一次，翻页和答题不计数。点击页顶的今日进度可调整目标。</p>
      <p>进入「学习记录」查看生词本和错词本。答错的单词自动进入错词本，对应题型不靠额外提示全部答对后移入「已订正」。</p>
      <p>「遮图回想」只练当前词。无图自测每轮三题，两轮覆盖六种题型。听写先播放再输入。白纸默写可在中译英、英译中和听写间切换。</p>
      <p>初次学完约 24 小时后复测，答对再延长到 3 天、7 天。随时可以停下来，回来再继续。</p>
      <p>练习为原创，补全单词是单词专项练习。记录只保存在当前设备的当前浏览器，清理网站数据会清除记录。</p>`); break;
  }
});
function closePanel(){
  if(typeof modal.close==="function") modal.close();
  else modal.removeAttribute("open");
}
function goalPanel(){
  const {goal,done}=learning.state;
  const controls=words.length<=6?`<div class="goalOptions">${words.map((_,i)=>`<label><input type="radio" name="daily" value="${i+1}" ${goal===i+1?"checked":""}><span>${i+1} 词</span></label>`).join("")}</div>`:
    `<label>每日词数<input type="number" name="daily" required min="1" max="${words.length}" value="${goal}"></label>`;
  openModal("每日目标",`<p>每天想学几个词？这本图册共 ${words.length} 词。</p>
    <form id="goalForm">${controls}
    <p>今天已学 ${done.length} 词。点「学完」才计入进度，每个词每天只计一次。按本机日期更新，达标后仍可继续学习。</p>
    <button class="primary" type="submit">保存目标</button></form>`);
}
function completeWord(){
  memory.learn(words[index].id);
  const {added,reached,next}=learning.complete(words[index].id);
  if(!added){
    if(next){learning.choose(next);index=currentIndex();return render("learn")}
    return move(1);
  }
  const {done,goal}=learning.state;
  if(reached||!next){
    render("learn",false);
    openModal(next?"今日目标已达成":"这本图册学完了",`<p>今天已学 ${done.length} 个词，目标 ${goal} 个。合上图册试试，每轮三个词，下一轮换题型。</p>
      <div class="planActions"><button class="primary" data-act="practice">无图自测 ${icon("go")}</button>
      <button class="secondary" data-act="resume" data-id="${next||""}">${next?"继续学下一个词":"返回图册"}</button></div>`);
  } else {
    learning.choose(next);
    index=currentIndex();render("learn");toast("今日已学 "+done.length+" 词");
  }
}
function mistakes(pending=true) {
  const items=learning.entries(pending);
  const tabs=`<div class="switcher">
    <button data-act="mistakes" aria-pressed="${pending}">待复习 ${learning.entries().length}</button>
    <button data-act="corrected" aria-pressed="${!pending}">已订正 ${learning.entries(false).length}</button>
  </div>`;
  const body=items.map(({word,rows,last,count})=>{
    const index=words.indexOf(word);
    memory.expose(word.id);
    const date=new Date(last);
    const stamp=(date.getMonth()+1)+"月"+date.getDate()+"日";
    const kinds=rows.filter(r=>r.pending===pending).map(r=>quizEngine.labels[r.kind]).join("、");
    return `<article class="errorItem">
      <button class="entry" data-index="${index}"><img src="${word.image}" alt="" width="56" height="56">
      <span>${word.id}<small>${word.zh} · 累计错 ${count} 次</small></span>${icon("right")}</button>
      <div class="errorMeta"><span>${kinds}<small>上次答错 · ${stamp}</small></span>
      <button class="secondary" data-act="review" data-pending="${pending}" data-only="${word.id}">重练</button></div></article>`;
  }).join("");
  const empty=pending?"暂无待复习的单词。练习中答错的词会自动记在这里。":"每个出错的题型都答对一次，单词就会移到这里。";
  openModal("错词本",tabs+(body?body+`<button class="primary allReview" data-act="review" data-pending="${pending}">全部重练 ${icon("go")}</button>`:`<p>${empty}</p>`));
}
function move(delta) {
  const {order}=learning.state;
  const pos=order.indexOf(words[index].id);
  learning.choose(order[(pos+delta+order.length)%order.length]);
  index=currentIndex();
  render("learn");
  $(delta===1?'[data-act="next"]':'[data-act="prev"]').focus({preventScroll:true});
}
document.addEventListener("keydown",e=>{
  if (mode!=="learn" || modal.open || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
    e.preventDefault();
    move(e.key==="ArrowRight"?1:-1);
  }
});
function refreshDay(){
  const changed=learning.rollover();
  if(!modal.open&&mode==="learn"&&changed&&memory.due().length){render("welcome");return}
  if(mode==="records"&&!modal.open)records();
  if(!changed) return;
  learning.choose(words[index].id);
  if(mode==="learn") render("learn",false);
  else meters();
}
window.addEventListener("storage",e=>{
  if(e.key===memory.key){memory.restore();if(mode==="records")records();return}
  if(e.key!==learning.key) return;
  learning.restore();
  if(mode==="learn"&&!modal.open) {index=currentIndex();render("learn",false)}
  else meters();
});
document.addEventListener("visibilitychange",()=>{if(!document.hidden) refreshDay()});

setInterval(refreshDay,60000);
render(memory.due().length?"welcome":"learn",false);
