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
function resolvedWord(w){
  return w.roots?w:(app.catalog.starter?.id===w.id?app.catalog.starter:w);
}
// First-visit onboarding is local, not part of a portable learning backup.
const browseKey="tuci.local.browseStarted";
function hasBrowsed(){try{return app.store.getItem(browseKey)==="1"}catch{return false}}
function rememberBrowse(){try{if(!hasBrowsed())app.store.setItem(browseKey,"1")}catch{}}
function selectWord(id){
  if(!app.positions.has(id))return;
  rememberBrowse();
  app.learning.choose(id);
  app.index=app.currentIndex();
}
function card(opts={}) {
  app.inPlace=null;
  const raw=app.words[app.index], w=resolvedWord(raw), {order,done,random}=app.learning.state;
  const position=order.indexOf(w.id)+1, learned=done.includes(w.id);
  const preview=opts.home&&["glacier","iceberg","avalanche"].includes(w.id);
  const imgSrc=preview?`previews/${w.id}.webp?v=${document.documentElement?.dataset.release}`:app.plateURL(w);
  rememberBrowse();
  app.memory.exposeMany([w.id],app.memory.get(w.id)?.due<=Date.now());
  if(app.scene!=="daily"&&app.scene!=="lecture")app.scene="daily";
  const selected=app.languageMode==="challenge"?"挑战中":app.chinese?"隐藏中文":"显示中文";
  const showPrev=position>1||(app.wordSteps||0)>0;
  const notice=opts.notice?`<div class="homeNotice ${opts.weekDue?"weekDue":""}"><span><i></i>${opts.notice.text}</span>
    <button class="startPath" data-act="${opts.notice.act}" data-id="${opts.notice.pick||""}" data-set="${opts.notice.set||3}">${opts.notice.cta} ${app.icon("right")}</button></div>`:"";
  app.main.innerHTML=`${notice}<div class="tools">
    <div class="booktools"><button class="deck" data-act="list">${app.icon("layers")}${app.course.collection}${app.icon("down")}</button>
    <button class="shuffle" data-act="shuffle" aria-pressed="${random}">${app.icon("shuffle")}${random?"乱序中":"乱序"}</button></div>
    <div class="pager"><span class="progress"><b>${app.num(position)}</b> / ${app.num(order.length)}</span>
    <button class="round" data-act="prev" aria-label="上一个词">${app.icon("left")}</button>
    <button class="round" data-act="next" aria-label="下一个词">${app.icon("right")}</button></div>
  </div>
  <article class="sheet todayDesk" data-word="${w.id}">
    <div class="art">
      <button class="plate" data-act="zoom" aria-label="放大插图，查看图解">
        <img src="${imgSrc}" alt="${w.alt||w.zh}" width="1200" height="1200" fetchpriority="high">
        <span class="round">${app.icon("expand")}</span>
      </button>
      <button class="caption" data-act="zoom">${w.question||w.visual}<span>看图解 ${app.icon("right")}</span></button>
    </div>
    <div class="copy">
      <div class="byline"><span>${w.subject}　·　${w.field}</span>
        <button class="toggle" data-act="translate" aria-pressed="${app.chinese}">${app.icon("translate")}${selected}</button></div>
      <div class="headline"><h1 lang="en">${w.id}</h1>
        <div class="cardTopActs">
          <button class="markDone" data-act="complete" aria-pressed="${learned}" title="${learned?"今日已学":"记为今日已学"}">${app.icon("tick")}${learned?"已学":"学完"}</button>
          <button class="bookmark" data-act="save">${app.icon("bookmark")}</button>
        </div>
      </div>
      <div class="pronounce">${app.accentButtons()}<span id="ipa" lang="${Language.accents[app.accent].lang}" aria-live="polite">/${w.ipa[app.accent]}/</span>
        <button data-act="speed" aria-label="切换播放速度">${app.slow?"0.8":"1.0"}×</button></div>
      <div class="senseRow"><div class="meaning"><em>${w.pos||"n."}</em><span class="translation" ${app.chinese?"":"hidden"}>${w.zh}</span></div>${app.sourceButton(w)}</div>
      <p class="english definition" lang="en">${w.definition}</p>
      <button class="rootLink" data-act="roots" aria-haspopup="dialog">${app.icon("plant")}<span>${rootTitle(w)}</span><b lang="en">${w.roots.parts.map(([part])=>part.replace(/-/g,"")).join(" + ")}</b>${app.icon("right")}</button>
      <section class="example" id="scene">${lesson(w,app.scene)}</section>
      <div class="dock cardDock">
        <button class="primary ${opts.notice?"":"startPath"}" data-act="deepWord">深入学这个词 ${app.icon("go")}</button>
        <div class="dockStep ${showPrev?"two":"one"}">
          ${showPrev?`<button class="secondary" data-act="prev">${app.icon("left")}上一个词</button>`:""}
          <button class="secondary" data-act="next">下一个词 ${app.icon("right")}</button>
        </div>
      </div>
    </div>
  </article>
  <section class="notes">
    <div><h2>${app.icon("link")}常用搭配</h2>${pairs(w.phrases)}</div>
    <div><h2>${app.icon("plant")}词族</h2>${pairs(w.family)}</div>
    <div><h2>${app.icon("bulb")}记忆提示</h2><p class="translation" ${app.chinese?"":"hidden"}>${w.tip}</p>
    <p class="onlyEnglish" ${app.chinese?"hidden":""}>${w.cloze}</p></div>
  </section>
  <div class="homeQuietBar" role="navigation" aria-label="快捷入口">
    <button data-act="startDay">今日计划</button>
    <button data-act="minute">一分钟开口</button>
    <button data-act="demo">三词体验</button>
    <button data-act="report">七天报告</button>
    <button data-act="languages">学习模式</button>
  </div>`;
  app.refreshSaved();
}
function deepWord(){
  app.inPlace=null;
  const w=resolvedWord(app.words[app.index]);
  const n=app.groupIndex(app.words.indexOf(app.words[app.index]));
  const learned=app.learning.state.done.includes(w.id);
  const known=app.speakingLab.known().includes(w.id);
  const pilot=app.speakingLab.pilots[w.id];
  app.main.innerHTML=`<div class="pathTop"><button data-act="learn">${app.icon("left")}返回学词</button><span>深入运用 · ${w.id}</span></div>
  <section class="deepStudio">
    <header class="deepHead">
      <img src="${app.plateURL(w)}" width="68" height="68" alt="${w.zh}">
      <div class="deepTitle">
        <div><h1 lang="en">${w.id}</h1><span class="translation" ${app.chinese?"":"hidden"}>${w.zh}</span></div>
        <p lang="en">${w.definition}</p>
      </div>
      <div class="deepQuick">
        ${app.accentButtons()}
        <div class="directTalk">
          <button data-act="knownWord">${known?"撤销熟词":"标为熟词"}</button>
          <button data-act="complete">${learned?"今日已学":"记为已学"}</button>
        </div>
      </div>
    </header>
    <section class="deepGroup">
      <span class="talkTag">${pilot?"SCENARIO · 情境表达专项":"SPEAKING · 课堂词汇解释"}</span>
      <h2>${pilot?"用这个词回应一个真实情境":"用自己的英语向同学解释它"}</h2>
      <p>${pilot?pilot.chain+" · 试着说出观点与理由，回听后再说，最多三遍。":"不看词卡，试着把意思和用法讲清楚，回听后再试，最多三遍。"}</p>
      <button class="primary wideDeep" data-act="pilot" data-id="${w.id}">${app.icon("mic")}${pilot?"开口说一句 · 情境表达（同题三遍）":"开口说一句 · 课堂解释（同题三遍）"} ${app.icon("go")}</button>
      <div class="deepGrid">
        <button class="secondary" data-act="speak">${app.icon("mic")}跟读与复述</button>
        <button class="secondary" data-act="describe">${app.icon("chat")}看图说英语</button>
        <button class="secondary" data-act="wordTalk" data-kind="retell">${app.icon("wave")}听后转述</button>
        <button class="secondary" data-act="wordTalk" data-kind="scene">${app.icon("cap")}换个场景说</button>
      </div>
    </section>
    <section class="deepGroup">
      <span class="talkTag">RECALL · 主动回忆与辨析</span>
      <h2>合上图，测测是否真正掌握</h2>
      <div class="deepGrid">
        <button class="secondary" data-act="recall">${app.icon("target")}遮图回想拼写</button>
        <button class="secondary" data-act="rootPractice">${app.icon("plant")}词根辨义练习</button>
        <button class="secondary" data-act="contrast" data-n="${n}">${app.icon("layers")}同组对比辨析</button>
        <button class="secondary" data-act="shareSet">${app.icon("link")}分享三词挑战</button>
      </div>
    </section>
    ${app.abilities(w)}
  </section>`;
  app.refreshSaved();
}
function testHub(){
  const due=app.memory.due().length, recent=app.memory.recent(app.learning.state.done).length;
  const set=app.currentSet();
  app.main.innerHTML=`<section class="testHub">
    <div class="talkHead"><div><span class="talkTag">SELF-CHECK · 主动检索</span><h1>检验一下，你真的记住了吗？</h1>
      <p>合上插图，从拼写、语境、辨析和阅读四个角度检查掌握程度。</p></div></div>
    <section class="talkSet testLead">
      <div><h2>${due?"今天有 "+due+" 个到期词可复测":"先做一轮轻量复习"}</h2>
      <p>${due?"每轮最多 3 个词，优先巩固隔天独立回忆。":"优先安排到期词、薄弱题型和最近学过的词，每次最多 3 题。"}</p></div>
      <button class="primary" data-act="${due?"due":"mini"}" ${due?"":'data-type="light"'}>${due?"开始今日复习":"开始轻量复习"} ${app.icon("go")}</button>
    </section>
    <div class="testGrid">
      <button class="testTile" data-act="quiz"><span><b>无图自测</b><small>主动回忆 · 拼写、语境与词形</small></span>${app.icon("right")}</button>
      <button class="testTile" data-act="paper"><span><b>白纸默写</b><small>独立拼写 · 中译英、英译中与听写</small></span>${app.icon("right")}</button>
      <button class="testTile" data-act="pairTest" data-n="${set}"><span><b>易混辨析</b><small>读情境，区分一组相关概念</small></span>${app.icon("right")}</button>
      <button class="testTile" data-act="readList"><span><b>短文补全</b><small>托福阅读专项 · 每篇 10 空填词</small></span>${app.icon("right")}</button>
    </div>
    <div class="homeQuietBar" role="navigation" aria-label="更多自测工具">
      ${recent?'<button data-act="recent">最近学过拼写</button>':""}
      <button data-act="weak">针对弱项练习</button>
      <button data-act="listSheet">一页速览</button>
    </div>
  </section>`;
}
function completeWord(){
  app.scene="daily";
  const fromInline=!!app.inPlace;
  const stayDeep=app.mode==="deep"&&!fromInline;
  app.inPlace=null;
  app.recallReturn=null;
  const id=app.words[app.index].id;
  const {added,reached,next}=app.learning.complete(id);
  if(added||!app.memory.get(id)?.learned)app.memory.learn(id);
  if(stayDeep){
    app.deepWord();
    app.toast(added?"今日已学 "+app.learning.state.done.length+" 词":"今天已记过这个词");
    return;
  }
  const dest=app.mode==="home"?"home":"learn";
  if(!added){
    if(next){selectWord(next);return app.render(dest)}
    return move(1);
  }
  const {done,goal}=app.learning.state;
  if(reached||!next){
    app.render(dest,false);
    app.openModal(next?"今日目标已达成":"这本图册学完了",`<p>今天已学 ${done.length} 个词，目标 ${goal} 个。合上图册，把最近学过的词拼一遍。</p>
      <div class="planActions"><button class="primary" data-act="practice">最近一组自测 ${app.icon("go")}</button>
      <button class="secondary" data-act="resume" data-id="${next||""}">${next?"继续学下一个词":"返回学词"}</button></div>`);
  } else {
    selectWord(next);
    app.render(dest);app.toast("今日已学 "+done.length+" 词");
  }
}
function move(delta) {
  app.scene="daily";
  app.wordSteps=(app.wordSteps||0)+1;
  const {order}=app.learning.state;
  const pos=order.indexOf(app.words[app.index].id);
  const id=order[(pos+delta+order.length)%order.length];
  selectWord(id);
  // A deliberate flip may reveal a due word; record the peek in card().
  // Automatic home selection never reveals a due word.
  const due=app.memory.get(id)?.due<=Date.now();
  app.render(app.mode==="home"&&!due?"home":"learn");
  app.$(delta===1?'[data-act="next"]':'[data-act="prev"]')?.focus({preventScroll:true});
}
app.inPlace=null; app.returnY=0; app.scene="daily"; app.recallReturn=null;
function hidePlate(){
  app.silence();
  if(!app.inPlace){app.returnY=window.scrollY||0;app.recallReturn=app.mode}
  const fromDeep=app.recallReturn==="deep";
  const w=resolvedWord(app.words[app.index]);
  app.inPlace=quizEngine.question(w,3);
  app.main.innerHTML=`<div class="tools"><button data-act="uncover">${app.icon("left")}${fromDeep?"返回深入运用":"展开词卡"}</button>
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
          <button class="secondary" data-act="uncover">${fromDeep?"返回深入运用":"再看词卡"}</button>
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
  const target=app.recallReturn==="deep"?"deep":app.recallReturn==="home"?"home":"learn";
  app.recallReturn=null;
  app.render(target,false);window.scrollTo(0,app.returnY);
  app.$('[data-act="recall"]')?.focus({preventScroll:true});
}
Object.assign(app,{pairs, rootTitle, rootPanel, lesson, resolvedWord, hasBrowsed, selectWord, card, deepWord, testHub, completeWord, move, hidePlate, submitInline, uncover});
}
