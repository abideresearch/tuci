"use strict";
const paths = {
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
let inReview=false, rootsOnly=false;
function meters(){
  const {goal,done}=learning.state;
  const n=done.length;
  $("#today").textContent = (n>=goal?"今日达标 ":"今日 ")+n+" / "+goal;
  $("#plan").setAttribute("aria-label","每日目标，今日已学 "+n+" 词，目标 "+goal+" 词，点击设置");
  $(".ring").style.setProperty("--angle",360*Math.min(1,n/goal)+"deg");
  const count=learning.entries().length;
  $("#errors").textContent=count;
  $("#errors").hidden=count===0;
  $("#temporary").hidden=learning.persistent;
  $("#count").hidden=saved.size===0;
}
function refreshSaved() {
  meters();
  $("#count").textContent = saved.size;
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
  const q = mode === "quiz" ? questions[step] : null;
  if (b.dataset.accent) selectAccent(b.dataset.accent);
  const track = Language.track(q ? q.word : words[index], b.dataset.play, accent);
  const fail = () => {
    if (token !== playback) return;
    silence();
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
      document.querySelectorAll("[data-choice]").forEach(el => el.disabled = false);
      $("#listenHint").textContent = "选择你听到的单词，可重复播放。";
    }
  } catch { fail() }
}
function example(w, key, title, symbol) {
  const [en, translation] = w[key];
  return `<section class="example">
    <h2>${icon(symbol)}${title}${exampleButton(key,title)}</h2>
    <p class="english" lang="en">${en.replace(w.id,"<mark>"+w.id+"</mark>")}</p>
    <p class="translation" ${chinese ? "" : "hidden"}>${translation}</p>
  </section>`;
}
function pairs(rows) {
  return rows.map(([word,zh])=>`<div class="pair"><span lang="en">${word}</span><small>${zh}</small></div>`).join("");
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
function card() {
  const w = words[index];
  const {order,done,random}=learning.state;
  const learned=done.includes(w.id);
  const position=order.indexOf(w.id)+1;
  main.innerHTML = `<div class="tools">
    <div class="booktools"><button class="deck" data-act="list">${icon("layers")}自然科学图册${icon("down")}</button><button class="shuffle" data-act="shuffle" aria-pressed="${random}" title="${random?"恢复顺序学习":"开启乱序学习"}">${icon("shuffle")}${random?"乱序中":"乱序"}</button></div>
    <div class="pager">
      <span class="progress"><b>${num(position)}</b> / ${num(words.length)}</span>
      <button class="round" data-act="prev" aria-label="上一个词">${icon("left")}</button>
      <button class="round" data-act="next" aria-label="下一个词">${icon("right")}</button>
    </div>
  </div>
  <article class="sheet">
    <div class="art">
      <button class="plate" data-act="zoom" aria-label="放大插图，查看图解">
        <img src="${w.image}" alt="${w.alt}" width="1200" height="1200">
        <span class="round">${icon("expand")}</span>
      </button>
      <div class="caption"><span>Fig. ${num(index+1)}</span><i></i>${w.subject}<small>${w.field}</small></div>
    </div>
    <div class="copy">
      <div class="headline"><h1 lang="en">${w.id}</h1><button class="bookmark" data-act="save">${icon("bookmark")}</button></div>
      <div class="pronounce">${accentButtons()}<span id="ipa" lang="${Language.accents[accent].lang}" aria-live="polite">/${w.ipa[accent]}/</span>
        <button data-act="speed" title="切换播放速度" aria-label="切换播放速度">${slow?"0.8":"1.0"}×</button>
      </div>
      <div class="meaning"><em>n.</em>${w.zh}</div>
      <div><p class="english definition" lang="en">${w.definition}</p>
        <button class="rootLink" data-act="roots" aria-haspopup="dialog">
          <span>词根拆解</span><b lang="en">${w.roots.parts.map(([part])=>part.replace(/-/g,"")).join(" + ")}</b>${icon("right")}
        </button>
      </div>
      ${example(w,"daily","简单例句","chat")}
      ${example(w,"lecture","学术例句","cap")}
      <button class="toggle" data-act="translate" aria-pressed="${chinese}">${icon("translate")}${chinese?"隐藏":"显示"}译文</button>
    </div>
  </article>
  <section class="notes">
    <div><h2>${icon("link")}常用搭配</h2>${pairs(w.phrases)}</div>
    <div><h2>${icon("plant")}词族</h2>${pairs(w.family)}</div>
    <div><h2>${icon("bulb")}记忆提示</h2><p>${w.tip}</p></div>
  </section>
<div class="dock"><button class="secondary" data-act="quiz">${icon("pen")}做题检验</button><button class="primary" data-act="complete">${learned?"已学过 · 下一词":done.length===words.length-1?"学完本词":"学完 · 下一词"}${icon(learned?"go":"tick")}</button></div>`;
  refreshSaved();
}

function showQuiz() {
  const q = questions[step];
  if (!q) {
    const missed = questions.filter(item => !item.result.correct);
    main.innerHTML = `<section class="practice finish"><h1>${inReview?(missed.length?"重练结束":"订正完成"):rootsOnly?"词根练习完成":"本轮完成"}</h1>
      <strong>${questions.length - missed.length} / ${questions.length}</strong><p>本轮首次答对</p>
      ${questions.map(({word,label,result}) => `<div class="report">${label}<span>${word.id}</span>${result.correct?"正确":"待复习"}</div>`).join("")}
      <div class="actions"><button class="primary" data-act="again">${inReview?"回到错词本":rootsOnly?"再练一词":"再练一轮"}</button>
      ${missed.length?'<button class="secondary" data-act="retry">重练错题</button>':'<button class="secondary" data-act="learn">返回图册</button>'}</div></section>`;
    return;
  }
  const {word:w,kind:k} = q;
  const gap = '<span class="blank">____</span>';
  const prompts = [
    `<h2 lang="en">${w.id}</h2>`,
    `<p class="sentence" lang="en">${w.cloze.replace("___",gap)}</p>`,
    accentButtons()+'<p id="listenHint">先点美音或英音，再选择听到的单词。</p>',
    `<p class="sentence">${w.zh}</p>`,
    `<small>Complete the Words · 单词专项练习</small><p class="sentence" lang="en">${w.complete.replace("___",'<span class="prefix">'+w.prefix+gap+'</span>')}</p>`,
    `<p class="rootPrompt">${w.roots.prompt}</p>`
  ];
  main.innerHTML = `<div class="tools quiztools"><button data-act="learn">${icon("left")}返回图册</button>
    <span>第 ${step+1} / ${questions.length} 题</span></div>
    <section class="practice">
      <div class="meter"><i style="width:${100*(step+1)/questions.length}%"></i></div>
      <h1>${q.label}</h1>
      ${k===1||k===3?`<img class="thumb" src="${w.image}" alt="${w.alt}">`:""}
      ${prompts[k]}
      ${q.options.length ? `<div class="options">${q.options.map((opt,i)=>`<button data-choice="${i}" ${k===2?"disabled":""}><b>${"ABCD"[i]}</b>${opt}</button>`).join("")}</div>` :
      `<form id="answer"><input name="answer" required maxlength="48" autocomplete="off" spellcheck="false" autocapitalize="none" autocorrect="off" aria-label="${k===3?"输入完整单词":"只填缺失的字母"}" placeholder="${k===3?"输入完整单词":"只填缺失的字母"}"><button class="primary">检查</button></form>`}
      <div role="status" id="feedback"></div>
      <button class="primary" data-act="advance" hidden>${step===questions.length-1?"查看结果":"下一题"}${icon("go")}</button>
    </section>`;
}
function answer(value) {
  const q = questions[step];
  if (!quizEngine.submit(q,value)) return;
  learning.record(q);
  meters();
  silence();
  document.querySelectorAll("[data-choice]").forEach((b,i) => {
    b.disabled = true;
    if (q.options[i] === q.answer) b.classList.add("good");
    else if (q.options[i] === q.result.value) b.classList.add("bad");
  });
  if ($("#answer")) {
    $("#answer input").disabled = true;
    $("#answer button").hidden = true;
  }
  if (q.kind === 4) $(".blank").textContent = q.answer;
  const feedback = $("#feedback");
  feedback.className = q.result.correct ? "good" : "bad";
  feedback.textContent = q.result.message;
  if(!q.result.correct){
    const note=document.createElement("small");
    note.textContent="已记入错词本";
    feedback.append(note);
  }
  const advance = $('[data-act="advance"]');
  advance.hidden = false;
  advance.focus({preventScroll:true});
  advance.scrollIntoView({block:"nearest"});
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
    return favorites && !saved.has(w.id) ? "" :
    `<button class="entry" data-index="${i}"><img src="${w.image}" width="60" height="60" alt=""><span>${w.id}<small>${w.zh}${learning.state.done.includes(w.id)?" · 今日已学":""}</small></span>${icon(i===index && mode==="learn"?"tick":"right")}</button>`;
  });
  openModal(favorites ? "生词本" : "自然科学图册",items.join("") || "<p>点击单词旁的书签，就能把它放进生词本。</p>");
}
function render(nextMode, focus=true) {
  silence();
  mode = nextMode;
  meters();
  document.body.classList.toggle("is-learning",mode==="learn");
  for (const b of document.querySelectorAll("nav [aria-pressed]")) b.setAttribute("aria-pressed",b.dataset.act === mode);
  if (mode === "learn") card();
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
  if ("choice" in b.dataset) return answer(questions[step].options[b.dataset.choice]);
  if ("index" in b.dataset) {
    index = Number(b.dataset.index);
    learning.choose(words[index].id);
    closePanel();
    return render("learn");
  }
  const w = words[index];
  switch (b.dataset.act) {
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
      if (mode==="quiz" && questions[step] && !rootsOnly) break;
      startQuiz(); break;
    case "roots": silence();rootPanel(w);break;
    case "rootPractice": closePanel();startRoots(w);break;
    case "again": if(inReview) mistakes(); else if(rootsOnly) startRoots(words[(words.indexOf(questions[0].word)+1)%words.length]); else startQuiz(); break;
    case "retry": startQuiz(questions.filter(q => !q.result.correct)); break;
    case "advance": step++; render("quiz"); break;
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
      b.innerHTML = icon("translate")+(chinese?"隐藏":"显示")+"译文";
      b.setAttribute("aria-pressed",chinese); save("chinese",chinese); break;
    case "speed":
      slow = !slow; save("slow",slow);
      b.textContent = slow?"0.8×":"1.0×"; player.playbackRate = slow?0.8:1; break;
    case "zoom": openModal(w.zh,`<img class="largeArt" src="${w.image}" alt="${w.alt}"><p>${w.visual}</p>`,true); break;
    case "close": closePanel(); break;
    case "about": openModal("使用说明",`<p>点图放大看图解，点「美音」或「英音」听发音。音标、例句和听力跟随选择，下次打开会沿用。用左右箭头翻页，或打开乱序学习。</p>
      <p>点「词根拆解」看构词、词源和联想词。点「练一练词根」做单题，答错也会记入错词本。</p>
      <p>点「学完」计入今日进度。同一词每天计一次，翻页和答题不计数。点击页顶的今日进度可调整目标。</p>
      <p>书签存入生词本。答错的单词自动进入错词本，对应题型全部答对后移入「已订正」。</p>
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
  const {added,reached,next}=learning.complete(words[index].id);
  if(!added){
    if(next){learning.choose(next);index=currentIndex();return render("learn")}
    return move(1);
  }
  const {done,goal}=learning.state;
  if(reached||!next){
    render("learn",false);
    openModal(next?"今日目标已达成":"这本图册学完了",`<p>今天已学 ${done.length} 个词，目标 ${goal} 个。来做六道题，看看还记得多少。</p>
      <div class="planActions"><button class="primary" data-act="practice">开始检验 ${icon("go")}</button>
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
function startRoots(word) {
  rootsOnly=true;
  inReview=false;
  questions=quizEngine.retry([{word,kind:5}]);
  step=0;
  render("quiz");
}
function startQuiz(missed) {
  rootsOnly=false;
  inReview=!!missed;
  questions = missed ? quizEngine.retry(missed) : quizEngine.create(words,words[index]);
  step = 0;
  render("quiz");
}
document.addEventListener("keydown",e=>{
  if (mode!=="learn" || modal.open || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
    e.preventDefault();
    move(e.key==="ArrowRight"?1:-1);
  }
});
function refreshDay(){
  if(!learning.rollover()) return;
  learning.choose(words[index].id);
  if(mode==="learn") render("learn",false);
  else meters();
}
window.addEventListener("storage",e=>{
  if(e.key!==learning.key) return;
  learning.restore();
  if(mode==="learn"&&!modal.open) {index=currentIndex();render("learn",false)}
  else meters();
});
document.addEventListener("visibilitychange",()=>{if(!document.hidden) refreshDay()});
setInterval(refreshDay,60000);
refreshSaved();
render("learn",false);
