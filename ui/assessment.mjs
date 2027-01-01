export function mount(app){
const {quizEngine}=app;
app.session="normal"; app.paperKind=3; app.paperTen=false;
function sessionTitle(){
  return {guided:"无图回忆",contrast:"易混辨析",light:"轻量复习",forms:"词形运用",transfer:"换个语境",challenge:"三词挑战",listening:"听音写词",normal:"无图自测",recent:"最近学过 · 拼写",review:"错题重练",root:"词根辨义",due:"间隔复测",paper:"白纸默写"}[app.session];
}
function begin(rows,type){
  app.questions=rows.map(q=>{
    if(![1,4,7,8].includes(q.kind))return q;
    const v=app.read("item."+q.word.id+"."+q.kind,q.variant);
    return quizEngine.question(q.word,q.kind,Number.isSafeInteger(v)&&v>=0?v:0);
  });app.step=0;app.session=type;app.render("quiz");
}
function startQuiz(missed){
  if(missed)return begin(quizEngine.retry(missed),"review");
  app.roundKey=app.learning.state.random?"round.random":"round."+app.currentSet();
  const savedRound=app.read(app.roundKey,0);
  const number=Number.isSafeInteger(savedRound)&&savedRound>=0?savedRound:0;
  const key=app.roundKey+".order";
  const skills=app.course.roundSkills;
  let order=app.read(key,[]);
  if(!Array.isArray(order)||order.length!==skills.length||new Set(order).size!==skills.length||
     !order.every(k=>Number.isInteger(k)&&skills.includes(k)))order=[];
  if(!order.length||number%skills.length===0){order=quizEngine.cycle(order,skills);app.save(key,order)}
  app.save(app.roundKey,number+1);
  begin(quizEngine.create(app.trio(),app.words[app.index],number,order),"normal");
}
app.rootQuiz=undefined;
function startRoots(w){
  app.rootQuiz=quizEngine.question(w,5);
  app.openModal(w.roots.parts.length===1?"整词辨义":"词根辨义",`<div class="rootPractice"><p>${w.roots.prompt}</p>
    <div class="options">${app.rootQuiz.options.map((opt,i)=>`<button data-act="rootAnswer" data-i="${i}">${opt}</button>`).join("")}</div>
    <div id="rootResult" role="status"></div></div>`);
}
function rootAnswer(i){
  const q=app.rootQuiz;
  if(!q||!quizEngine.submit(q,q.options[i],"choice"))return;
  recordAttempt(q,"root");
  app.$(".rootPractice .options").hidden=true;
  app.$("#rootResult").innerHTML=`<p>${q.result.correct?"答对了":"已记入错词本"} · ${q.word.roots.hint}</p>
    <button class="primary" data-act="close">回到词卡</button>`;
}
function startDue(limit=3){
  const pending=app.memory.due();
  if(!pending.length)return app.render("records");
  begin(quizEngine.shuffle(pending.slice(0,limit)).map((w,i)=>{
    const r=app.memory.get(w.id);
    const weak=[1,3].find(k=>["待复习","提示后答对"].includes(r.skills[k]));
    return quizEngine.question(w,weak??[1,3][(r.passes+i)%2],r.passes+1);
  }),"due");
}
function recordAttempt(q,type=app.session){
  if([1,4,7,8].includes(q.kind))app.save("item."+q.word.id+"."+q.kind,q.variant+1);
  app.memory.record(q,type);
  app.learning.record(q);
  app.meters();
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
  if(k===2)return app.accentButtons()+'<p id="listenHint">先听发音，再写出单词。</p>';
  if(k===3)return `<p class="sentence" lang="en">${w.definition}</p>`;
  if(k===4)return '<small>Complete the Words · 词汇专项</small>'+sentence(w.passages[variant%w.passages.length],'<span class="prefix">'+w.prefix+gap+'</span>');
  if(k===6)return `<h2 lang="en">${w.id}</h2>`;
  return `<p class="rootPrompt">${w.roots.prompt}</p>`;
}
function showQuiz(){
  const q=app.questions[app.step];
  if(!q)return results();
  const k=q.kind, choice=k===0||k===5||k===8;
  const label=k===4?"只填缺失的字母":k===6?"写出中文词义":"写出完整单词";
  app.main.innerHTML=`<div class="tools quiztools"><button data-act="learn">${app.icon("left")}返回图册</button>
    <span>${sessionTitle()}　${app.step+1} / ${app.questions.length}</span></div>
    <section class="practice">
    <div class="meter"><i style="width:${100*(app.step+1)/app.questions.length}%"></i></div>
    <h1>${q.label}</h1>${promptFor(q)}
    <div id="attempt" ${k===2?"hidden":""}>
    ${choice?`<button class="secondary reveal" data-act="options">${k===8?"选择最合适的词":"想好了，看选项"}</button>`:
      `<form id="answer"><input name="answer" required maxlength="70" autocomplete="off" spellcheck="false" autocapitalize="none" autocorrect="off" aria-label="${label}" placeholder="${label}"><button class="primary">检查</button></form>`}
    <div id="support"></div>
    <div class="hints">
      ${!choice&&app.languageMode!=="challenge"?`<button data-act="hint">${app.icon("bulb")}给点提示</button>`:""}
      <button data-act="skip">想不起来</button>
    </div></div>
    <div role="status" id="feedback"></div>
    <button class="primary" data-act="advance" hidden>${app.step===app.questions.length-1?"查看结果":"下一题"}${app.icon("go")}</button>
    </section>`;
}
function showHint(b){
  const q=app.questions[app.step];
  if(!q||q.result)return;
  const w=q.word;
  if(b.dataset.act==="options"){
    b.hidden=true;
    app.$("#support").innerHTML=optionHTML(q);
    return;
  }
  q.hint=true;
  const box=app.$("#support");
  if(q.kind===7){box.textContent=q.form.why.replaceAll(q.answer,"…");b.hidden=true;return}
  if(!q.first){
    q.first=true;
    box.textContent=q.kind===6?w.definition:q.kind===4?"缺少 "+q.answer.length+" 个字母，以 "+q.answer[0]+" 开头。":w.zh+" · "+w.id[0]+"… · "+w.id.length+" 个字母";
    b.textContent=q.options.length?"看选项":"看插图";
  }else{
    b.hidden=true;
    box.innerHTML=q.options.length?optionHTML(q):`<img class="thumb" src="${app.plateURL(w)}" alt="${w.alt}">`;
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
  const q=app.questions[app.step];
  if(!q||!quizEngine.submit(q,value,method))return;
  app.silence();
  recordAttempt(q);
  const w=q.word;
  app.$("#attempt").hidden=true;
  if ([1,4,7].includes(q.kind)) app.$(".blank").textContent=q.answer;
  const fb=app.$("#feedback");
  fb.className=q.result.correct?"good":"bad";
  const hint=q.kind===7?q.form.why:q.kind===5?w.roots.hint:w.tip;
  const comparison=spellingFeedback(q);
  const pairNote=q.kind===8?`<p class="pairNote"><b lang="en">${w.id} / ${w.pair[0]}</b><br>${w.pair[3]}</p>`:"";
  fb.innerHTML=`${comparison||`<strong>${q.result.delayed?"隔天独立答对":q.result.message}</strong>`}
    ${pairNote|| (app.languageMode==="challenge"&&q.result.correct?"":`<div class="reviewArt"><img src="${app.plateURL(w)}" width="72" height="72" alt="${w.alt}">
    <div>${comparison?"":`<b lang="en">${w.id}</b> · `}${w.zh}<p>${hint}</p></div></div>`)}

    ${q.result.correct?"":'<small>已记入错词本</small>'}`;
  const advance=app.$('[data-act="advance"]');
  advance.hidden=false;
  advance.focus({preventScroll:true});advance.scrollIntoView({block:"nearest"});
}
function results(){
  const missed=app.questions.filter(q=>!q.result.correct), correct=app.questions.length-missed.length;
  const self=app.questions.filter(q=>q.result.method==="self").length;
  const independent=app.questions.filter(q=>q.result.independent).length;
  const delayed=app.questions.filter(q=>q.result.delayed).length;
  const options=app.questions.filter(q=>q.result.recognition&&q.result.correct&&!q.result.assisted).length;
  const assisted=app.questions.filter(q=>q.result.assisted&&q.result.correct&&q.result.method!=="self").length;
  app.main.innerHTML=`<section class="practice finish">
    <div class="eyebrow">${sessionTitle()}</div><h1>本轮回顾</h1>
    <strong>${correct} / ${app.questions.length}</strong>
    <p>独立写对 ${independent} · 辨认正确 ${options} · 提示后答对 ${assisted}${self?" · 自行核对 "+self:""}</p>
    ${app.questions.some(q=>q.result.answerExposed&&q.result.correct)?'<p class="smallNote">看过答案的词计入练习，暂不计入独立答对或错词订正。稍后再试一次。</p>':""}
    ${app.questions.map((q,i)=>{
      const comparison=spellingFeedback(q);
      if(comparison)return `<div class="report withDiff"><header>${q.word.zh} · ${q.label}<b>待复习</b></header>${comparison}</div>`;
      return `<div class="report"><div><span>${q.kind===8?q.word.id+" / "+q.word.pair[0]:q.word.id}</span><small>${q.kind===8?"答案 "+q.answer:q.word.zh} · ${q.label}</small>
      <small id="reply${i}"></small></div>${q.result.delayed?"隔天答对":q.result.correct?q.result.message:"待复习"}</div>`}).join("")}
    <p class="nextReview">${delayed?"本轮有 "+delayed+" 个词隔天独立答对。":"本轮只记录练习表现。"}${app.memory.next()?"<span>下次复测 · "+app.dateLabel(app.memory.next())+"</span>":""}</p>
    ${app.session==="guided"?'<button class="primary wide" data-act="home">回到今日学习</button>':""}
    ${app.session==="due"?'<button class="primary wide" data-act="afterDue">继续今日学习</button>':""}
    <div class="actions">${missed.length?'<button class="primary" data-act="retry">重练错题</button>':""}
    ${app.session==="due"&&app.memory.due().length?'<button class="primary" data-act="due">继续复测</button>':""}
    <button class="${missed.length?"secondary":"primary"}" data-act="again">${app.session==="due"?"回到图册":app.session==="recent"?"再拼一轮":app.session==="review"?"回到错词本":app.session==="paper"?"再默写一轮":app.session==="root"?"再练一词":"换一轮练习"}</button>
    ${["challenge","guided"].includes(app.session)&&app.questions.length===3?'<button class="secondary" data-act="shareRound">分享同组挑战</button>':""}
    <button class="secondary" data-act="records">学习记录</button></div></section>`;
  app.questions.forEach((q,i)=>{if(!q.result.correct&&app.$("#reply"+i))app.$("#reply"+i).textContent="你的答案 · "+(q.result.value||"未填")+"　参考 · "+q.answer});
}
function pickQuiz(){
  const group=app.memory.recent(app.learning.state.done);
  app.silence();app.openModal("无图自测",`<div class="pick">
    ${group.length?`<button data-act="recent">${app.icon("pen")}<span>最近学过的 ${group.length} 个词<small>根据英文释义拼写，每词一次</small></span>${app.icon("right")}</button>`:""}
    <button data-act="all">${app.icon("layers")}<span>${app.setName(app.currentSet())} · 综合练习<small>听写、语境、词根与补全等题型</small></span>${app.icon("right")}</button>
    ${app.practiceChoices()}
    <button data-act="readList">${app.icon("book")}<span>短文补全<small>Complete the Words · ${app.Reading.ids.length} 篇，每篇 10 空</small></span>${app.icon("right")}</button>
    ${app.memory.due().length?`<button data-act="due">${app.icon("target")}<span>到期复测<small>按记忆计划复习</small></span>${app.icon("right")}</button>`:""}
  </div>`);
}
function recentQuiz(){
  app.closePanel();
  const group=quizEngine.shuffle(app.memory.recent(app.learning.state.done));
  if(group.length)begin(group.map(w=>quizEngine.question(w,3)),"recent");
  else startQuiz();
}
Object.assign(app,{sessionTitle, begin, startQuiz, startRoots, rootAnswer, startDue, recordAttempt, optionHTML, promptFor, showQuiz, showHint, spellingFeedback, answer, results, pickQuiz, recentQuiz});
}
