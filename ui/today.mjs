export function mount(app){
  const {icon,quizEngine}=app;
  const sample=["glacier","iceberg","avalanche"].every(id=>app.positions.has(id))?
    ["glacier","iceberg","avalanche"]:app.words.slice(0,3).map(w=>w.id);
  const word=id=>app.words[app.positions.get(id)];
  const art=w=>`<img width="600" height="600" src="${app.plateURL(w)}" fetchpriority="high" alt="${w.zh}">`;
  const sound=(w,part,title)=>`<button class="pathSound" data-play="${part}" data-track-id="${w.id}" aria-label="${title}">${icon("speaker")}${title}</button>`;
  const previewArt=w=>["glacier","iceberg","avalanche"].includes(w.id)?
    `<img width="400" height="400" src="previews/${w.id}.webp?v=${document.documentElement?.dataset.release}" alt="${w.zh}">`:art(w);
  function abilities(w){
    const rows=app.profile(w.id);
    const focus=rows.find(r=>r.name==="说出"&&!r.solid)||rows.find(r=>!r.solid);
    return `<section class="abilities"><div class="abilityHead"><strong>六项能力</strong><span>${focus?"下一步 · "+focus.brief:"六项已有积极表现"}</span></div>
      <div>${rows.map(r=>`<div class="${r.solid?"proven":""}"><b>${r.solid?"✓ ":""}${r.name}</b><small>${r.detail}</small></div>`).join("")}</div>
      <details><summary>这些记录怎么看？</summary><p>前四项分别记录英文辨义、听写、隔天独立回忆和无图拼写。「说出」取自看图说或无图说的录音自评，「会用」参考新语境填词。自己开口也计入今日练习，系统不评发音。</p></details></section>`;
  }
  function home(){
    const p=app.plan(),due=p.due.length>0,oralDue=app.output.queue().due.length,done=p.done.length;
    const next=p.list.length,finished=!due&&!next&&!p.retry.length;
    const week=app.expression.summary();
    const track=app.read("studyTrack","mixed"),lab=app.speakingLab,queued=lab.pending().at(-1);
    const daily=app.journal.week().filter(e=>e.type==="training");
    const choices=[...lab.known(),...Object.keys(lab.pilots)].filter(id=>app.positions.has(id));
    const pick=choices.find(id=>!daily.some(e=>e.id===id))||choices[0];
    const focus=week.due.length?"weekDue":queued?"resumeDraft":track==="exam"?"campus":oralDue?"oralDue":track==="known"&&pick?"pilot":"";
    const set=3+(daily.filter(e=>e.part==="interview").length%3);
    const suggest=focus==="weekDue"?"先答一道新情境题":focus==="resumeDraft"?"你理过思路，试试脱稿说":focus==="campus"?"今天，练一次校园访谈":focus==="oralDue"?"不看图，再说一次":"试着说清一个观点";
    const intro=!done&&!due&&!oralDue&&!week.started&&!app.learning.state.cycle.length;
    const hero=word(intro?sample[0]:p.list[0]||p.done.at(-1)||sample[0]);
    const preview=hero.id==="glacier"?"试着用英语说说，冰川是怎么移动的？":hero.visual;
    const action=due?"先复习到期词":next?done?"继续今日学习":"开始今日学习":p.retry.length?"再练一句":"查看学习记录";
    const meter=(n,label,detail)=>`<div><span>${label}</span><strong>${n}</strong><small>${detail}</small></div>`;
    app.main.innerHTML=`<section class="todayDesk">
      <div class="homeIntro ${week.due.length?"weekDue":""}">
        <div class="homeLabel"><i></i> 今日学习 <span>·</span> ${app.journal.minutes} 分钟计划</div>
        <h1>${focus?suggest:due?"合上图册，<br>看看还记得多少。":!next?"今日学词已完成。":intro?"用 60 秒，说一句英语":"今天，用英语<br>说说你看到了什么。"}</h1>
        <p>${focus==="pilot"?(lab.pilots[pick]?.prompt||"不看词卡，凭释义想起并向同学解释这个熟词。"):focus?"想一想，再用自己的话回答。可以先说一句，把理由讲清楚。":due?"先凭记忆写出单词，再看图核对。每轮最多复习三个词。" :finished?"明天再来，试试不看图还能不能想起来。":!next?"还有词没试着说。现在可以休息，也可以再挑一句练习。":!p.left?"今天的计划时间已到。可以先休息，有余力再继续。":"看图听一句英语，再用自己的话说一句。最后收起图片，换个语境找回这个词。"}</p>
        <div class="dailyNumbers">
          ${meter(done+" / "+p.goal,"今日学词",next?"本轮 "+next+" 词":"本轮不加词")}
          ${meter(p.due.length,"到期复习",p.reviewed?"今天已练 "+p.reviewed+" 词":"每轮最多 3 词")}
          ${meter(p.oral+" / "+p.oralGoal,"开口表达","按开口词数")}
        </div>
        ${focus?`<button class="primary startPath" data-act="${focus}" data-id="${pick}" data-set="${set}">${focus==="weekDue"?"开始七天复测":focus==="resumeDraft"?"稍后说的题 · 继续":"开始回答"} ${icon("go")}</button>`:`<button class="primary startPath" data-act="${intro?"minute":finished?"records":"startDay"}">${intro?"练一句 · glacier":action}${!intro&&p.minutes?"· 约 "+p.minutes+" 分钟":""} ${icon("go")}</button>`}
        <div class="homeLinks">${intro||focus?'<button data-act="startDay">今日计划</button>':""}<button data-act="goal">${icon("sliders")}调整目标</button><button data-act="learn">自由翻图册 ${icon("right")}</button></div>
      </div>
      ${focus||due?`<div class="quietCover">${icon("book")}<strong>${focus==="pilot"?"01":focus==="campus"?"04":focus==="resumeDraft"?"01":week.due.length||oralDue||p.due.length}</strong><span>${focus?"先开口，后看提示":"个词等你回忆"}</span><small>想过答案再打开图册</small></div>`:
        `<figure class="featurePlate">${hero.id==="glacier"?previewArt(hero):art(hero)}
          <figcaption><div><small>${hero.field}</small><strong lang="en">${hero.id}</strong></div>${sound(hero,"word","听发音")}</figcaption>
          <p>${preview}</p></figure>`}
      </section>
      ${focus?'<div class="homeLinks quietLinks"><button data-act="report">七天报告</button><button data-act="lab">其他开口练习</button></div>':app.training.entryCard()}
      <section class="starter"><div class="miniPlates">${due||oralDue||week.due.length?icon("layers"):sample.map(id=>previewArt(word(id))).join("")}</div>
      <div><h2>${sample[0]==="glacier"?"冰雪三词体验":"看图开口体验"}</h2><p>免登录，直接练。录音回听无需下载。</p></div>
      <button data-act="demo">体验 ${sample.length} 个词 ${icon("go")}</button></section>
      <div class="homeFoot">${app.words.length} 幅插图　·　英美双音　·　可选离线英语识别</div>`;
  }
  function startDay(afterReview=false){
    const p=app.plan();
    if(!afterReview&&p.reviewCount)return app.startDue(p.reviewCount);
    if(p.list.length)return startPath(p.list,"today");
    if(p.retry.length)return startPath(p.retry,"oral");
    app.render("home");
  }
  function startPath(ids,kind){
    app.route={ids:[...ids],kind,at:0,date:app.Progress.calendar(new Date()),stage:kind==="oral"?"say":"look"};
    showStep();
  }
  function showStep(){
    const r=app.route;
    app.index=app.positions.get(r.ids[r.at]);
    app.render("path");
  }
  function path(){
    const r=app.route,w=word(r.ids[r.at]),say=r.stage==="say";
    app.memory.exposeMany([w.id],app.memory.get(w.id)?.due<=Date.now());
    const sentence=w.daily[0].replace(new RegExp("\\b"+w.id+"\\b","i"),"<mark>$&</mark>");
    app.main.innerHTML=`<div class="pathTop"><button data-act="home">${icon("left")}今日学习</button><span>${r.kind==="demo"?"三词体验":"今日练习"}　${r.at+1} / ${r.ids.length}</span></div>
      <section class="guided">
        <div class="pathPicture">${art(w)}</div>
        <div class="pathBody">
          <div class="stepLine"><span class="${say?"":"current"}">看图听句</span>${icon("right")}<span class="${say?"current":""}">开口表达</span>${icon("right")}无图回忆</div>
          ${say?`<h1>试着说一句</h1><p class="pathSentence" lang="en">${app.speakingLab.pilots[w.id]?.prompt||w.discussion.ask}</p>
          <p>用上 <b lang="en">${w.id}</b> 就好。可以先自己说，也可以录下来听听。</p>
          <details class="starterHint"><summary>给我一个开头</summary><p lang="en">${(app.speakingLab.pilots[w.id]?.model||w.discussion.sample).split(" ").slice(0,3).join(" ")} …</p></details>
          <details class="starterHint"><summary>补充细节</summary><p lang="en">For example, …</p><p>举一个具体例子。想解释原因，可以用 because 连接两句话。</p></details>
          <details class="starterHint"><summary>看看一种说法</summary><p lang="en">${app.speakingLab.pilots[w.id]?.model||w.discussion.sample}</p></details>
          <button class="primary" data-act="pathMic">${icon("mic")}录音练一句</button>
          <button class="pathSkip" data-act="said">我已经说了，继续 ${icon("go")}</button>
          <button class="pathSkip muteSkip" data-act="pathNext">跳过开口，继续 ${icon("go")}</button>`:
          `<small>${w.subject} · ${w.field}</small>
          <h1 lang="en">${w.id}</h1><div class="pathWord">${app.chinese?w.zh:""} ${sound(w,"word","听"+app.Language.accents[app.accent].name)}</div>
          <p class="pathSentence" lang="en">${sentence}</p>
          ${app.chinese?`<details><summary>查看中文</summary><p>${w.daily[1]}</p></details>`:""}
          ${sound(w,"daily","听例句")}
          <button class="primary" data-act="pathSay">看图说一句 ${icon("go")}</button>`}
        </div>
      </section>`;
  }
  function next(said=false){
    const r=app.route;
    if(!r||app.mode!=="path"||r.stage!=="say")return;
    if(app.modal.open)app.closePanel();
    if(r.date!==app.Progress.calendar(new Date())){app.learning.rollover();return app.render("home")}
    const id=r.ids[r.at];
    if(said&&!r.recorded){
      app.output.schedule(id,"tried");
      app.journal.append({type:"describe",id,part:"describe",courseId:app.course.id,time:Date.now(),
        attemptId:Date.now().toString(36)+"-"+Math.random().toString(36).slice(2),mode:"self",engine:"none"});
    }
    r.recorded=false;
    if(r.kind!=="oral"&&!app.learning.state.done.includes(id)){
      app.memory.learn(id);
      const {next}=app.learning.complete(id);
      if(next)app.learning.choose(next);
    }
    r.at++;
    if(r.at<r.ids.length){r.stage=r.kind==="oral"?"say":"look";return showStep()}
    app.index=app.currentIndex();
    app.begin(quizEngine.shuffle(r.ids.map(id=>quizEngine.question(word(id),1))),"guided");
  }
  function routeAction(act){
    switch(act){
      case "home":app.render("home");break;
      case "startDay":startDay();break;
      case "afterDue":startDay(true);break;
      case "demo":startPath(sample,"demo");break;
      case "pathSay":app.route.stage="say";showStep();break;
      case "pathMic":app.speak("describe");break;
      case "said":next(true);break;
      case "pathNext":next();break;
      default:return false;
    }
    return true;
  }
  function entry(){
    const hash=window.location?.hash;
    if(app.training.route(hash))return true;
    if(!["#demo","#today","#cards"].includes(hash))return false;
    window.history?.replaceState(null,"",window.location.pathname+window.location.search);
    if(hash==="#demo")startPath(sample,"demo");
    else app.render(hash==="#cards"?"learn":"home",false);
    return true;
  }
  Object.assign(app,{home,path,routeAction,entry,abilities});
}
