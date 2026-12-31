"use strict";
const paths = {
  mic:"M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6",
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
let legacyStorage,factory;
try{legacyStorage=window.localStorage;factory=window.indexedDB}catch{}
const repo=window.location?.href?Repository.create(factory,legacyStorage,"tuci.learning.v6:"+new URL("./",window.location.href).pathname):null;
const store=repo||legacyStorage;
let temporary=false,readyForStudy=!repo,pendingRecords=0;
function read(key, fallback) {
  try {return JSON.parse(store.getItem("tuci.v1." + key)) ?? fallback}
  catch {return fallback}
}
function save(key, value) {
  try {store.setItem("tuci.v1." + key, JSON.stringify(value))}
  catch {toast("浏览器未允许保存，当前页面仍可使用。")}
}
const saved = new Set(words.filter(w => [].concat(read("saved",[])).includes(w.id)).map(w => w.id));
let languageMode=read("languageMode",read("chinese",true)?"assist":"immerse");
let chinese = languageMode==="assist", slow = read("slow",false);
let accent = Language.choice(read("accent","us"));
const learning = Progress.create(words,store);
const currentIndex = () => words.findIndex(w=>w.id===learning.state.current);
index=currentIndex();
const journal=Journal.create(store);
const memory=Memory.create(words,store,()=>Date.now(),()=>journal.minutes,journal.append);
function reloadRecords(){
  learning.restore();memory.restore();journal.refresh();
  saved.clear();
  for(const id of [].concat(read("saved",[])))if(typeof id==="string")saved.add(id);
}
function transact(fn){
  if(!repo||temporary)return fn();
  pendingRecords++;
  return repo.run(fn,reloadRecords).catch(async error=>{
    // The transaction rolled back. Never silently continue writing a partial result.
    console.error("Learning transaction failed",error);
    try{await repo.run(()=>{},reloadRecords)}
    catch{temporary=true;repo.temporary();reloadRecords()}
    closePanel();index=currentIndex();render("records",false);
    const warning=$("#temporary");
    warning.hidden=false;
    warning.textContent=temporary?"本机存储不可用，当前为临时学习。请先导出备份。":"本次操作未保存，已恢复上次记录。请检查存储空间后重试。";
  }).finally(()=>{
    if(!--pendingRecords)document.dispatchEvent(new Event("tuci:saved"));
  });
}
function bindStudy(type,handler){
  document.addEventListener(type,e=>{
    if(!readyForStudy)return;
    if(type==="submit")e.preventDefault();
    if(type==="keydown"&&!["ArrowLeft","ArrowRight","Escape"].includes(e.key))return;
    if(type==="keydown"&&mode==="learn"&&!inPlace&&!modal.open&&e.key!=="Escape"&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey)e.preventDefault();
    const button=type==="click"&&e.target.closest("button");
    if(type==="click"&&!button&&e.target!==modal)return;
    // Keep user activation for media, microphone, clipboard and file chooser.
    if(button&&(button.dataset.play||["record","stopVoice","recognize","myVoice","copyURL","importBackup","openLegacy"].includes(button.dataset.act)))return handler(e);
    return transact(()=>{
      if(e.target.isConnected===false)return;
      handler(e);
    });
  });
}
function exportBackup(){
  const text=Repository.encode(repo.snapshot());
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));
  link.download="tuci-"+Progress.calendar(new Date())+".json";
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
// No data is embedded in links or sent to a server. Both pages pin the other
// origin and window. An explicit click on the old site authorizes a single copy.
let transferWindow=null,transferTimer;
function transferHelp(){
  openModal("找回旧站记录",`<p>用以前学习时的浏览器打开旧站，点「复制到新站」。错词、收藏和复习计划会在本机合并。旧站保留原记录，两边以后各自保存。</p>
    <button class="primary wide" data-act="openLegacy">打开旧站</button>
    <p>打不开新窗口？在<a href="${legacySite}" rel="noopener" target="_blank">旧站</a>的「学习记录」导出备份，再回这里合并导入。</p>
    <button class="secondary" data-act="importBackup">合并导入</button>`);
}
function endTransfer(){
  clearTimeout(transferTimer);transferWindow=null;
}
function openLegacy(){
  if(!onCloud||temporary)return;
  endTransfer();
  transferWindow=window.open(legacySite+"#copy-tuci","_blank");
  if(!transferWindow)return toast("请允许弹出窗口，或使用导出备份。");
  transferTimer=setTimeout(endTransfer,180000);
}
function offerTransfer(){
  if(window.location?.href!==legacySite+"#copy-tuci"||!window.opener)return;
  const available=!!(saved.size||learning.state.cycle.length||learning.state.done.length||
    Object.keys(learning.state.history).length||words.some(w=>memory.get(w.id))||journal.week().length);
  openModal("图词 · 旧站记录",available&&!temporary?
    `<p>将本机学习进度、错词、收藏和复习记录复制到图词新站。已有的复习计划以新站为准。不会复制录音，也不会删除旧站记录。</p>
    <button class="primary wide" data-act="sendLegacy">复制到新站</button>
    <button class="secondary" data-act="close">取消</button>`:
    "<p>没有找到可迁移的记录。请确认你使用的是以前学习时的设备和浏览器。</p>");
}
function sendLegacy(){
  if(temporary||window.location?.href!==legacySite+"#copy-tuci"||!window.opener)return;
  window.opener.postMessage({type:"tuci:copy",payload:Repository.encode(repo.snapshot())},new URL(cloudSite).origin);
  openModal("返回新站确认","<p>请回到新站查看合并结果。如果没有收到记录，可在这里导出备份。</p><button class='secondary' data-act='exportBackup'>导出备份</button>");
}
window.addEventListener("message",e=>{
  if(e.data?.type==="tuci:copied"&&window.location?.href===legacySite+"#copy-tuci"&&
    e.origin===new URL(cloudSite).origin&&e.source===window.opener&&window.opener){
    window.close();return;
  }
  if(!onCloud||temporary||!transferWindow||e.source!==transferWindow||
    e.origin!==new URL(legacySite).origin||e.data?.type!=="tuci:copy")return;
  endTransfer();
  if(!modal.open||!modal.querySelector('[data-act="openLegacy"]'))return;
  let records;
  try{
    const text=e.data.payload;
    if(typeof text!=="string"||text.length>32*1024*1024)throw Error();
    records=Repository.decode(text);
  }catch{return toast("无法核对旧站记录，请使用备份导入。")}
  transact(()=>{mergeRecords(records);return true}).then(ok=>{
    if(ok)e.source.postMessage({type:"tuci:copied"},e.origin);
  });
});
function mergeRecords(data){
  Repository.merge(repo,data);reloadRecords();index=currentIndex();
  if(modal.open)closePanel();
  render("records",false);
  toast("已合并学习记录，同项保留本机数据。");
}
function importBackup(){
  const input=document.createElement("input");
  input.type="file";input.accept=".json,application/json";
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    let data;
    try{
      if(file.size>32*1024*1024)throw Error();
      data=Repository.decode(await file.text());
    }catch{return toast("无法读取这份图词备份，请检查文件。")}
    if(!window.confirm("合并这份备份？同一单词已有的复习计划和同题型错词记录将以本机为准。"))return;
    transact(()=>mergeRecords(data));
  };
  input.click();
}
function meters(){
  const {goal,done}=learning.state;
  const n=done.length;
  $("#today").textContent = (n>=goal?"今日达标 ":"今日 ")+n+" / "+goal;
  $("#plan").setAttribute("aria-label","每日目标，今日已学 "+n+" 词，目标 "+goal+" 词，点击设置");
  $(".ring").style.setProperty("--angle",360*Math.min(1,n/goal)+"deg");
  const count=learning.entries().length;
  $("#errors").textContent=count;
  $("#errors").hidden=count===0;
  $("#temporary").hidden=!temporary&&learning.persistent&&memory.persistent&&journal.persistent;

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
  if(repo&&!repo.writing)transact(()=>save("accent",key));else save("accent",accent);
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
let playbackBlob=null,trackRequest=null;
function silence() {
  playback++;
  player.pause();
  player.onended = player.onerror = null;
  trackRequest?.abort();trackRequest=null;
  if(playbackBlob){URL.revokeObjectURL(playbackBlob);playbackBlob=null}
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
  // Some mobile players reject a full 200 response to their range probe.
  // Retry just this small recording as a local Blob, never the whole pack.
  let retried=false;
  async function recover(error){
    if(token!==playback||retried)return;
    if(error?.name==="NotAllowedError"||typeof URL.createObjectURL!=="function")return fail();
    retried=true;
    player.onerror=null;
    const request=trackRequest=new AbortController();
    const timer=setTimeout(()=>request.abort(),15000);
    try{
      const r=await fetch(track.src,{signal:request.signal,redirect:"error"});
      if(r.status!==200||!/^audio\//i.test(r.headers.get("content-type")||""))return fail();
      const clip=await r.blob();
      if(token!==playback)return;
      playbackBlob=URL.createObjectURL(clip);
      player.src=playbackBlob;
      player.playbackRate=slow?0.8:1;
      player.onerror=fail;
      await start();
    }catch{fail()}
    finally{clearTimeout(timer);if(trackRequest===request)trackRequest=null}
  }
  player.onerror=recover;
  const exercise=speaking;
  player.onended = ()=>{
    if(token!==playback)return;
    silence();
    if(exercise&&speaking===exercise&&exercise.blind){
      exercise.heard=true;
      for(const el of modal.querySelectorAll('[data-act="record"],[data-act="recognize"]'))el.disabled=false;
      $("#repeatGuide").textContent="现在试着复述。记不清可以再听一遍，也可以展开原句。";
    }
  };
  async function start(){
    await player.play();
    if (playback === token && q?.kind === 2 && !q.result) {
      q.heard = true;
      if(mode==="paper")return;
      $("#attempt").hidden=false;
      $("#listenHint").textContent = "写出听到的单词，可以重复播放。";
    }
  }
  try{await start()}catch(error){await recover(error)}
}
function pairs(rows) {
  return rows.map(([word,zh])=>`<div class="pair"><span lang="en">${word}</span><small class="translation" ${chinese?"":"hidden"}>${zh}</small></div>`).join("");
}
const rootTitle=w=>w.roots.origin==="整词联想"?"整词联想":w.roots.parts.length===1?"词源联想":"词根拆解";
function rootPanel(w) {
  const {parts,origin,note,transfer:[term,meaning,detail]}=w.roots;
  const blocks=parts.map(([part,meaning])=>`<div><b lang="en">${part}</b><small>${meaning}</small></div>`);
  openModal(rootTitle(w),`<div class="rootLesson">
    <h3 lang="en">${w.id}</h3>
    <div class="morphemes">${blocks.join('<span>+</span>')}</div>
    <p><strong>${["构词线索","整词联想"].includes(origin)?origin:origin+"词源"}</strong>　${note}</p>
    <div class="related"><h2>关联表达</h2>
    <p><b lang="en">${term}</b>　${meaning}</p><p>${detail}</p></div>
    <button class="primary" data-act="rootPractice">${parts.length===1?"练一练词义":"练一练词根"} ${icon("go")}</button>
  </div>`);
}
function lesson(w,key="daily") {
  const [en,zh]=w[key], daily=key==="daily";
  return `<div class="sceneBar">
    ${exampleButton(key,daily?"日常例句":"学术讲座")}
    <h2>${daily?"例句":"学术讲座"}</h2>
    <button data-act="context" data-scene="${daily?"lecture":"daily"}">${daily?"听讲座句":"返回短句"} ${icon("right")}</button>
  </div>
  <p class="english" lang="en">${en.replace(w.id,"<mark>"+w.id+"</mark>")}</p>
  <p class="translation" ${chinese?"":"hidden"}>${zh}</p>`;
}
const plateURL=w=>w.id==="erosion"?w.image+"?v=6":w.image;
const {themes,groupAt,groupIndex,convert}=DeckIndex.create(words);
const sheetCount=Math.ceil(words.length/10);
const setOf=id=>groupIndex(learning.state.order.indexOf(id));
const currentSet=()=>setOf(words[index].id);
const setName=n=>learning.state.random?"乱序学习":themes[n];
const trio=(n=currentSet())=>groupAt(learning.state.order,n).map(id=>words.find(w=>w.id===id));
let recordSet=0,paperSet=0,roundKey="round";
function setBar(n,area){
  const arrow=(delta,iconName,label)=>`<button type="button" class="round" data-act="changeSet" data-area="${area}" data-set="${(n+delta+themes.length)%themes.length}" aria-label="${label}">${icon(iconName)}</button>`;
  return `<div class="setBar">${arrow(-1,"left","上一组")}<span aria-live="polite">${num(n+1)} / ${themes.length}　<b>${setName(n)}</b></span>${arrow(1,"right","下一组")}</div>`;
}
function sourceButton(w){
  if(typeof Sources==="undefined")return "";
  const level=Sources.entries[w.id].level;
  return `<button class="sourceLink" data-act="sources" aria-haspopup="dialog" aria-label="查看选词依据，${level} · ${Sources.labels[level]}">
    <b>${level}</b>${Sources.labels[level]} · 出处${icon("right")}</button>`;
}
function sourceFilters(){
  if(typeof Sources==="undefined")return "";
  return `<div class="sourceFilters" role="group" aria-label="按选词依据筛选">
    <button data-act="filterSources" data-level="" aria-pressed="true">全部</button>
    <button data-act="filterSources" data-level="recent" aria-pressed="false">2026 版用词 <small>${words.filter(w=>Sources.lookup(w.id).current).length}</small></button>
    ${Object.entries(Sources.labels).map(([level,label])=>
      `<button data-act="filterSources" data-level="${level}" aria-pressed="false"><b>${level}</b>${label} <small>${words.filter(w=>Sources.entries[w.id].level===level).length}</small></button>`
    ).join("")}</div>
    <div class="sourceSelect">
      <select id="skillFilter" aria-label="按 ETS 练习筛选"><option value="">ETS 练习 · 全部</option>
        ${["阅读","听力","口语","写作"].map(k=>`<option value="${k}">${k}用例</option>`).join("")}</select>
      <select id="bandFilter" aria-label="按学术词族频次筛选"><option value="">学术词频 · 全部</option>
        ${["1–3","4–6","7–10"].map(k=>`<option value="${k}">AWL 第 ${k} 表</option>`).join("")}</select>
    </div>
    <p class="sourceHelp">按已标注的用例筛选。AWL 按学术词族频次分表，第 1 表最常见。点词卡上的「出处」了解分级。</p>`;
}
const levelGuide={
  S:"ETS 练习直接考查词义或拼写",
  A:"ETS 练习中用到这个词义",
  B:"学术词表 AWL 收录了该词形",
  C:"帮助理解特定学科的概念"
};
const skillPractice={
  阅读:"在例句里找出和这个词搭配的词。",
  听力:"听讲座例句，抓住这个词前后的信息。",
  口语:"试着用这个搭配举一个例子。",
  写作:"用这个搭配写一句话，说明原因或结果。"
};
function sourceDetails(w){
  const s=Sources.lookup(w.id), book=Sources.books[s.reference], awl=Sources.awl;
  const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  const pdf=(doc,page,label="PDF")=>link(doc.url+"#page="+page,`${label} 第 ${page} 页`);
  const record=r=>{
    const d=Sources.docs[r.doc], t=r.target;
    return `<li><div class="sourceLine"><strong>${r.kind}</strong><span lang="en">${Object.keys(r.forms).join(" · ")}</span></div>
      <p>${r.note}</p><small>ETS · ${d.title} · ${d.edition}（©${d.year}）</small>
      <div class="citeLinks">${pdf(d,r.page)}${t?`<span>模块 ${t.module} · 第 ${t.question} 题</span>${pdf(d,t.answerPage,"答案")}`:""}</div></li>`;
  };
  const example=s.hits.find(r=>r.target)||s.hits[0], [phrase,meaning]=w.phrases[0];
  const focus=w.focus||example?.skill||"听力";
  const why={
    S:example?.kind.includes("补全")?`练习里要拼出 <b lang="en">${Object.keys(example.forms)[0]}</b>，留意词尾。`:"读懂摄影史语境，判断 innovation 与哪个选项意思最接近。",
    A:example?`ETS ${example.skill}用例 · ${example.note}`:"",
    B:s.why,
    C:s.why
  }[s.level];
  openModal("为什么学这个词",`<section class="sourceInfo">
    <div class="sourceIntro"><div class="sourceLine"><strong lang="en">${w.id}</strong><span>${s.level} · ${Sources.labels[s.level]}</span></div>
      <p>${chinese?s.sense:w.definition}</p></div>
    <p class="whyLearn">${why}</p>
    <div class="practiceCue"><b lang="en">${phrase}</b>${chinese?" · "+meaning:""}
      <small>练${focus} · ${skillPractice[focus]}</small></div>
    ${s.awl?`<p class="wordBand">学术词频 · AWL 第 ${s.awl.sublist} 表 <small>按词族分 10 表，第 1 表最常见</small></p>`:""}
    <details><summary>查看出处${s.skills.length?" · ETS "+s.skills.join("、"):""}${s.awl?" · AWL":""}${!s.hits.length&&book?" · 学科延伸":""}</summary>
      ${s.hits.length?`<ul>${s.hits.map(record).join("")}</ul>`:""}
      ${s.awl?`<p lang="en">${awl.title} (${awl.year})</p>
        <p>子表 ${s.awl.sublist} · ${s.awl.head} 词族 · ${w.id}</p>
        <div class="citeLinks">${pdf(awl,s.awl.page)}${link(awl.landing,"惠灵顿维多利亚大学")}</div>
        <small>按学术语料中的词族频次分表，未区分词义。</small>`:""}
      ${book?`<p>延伸阅读 · ${link(book.url,book.title)}</p>`:""}
    </details>
    <div class="levelGuide" aria-label="选词依据">
      ${Object.entries(levelGuide).map(([key,text])=>`<div ${s.level===key?'aria-current="true"':""}><b>${key}</b>
        <strong>${Sources.labels[key]}</strong><span>${text}</span>${s.level===key?"<em>本词</em>":""}</div>`).join("")}
    </div>
    <small>图词独立分级，仅说明选词依据，不代表难度或考频。</small>
  </section>`);
}
let visibleRows;
function markVisible(ids,side="both"){
  const exposed=new Set(ids);
  const active=mode==="paper"?questions:[inPlace,rootQuiz,mode==="quiz"?questions[step]:null];
  for(const q of active){
    if(!q||q.result||!exposed.has(q.word.id))continue;
    if(side==="both"||(side==="en")!==[0,6].includes(q.kind))q.exposed=true;
  }
  if(side!=="zh")memory.exposeMany(ids,true);
}
function watchRows(scope){
  visibleRows?.disconnect();
  const rows=[...scope.querySelectorAll("[data-index]")];
  if(!rows.length)return;
  const mark=els=>markVisible(els.map(el=>words[Number(el.dataset.index)].id));
  if(!window.IntersectionObserver)return mark(rows.filter(el=>{
    const r=el.getBoundingClientRect();return r.bottom>0&&r.top<window.innerHeight;
  }));
  const observer=new IntersectionObserver(entries=>{
    if(visibleRows!==observer||!modal.open)return;
    const visible=entries.filter(e=>e.isIntersecting).map(e=>e.target);
    if(!visible.length)return;
    visible.forEach(el=>observer.unobserve(el));
    transact(()=>mark(visible));
  });
  visibleRows=observer;
  rows.forEach(el=>observer.observe(el));
}
function filterDirectory(level){
  const input=$("#deckSearch");
  if(level!==undefined){
    if(level===""){
      $("#skillFilter").value="";
      $("#bandFilter").value="";
    }
    input.dataset.level=level;
    modal.querySelectorAll("[data-level]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.level===level));
  }
  const grade=input.dataset.level, query=(input.value||"").trim().toLowerCase();
  const skill=$("#skillFilter")?.value, band=$("#bandFilter")?.value;
  const active=!!(grade||query||skill||band);
  $("#chapters").hidden=active;
  const found=active?searchDeck(query).filter(w=>{
    if(!grade&&!band&&!skill)return true;
    const s=Sources.lookup(w.id);
    return (!grade||(grade==="recent"?s.current>0:s.level===grade))&&
      (!skill||s.hits.some(r=>r.skill===skill&&(grade!=="recent"||Sources.docs[r.doc].edition==="2026 版")))&&(!band||s.band===band);
  }):[];
  $("#matches").innerHTML=!active?"":found.length?found.map(w=>
    `<button data-index="${words.indexOf(w)}"><img alt="" loading="lazy" width="42" height="42" src="${plateURL(w)}"><span lang="en">${w.id}</span><small>${languageMode==="challenge"?w.field:w.zh}${typeof Sources==="undefined"?"":" · "+Sources.entries[w.id].level}</small></button>`
  ).join(""):'<p class="directoryNote">没有匹配的词，试试「全部」或缩短关键词。</p>';
  watchRows($("#matches"));
}
function directory(){
  const learned=w=>!!memory.get(w.id)?.learned;
  const sets=themes.map((_,n)=>{
    const group=trio(n), count=group.filter(learned).length;
    const first=n===currentSet()?words[index]:group.find(w=>!learned(w))||group[0];
    return `<button class="chapter" data-index="${words.indexOf(first)}" aria-current="${n===currentSet()}">
      <img loading="lazy" src="${plateURL(group[0])}" width="56" height="56" alt="">
      <span><small>${num(n+1)} · ${count===group.length?"已学完":"已学 "+count+" / "+group.length}</small><b>${setName(n)}</b></span></button>`;
  });
  openModal("学术词图册",`<p class="directoryNote">共 ${themes.length} 组 · 已学 ${words.filter(learned).length} / ${words.length} 词</p>
    <input type="search" id="deckSearch" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="搜索英文、中文或主题" aria-label="搜索图册">
    ${sourceFilters()}<div id="matches" aria-live="polite"></div><div id="chapters" class="chapters">${sets.join("")}</div>`,true);
  $("#deckSearch").oninput=()=>filterDirectory();
  for(const id of ["#skillFilter","#bandFilter"]){
    const el=$(id);
    if(el)el.onchange=()=>filterDirectory();
  }
}
function searchDeck(query){
  return words.filter((w,i)=>[w.id,w.zh,...w.synonyms,w.subject,themes[groupIndex(i)],w.field].some(s=>s.toLowerCase().includes(query)))
    .sort((a,b)=>Number(b.id.startsWith(query))-Number(a.id.startsWith(query)));
}
function card() {
  inPlace=null;
  const w=words[index], {order,done,random}=learning.state;
  const position=order.indexOf(w.id)+1, learned=done.includes(w.id);
  memory.exposeMany([w.id],memory.get(w.id)?.due<=Date.now());
  if(scene!=="daily"&&scene!=="lecture")scene="daily";
  const selected=languageMode==="challenge"?"挑战中":chinese?"隐藏中文":"显示中文";
  main.innerHTML=`<div class="tools">
    <div class="booktools"><button class="deck" data-act="list">${icon("layers")}学术词图册${icon("down")}</button>
    <button class="shuffle" data-act="shuffle" aria-pressed="${random}">${icon("shuffle")}${random?"乱序中":"乱序"}</button></div>
    <div class="pager"><span class="progress"><b>${num(position)}</b> / ${num(order.length)}</span>
    <button class="round" data-act="prev" aria-label="上一个词">${icon("left")}</button>
    <button class="round" data-act="next" aria-label="下一个词">${icon("right")}</button></div>
  </div>
  <article class="sheet">
    <div class="art">
      <button class="plate" data-act="zoom" aria-label="放大插图，查看图解">
        <img src="${plateURL(w)}" alt="${w.alt}" width="1200" height="1200" fetchpriority="high">
        <span class="round">${icon("expand")}</span>
      </button>
      <button class="caption" data-act="zoom">${w.question}<span>看图解 ${icon("right")}</span></button>
    </div>
    <div class="copy">
      <div class="byline"><span>${w.subject}　·　${w.field}</span>
        <button class="toggle" data-act="translate" aria-pressed="${chinese}">${icon("translate")}${selected}</button></div>
      <div class="headline"><h1 lang="en">${w.id}</h1><button class="bookmark" data-act="save">${icon("bookmark")}</button></div>
      <div class="pronounce">${accentButtons()}<button class="speak" data-act="speak">${icon("mic")}跟读</button><span id="ipa" lang="${Language.accents[accent].lang}" aria-live="polite">/${w.ipa[accent]}/</span>
        <button data-act="speed" aria-label="切换播放速度">${slow?"0.8":"1.0"}×</button></div>
      <div class="senseRow"><div class="meaning"><em>n.</em><span class="translation" ${chinese?"":"hidden"}>${w.zh}</span></div>${sourceButton(w)}</div>
      <p class="english definition" lang="en">${w.definition}</p>
      <button class="rootLink" data-act="roots" aria-haspopup="dialog">${icon("plant")}<span>${rootTitle(w)}</span><b lang="en">${w.roots.parts.map(([part])=>part.replace(/-/g,"")).join(" + ")}</b>${icon("right")}</button>
      <section class="example" id="scene">${lesson(w,scene)}</section>
      <div class="dock">
        <button class="secondary" data-act="recall">${icon("target")}遮图回想</button>
        <button class="primary" data-act="complete">${learned?"已学 · 下一词":done.length===order.length-1?"学完本词":"学完 · 下一词"}${icon("go")}</button>
      </div>
    </div>
  </article>
  ${practiceTools(w)}
  ${setBar(currentSet(),"learn")}
  <div class="indexStrip">
    ${trio().map(item=>{
      const id=item.id;
      if(item!==w&&memory.get(id)?.due<=Date.now())return `<button data-act="due">待复测 · 去练习 ${icon("go")}</button>`;
      return `<button data-index="${words.indexOf(item)}" aria-pressed="${item===w}"><img src="${plateURL(item)}" width="51" height="51" loading="lazy" alt="">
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
  return due.length?`<div class="returning"><div><b>有 ${due.length} 个词可以复测</b><p>每轮最多复测 3 个词，随时可以休息。</p></div>
    <button data-act="due" class="primary">无图复测 ${icon("go")}</button></div>`:
    `<p class="when">${memory.next()?"下次复测 · "+dateLabel(memory.next()):"学完一个词或完成练习后，次日就能复测。"}</p>`;
}
function welcome(){
  main.innerHTML=`<section class="practice welcome"><div class="eyebrow">图词　/　学术词汇</div><h1>今天还记得吗？</h1>
  ${reminder()}<button class="secondary" data-act="learn">先翻图册</button></section>`;
}
function records(){
  const week=journal.week();
  const clips=(id,type,blind=false)=>week.filter(e=>e.id===id&&e.type===type&&e.mode==="clip"&&(!blind||e.blind)).length;
  main.innerHTML=`<section class="ledger"><div class="ledgerHead"><h1>学习记录</h1>
    <div class="booktools"><button data-act="favorites">${icon("bookmark")}生词本 ${saved.size}</button>
    <button data-act="mistakes">${icon("wrong")}错词本 ${learning.entries().length}</button></div></div>
    <div class="booktools backups">${onCloud&&!temporary?'<button data-act="transferHelp">找回旧站记录</button>':""}<button data-act="exportBackup">导出备份</button>
    <button data-act="importBackup">合并导入</button><small>仅保存在此浏览器，备份不含录音。</small></div>
    ${dailySummary()}${weeklyReport(week)}${reminder()}
    ${setBar(recordSet,"records")}
    <div class="ledgerGrid">${trio(recordSet).map(w=>{
      const i=words.indexOf(w);
      const r=memory.get(w.id);
      return `<article><button class="entry" data-index="${i}"><span>${r&&r.due<=Date.now()?"待测词 "+num(i+1):w.id}<small>${r?("隔天独立答对 "+r.passes+" 次"):"尚未安排复测"}</small></span>${icon("right")}</button>
      ${[1,2,3,4,7,8,0,5,6].map(k=>`<div class="skill"><span>${quizEngine.labels[k]}</span><b>${r?.skills[k]||"未测"}</b></div>`).join("")}
      <div class="skill"><span>开口练习</span><b>${journal.voice(w.id)} 次</b></div>
      <div class="skill"><span>近七天口述 / 复述</span><b>${clips(w.id,"describe")} / ${clips(w.id,"voice",true)}</b></div>
      <div class="skill"><span>短文最近成绩</span><b>${Number.isInteger(read("reading."+w.id,null))?read("reading."+w.id,0)+" / 10":"未测"}</b></div>
      <p>${r?(r.due<=Date.now()?"可以复测":"下次 · "+dateLabel(r.due)):"等你开始"}</p></article>`;
    }).join("")}</div>
    <p class="fineprint">${memory.model} · 各项显示最近一次表现。首次学完约一天后复测，之后按无提示拼写与语境回忆调整。间隔至少 24 小时再独立写对，才计入隔天答对。每次间隔最长 90 天。听写、辨认和口语单独记录。仅保存在当前浏览器。</p>
  </section>`;
}
let session="normal", paperKind=3, paperTen=false;
function sessionTitle(){
  return {contrast:"易混辨析",light:"轻量复习",forms:"词形运用",transfer:"换个语境",challenge:"三词挑战",listening:"听音写词",normal:"无图自测",recent:"最近学过 · 拼写",review:"错题重练",root:"词根辨义",due:"间隔复测",paper:"白纸默写"}[session];
}
function begin(rows,type){
  questions=rows.map(q=>{
    if(![1,4,7,8].includes(q.kind))return q;
    const v=read("item."+q.word.id+"."+q.kind,q.variant);
    return quizEngine.question(q.word,q.kind,Number.isSafeInteger(v)&&v>=0?v:0);
  });step=0;session=type;render("quiz");
}
function startQuiz(missed){
  if(missed)return begin(quizEngine.retry(missed),"review");
  roundKey=learning.state.random?"round.random":"round."+currentSet();
  const savedRound=read(roundKey,0);
  const number=Number.isSafeInteger(savedRound)&&savedRound>=0?savedRound:0;
  const key=roundKey+".order";
  let order=read(key,[]);
  if(!Array.isArray(order)||order.length!==6||new Set(order).size!==6||
     !order.every(k=>Number.isInteger(k)&&k>=0&&k<6))order=[];
  if(!order.length||number%6===0){order=quizEngine.cycle(order);save(key,order)}
  save(roundKey,number+1);
  begin(quizEngine.create(trio(),words[index],number,order),"normal");
}
let rootQuiz;
function startRoots(w){
  rootQuiz=quizEngine.question(w,5);
  openModal(w.roots.parts.length===1?"整词辨义":"词根辨义",`<div class="rootPractice"><p>${w.roots.prompt}</p>
    <div class="options">${rootQuiz.options.map((opt,i)=>`<button data-act="rootAnswer" data-i="${i}">${opt}</button>`).join("")}</div>
    <div id="rootResult" role="status"></div></div>`);
}
function rootAnswer(i){
  const q=rootQuiz;
  if(!q||!quizEngine.submit(q,q.options[i],"choice"))return;
  recordAttempt(q,"root");
  $(".rootPractice .options").hidden=true;
  $("#rootResult").innerHTML=`<p>${q.result.correct?"答对了":"已记入错词本"} · ${q.word.roots.hint}</p>
    <button class="primary" data-act="close">回到词卡</button>`;
}
function startDue(){
  const pending=memory.due();
  if(!pending.length)return render("records");
  begin(quizEngine.shuffle(pending.slice(0,3)).map((w,i)=>{
    const r=memory.get(w.id);
    const weak=[1,3].find(k=>["待复习","提示后答对"].includes(r.skills[k]));
    return quizEngine.question(w,weak??[1,3][(r.passes+i)%2],r.passes+1);
  }),"due");
}
function startPaper(k,n=paperSet){
  n=Math.max(0,Math.min((paperTen?sheetCount:themes.length)-1,n));
  paperSet=n;
  const group=paperTen?learning.state.order.slice(n*10,n*10+10).map(id=>words.find(w=>w.id===id)):trio(n);
  paperKind=k;
  if(k===6)memory.exposeMany(group.map(w=>w.id));
  questions=quizEngine.shuffle(group).map(w=>quizEngine.question(w,k));
  session="paper";step=0;render("paper");
}
function paper(){
  const listening=paperKind===2;
  main.innerHTML=`<section class="paper">
    <div class="paperHead"><h1>白纸默写</h1><button class="shuffle" data-act="mix">${icon("shuffle")}重排</button></div>
    <div class="switcher paperSize" aria-label="默写数量"><button data-act="size" data-count="3" aria-pressed="${!paperTen}">按组默写</button><button data-act="size" data-count="10" aria-pressed="${paperTen}">每页 10 词</button></div>
    ${paperTen?`<div class="setBar"><button data-act="turnSheet" data-step="-1">上一页</button><b>第 ${paperSet+1} / ${sheetCount} 页</b><button data-act="turnSheet" data-step="1">下一页</button></div>`:setBar(paperSet,"paper")}
    <button class="quickLink" data-act="listSheet">一页速览 · 遮住一列 ${icon("right")}</button>
    <div class="switcher">${[[3,"中译英"],[6,"英译中"],[2,"听写"]].map(([k,t])=>`<button data-act="direction" data-kind="${k}" aria-pressed="${k===paperKind}">${t}</button>`).join("")}</div>
    <p>${listening?"点播放，写出听到的单词。":paperKind===6?"写出学术语境中的中文词义。相近说法可以自行核对。":"写出本组的英文单词。"}想不起来可以留空。</p>
    ${listening?`<button data-act="paperAccent" class="paperAccent">${Language.accents[accent].name} · 切换口音</button>`:""}
    <form id="sheetForm" class="${paperKind===3?"writeEnglish":""}">
      ${questions.map((q,i)=>`<div class="line"><span>${num(i+1)}</span>
        ${listening?`<button type="button" class="listen" data-play="word" data-row="${i}" title="播放第${i+1}个词" aria-label="播放第${i+1}个词">${icon("speaker")}播放</button>`:
          `<label for="line${i}">${paperKind===6?q.word.id:q.word.zh}</label>`}
        <input maxlength="70" id="line${i}" aria-label="第${i+1}个答案" autocomplete="off" autocapitalize="none" spellcheck="false" autocorrect="off">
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
function recordAttempt(q,type=session){
  if([1,4,7,8].includes(q.kind))save("item."+q.word.id+"."+q.kind,q.variant+1);
  memory.record(q,type);
  learning.record(q);
  meters();
}
function optionHTML(q){
  return `<div class="options">${q.options.map((opt,i)=>`<button data-choice="${i}"><b>${"ABCD"[i]}</b>${opt}</button>`).join("")}</div>`;
}
function promptFor(q){
  const {word:w,kind:k,variant}=q;
  const gap='<span class="blank">____</span>';
  const sentence=(s,replacement=gap)=>`<p class="sentence" lang="en">${s.replace("___",replacement)}</p>`;
  if(k===8)return '<p class="sentence" lang="en">'+w.pair[1+variant%2]+'</p>';
  if(k===7)return `<small>用 ${w.id} 的相关词形填空</small>`+sentence(q.form.prompt);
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
  const k=q.kind, choice=k===0||k===5||k===8;
  const label=k===4?"只填缺失的字母":k===6?"写出中文词义":"写出完整单词";
  main.innerHTML=`<div class="tools quiztools"><button data-act="learn">${icon("left")}返回图册</button>
    <span>${sessionTitle()}　${step+1} / ${questions.length}</span></div>
    <section class="practice">
    <div class="meter"><i style="width:${100*(step+1)/questions.length}%"></i></div>
    <h1>${q.label}</h1>${promptFor(q)}
    <div id="attempt" ${k===2?"hidden":""}>
    ${choice?`<button class="secondary reveal" data-act="options">${k===8?"选择最合适的词":"想好了，看选项"}</button>`:
      `<form id="answer"><input name="answer" required maxlength="70" autocomplete="off" spellcheck="false" autocapitalize="none" autocorrect="off" aria-label="${label}" placeholder="${label}"><button class="primary">检查</button></form>`}
    <div id="support"></div>
    <div class="hints">
      ${!choice&&languageMode!=="challenge"?`<button data-act="hint">${icon("bulb")}给点提示</button>`:""}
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
  if(q.kind===7){box.textContent=q.form.why.replaceAll(q.answer,"…");b.hidden=true;return}
  if(!q.first){
    q.first=true;
    box.textContent=q.kind===6?w.definition:q.kind===4?"缺少 "+q.answer.length+" 个字母，以 "+q.answer[0]+" 开头。":w.zh+" · "+w.id[0]+"… · "+w.id.length+" 个字母";
    b.textContent=q.options.length?"看选项":"看插图";
  }else{
    b.hidden=true;
    box.innerHTML=q.options.length?optionHTML(q):`<img class="thumb" src="${plateURL(w)}" alt="${w.alt}">`;
  }
}
// Shared by card recall, quizzes, dictation, the writing sheet and the results view.
function spellingFeedback(q){
  const r=q.result;
  if(r.correct||r.method!=="typed"||!r.typed||![1,2,3,4,7].includes(q.kind))return "";
  const parts=quizEngine.align(r.typed,q.answer);
  const escape=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const names={missing:"漏写",extra:"多写",wrong:"写错",swap:"顺序反了"};
  let typed="",correct="";
  const notes=[];
  for(const {kind,typed:a,correct:b} of parts){
    if(kind==="same"){typed+=escape(a);correct+=b;continue}
    const text=a.replaceAll(" ","␣");
    typed+=`<mark class="err-${kind}">${escape(text)||"_".repeat(b.length)}</mark>`;
    if(b)correct+=`<em>${b}</em>`;
    if(notes.length<3)notes.push(names[kind]+" "+(kind==="missing"?b:escape(text))+
      (kind==="wrong"||kind==="swap"?" → "+b:""));
  }
  const isGap=q.kind===4;
  return `<div class="spelling">
    <div class="spellRow"><label>你的${isGap?"填写":"拼写"}</label><samp lang="en" dir="ltr">${typed}</samp></div>
    <div class="spellRow"><label>正确${isGap?"补全":"拼写"}</label><samp lang="en">${correct}</samp></div>
    <div class="spellNote">${notes.join(" · ")}${isGap?"　完整词 "+q.word.id:""}</div>
  </div>`;
}
function answer(value,method){
  const q=questions[step];
  if(!q||!quizEngine.submit(q,value,method))return;
  silence();
  recordAttempt(q);
  const w=q.word;
  $("#attempt").hidden=true;
  if ([1,4,7].includes(q.kind)) $(".blank").textContent=q.answer;
  const fb=$("#feedback");
  fb.className=q.result.correct?"good":"bad";
  const hint=q.kind===7?q.form.why:q.kind===5?w.roots.hint:w.tip;
  const comparison=spellingFeedback(q);
  const pairNote=q.kind===8?`<p class="pairNote"><b lang="en">${w.id} / ${w.pair[0]}</b><br>${w.pair[3]}</p>`:"";
  fb.innerHTML=`${comparison||`<strong>${q.result.delayed?"隔天独立答对":q.result.message}</strong>`}
    ${pairNote|| (languageMode==="challenge"&&q.result.correct?"":`<div class="reviewArt"><img src="${plateURL(w)}" width="72" height="72" alt="${w.alt}">
    <div>${comparison?"":`<b lang="en">${w.id}</b> · `}${w.zh}<p>${hint}</p></div></div>`)}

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
  const assisted=questions.filter(q=>q.result.assisted&&q.result.correct&&q.result.method!=="self").length;
  main.innerHTML=`<section class="practice finish">
    <div class="eyebrow">${sessionTitle()}</div><h1>本轮回顾</h1>
    <strong>${correct} / ${questions.length}</strong>
    <p>独立写对 ${independent} · 辨认正确 ${options} · 提示后答对 ${assisted}${self?" · 自行核对 "+self:""}</p>
    ${questions.some(q=>q.result.answerExposed&&q.result.correct)?'<p class="smallNote">看过答案的词计入练习，暂不计入独立答对或错词订正。稍后再试一次。</p>':""}
    ${questions.map((q,i)=>{
      const comparison=spellingFeedback(q);
      if(comparison)return `<div class="report withDiff"><header>${q.word.zh} · ${q.label}<b>待复习</b></header>${comparison}</div>`;
      return `<div class="report"><div><span>${q.kind===8?q.word.id+" / "+q.word.pair[0]:q.word.id}</span><small>${q.kind===8?"答案 "+q.answer:q.word.zh} · ${q.label}</small>
      <small id="reply${i}"></small></div>${q.result.delayed?"隔天答对":q.result.correct?q.result.message:"待复习"}</div>`}).join("")}
    <p class="nextReview">${delayed?"本轮有 "+delayed+" 个词隔天独立答对。":"本轮只记录练习表现。"}${memory.next()?"<span>下次复测 · "+dateLabel(memory.next())+"</span>":""}</p>
    <div class="actions">${missed.length?'<button class="primary" data-act="retry">重练错题</button>':""}
    ${session==="due"&&memory.due().length?'<button class="primary" data-act="due">继续复测</button>':""}
    <button class="${missed.length?"secondary":"primary"}" data-act="again">${session==="due"?"回到图册":session==="recent"?"再拼一轮":session==="review"?"回到错词本":session==="paper"?"再默写一轮":session==="root"?"再练一词":"换一轮练习"}</button>
    ${session==="challenge"?'<button class="secondary" data-act="shareRound">分享同组挑战</button>':""}
    <button class="secondary" data-act="records">学习记录</button></div></section>`;
  questions.forEach((q,i)=>{if(!q.result.correct&&$("#reply"+i))$("#reply"+i).textContent="你的答案 · "+(q.result.value||"未填")+"　参考 · "+q.answer});
}
function openModal(title,body,large=false) {
  visibleRows?.disconnect();visibleRows=null;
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
  if(!favorites)return directory();
  const items = learning.state.order.map(id=>{
    const i=words.findIndex(w=>w.id===id), w=words[i];
    if(!saved.has(w.id))return "";
    return `<button class="entry" data-index="${i}"><img src="${plateURL(w)}" width="60" height="60" alt=""><span>${w.id}<small>${w.zh}${learning.state.done.includes(w.id)?" · 今日已学":""}</small></span>${icon(i===index && mode==="learn"?"tick":"right")}</button>`;
  });
  openModal("生词本",items.join("") || "<p>点击单词旁的书签，就能把它放进生词本。</p>");
  watchRows(modal);
}
function render(nextMode, focus=true) {
  silence();
  inPlace=null;
  if(nextMode!=="learn")scene="daily";
  mode = nextMode;
  meters();
  document.body.classList.toggle("is-learning",mode==="learn");
  for (const b of document.querySelectorAll("nav [aria-pressed]")) b.setAttribute("aria-pressed",b.dataset.act === (mode==="quiz"&&session==="paper"?"paper":mode==="reading"?"quiz":mode));
  if (mode === "learn") card();
  else if(mode==="welcome")welcome();
  else if(mode==="records"){recordSet=currentSet();records()}
  else if(mode==="reading")passageView();
  else if(mode==="paper")paper();
  else showQuiz();
  if (focus) {
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
bindStudy("submit",event=>{
  event.preventDefault();
  if(event.target.id==="passForm")return checkReading();
  if(event.target.id==="inlineForm")return submitInline(event.target.elements.guess.value);
  if (event.target.id === "goalForm"){
    const n=Number(event.target.elements.daily.value);
    if(learning.setGoal(n)){
      journal.set(Number(event.target.elements.minutes?.value));
      if(mode==="records")records();
      closePanel();
      meters();
      toast("每天 "+n+" 词 · "+journal.minutes+" 分钟");
    }
    return;
  }
  if (event.target.id==="sheetForm")return checkPaper();
  if (event.target.id==="verifySheet")return finishSheet();
  if (event.target.id === "answer") answer(event.target.elements.answer.value);
});
bindStudy("click",event => {
  if (event.target === modal) {
    const r=modal.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) closePanel();
    return;
  }
  const b = event.target.closest("button");
  if (!b || b.disabled) return;
  if(practiceAction(b)||voiceAction(b))return;
  if (b.dataset.play) return play(b);
  if ("choice" in b.dataset) return answer(questions[step].options[b.dataset.choice],"choice");
  if ("index" in b.dataset) {
    scene="daily"; index = Number(b.dataset.index);
    learning.choose(words[index].id);
    closePanel();
    return render("learn");
  }
  const w = words[index];
  switch (b.dataset.act) {
    case "transferHelp":if(onCloud)transferHelp();break;
    case "openLegacy":openLegacy();break;
    case "sendLegacy":sendLegacy();break;
    case "exportBackup":exportBackup();break;
    case "importBackup":importBackup();break;
    case "sources":sourceDetails(w);break;
    case "filterSources":filterDirectory(b.dataset.level);break;
    case "readList":chooseReading();break;
    case "swapPass":startReading(passage.id,1-passage.variant);break;
    case "readText":startReading(b.dataset.topic);break;
    case "silentTask": questions[step]=quizEngine.question(questions[step].word,3);render("quiz");break;
    case "changeSet":{
      const n=Number(b.dataset.set);
      if(b.dataset.area==="paper")startPaper(paperKind,n);
      else if(b.dataset.area==="records"){recordSet=n;records()}
      else {scene="daily";learning.choose(trio(n)[0].id);index=currentIndex();render("learn")}
      break;
    }
    case "paper": if(mode!=="paper")startPaper(paperKind,paperTen?Math.floor(learning.state.order.indexOf(words[index].id)/10):currentSet());break;
    case "size":{
      const ten=b.dataset.count==="10";
      if(ten!==paperTen){const target=convert(paperSet,ten);paperTen=ten;startPaper(paperKind,target)}break;
    }
    case "turnSheet":startPaper(paperKind,(paperSet+Number(b.dataset.step)+sheetCount)%sheetCount);break;
    case "direction": if(paperKind!==Number(b.dataset.kind))startPaper(Number(b.dataset.kind));break;
    case "mix": startPaper(paperKind);break;
    case "paperAccent": silence();selectAccent(accent==="us"?"uk":"us");b.textContent=Language.accents[accent].name+" · 切换口音";break;
    case "hint":case "options":showHint(b);break;
    case "skip":answer("","skip");break;
    case "context":
      silence();scene=b.dataset.scene;$("#scene").innerHTML=lesson(w,scene);
      $('[data-act="context"]').focus({preventScroll:true});
      if(scene==="lecture")play($('.sceneBar .listen'));break;
    case "recall":hidePlate();break;
    case "uncover":uncover();break;
    case "forgot":submitInline("","skip");break;
    case "clue":inPlace.hint=true;b.hidden=true;$("#inlineStatus").textContent=w.zh+" · "+w.id[0]+"… · "+w.id.length+" 个字母";$("#guess").focus();break;
    case "recent":recentQuiz();break;
    case "all":closePanel();startQuiz();break;
    case "due":if(modal.open)closePanel();startDue();break;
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
    case "practice":recentQuiz();break;
    case "learn": if(inPlace)return uncover();if(mode!=="learn") render("learn"); break;
    case "quiz":
      if(mode==="quiz"&&questions[step]&&session==="normal")break;
      pickQuiz(); break;
    case "roots": silence();rootPanel(w);break;
    case "rootPractice":startRoots(w);break;
    case "rootAnswer":rootAnswer(Number(b.dataset.i));break;
    case "again": if(["forms","transfer","challenge","listening","contrast"].includes(session))begin(quizEngine.shuffle(quizEngine.retry(questions)),session);else if(session==="light")lightRound();else if(session==="due")render("learn");else if(session==="recent")recentQuiz();else if(session==="review") mistakes(); else if(session==="paper")startPaper(paperKind); else if(session==="root") startRoots(words[(words.indexOf(questions[0].word)+1)%words.length]); else startQuiz(); break;
    case "retry": startQuiz(questions.filter(q => !q.result.correct)); break;
    case "advance":
      if(!questions[step]?.result)break;
      step++;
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
      if(languageMode==="challenge"){languageSettings();break}
      chinese = !chinese;
      document.querySelectorAll(".translation").forEach(el => el.hidden = !chinese);
      document.querySelectorAll(".onlyEnglish").forEach(el=>el.hidden=chinese);
      b.innerHTML = icon("translate")+(chinese?"隐藏":"显示")+"中文";
      b.setAttribute("aria-pressed",chinese); save("chinese",chinese); languageMode=chinese?"assist":"immerse";save("languageMode",languageMode);break;
    case "speed":
      slow = !slow; save("slow",slow);
      b.textContent = slow?"0.8×":"1.0×"; player.playbackRate = slow?0.8:1; break;
    case "zoom": openModal(w.zh,`<img class="largeArt" src="${plateURL(w)}" alt="${w.alt}"><p>${w.visual}</p>`,true); break;
    case "close": closePanel(); break;
    case "about": openModal("使用说明",`<p>打开即可在线学习。需要断网使用时，点右上角「离线包」再下载。点图放大看图解，点「美音」或「英音」听发音。音标、例句和听力跟随选择，下次打开会沿用。用左右箭头翻页，或打开乱序学习。</p>
      <p>点词卡上的「出处」查看选词依据。字母分级由图词独立制定，练习材料中的出现次数不代表考频。</p>
      <p>点「学术词图册」按来源筛选或选择主题，共 ${words.length} 词，分为 ${themes.length} 组。打开「词根拆解」或「词源联想」可查看记忆线索，练习辨义。</p>
      <p>点「学完」计入今日进度。同一词每天计一次，翻页和答题不计数。点击页顶的今日进度可调整目标。</p>
      <p>轻量复习每次最多三题，优先安排到期词和薄弱题型。白纸默写可切换为每页十词。听句复述先听完整示范，再录音自查。</p>
      <p>词卡下方可看图口述、对比辨析或切换学习模式。选「无图自测」练习新语境、词形或听写。「白纸默写」中可打开一页速览。</p>
      <p>进入「学习记录」查看生词本和错词本。答错的单词自动进入错词本，对应题型不靠额外提示全部答对后移入「已订正」。</p>
      <p>「遮图回想」在原词卡练习。学完后可点「无图自测」拼写最近学过的词，也可以选择综合练习。听写先播放再输入。白纸默写可在中译英、英译中和听写间切换。</p>
      <p>点「跟读」可在本机录音、回听、听句复述。选择语音识别可能使用浏览器的云端服务，仅核对朗读内容。复测时间依据回忆表现调整。</p>
      <p>无图自测里可选「短文补全」。每篇 10 空，只填缺少的字母。短文单独计分，不改变复习间隔。练习均为原创，非官方试题。记录只保存在当前设备的当前浏览器，清理网站数据会清除记录。</p>`); break;
  }
});
function closePanel(){
  endTransfer();
  visibleRows?.disconnect();visibleRows=null;
  if(speaking){silence();releaseVoice();player.removeAttribute("src")}
  if(typeof modal.close==="function") modal.close();
  else modal.removeAttribute("open");
}
function goalPanel(){
  const {goal,done}=learning.state;
  const controls=words.length<=6?`<div class="goalOptions">${words.map((_,i)=>`<label><input type="radio" name="daily" value="${i+1}" ${goal===i+1?"checked":""}><span>${i+1} 词</span></label>`).join("")}</div>`:
    `<label class="goalInput">每日词数<input type="number" inputmode="numeric" name="daily" required min="1" max="${words.length}" value="${goal}"></label>`;
  openModal("每日目标",`<p>每天想学几个词？这本图册共 ${words.length} 词。</p>
    <form id="goalForm">${controls}
    <p>每天想练多久？</p>
    <div class="goalOptions periods">${[3,5,10,15,30].map(n=>`<label><input type="radio" name="minutes" value="${n}" ${journal.minutes===n?"checked":""}><span>${n} 分钟</span></label>`).join("")}</div>
    <p>时间到会提醒休息。3 或 5 分钟按轻松模式复习，10 或 15 分钟为标准模式，30 分钟为加强模式。</p>
    <p>今天已学 ${done.length} 词。点「学完」才计入进度，每个词每天只计一次。按本机日期更新，达标后仍可继续学习。</p>
    <button class="primary" type="submit">保存目标</button></form>`);
}
function completeWord(){
  scene="daily";inPlace=null;
  memory.learn(words[index].id);
  const {added,reached,next}=learning.complete(words[index].id);
  if(!added){
    if(next){learning.choose(next);index=currentIndex();return render("learn")}
    return move(1);
  }
  const {done,goal}=learning.state;
  if(reached||!next){
    render("learn",false);
    openModal(next?"今日目标已达成":"这本图册学完了",`<p>今天已学 ${done.length} 个词，目标 ${goal} 个。合上图册，把最近学过的词拼一遍。</p>
      <div class="planActions"><button class="primary" data-act="practice">最近一组自测 ${icon("go")}</button>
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
    const date=new Date(last);
    const stamp=(date.getMonth()+1)+"月"+date.getDate()+"日";
    const kinds=rows.filter(r=>r.pending===pending).map(r=>quizEngine.labels[r.kind]).join("、");
    return `<article class="errorItem">
      <button class="entry" data-index="${index}"><img src="${plateURL(word)}" alt="" width="56" height="56">
      <span>${word.id}<small>${word.zh} · 累计错 ${count} 次</small></span>${icon("right")}</button>
      <div class="errorMeta"><span>${kinds}<small>上次答错 · ${stamp}</small></span>
      <button class="secondary" data-act="review" data-pending="${pending}" data-only="${word.id}">重练</button></div></article>`;
  }).join("");
  const empty=pending?"暂无待复习的单词。练习中答错的词会自动记在这里。":"每个出错的题型都答对一次，单词就会移到这里。";
  openModal("错词本",tabs+(body?body+`<button class="primary allReview" data-act="review" data-pending="${pending}">全部重练 ${icon("go")}</button>`:`<p>${empty}</p>`));
  watchRows(modal);
}
function move(delta) {
  scene="daily";
  const {order}=learning.state;
  const pos=order.indexOf(words[index].id);
  learning.choose(order[(pos+delta+order.length)%order.length]);
  index=currentIndex();
  render("learn");
  $(delta===1?'[data-act="next"]':'[data-act="prev"]').focus({preventScroll:true});
}
bindStudy("keydown",e=>{
  if(inPlace&&!modal.open){if(e.key==="Escape")uncover();return}
  if (mode!=="learn" || modal.open || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
    e.preventDefault();
    move(e.key==="ArrowRight"?1:-1);
  }
});
function refreshDay(){
  const changed=learning.rollover();
  if(changed&&!modal.open&&mode==="learn"&&!inPlace)index=currentIndex();
  if(!modal.open&&mode==="learn"&&!inPlace&&changed&&memory.due().length){render("welcome");return}
  if(changed&&mode==="records"&&!modal.open)records();
  if(!changed) return;
  if(mode==="learn"&&!inPlace&&!modal.open) render("learn",false);
  else meters();
}
window.addEventListener("storage",e=>{
  if(repo)return;
  if(e.key===journal.key){journal.refresh();return}
  if(e.key===memory.key){memory.restore();if(mode==="records")records();return}
  if(e.key!==learning.key) return;
  learning.restore();
  if(mode==="learn"&&!modal.open&&!inPlace) {index=currentIndex();render("learn",false)}
  else meters();
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&speaking)closePanel();lastTick=Date.now();if(!document.hidden&&readyForStudy)transact(refreshDay)});

let speaking=null, capture=null;
function releaseVoice(){
  capture?.cancel();
  capture=null;speaking=null;
}
function speak(part="word",blind=false){
  releaseVoice();silence();
  const word=words[index],describe=part==="describe",text=describe?word.discussion.sample:part==="word"?word.id:word[part][0];
  speaking={word,text,part,blind};
  capture=Voice.create(window,voiceFeedback);
  const voice=Language.accents[accent].name;
  openModal(describe?"看图说英语":"开口练习",`<section class="speech">
    ${describe?`<div class="describe"><img src="${plateURL(word)}" width="178" height="178" alt="本课插图"><p lang="en">${word.discussion.ask}</p>
      <small>先描述画面，再说说原因或结果。尝试说一到两句。</small>
      <details><summary>需要一点线索</summary><p lang="en">${word.id} · ${word.cue}</p></details>
      <details><summary>看看参考说法</summary><p lang="en">${text}</p></details></div>`:`
    <div class="switcher">${[["word","读单词"],["daily","读短句"],["repeat","听句复述"]].map(([id,label])=>
    `<button data-act="voiceMode" data-part="${id}" aria-pressed="${blind?id==="repeat":part===id}">${label}</button>`).join("")}</div>
    ${blind?`<p class="dictate">先听一句，试着原样说出来。</p>
      <div class="voiceChoice"><button data-act="voiceMode" data-part="repeat" aria-pressed="${part==="daily"}">短句</button>
      <button data-act="voiceMode" data-part="long" aria-pressed="${part==="lecture"}">讲座挑战</button></div>`:""}
    <p id="speakText" class="${part==="word"?"spokenWord":"spokenLine"}" lang="en" ${blind?"hidden":""}>${text}</p>
    <div class="demos"><button data-play="${part}" title="听示范" class="secondary">${icon("speaker")}听${voice}示范</button>
      ${blind?'<button data-act="revealSpoken">显示原句</button>':'<button data-act="voiceAccent">切换为'+(accent==="us"?"英音":"美音")+'</button>'}</div>
    <p class="coach" ${part!=="word"?"hidden":""}>${word.coach}</p>
    `}
    ${blind?`<p class="repeatGuide" id="repeatGuide">第一步　先听完整示范，尽量逐字复述。<br>第二步　录下自己的声音，再对照原句。</p>`:""}
    <div class="lab"><div class="demos">
      ${capture.local?`<button class="primary" id="talk" data-act="record" ${blind?"disabled":""}>${icon("mic")}开始录音</button>`:""}
      <button id="playBack" class="secondary" data-act="myVoice" hidden>${icon("play")}回听自己</button>
      <button class="primary" id="stop" data-act="stopVoice" hidden>停止</button></div>
      <p id="voiceStatus" role="status">${capture.local?"本机录音仅供回听，关闭练习即清除。":"当前环境无法录音，请在 Safari 或 Chrome 打开并允许麦克风。"}</p></div>
    ${!describe&&capture.canRecognize?`<details class="optIn"><summary>语音识别 · 核对朗读内容</summary>
    <p>需要另读一遍。浏览器可能将声音传给其识别服务。只核对用词和顺序，不评口音。图词不保存录音和识别原文。</p>
    <button class="secondary" data-act="recognize" ${blind?"disabled":""}>同意并开始识别</button></details>`:describe?"":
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
  if(!speaking)return;
  const busy=kind==="busy",status=$("#voiceStatus");
  modal.querySelectorAll(".speech button:not(#stop):not([data-act=close])").forEach(el=>el.disabled=busy);
  $("#stop").hidden=!busy;
  if($("#talk"))$("#talk").hidden=busy;
  status.textContent=value;
  if(busy||kind==="error")return;
  const {text,part,word}=speaking;
  const event={type:part==="describe"?"describe":"voice",part,id:word.id,time:Date.now(),accent,mode:kind,blind:speaking.blind,assisted:!!speaking.revealed};
  if($("#selfCheck")){
    $("#selfCheck").hidden=kind!=="clip";
    for(const box of modal.querySelectorAll("#selfCheck input"))box.checked=false;
  }
  if(kind==="clip"){
    speaking.clip=value;
    $("#playBack").hidden=false;
    $("#talk").textContent="重新录音";
    status.textContent=part==="describe"?"录好了。回听时留意是否用到了目标词，句子是否完整。":"录好了。对照示范听听哪里不同。";
  }else{
    const result=Voice.compare(text,value);
    event.matches=result.count;event.total=result.length;
    status.textContent=result.exact?"识别内容与示范一致。":"有些词没有匹配，可能是识别偏差。";
    const heard=$("#heard");
    heard.textContent="识别到的内容 · "+value;
    if(result.missing.length)heard.textContent+="\n再听一听 · "+result.missing.slice(0,3).join(" / ");
    if(result.extra.length)heard.textContent+="\n额外识别到 · "+result.extra.slice(0,3).join(" / ");
    $("#speakText").hidden=false;
    const reveal=$('[data-act="revealSpoken"]');if(reveal)reveal.textContent="隐藏原句";
  }
  transact(()=>journal.append(event));
}
function voiceAction(b){
  const {act,part}=b.dataset;
  if(act==="speak"){speak();return true}
  if(!speaking)return false;
  if(speaking.blind&&!speaking.heard&&["recognize","record"].includes(act)){
    toast("请先听完一次示范。");return true;
  }
  const limit=speaking.part==="word"?7000:speaking.part==="daily"?15000:30000;
  switch(act){
    case "voiceMode":if(part==="repeat"&&speaking.blind&&speaking.part==="daily")return true;
      speak(part==="long"?"lecture":part==="repeat"?"daily":part,part==="repeat"||part==="long");break;
    case "voiceAccent":selectAccent(accent==="us"?"uk":"us");speak(speaking.part,speaking.blind);break;
    case "revealSpoken":speaking.revealed=true;$("#speakText").hidden=!$("#speakText").hidden;
      b.textContent=$("#speakText").hidden?"显示原句":"隐藏原句";break;
    case "record":silence();$("#heard").textContent="";capture.record(limit);break;
    case "stopVoice":capture.stop();break;
    case "myVoice":silence();player.src=speaking.clip;player.playbackRate=1;
      player.play().catch(()=>toast("回听失败，请重新录音。"));break;
    case "recognize":if(window.navigator?.onLine===false){toast("离线时请用本机录音和回听。");break}silence();$("#heard").textContent="";capture.recognize(Language.accents[accent].lang,limit);break;
    default:return false;
  }
  return true;
}
modal.addEventListener?.("close",()=>{if(speaking&&!modal.open){silence();releaseVoice()}});
window.addEventListener("pagehide",()=>{silence();releaseVoice();if(modal.open)closePanel()});

let inPlace=null,returnY=0,scene="daily";
function hidePlate(){
  silence();
  if(!inPlace)returnY=window.scrollY||0;
  const w=words[index];
  inPlace=quizEngine.question(w,3);
  main.innerHTML=`<div class="tools"><button data-act="uncover">${icon("left")}展开词卡</button>
      <span class="smallNote">原地回想 · ${num(learning.state.order.indexOf(w.id)+1)} / ${num(words.length)}</span></div>
    <article class="sheet cover">
      <div class="fold"><div>${icon("book")}</div><b>图词</b><span>学术词图册</span></div>
      <div class="copy">
        <div class="eyebrow">遮图回想</div><h1>还记得这个词吗？</h1>
        <p class="english" lang="en">${w.definition}</p>
        <form id="inlineForm"><input name="guess" id="guess" required maxlength="70" spellcheck="false" autocomplete="off" autocapitalize="none" autocorrect="off" placeholder="写出完整单词" aria-label="写出完整单词">
          <button class="primary">核对</button></form>
        <div class="hints" id="clues"><button data-act="clue" ${languageMode==="challenge"?"hidden":""}>${icon("bulb")}给点提示</button><button data-act="forgot">想不起来</button></div>
        <div id="inlineStatus" role="status"></div>
        <div class="actions" id="inlineActions" hidden>
          <button class="secondary" data-act="uncover">再看词卡</button>
          <button class="primary" data-act="complete">学完 · 下一词 ${icon("go")}</button>
        </div>
      </div>
    </article>`;
  document.body.classList.remove("is-learning");
  window.scrollTo(0,0);$("#guess").focus({preventScroll:true});
}
function submitInline(value,method="typed"){
  const q=inPlace;
  if(!q||!quizEngine.submit(q,value,method))return;
  recordAttempt(q,"inline");
  $("#inlineForm").hidden=$("#clues").hidden=true;
  $("#inlineStatus").innerHTML=`<div class="inlineAnswer">
    <b>${q.result.correct?q.result.message:"再记一次 · 已记入错词本"}</b>
    ${spellingFeedback(q)||`<p lang="en">${q.word.id}</p>`}<small>${languageMode==="challenge"&&q.result.correct?"":q.word.zh}</small>
    ${q.result.correct?"":'<button data-act="recall">再拼一次</button>'}</div>`;
  $("#inlineActions").hidden=false;$("#inlineActions").scrollIntoView({block:"nearest"});
}
function uncover(){
  render("learn",false);window.scrollTo(0,returnY);
  $('[data-act="recall"]').focus({preventScroll:true});
}
function pickQuiz(){
  const group=memory.recent(learning.state.done);
  silence();openModal("无图自测",`<div class="pick">
    ${group.length?`<button data-act="recent">${icon("pen")}<span>最近学过的 ${group.length} 个词<small>根据英文释义拼写，每词一次</small></span>${icon("right")}</button>`:""}
    <button data-act="all">${icon("layers")}<span>${setName(currentSet())} · 综合练习<small>听写、语境、词根与补全等题型</small></span>${icon("right")}</button>
    ${practiceChoices()}
    <button data-act="readList">${icon("book")}<span>短文补全<small>Complete the Words · ${Reading.ids.length} 篇，每篇 10 空</small></span>${icon("right")}</button>
    ${memory.due().length?`<button data-act="due">${icon("target")}<span>到期复测<small>按记忆计划复习</small></span>${icon("right")}</button>`:""}
  </div>`);
}
function recentQuiz(){
  closePanel();
  const group=quizEngine.shuffle(memory.recent(learning.state.done));
  if(group.length)begin(group.map(w=>quizEngine.question(w,3)),"recent");
  else startQuiz();
}
function dailySummary(){
  const {goal,done}=learning.state;
  const plan=journal.plan(memory.due().length,goal,done.length);
  const time=Math.floor(journal.seconds/60)+" 分 "+journal.seconds%60+" 秒";
  return `<button data-act="goal" class="pace"><span>今日练习 · ${time} / ${journal.minutes} 分钟</span>
    <span>${plan.left?("建议复习 "+plan.reviews+" 词 · 新学 "+plan.fresh+" 词"):"今天的时间到了，可以休息了"} ${icon("sliders")}</span></button>`;
}
let touched=Date.now(),lastTick=touched;
for(const event of ["keydown","pointerdown","scroll"])document.addEventListener(event,()=>{touched=Date.now()},{passive:true});
function trackTime(){
  const now=Date.now(),elapsed=Math.floor((now-lastTick)/1000);
  lastTick=now;
  if(document.hidden||elapsed<=0||elapsed>15||now-touched>60000)return;
  if(journal.tick(elapsed))toast("今天的学习时间到了，可以放心休息。");
  if(mode==="records"&&!modal.open&&$(".pace")&&document.activeElement!==$(".pace"))$(".pace").outerHTML=dailySummary();
}
function startStudy(){
  index=currentIndex();
  languageMode=read("languageMode",read("chinese",true)?"assist":"immerse");
  chinese=languageMode==="assist";slow=read("slow",false);accent=Language.choice(read("accent","us"));
  if(!sharedStart())render(memory.due().length?"welcome":"learn",false);
  offerTransfer();
}
function enableStudy(){
  readyForStudy=true;
  if(repo)document.dispatchEvent(new Event("tuci:saved"));
  setInterval(()=>{if(!document.hidden)transact(trackTime)},5000);
  setInterval(()=>transact(refreshDay),60000);
  window.addEventListener("hashchange",()=>transact(sharedStart));
}
if(repo){
  repo.open().then(()=>repo.run(startStudy,reloadRecords)).catch(()=>{
    temporary=true;repo.temporary();reloadRecords();startStudy();
  }).finally(enableStudy);
}else{startStudy();enableStudy()}
