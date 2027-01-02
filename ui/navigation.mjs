export function mount(app){
const {Language, quizEngine}=app;
function openModal(title,body,large=false) {
  app.visibleRows?.disconnect();app.visibleRows=null;
  app.modal.classList.toggle("large",large);
  app.modal.innerHTML = `<div class="dialogHead"><h2 id="modalTitle">${title}</h2>
     <button data-act="close" class="round" aria-label="关闭">${app.icon("close")}</button></div>${body}`;
  if(!app.modal.open){
    if(typeof app.modal.showModal==="function") app.modal.showModal();
    else app.modal.setAttribute("open","");
  }
  app.modal.scrollTop=0;
}
// The synchronous reducer commits first. A late response cannot redraw
// another card, reveal a later answer, or overwrite an unfinished exercise.
let request=0,retry;
function deferContent(ids,resume){
  const ticket=++request;
  retry=null;
  const pending=app.catalog.need(ids);
  app.loading=!!pending;
  if(!pending)return false;
  app.main.innerHTML='<p class="loading" role="status">正在打开这一组…</p>';
  pending.then(()=>app.transact(()=>{
    if(ticket!==request)return;
    app.loading=false;
    resume();
  }),()=>{
    if(ticket!==request)return;
    app.loading=false;
    retry=resume;
    app.main.innerHTML='<section class="ledger"><h1>这组内容暂时打不开</h1><p>请检查网络，或联网后补齐离线包。已保存的学习记录仍在。</p><button class="primary" data-act="packRetry">重新加载</button> <button class="secondary" data-act="list">选择其他主题</button></section>';
  });
  return true;
}
app.deferContent=deferContent;
function render(nextMode, focus=true) {
  app.silence();
  app.training.stop();
  app.inPlace=null;
  if(!["learn","home"].includes(nextMode))app.scene="daily";
  if(app.mode==="path"&&nextMode!=="path")app.index=app.currentIndex();
  app.mode = nextMode;
  app.meters();
  document.body.classList.toggle("is-learning",app.mode==="learn"||app.mode==="home");
  const section=["talk","frames","lab"].includes(nextMode)?"lab":["records","report"].includes(nextMode)?"records":
    ["testHub","paper","quiz","reading"].includes(nextMode)?"atlas":"home";
  const tab=nextMode==="paper"?"paper":nextMode==="reading"?"readList":app.session==="paper"?"paper":app.session==="contrast"?"pairTest":"quiz";
  const remember=nextMode==="paper"||(nextMode==="quiz"&&["normal","contrast","forms","transfer","listening","light"].includes(app.session));
  for(const b of document.querySelectorAll("nav [aria-pressed]"))b.setAttribute("aria-pressed",b.dataset.act===section);
  const tabs=app.$("#bookTabs");
  if(tabs){
    tabs.hidden=section!=="atlas"||nextMode==="testHub";
    for(const b of tabs.querySelectorAll?.("button")||[]){
      b.setAttribute("aria-pressed",b.dataset.act===tab);
      if(b.dataset.act==="pairTest")b.dataset.n=app.currentSet();
    }
    if(remember&&!tabs.hidden&&app.read("bookTab","quiz")!==tab)app.save("bookTab",tab);
  }
  const rows=nextMode==="paper"?app.questions:nextMode==="quiz"?app.questions.slice(app.step,app.step+1):[];
  const homeId=nextMode==="home"?app.homeWord():null;
  const ids=nextMode==="talk"?app.training.prep():nextMode==="home"?(homeId===app.catalog.starter?.id?[]:[homeId]):["learn","deep","path"].includes(nextMode)?[app.words[app.index].id]:rows.map(q=>q.word.id);
  if(deferContent(ids,()=>render(nextMode,focus)))return;
  for(const q of rows)if(q.pending){
    Object.assign(q,quizEngine.question(q.word,q.kind,q.variant));
    delete q.pending;
  }
  if(app.mode==="frames")app.training.library();
  else if(app.mode==="lab")app.training.hub();
  else if(app.mode==="talk")app.training.draw();
  else if(app.mode==="report")app.training.report();
  else if(app.mode==="home")app.home();
  else if(app.mode==="path")app.path();
  else if(app.mode==="deep")app.deepWord();
  else if(app.mode==="testHub")app.testHub();
  else if (app.mode === "learn") app.card();
  else if(app.mode==="welcome")app.welcome();
  else if(app.mode==="records"){app.recordSet=app.currentSet();app.records()}
  else if(app.mode==="reading")app.passageView();
  else if(app.mode==="paper")app.paper();
  else app.showQuiz();
  if (focus) {
    app.main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
app.bindStudy("submit",event=>{
  event.preventDefault();
  if(event.target.id==="passForm")return app.checkReading();
  if(event.target.id==="inlineForm")return app.submitInline(event.target.elements.guess.value);
  if (event.target.id === "goalForm"){
    const n=Number(event.target.elements.daily.value);
    if(app.learning.setGoal(n)){
      if(event.target.elements.track)app.save("studyTrack",event.target.elements.track.value);
      app.journal.set(Number(event.target.elements.minutes?.value));
      if(app.mode==="records")app.records();
      if(app.mode==="home")app.home();
      closePanel();
      app.meters();
      app.toast("每天 "+n+" 词 · "+app.journal.minutes+" 分钟");
    }
    return;
  }
  if (event.target.id==="sheetForm")return app.checkPaper();
  if (event.target.id==="verifySheet")return app.finishSheet();
  if (event.target.id === "answer") app.answer(event.target.elements.answer.value);
});
app.bindStudy("click",event => {
  if (event.target === app.modal) {
    const r=app.modal.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) closePanel();
    return;
  }
  const b = event.target.closest("button");
  if (!b || b.disabled) return;
  if(b.dataset.act==="packRetry")return retry?.();
  if((app.loading||retry)&&b.dataset.act==="learn")return render("learn");
  if(b.dataset.act==="atlas"){
    if(app.mode==="testHub")return;
    return render("testHub");
  }
  if(app.training.action(b)||app.routeAction(b.dataset.act,b)||app.practiceAction(b)||app.voiceAction(b))return;
  if (b.dataset.play) return app.play(b);
  if ("choice" in b.dataset) return app.answer(app.questions[app.step].options[b.dataset.choice],"choice");
  if ("index" in b.dataset) {
    app.scene="daily"; app.selectWord(app.words[Number(b.dataset.index)].id);
    closePanel();
    return render("learn");
  }
  const w = app.resolvedWord(app.words[app.index]);
  switch (b.dataset.act) {
    case "transferHelp":if(app.onCloud)app.transferHelp();break;
    case "openLegacy":app.openLegacy();break;
    case "sendLegacy":app.sendLegacy();break;
    case "exportBackup":app.exportBackup();break;
    case "importBackup":app.importBackup();break;
    case "sources":app.sourceDetails(w);break;
    case "filterSources":app.filterDirectory(b.dataset.level);break;
    case "readList":app.chooseReading();break;
    case "swapPass":app.startReading(app.passage.id,1-app.passage.variant);break;
    case "readText":app.startReading(b.dataset.topic);break;
    case "silentTask": app.questions[app.step]=quizEngine.question(app.questions[app.step].word,3);render("quiz");break;
    case "changeSet":{
      const n=Number(b.dataset.set);
      if(b.dataset.area==="paper")app.startPaper(app.paperKind,n);
      else if(b.dataset.area==="records"){app.recordSet=n;app.records()}
      else {app.scene="daily";app.selectWord(app.trio(n)[0].id);render("learn")}
      break;
    }
    case "paper": if(app.mode!=="paper")app.startPaper(app.paperKind,app.paperTen?Math.floor(app.learning.state.order.indexOf(app.words[app.index].id)/10):app.currentSet());break;
    case "size":{
      const ten=b.dataset.count==="10";
      if(ten!==app.paperTen){const target=app.convert(app.paperSet,ten);app.paperTen=ten;app.startPaper(app.paperKind,target)}break;
    }
    case "turnSheet":app.startPaper(app.paperKind,(app.paperSet+Number(b.dataset.step)+app.sheetCount)%app.sheetCount);break;
    case "direction": if(app.paperKind!==Number(b.dataset.kind))app.startPaper(Number(b.dataset.kind));break;
    case "mix": app.startPaper(app.paperKind);break;
    case "paperAccent": app.silence();app.selectAccent(app.accent==="us"?"uk":"us");b.textContent=Language.accents[app.accent].name+" · 切换口音";break;
    case "hint":case "options":app.showHint(b);break;
    case "skip":app.answer("","skip");break;
    case "context":
      app.silence();app.scene=b.dataset.scene;app.$("#scene").innerHTML=app.lesson(w,app.scene);
      app.$('[data-act="context"]').focus({preventScroll:true});
      if(app.scene==="lecture")app.play(app.$('.sceneBar .listen'));break;
    case "recall":app.hidePlate();break;
    case "uncover":app.uncover();break;
    case "forgot":app.submitInline("","skip");break;
    case "clue":app.inPlace.hint=true;b.hidden=true;app.$("#inlineStatus").textContent=w.zh+" · "+w.id[0]+"… · "+w.id.length+" 个字母";app.$("#guess").focus();break;
    case "recent":app.recentQuiz();break;
    case "all":closePanel();app.startQuiz();break;
    case "due":if(app.modal.open)closePanel();app.startDue();break;
    case "records":render("records");break;
    case "shuffle":
      app.learning.mode(!app.learning.state.random);
      app.userSelected=true;
      app.index=app.currentIndex(); render("learn");
      app.toast(app.learning.state.random?"已打乱顺序，每轮每词出现一次":"已恢复顺序学习");break;
    case "goal": app.goalPanel(); break;
    case "complete": app.completeWord(); break;
    case "mistakes": app.mistakes(); break;
    case "corrected": app.mistakes(false); break;
    case "review": {
      const rows=app.learning.review(b.dataset.pending==="true", b.dataset.only);
      if(rows.length) { closePanel(); app.startQuiz(rows); }
      else app.mistakes();
      break;
    }
    case "resume": closePanel(); if(b.dataset.id)app.selectWord(b.dataset.id); render("learn");break;
    case "practice":app.recentQuiz();break;
    case "deepWord": app.selectWord(app.words[app.index].id); render("deep"); break;
    case "learn": if(app.inPlace)return app.uncover();if(app.mode!=="learn"){app.index=app.currentIndex();render("learn")} break;
    case "quiz":
      if(app.mode==="quiz"&&app.questions[app.step]&&app.session==="normal")break;
      app.pickQuiz(); break;
    case "roots": app.silence();app.rootPanel(w);break;
    case "rootPractice":app.startRoots(w);break;
    case "rootAnswer":app.rootAnswer(Number(b.dataset.i));break;
    case "again": if(["guided","forms","transfer","challenge","listening","contrast"].includes(app.session))app.begin(quizEngine.shuffle(quizEngine.retry(app.questions)),app.session);else if(app.session==="light")app.lightRound();else if(app.session==="due")render("learn");else if(app.session==="recent")app.recentQuiz();else if(app.session==="review") app.mistakes(); else if(app.session==="paper")app.startPaper(app.paperKind); else if(app.session==="root") app.startRoots(app.words[(app.words.indexOf(app.questions[0].word)+1)%app.words.length]); else app.startQuiz(); break;
    case "retry": app.startQuiz(app.questions.filter(q => !q.result.correct)); break;
    case "advance":
      if(!app.questions[app.step]?.result)break;
      app.step++;
      render("quiz");break;
    case "next": case "prev": app.move(b.dataset.act==="next"?1:-1); break;
    case "list": app.list(false); break;
    case "favorites": app.list(true); break;
    case "save":
      if (app.saved.has(w.id)) app.saved.delete(w.id);
      else app.saved.add(w.id);
      app.toast(app.saved.has(w.id)?"已加入生词本":"已移出生词本");
      app.save("saved",[...app.saved]); app.refreshSaved(); break;
    case "translate":
      if(app.languageMode==="challenge"){app.languageSettings();break}
      app.chinese = !app.chinese;
      document.querySelectorAll(".translation").forEach(el => el.hidden = !app.chinese);
      document.querySelectorAll(".onlyEnglish").forEach(el=>el.hidden=app.chinese);
      b.innerHTML = app.icon("translate")+(app.chinese?"隐藏":"显示")+"中文";
      b.setAttribute("aria-pressed",app.chinese); app.save("chinese",app.chinese); app.languageMode=app.chinese?"assist":"immerse";app.save("languageMode",app.languageMode);break;
    case "speed":
      app.slow = !app.slow; app.save("slow",app.slow);
      b.textContent = app.slow?"0.8×":"1.0×"; app.player.playbackRate = app.slow?0.8:1; break;
    case "zoom": openModal(app.chinese?w.zh:w.id,`<img class="largeArt" src="${app.plateURL(w)}" alt="${app.chinese?w.alt:w.id}">${app.chinese?`<p>${w.visual}</p>`:app.languageMode==="challenge"?`<p lang="en">${w.definition}</p>`:`<p lang="en">${w.definition}</p><details><summary>查看中文图解</summary><p>${w.zh} · ${w.visual}</p></details>`}`,true); break;
    case "close": closePanel(); break;
    case "about": openModal("使用说明",`<p>打开即可在线学习。需要断网使用时，点右上角「离线包」再下载。顶部四个入口分别是「学词」「自测」「开口」「进度」。</p>
      <p>在「学词」页可以安静看图、听「美音」或「英音」、查看英英释义、例句、词根、搭配、词族与记忆提示。点右上角「隐藏中文」可进入英英沉浸学习；用「上一个词 / 下一个词」或左右方向键自由翻词，点「学术词图册」可按主题或关键词搜词。</p>
      <p>点词卡上的「出处」查看选词依据。字母分级由图词独立制定，练习材料中的出现次数不代表考频。点「学完」计入今日进度，同一词每天只计一次。</p>
      <p>想练说、造句和主动回忆时，点「深入学这个词」进入本词专属工坊：包含开口说一句（同题三遍）、跟读与复述、看图说英语、听后转述、换个场景说、遮图回想、词根辨义、对比辨析、熟词标记和六项能力记录。</p>
      <p>在「自测」页可随时选择今日复习、无图自测、白纸默写、易混辨析和短文补全（每篇 10 空，单独计分，不改变复习间隔）。</p>
      <p>在「开口」页可练 12 个熟词情境表达、30 个学术句型以及托福原句复现与模拟访谈。可单独下载英语识别包，录音只在本机核对；另选浏览器识别可能使用云端服务。口语单独安排复习，不改变拼写计划。</p>
      <p>在「进度」页查看七天报告、新情境复测、生词本、错词本和本地备份。答错的词自动进入错词本，无提示答对后移入「已订正」。练习均为原创，非官方试题。记录只保存在当前设备的当前浏览器，清理网站数据会清除记录。</p>`); break;
  }
});
function closePanel(){
  app.endTransfer();
  app.visibleRows?.disconnect();app.visibleRows=null;
  if(app.speaking){app.silence();app.releaseVoice();app.player.removeAttribute("src")}
  if(typeof app.modal.close==="function") app.modal.close();
  else app.modal.removeAttribute("open");
}
app.bindStudy("keydown",e=>{
  if(app.inPlace&&!app.modal.open){if(e.key==="Escape")app.uncover();return}
  if (!["learn","home"].includes(app.mode) || app.modal.open || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
    e.preventDefault();
    app.move(e.key==="ArrowRight"?1:-1);
  }
});
Object.assign(app,{openModal, render, closePanel});
}
