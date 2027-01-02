export function mount(app){
  const {frames,groups,summary,framesFor}=app.expression;
  const btn=(act,label,attr="",css="secondary")=>`<button class="${css}" data-act="${act}" ${attr}>${label}</button>`;
  let section=0;
  function library(index=section){
    section=index;
    const log=app.journal.week();
    const used=new Set(log.filter(e=>e.part==="frame").map(e=>e.frame));
    app.main.innerHTML=`<div class="pathTop">${btn("lab",app.icon("left")+"开口练习","","")}<span>句型库</span></div>
    <section class="talkHub frameBank">
      <div class="talkHead"><div><span class="talkTag">SENTENCE PATTERNS</span><h1>今天，想怎么说？</h1></div>
      <span class="patternCount">近七天练过 ${used.size} / ${frames.length} 个句型</span></div>
      <p>选一种表达目的，读一遍生活例句，再用同一个句型回答新问题。</p>
      <div class="patternTabs">${groups.map((g,i)=>btn("frameGroup",g,`data-group="${i}" aria-pressed="${i===index}"`,"")).join("")}</div>
      <div class="frameRows">${frames.filter(f=>f.group===section).map(f=>`<article class="frameRow">
        <div><small>${String(f.n).padStart(2,"0")}　${f.tip}${used.has(f.n)?" · 已练":""}</small>
        <h2 lang="en">${f.stem} …</h2>
        <details><summary>看生活例句</summary><p lang="en">${f.example}</p></details></div>
        ${btn("frameTask","试着说 "+app.icon("right"),`data-frame="${f.n}"`)}</article>`).join("")}
      </div></section>`;
  }
  function tools(){
    return `<div class="talkGrid expressGrid"><article><span class="talkTag">01　/　句型库</span>
      <h2>找一句合适的开头</h2><p>从解释现象到课堂提问，练 30 个常用句型。</p>${btn("frames","挑一个句型")}</article>
      <article><span class="talkTag">02　/　情境练习</span><h2>换个场景说</h2><p>合上图册，补出关键词，再加一句自己的解释。</p>${btn("sceneSet","练最近的词")}</article></div>`;
  }
  function dueCard(q=summary()){
    return `<section class="talkSet weekDue"><div><span class="talkTag">DAY 07　/　迁移复测</span><h2>过了一周，还能用吗？</h2>
      <p>${q.due.length} 个词等你回答新问题。先不翻词卡，每轮最多三个。</p></div>${btn("weekDue","开始复测","","primary")}</section>`;
  }
  function retention(){
    const q=summary();
    const learned=k=>app.words.filter(w=>app.profile(w.id)[k].solid).length;
    const log=app.journal.week();
    const count=(parts)=>new Set(log.filter(e=>e.type==="training"&&parts.includes(e.part)&&!e.assisted&&e.level==="clear").map(e=>e.id)).size;
    const number=(label,n)=>`<div class="skill"><span>${label}</span><b>${n} 词</b></div>`;
    return `<section class="weekPanel"><span class="talkTag">DAY 07　/　新情境首答 · 累计</span>
      <h2>七天后，换个问题还能说吗？</h2>
      <p class="weekResult">${q.mature?`<strong>${q.clear} / ${q.mature}</strong> 词独立说清 · 自评`:q.started?"等待第一次复测":"先开口练一个词"}</p>
      <p>已开始 ${q.started} 词 · 已到期 ${q.mature} 词 · 待答 ${q.due.length} 词</p>
      <p>无提示 ${q.done-q.supported} · 有提示 ${q.supported} · 仅文字 ${q.typed} · 未答 ${q.due.length-q.typed}</p>
      <p>借助提示后说清 ${q.helped} 词 · 想再练 ${q.again} 词</p>
      ${q.due.length?btn("weekDue","先答一组","","primary"):q.next?`<p>下次复测 · ${new Date(q.next).toLocaleString("zh-CN",{month:"long",day:"numeric",hour:"2-digit",minute:"2-digit"})}</p>`:btn("lab","去练口语")}
      <details><summary>怎么算独立完成？</summary><p>从 2.4 版第一次词汇口语练习起满七天，才出现保留的新题。每词只计首次提交。看过提示、十分钟内刚练过、离开后重开，均按辅助练习记录。跳过仍待答。中间可以继续复习。</p></details>
    </section><div class="talkGrid"><article><h2>当前词汇表现</h2>
      ${number("英文辨义",learned(0))}${number("听音写词",learned(1))}${number("无图拼写",learned(3))}${number("隔天独立答对",learned(2))}
      <p>按本机每个词的能力记录统计。</p></article>
      <article><h2>近七天独立表达</h2>${number("课堂解释",count(["class"]))}${number("换场景说",count(["scene"]))}${number("七天新题",count(["week"]))}
      <p>按词去重，仅计无辅助且自评说清的回答。录音识别只核对文字。</p></article></div>`;
  }
  function minute(run,w){
    const say=run.phase===1;
    app.main.innerHTML=`<div class="pathTop">${btn("home",app.icon("left")+"今日学习","","")}<span>一分钟开口　${say?"2":"1"} / 3</span></div>
      <section class="guided firstMinute">
        <div class="pathPicture"><img src="previews/glacier.webp?v=${document.documentElement?.dataset.release}" alt="山谷中缓慢移动的冰川" width="400" height="400"></div>
        <div class="pathBody"><span class="talkTag">${say?"02　/　说出一个动作":"01　/　看图听一句"}</span>
        <h1 lang="en">glacier</h1><p>冰川 · 在陆地上缓慢移动的巨大冰体</p>
        ${say?`<p class="pathSentence" lang="en">The glacier <mark>flows</mark> …</p><p>试着补上方向，说说它往哪里流。先自己说出来。</p>
        <details class="starterHint"><summary>看看一种说法</summary><p lang="en">The glacier flows slowly down the valley.</p></details>`:
        `<p class="pathSentence" lang="en">${app.expression.minuteLine}</p><div class="minuteAccent" role="group" aria-label="选择口音并听例句">${Object.entries(app.Language.accents).map(([key,accent])=>`<button class="pathSound" data-accent="${key}" aria-pressed="${key===app.accent}" data-play="daily" data-track-id="glacier" title="听${accent.name}例句">${app.icon("speaker")}听${accent.name}</button>`).join("")}</div>`}
        ${btn("minuteNext",say?"收起图，自己再说一次":"试着说一句","","primary")}</div></section>`;
  }
  function problem(w,task){
    if(task.part==="minute")return ["What moves slowly down an icy valley? Describe it in one sentence.","The glacier flows slowly down the valley.","The … flows …","先想起冰川的英文，再说出移动方向。"];
    if(task.part==="week")return [w.transfer[0],w.transfer[1],w.transfer[2]+" …","用上 "+w.id+"，再说出一个细节。"];
    if(task.part==="frame"){
      const f=frames[task.frame-1];
      return [f.prompt,f.model,f.stem+" …",f.tip+" · 试着用上 "+w.id];
    }
    const prompt=w.contexts[0].split("The missing term means")[0].trim();
    return [prompt,prompt.replace("___",w.id),framesFor(w).map(f=>f.stem+" …").join("　/　"),"关键词 · "+w.id+"。先补全，再用自己的话解释或举例。"];
  }
  app.practiceLab={library,tools,dueCard,retention,minute,problem};
}
