"use strict";
const paths = {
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
let chinese = read("chinese", true), slow = false;
function refreshSaved() {
  $("#count").textContent = saved.size;
  const b = $('[data-act="save"]');
  if (b) {
    b.setAttribute("aria-pressed",saved.has(words[index].id));
    b.title = saved.has(words[index].id) ? "移出生词本" : "加入生词本";
    b.setAttribute("aria-label", b.title);
  }
}
const num = n => String(n).padStart(2,"0");
function media(part, label, body) {
  return `<button class="listen ${part}" data-play="${part}" aria-label="播放${label}" title="播放${label}">${body}</button>`;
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
  const id = q ? q.word.id : words[index].id;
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
  player.src = "audio/" + id + "-" + b.dataset.play + ".mp3";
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
    <h2>${icon(symbol)}${title}${media(key,title,icon("play"))}</h2>
    <p class="english" lang="en">${en.replace(w.id,"<mark>"+w.id+"</mark>")}</p>
    <p class="translation" ${chinese ? "" : "hidden"}>${translation}</p>
  </section>`;
}
function pairs(rows) {
  return rows.map(([word,zh])=>`<div class="pair"><span lang="en">${word}</span><small>${zh}</small></div>`).join("");
}
function card() {
  const w = words[index];
  main.innerHTML = `<div class="tools">
    <button class="deck" data-act="list">${icon("layers")}自然科学图册${icon("down")}</button>
    <div class="pager">
      <span class="progress"><b>${num(index+1)}</b> / ${num(words.length)}</span>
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
      <div class="pronounce">${media("word","单词美音",icon("speaker")+"美音")}<span lang="en">/${w.ipa}/</span>
        <button data-act="speed" title="切换播放速度" aria-label="切换播放速度">${slow?"0.8":"1.0"}×</button>
      </div>
      <div class="meaning"><em>n.</em>${w.zh}</div>
      <p class="english definition" lang="en">${w.definition}</p>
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
  <div class="actions"><button data-act="quiz" class="primary">开始检验${icon("go")}</button></div>`;
  refreshSaved();
}

function showQuiz() {
  const q = questions[step];
  if (!q) {
    const missed = questions.filter(item => !item.result.correct);
    main.innerHTML = `<section class="practice finish"><h1>本轮完成</h1>
      <strong>${questions.length - missed.length} / ${questions.length}</strong><p>首次作答正确</p>
      ${questions.map(({word,label,result}) => `<div class="report">${label}<span>${word.id}</span>${result.correct?"正确":"待复习"}</div>`).join("")}
      <div class="actions"><button class="primary" data-act="again">再练一轮</button>
      ${missed.length?'<button class="secondary" data-act="retry">重练错题</button>':'<button class="secondary" data-act="learn">返回图册</button>'}</div></section>`;
    return;
  }
  const {word:w,kind:k} = q;
  const gap = '<span class="blank">____</span>';
  const prompts = [
    `<h2 lang="en">${w.id}</h2>`,
    `<p class="sentence" lang="en">${w.cloze.replace("___",gap)}</p>`,
    media("word","美音",icon("speaker")+"播放美音")+'<p id="listenHint">先播放美音，再选择单词。</p>',
    `<p class="sentence">${w.zh}</p>`,
    `<small>Complete the Words · 单词专项练习</small><p class="sentence" lang="en">${w.complete.replace("___",'<span class="prefix">'+w.prefix+gap+'</span>')}</p>`
  ];
  main.innerHTML = `<div class="tools quiztools"><button data-act="learn">${icon("left")}返回图册</button>
    <span>第 ${step+1} / ${questions.length} 题</span></div>
    <section class="practice">
      <div class="meter"><i style="width:${100*(step+1)/questions.length}%"></i></div>
      <h1>${q.label}</h1>
      ${k===1||k===3?`<img class="thumb" src="${w.image}" alt="${w.alt}">`:""}
      ${prompts[k]}
      ${k<3 ? `<div class="options">${q.options.map((opt,i)=>`<button data-choice="${i}" ${k===2?"disabled":""}><b>${"ABCD"[i]}</b>${opt}</button>`).join("")}</div>` :
      `<form id="answer"><input name="answer" required maxlength="48" autocomplete="off" spellcheck="false" autocapitalize="none" autocorrect="off" aria-label="${k===3?"输入完整单词":"只填缺失的字母"}" placeholder="${k===3?"输入完整单词":"只填缺失的字母"}"><button class="primary">检查</button></form>`}
      <div role="status" id="feedback"></div>
      <button class="primary" data-act="advance" hidden>${step===questions.length-1?"查看结果":"下一题"}${icon("go")}</button>
    </section>`;
}
function answer(value) {
  const q = questions[step];
  if (!quizEngine.submit(q,value)) return;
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
  const advance = $('[data-act="advance"]');
  advance.hidden = false;
  advance.focus({preventScroll:true});
  advance.scrollIntoView({block:"nearest"});
}
function openModal(title,body,large=false) {
  modal.classList.toggle("large",large);
  modal.innerHTML = `<div class="dialogHead"><h2 id="modalTitle">${title}</h2>
     <button data-act="close" class="round" aria-label="关闭">${icon("close")}</button></div>${body}`;
  modal.showModal();
}
function list(favorites) {
  const items = words.map((w,i) => favorites && !saved.has(w.id) ? "" :
    `<button class="entry" data-index="${i}"><img src="${w.image}" width="60" height="60" alt=""><span>${w.id}<small>${w.zh}</small></span>${icon(i===index && mode==="learn"?"tick":"right")}</button>`);
  openModal(favorites ? "生词本" : "自然科学图册",items.join("") || "<p>点击单词旁的书签，就能把它放进生词本。</p>");
}
function render(nextMode, focus=true) {
  silence();
  mode = nextMode;
  for (const b of document.querySelectorAll("nav button")) b.setAttribute("aria-pressed",b.dataset.act === mode);
  if (mode === "learn") card();
  else showQuiz();
  if (focus) {
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
document.addEventListener("submit",event=>{
  event.preventDefault();
  if (event.target.id === "answer") answer(event.target.elements.answer.value);
});
document.addEventListener("click",event => {
  if (event.target === modal) {modal.close();return}
  const b = event.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.play) return play(b);
  if ("choice" in b.dataset) return answer(questions[step].options[b.dataset.choice]);
  if ("index" in b.dataset) {
    index = Number(b.dataset.index);
    modal.close();
    return render("learn");
  }
  const w = words[index];
  switch (b.dataset.act) {
    case "learn": if(mode!=="learn") render("learn"); break;
    case "quiz":
      if (mode==="quiz") break;
      startQuiz(); break;
    case "again": startQuiz(); break;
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
      slow = !slow;
      b.textContent = slow?"0.8×":"1.0×"; player.playbackRate = slow?0.8:1; break;
    case "zoom": openModal(w.zh,`<img class="largeArt" src="${w.image}" alt="${w.alt}"><p>${w.visual}</p>`,true); break;
    case "close": modal.close(); break;
    case "about": openModal("关于图词",`<p>这本自然科学小图册收录三个学术词。把图放大可以阅读图解，左右方向键可翻页。生词本和译文偏好只保存在当前浏览器。</p>
      <p>每轮五题，混合三个词。返回图册会结束当前练习。补全单词为原创单词专项练习，非 ETS 官方试题。</p>
      <p>光合作用插图与录音由 Grok 生成。其余插图由 OpenAI 生成，录音用 Kokoro 预制。</p>
      <a href="https://github.com/abideresearch/tuci" target="_blank" rel="noopener">GitHub · MIT</a>`); break;
  }
});
function move(delta) {
  index = (index + delta + words.length) % words.length;
  render("learn");
  $(delta===1?'[data-act="next"]':'[data-act="prev"]').focus({preventScroll:true});
}
function startQuiz(missed) {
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
render("learn",false);
