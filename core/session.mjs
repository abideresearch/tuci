export function mount(app){
const {Repository, DeckIndex, Progress, Journal, Memory, Language}=app;
const paths = {
  home:"M3 11l9-8 9 8v10h-6v-7H9v7H3z",
  wave:"M3 10v4m3.6-8v12m3.6-15v18m3.6-13v8m3.6-11v14m3.6-9v4",
  shield:"M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8.5 12l2.3 2.3 4.8-5",
  download:"M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3",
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
app.mode = "learn"; app.index = 0; app.questions = []; app.step = 0; app.active=undefined; app.timer=undefined; app.playback = 0;
function toast(message) {
  const el = $("#notice");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(app.timer);
  app.timer = setTimeout(() => el.hidden = true, 3000);
}
app.legacyStorage=undefined; app.factory=undefined;
try{app.legacyStorage=window.localStorage;app.factory=window.indexedDB}catch{}
const repo=window.location?.href?Repository.create(app.factory,app.legacyStorage,"tuci.learning.v6:"+new URL("./",window.location.href).pathname,app.course.id):null;
const store=repo||app.legacyStorage;
app.temporary=false; app.readyForStudy=!repo; app.pendingRecords=0;
function read(key, fallback) {
  try {return JSON.parse(store.getItem("tuci.v1." + key)) ?? fallback}
  catch {return fallback}
}
function save(key, value) {
  try {store.setItem("tuci.v1." + key, JSON.stringify(value))}
  catch {toast("浏览器未允许保存，当前页面仍可使用。")}
}
const saved = new Set([].concat(read("saved",[])).filter(id=>app.positions.has(id)));
app.languageMode=read("languageMode",read("chinese",true)?"assist":"immerse");
app.chinese = app.languageMode==="assist"; app.slow = read("slow",false);
app.accent = Language.choice(read("accent","us"));
const learning = Progress.create(app.words,store,undefined,undefined,app.course.defaultGoal);
const currentIndex = () => app.positions.get(learning.state.current);
app.index=currentIndex();
const journal=Journal.create(store);
const memory=Memory.create(app.words,store,()=>Date.now(),()=>journal.minutes,journal.append);
function reloadRecords(){
  learning.restore();memory.restore();journal.refresh();
  saved.clear();
  for(const id of [].concat(read("saved",[])))if(typeof id==="string")saved.add(id);
}
function transact(fn){
  if(!repo||app.temporary)return fn();
  app.pendingRecords++;
  return repo.run(fn,reloadRecords).catch(async error=>{
    // The transaction rolled back. Never silently continue writing a partial result.
    console.error("Learning transaction failed",error);
    try{await repo.run(()=>{},reloadRecords)}
    catch{app.temporary=true;repo.temporary();reloadRecords()}
    app.closePanel();app.index=currentIndex();app.render("records",false);
    const warning=$("#temporary");
    warning.hidden=false;
    warning.textContent=app.temporary?"本机存储不可用，当前为临时学习。请先导出备份。":"本次操作未保存，已恢复上次记录。请检查存储空间后重试。";
  }).finally(()=>{
    if(!--app.pendingRecords)document.dispatchEvent(new Event("tuci:saved"));
  });
}
function bindStudy(type,handler){
  document.addEventListener(type,e=>{
    if(!app.readyForStudy)return;
    if(type==="submit")e.preventDefault();
    if(type==="keydown"&&!["ArrowLeft","ArrowRight","Escape"].includes(e.key))return;
    if(type==="keydown"&&app.mode==="learn"&&!app.inPlace&&!modal.open&&e.key!=="Escape"&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey)e.preventDefault();
    const button=type==="click"&&e.target.closest("button");
    if(type==="click"&&!button&&e.target!==modal)return;
    // Keep user activation for media, microphone, clipboard and file chooser.
    if(button&&(button.dataset.play||["talkMic","talkStop","talkReplay","firstReplay","record","stopVoice","recognize","myVoice","copyURL","importBackup","openLegacy"].includes(button.dataset.act)))return handler(e);
    return transact(()=>{
      if(e.target.isConnected===false)return;
      handler(e);
    });
  });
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
  $("#temporary").hidden=!app.temporary&&learning.persistent&&memory.persistent&&journal.persistent;

}
function refreshSaved() {
  meters();

  const b = $('[data-act="save"]');
  if (b) {
    b.setAttribute("aria-pressed",saved.has(app.words[app.index].id));
    b.title = saved.has(app.words[app.index].id) ? "移出生词本" : "加入生词本";
    b.setAttribute("aria-label", b.title);
  }
}
const num = n => String(n).padStart(2,"0");
const plateURL=w=>w.id==="erosion"?w.image+"?v=6":w.image;
const {themes,groupAt,groupIndex,convert}=DeckIndex.create(app.words,app.catalog.groups);
const sheetCount=Math.ceil(app.words.length/10);
const setOf=id=>groupIndex(learning.state.order.indexOf(id));
const currentSet=()=>setOf(app.words[app.index].id);
const setName=n=>learning.state.random?"乱序学习":themes[n];
const trio=(n=currentSet())=>groupAt(learning.state.order,n).map(id=>app.words[app.positions.get(id)]);
app.recordSet=0; app.paperSet=0; app.roundKey="round";
Object.assign(app,{paths, icon, $, main, modal, player, toast, repo, store, read, save, saved, learning, currentIndex, journal, memory, reloadRecords, transact, bindStudy, meters, refreshSaved, num, plateURL, themes, groupAt, groupIndex, convert, sheetCount, setOf, currentSet, setName, trio});
}
