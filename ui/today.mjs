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
    const week=app.expression.summary();
    const track=app.read("studyTrack","mixed"),lab=app.speakingLab,queued=lab.pending().at(-1);
    const daily=app.journal.week().filter(e=>e.type==="training");
    const choices=[...lab.known(),...Object.keys(lab.pilots)].filter(id=>app.positions.has(id));
    const pick=choices.find(id=>!daily.some(e=>e.id===id))||choices[0];
    const focus=week.due.length?"weekDue":queued?"resumeDraft":track==="exam"?"campus":oralDue?"oralDue":track==="known"&&pick?"pilot":"";
    const set=3+(daily.filter(e=>e.part==="interview").length%3);
    const intro=!done&&!due&&!oralDue&&!week.started&&!app.learning.state.cycle.length;
    const order=app.learning.state.order;
    const dueIds=new Set(p.due.map(w=>w.id));
    const heroId=app.homeId&&app.positions.has(app.homeId)&&!dueIds.has(app.homeId)?app.homeId:(intro?sample[0]:p.list[0]||p.done.at(-1)||sample[0]);
    const hero=word(heroId);
    const pos=order.indexOf(hero.id)+1;
    const learned=p.done.includes(hero.id);
    const known=lab.known().includes(hero.id);
    const notice=focus==="weekDue"?{act:"weekDue",text:"有 "+week.due.length+" 道七天复测到期",cta:"去复测"}:
      focus==="resumeDraft"?{act:"resumeDraft",text:"之前理过思路的题还在",cta:"继续脱稿说"}:
      focus==="oralDue"?{act:"oralDue",text:"有 "+oralDue+" 个词到了口语复习",cta:"说一遍"}:
      due?{act:"due",text:"有 "+p.due.length+" 个词待无图复习",cta:"先复习到期词"}:
      focus==="campus"?{act:"campus",text:"托福强化 · 今天可练一组校园访谈",cta:"练访谈"}:
      focus==="pilot"?{act:"pilot",text:"熟词激活 · 试着用 "+pick+" 讲清一个观点",cta:"直接开口"}:null;
    app.main.innerHTML=`${notice?`<div class="homeNotice ${week.due.length?"weekDue":""}"><span><i></i>${notice.text}</span>
        <button class="startPath" data-act="${notice.act}" data-id="${pick}" data-set="${set}">${notice.cta} ${icon("right")}</button></div>`:""}
      <section class="todayDesk" data-word="${hero.id}">
        <figure class="deskArt">
          <div class="deskBar">
            <span class="deskMeta">${hero.field} · ${app.num(pos)} / ${app.num(order.length)}${learned?" · 今日已学":known?" · 熟词":""}</span>
            <div class="deskNav">
              <button class="round" data-act="homePrev" data-id="${hero.id}" aria-label="上一个词">${icon("left")}</button>
              <button class="round" data-act="homeNext" data-id="${hero.id}" aria-label="下一个词">${icon("right")}</button>
            </div>
          </div>
          ${["glacier","iceberg","avalanche"].includes(hero.id)?previewArt(hero):art(hero)}
        </figure>
        <div class="homeIntro">
          <div class="deskWord">
            <div><h1 lang="en">${hero.id}</h1><p class="deskZh">${hero.zh}</p></div>
            ${sound(hero,"word","听发音")}
          </div>
          <p class="deskCaption">${hero.visual}</p>
          <div class="deskActions">
            <button class="primary ${notice?"":"startPath"}" data-act="openHero" data-id="${hero.id}">深入学这个词 ${icon("go")}</button>
            <div class="deskSub">
              <button class="secondary" data-act="pilot" data-id="${hero.id}">${icon("mic")}开口说一句</button>
              <button class="secondary" data-act="homeNext" data-id="${hero.id}">下一个词 ${icon("right")}</button>
            </div>
          </div>
        </div>
      </section>
      <div class="homeQuietBar" role="navigation" aria-label="快捷入口">
        <button data-act="startDay">今日计划</button>
        <button data-act="minute">一分钟开口</button>
        <button data-act="demo">三词体验</button>
        <button data-act="report">七天报告</button>
        <button data-act="goal">调整目标</button>
      </div>`;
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
  function stepHome(id,delta){
    const order=app.learning.state.order;
    const pos=order.indexOf(id);
    const next=order[((pos<0?0:pos)+delta+order.length)%order.length];
    app.homeId=next;
    app.learning.choose(next);
    app.index=app.currentIndex();
    app.render("home",false);
  }
  function routeAction(act,b){
    switch(act){
      case "home":app.render("home");break;
      case "homeNext":stepHome(b?.dataset.id,1);break;
      case "homePrev":stepHome(b?.dataset.id,-1);break;
      case "openHero":
        if(b?.dataset.id&&app.positions.has(b.dataset.id)){
          app.homeId=b.dataset.id;app.learning.choose(b.dataset.id);app.index=app.currentIndex();
        }
        app.render("learn");break;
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
