export function mount(app){
const {Language, quizEngine}=app;
function startPaper(k,n=app.paperSet){
  n=Math.max(0,Math.min((app.paperTen?app.sheetCount:app.themes.length)-1,n));
  app.paperSet=n;
  const group=app.paperTen?app.learning.state.order.slice(n*10,n*10+10).map(id=>app.words[app.positions.get(id)]):app.trio(n);
  app.paperKind=k;
  if(k===6)app.memory.exposeMany(group.map(w=>w.id));
  app.questions=quizEngine.shuffle(group).map(w=>quizEngine.question(w,k));
  app.session="paper";app.step=0;app.render("paper");
}
function paper(){
  const listening=app.paperKind===2;
  app.main.innerHTML=`<section class="paper">
    <div class="paperHead"><h1>白纸默写</h1><button class="shuffle" data-act="mix">${app.icon("shuffle")}重排</button></div>
    <div class="switcher paperSize" aria-label="默写数量"><button data-act="size" data-count="3" aria-pressed="${!app.paperTen}">按组默写</button><button data-act="size" data-count="10" aria-pressed="${app.paperTen}">每页 10 词</button></div>
    ${app.paperTen?`<div class="setBar"><button data-act="turnSheet" data-step="-1">上一页</button><b>第 ${app.paperSet+1} / ${app.sheetCount} 页</b><button data-act="turnSheet" data-step="1">下一页</button></div>`:app.setBar(app.paperSet,"paper")}
    <button class="quickLink" data-act="listSheet">一页速览 · 遮住一列 ${app.icon("right")}</button>
    <div class="switcher">${[[3,"中译英"],[6,"英译中"],[2,"听写"]].map(([k,t])=>`<button data-act="direction" data-kind="${k}" aria-pressed="${k===app.paperKind}">${t}</button>`).join("")}</div>
    <p>${listening?"点播放，写出听到的单词。":app.paperKind===6?"写出学术语境中的中文词义。相近说法可以自行核对。":"写出本组的英文单词。"}想不起来可以留空。</p>
    ${listening?`<button data-act="paperAccent" class="paperAccent">${Language.accents[app.accent].name} · 切换口音</button>`:""}
    <form id="sheetForm" class="${app.paperKind===3?"writeEnglish":""}">
      ${app.questions.map((q,i)=>`<div class="line"><span>${app.num(i+1)}</span>
        ${listening?`<button type="button" class="listen" data-play="word" data-row="${i}" title="播放第${i+1}个词" aria-label="播放第${i+1}个词">${app.icon("speaker")}播放</button>`:
          `<label for="line${i}">${app.paperKind===6?q.word.id:q.word.zh}</label>`}
        <input maxlength="70" id="line${i}" aria-label="第${i+1}个答案" autocomplete="off" autocapitalize="none" spellcheck="false" autocorrect="off">
      </div>`).join("")}
      <button class="primary" type="submit">一起核对 ${app.icon("tick")}</button>
    </form></section>`;
}
function checkPaper(){
  app.silence();
  const values=app.questions.map((q,i)=>app.$("#line"+i).value.trim());
  if(app.paperKind===2 && app.questions.some(q=>!q.heard))return app.toast("每个词至少听一次，再一起核对。");
  if(!values.some(Boolean)&&!app.$("#blankConfirm")){
    app.$("#sheetForm").insertAdjacentHTML("beforeend",'<button id="blankConfirm" class="secondary">全部留空，查看答案并记入错词本</button>');
    return;
  }
  app.questions.forEach((q,i)=>quizEngine.submit(q,values[i],values[i]?"typed":"skip"));
  if(app.paperKind===6&&app.questions.some(q=>!q.result.correct&&q.result.value)){
    app.main.innerHTML=`<section class="paper"><h1>核对词义</h1><p>勾选意思相同、用词不同的答案。</p>
    <form id="verifySheet">${app.questions.map((q,i)=>`<div class="checkLine"><b>${q.word.id} · ${q.answer}</b>
      <div><span id="given${i}"></span>${q.result.correct?" ✓":q.result.value?`<label><input type="checkbox" id="same${i}">意思相同</label>`:""}</div></div>`).join("")}
    <button class="primary">确认记录</button></form></section>`;
    app.questions.forEach((q,i)=>app.$("#given"+i).textContent=q.result.value||"未填");
    return;
  }
  finishSheet();
}
function finishSheet(){
  app.questions.forEach((q,i)=>{
    if(app.$("#same"+i)?.checked)Object.assign(q.result,{correct:true,independent:false,message:"自行核对",method:"self"});
    app.recordAttempt(q);
  });
  app.step=app.questions.length;app.render("quiz");
}
Object.assign(app,{startPaper, paper, checkPaper, finishSheet});
}
