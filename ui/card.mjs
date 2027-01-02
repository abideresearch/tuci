export function mount(app){
const {Language, quizEngine}=app;
function pairs(rows) {
  return rows.map(([word,zh])=>`<div class="pair"><span lang="en">${word}</span><small class="translation" ${app.chinese?"":"hidden"}>${zh}</small></div>`).join("");
}
const rootTitle=w=>w.roots.origin==="整词联想"?"整词联想":w.roots.parts.length===1?"词源联想":"词根拆解";
function rootPanel(w) {
  const {parts,origin,note,transfer:[term,meaning,detail]}=w.roots;
  const blocks=parts.map(([part,meaning])=>`<div><b lang="en">${part}</b><small>${meaning}</small></div>`);
  app.openModal(rootTitle(w),`<div class="rootLesson">
    <h3 lang="en">${w.id}</h3>
    <div class="morphemes">${blocks.join('<span>+</span>')}</div>
    <p><strong>${["构词线索","整词联想"].includes(origin)?origin:origin+"词源"}</strong>　${note}</p>
    <div class="related"><h2>关联表达</h2>
    <p><b lang="en">${term}</b>　${meaning}</p><p>${detail}</p></div>
    <button class="primary" data-act="rootPractice">${parts.length===1?"练一练词义":"练一练词根"} ${app.icon("go")}</button>
  </div>`);
}
function lesson(w,key="daily") {
  const [en,zh]=w[key], daily=key==="daily";
  return `<div class="sceneBar">
    ${app.exampleButton(key,daily?"日常例句":"学术讲座")}
    <h2>${daily?"例句":"学术讲座"}</h2>
    <button data-act="context" data-scene="${daily?"lecture":"daily"}">${daily?"听讲座句":"返回短句"} ${app.icon("right")}</button>
  </div>
  <p class="english" lang="en">${en.replace(w.id,"<mark>"+w.id+"</mark>")}</p>
  <p class="translation" ${app.chinese?"":"hidden"}>${zh}</p>`;
}
function card() {
  app.inPlace=null;
  const w=app.words[app.index], {order,done,random}=app.learning.state;
  const position=order.indexOf(w.id)+1, learned=done.includes(w.id);
  app.memory.exposeMany([w.id],app.memory.get(w.id)?.due<=Date.now());
  if(app.scene!=="daily"&&app.scene!=="lecture")app.scene="daily";
  const selected=app.languageMode==="challenge"?"挑战中":app.chinese?"隐藏中文":"显示中文";
  app.main.innerHTML=`<div class="tools">
    <div class="booktools"><button class="deck" data-act="list">${app.icon("layers")}${app.course.collection}${app.icon("down")}</button>
    <button class="shuffle" data-act="shuffle" aria-pressed="${random}">${app.icon("shuffle")}${random?"乱序中":"乱序"}</button></div>
    <div class="pager"><span class="progress"><b>${app.num(position)}</b> / ${app.num(order.length)}</span>
    <button class="round" data-act="prev" aria-label="上一个词">${app.icon("left")}</button>
    <button class="round" data-act="next" aria-label="下一个词">${app.icon("right")}</button></div>
  </div>
  <article class="sheet">
    <div class="art">
      <button class="plate" data-act="zoom" aria-label="放大插图，查看图解">
        <img src="${app.plateURL(w)}" alt="${w.alt}" width="1200" height="1200" fetchpriority="high">
        <span class="round">${app.icon("expand")}</span>
      </button>
      <button class="caption" data-act="zoom">${w.question}<span>看图解 ${app.icon("right")}</span></button>
    </div>
    <div class="copy">
      <div class="byline"><span>${w.subject}　·　${w.field}</span>
        <button class="toggle" data-act="translate" aria-pressed="${app.chinese}">${app.icon("translate")}${selected}</button></div>
      <div class="headline"><h1 lang="en">${w.id}</h1><button class="bookmark" data-act="save">${app.icon("bookmark")}</button></div>
      <div class="pronounce">${app.accentButtons()}<button class="speak" data-act="speak">${app.icon("mic")}跟读</button><span id="ipa" lang="${Language.accents[app.accent].lang}" aria-live="polite">/${w.ipa[app.accent]}/</span>
        <button data-act="speed" aria-label="切换播放速度">${app.slow?"0.8":"1.0"}×</button></div>
      <div class="senseRow"><div class="meaning"><em>${w.pos||"n."}</em><span class="translation" ${app.chinese?"":"hidden"}>${w.zh}</span></div>${app.sourceButton(w)}</div>
      <p class="english definition" lang="en">${w.definition}</p>
      <button class="rootLink" data-act="roots" aria-haspopup="dialog">${app.icon("plant")}<span>${rootTitle(w)}</span><b lang="en">${w.roots.parts.map(([part])=>part.replace(/-/g,"")).join(" + ")}</b>${app.icon("right")}</button>
      <section class="example" id="scene">${lesson(w,app.scene)}</section>
      <div class="directTalk">${app.speakingLab.known().includes(w.id)?
        '<button data-act="wordTalk">直接开口</button><button data-act="knownWord">撤销熟词</button>':
        '<button data-act="knownWord">已认识，直接开口 →</button>'}</div>
      <div class="dock">
        <button class="secondary" data-act="recall">${app.icon("target")}遮图回想</button>
        <button class="primary" data-act="complete">${learned?"已学 · 下一词":done.length===order.length-1?"学完本词":"学完 · 下一词"}${app.icon("go")}</button>
      </div>
    </div>
  </article>
  ${app.abilities(w)}
  <div class="talkActions wordPractice"><button class="secondary" data-act="wordTalk" data-kind="retell">${app.icon("wave")}听后转述</button>
  <button class="secondary" data-act="wordTalk" data-kind="class">${app.icon("cap")}课堂提问</button><button class="secondary" data-act="wordTalk" data-kind="scene">换个场景说</button></div>
  ${app.practiceTools(w)}
  ${app.setBar(app.currentSet(),"learn")}
  <div class="indexStrip">
    ${app.trio().map(item=>{
      const id=item.id;
      if(item!==w&&app.memory.get(id)?.due<=Date.now())return `<button data-act="due">待复测 · 去练习 ${app.icon("go")}</button>`;
      return `<button data-index="${app.words.indexOf(item)}" aria-pressed="${item===w}"><img src="${app.plateURL(item)}" width="51" height="51" loading="lazy" alt="">
      <span lang="en">${item.id}</span>${done.includes(id)?app.icon("tick"):""}</button>`;
    }).join("")}
  </div>
  <section class="notes">
    <div><h2>${app.icon("link")}常用搭配</h2>${pairs(w.phrases)}</div>
    <div><h2>${app.icon("plant")}词族</h2>${pairs(w.family)}</div>
    <div><h2>${app.icon("bulb")}记忆提示</h2><p class="translation" ${app.chinese?"":"hidden"}>${w.tip}</p>
    <p class="onlyEnglish" ${app.chinese?"hidden":""}>${w.cloze}</p></div>
  </section>`;
  app.refreshSaved();
}
function completeWord(){
  app.scene="daily";app.inPlace=null;
  app.memory.learn(app.words[app.index].id);
  const {added,reached,next}=app.learning.complete(app.words[app.index].id);
  if(!added){
    if(next){app.learning.choose(next);app.index=app.currentIndex();return app.render("learn")}
    return move(1);
  }
  const {done,goal}=app.learning.state;
  if(reached||!next){
    app.render("learn",false);
    app.openModal(next?"今日目标已达成":"这本图册学完了",`<p>今天已学 ${done.length} 个词，目标 ${goal} 个。合上图册，把最近学过的词拼一遍。</p>
      <div class="planActions"><button class="primary" data-act="practice">最近一组自测 ${app.icon("go")}</button>
      <button class="secondary" data-act="resume" data-id="${next||""}">${next?"继续学下一个词":"返回图册"}</button></div>`);
  } else {
    app.learning.choose(next);
    app.index=app.currentIndex();app.render("learn");app.toast("今日已学 "+done.length+" 词");
  }
}
function move(delta) {
  app.scene="daily";
  const {order}=app.learning.state;
  const pos=order.indexOf(app.words[app.index].id);
  app.learning.choose(order[(pos+delta+order.length)%order.length]);
  app.index=app.currentIndex();
  app.render("learn");
  app.$(delta===1?'[data-act="next"]':'[data-act="prev"]')?.focus({preventScroll:true});
}
app.inPlace=null; app.returnY=0; app.scene="daily";
function hidePlate(){
  app.silence();
  if(!app.inPlace)app.returnY=window.scrollY||0;
  const w=app.words[app.index];
  app.inPlace=quizEngine.question(w,3);
  app.main.innerHTML=`<div class="tools"><button data-act="uncover">${app.icon("left")}展开词卡</button>
      <span class="smallNote">原地回想 · ${app.num(app.learning.state.order.indexOf(w.id)+1)} / ${app.num(app.words.length)}</span></div>
    <article class="sheet cover">
      <div class="fold"><div>${app.icon("book")}</div><b>图词</b><span>${app.course.collection}</span></div>
      <div class="copy">
        <div class="eyebrow">遮图回想</div><h1>还记得这个词吗？</h1>
        <p class="english" lang="en">${w.definition}</p>
        <form id="inlineForm"><input name="guess" id="guess" required maxlength="70" spellcheck="false" autocomplete="off" autocapitalize="none" autocorrect="off" placeholder="写出完整单词" aria-label="写出完整单词">
          <button class="primary">核对</button></form>
        <div class="hints" id="clues"><button data-act="clue" ${app.languageMode==="challenge"?"hidden":""}>${app.icon("bulb")}给点提示</button><button data-act="forgot">想不起来</button></div>
        <div id="inlineStatus" role="status"></div>
        <div class="actions" id="inlineActions" hidden>
          <button class="secondary" data-act="uncover">再看词卡</button>
          <button class="primary" data-act="complete">学完 · 下一词 ${app.icon("go")}</button>
        </div>
      </div>
    </article>`;
  document.body.classList.remove("is-learning");
  window.scrollTo(0,0);app.$("#guess")?.focus({preventScroll:true});
}
function submitInline(value,method="typed"){
  const q=app.inPlace;
  if(!q||!quizEngine.submit(q,value,method))return;
  app.recordAttempt(q,"inline");
  app.$("#inlineForm").hidden=app.$("#clues").hidden=true;
  app.$("#inlineStatus").innerHTML=`<div class="inlineAnswer">
    <b>${q.result.correct?q.result.message:"再记一次 · 已记入错词本"}</b>
    ${app.spellingFeedback(q)||`<p lang="en">${q.word.id}</p>`}<small>${app.languageMode==="challenge"&&q.result.correct?"":q.word.zh}</small>
    ${q.result.correct?"":'<button data-act="recall">再拼一次</button>'}</div>`;
  app.$("#inlineActions").hidden=false;app.$("#inlineActions").scrollIntoView({block:"nearest"});
}
function uncover(){
  app.render("learn",false);window.scrollTo(0,app.returnY);
  app.$('[data-act="recall"]')?.focus({preventScroll:true});
}
Object.assign(app,{pairs, rootTitle, rootPanel, lesson, card, completeWord, move, hidePlate, submitInline, uncover});
}
