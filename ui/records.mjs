export function mount(app){
const {quizEngine}=app;
function dateLabel(ms){
  const d=new Date(ms);
  return (d.getMonth()+1)+"月"+d.getDate()+"日 "+app.num(d.getHours())+":"+app.num(d.getMinutes());
}
function reminder(){
  const due=app.memory.due();
  return due.length?`<div class="returning"><div><b>有 ${due.length} 个词可以复测</b><p>每轮最多复测 3 个词，随时可以休息。</p></div>
    <button data-act="due" class="primary">无图复测 ${app.icon("go")}</button></div>`:
    `<p class="when">${app.memory.next()?"下次复测 · "+dateLabel(app.memory.next()):"学完一个词或完成练习后，次日就能复测。"}</p>`;
}
function welcome(){
  app.main.innerHTML=`<section class="practice welcome"><div class="eyebrow">图词　/　学术词汇</div><h1>今天还记得吗？</h1>
  ${reminder()}<button class="secondary" data-act="learn">先翻图册</button></section>`;
}
function records(){
  const week=app.journal.week();
  const oral=week.filter(e=>e.type==="voice"||e.type==="describe");
  const latest=new Map();
  for(const e of oral)if(e.selfAssessment&&app.positions.has(e.id))latest.set(e.id,e.selfAssessment);
  const retry=[...latest].filter(([,level])=>level==="again").map(([id])=>app.positions.get(id));
  const clips=(id,type,blind=false)=>week.filter(e=>e.id===id&&e.type===type&&e.mode==="clip"&&(!blind||e.blind)).length;
  app.main.innerHTML=`<section class="ledger"><div class="ledgerHead"><h1>学习记录</h1>
    <div class="booktools"><button data-act="report">${app.icon("stats")}七天报告</button><button data-act="favorites">${app.icon("bookmark")}生词本 ${app.saved.size}</button>
    <button data-act="mistakes">${app.icon("wrong")}错词本 ${app.learning.entries().length}</button></div></div>
    ${app.training.overview(week)}
    ${oral.length?`<section class="oralWeek"><strong>近七天 · 词卡开口 ${oral.length} 次</strong><p>本机核对 ${oral.filter(e=>e.engine==="tinyasr").length} 次　·　无图回忆 ${oral.filter(e=>e.part==="recall").length} 次</p>
    <p>自评说清楚 ${oral.filter(e=>e.selfAssessment==="clear").length} 次　·　想再练 ${oral.filter(e=>e.selfAssessment==="again").length} 次</p>
    ${retry.length?`<details><summary>想再练的词 · ${retry.length}</summary>
      <div class="booktools">${retry.map(i=>`<button data-index="${i}">${app.words[i].id}</button>`).join("")}</div>
      <small>点单词回到词卡。下次自评「说清楚了」就会从这里移除。</small></details>`:""}</section>`:""}
    <div class="booktools backups">${app.onCloud&&!app.temporary?'<button data-act="transferHelp">找回旧站记录</button>':""}<button data-act="exportBackup">导出备份</button>
    <button data-act="importBackup">合并导入</button><small>仅保存在此浏览器，备份不含录音。</small></div>
    ${dailySummary()}${app.weeklyReport(week)}${reminder()}
    ${app.setBar(app.recordSet,"records")}
    <div class="ledgerGrid">${app.trio(app.recordSet).map(w=>{
      const i=app.words.indexOf(w);
      const r=app.memory.get(w.id);
      return `<article><button class="entry" data-index="${i}"><span>${r&&r.due<=Date.now()?"待测词 "+app.num(i+1):w.id}<small>${r?("隔天独立答对 "+r.passes+" 次"):"尚未安排复测"}</small></span>${app.icon("right")}</button>
      ${app.profile(w.id).map(row=>`<div class="skill"><span>${row.name}</span><b>${row.detail}</b></div>`).join("")}
      <details><summary>分题型表现</summary>
      ${[1,2,3,4,7,8,0,5,6].map(k=>`<div class="skill"><span>${quizEngine.labels[k]}</span><b>${r?.skills[k]||"未测"}</b></div>`).join("")}
      <div class="skill"><span>开口练习</span><b>${app.journal.voice(w.id)} 次</b></div>
      <div class="skill"><span>近七天口述 / 复述</span><b>${clips(w.id,"describe")} / ${clips(w.id,"voice",true)}</b></div>
      <div class="skill"><span>短文最近成绩</span><b>${Number.isInteger(app.read("reading."+w.id,null))?app.read("reading."+w.id,0)+" / 10":"未测"}</b></div>
      </details><p>${r?(r.due<=Date.now()?"可以复测":"下次 · "+dateLabel(r.due)):"等你开始"}</p></article>`;
    }).join("")}</div>
    <p class="fineprint">${app.memory.model} · 各项显示最近一次表现。首次学完约一天后复测，之后按无提示拼写与语境回忆调整。间隔至少 24 小时再独立写对，才计入隔天答对。每次间隔最长 90 天。听写、辨认和口语单独记录。仅保存在当前浏览器。</p>
  </section>`;
}
function goalPanel(){
  const {goal,done}=app.learning.state;
  const controls=app.words.length<=6?`<div class="goalOptions">${app.words.map((_,i)=>`<label><input type="radio" name="daily" value="${i+1}" ${goal===i+1?"checked":""}><span>${i+1} 词</span></label>`).join("")}</div>`:
    `<label class="goalInput">每日词数<input type="number" inputmode="numeric" name="daily" required min="1" max="${app.words.length}" value="${goal}"></label>`;
  app.openModal("每日目标",`<p>每天想学几个词？这本图册共 ${app.words.length} 词。</p>
    <form id="goalForm"><h3>学习方向</h3>
    <div class="goalOptions tracks">${["综合学习","熟词激活","托福强化"].map((label,i)=>{
      const value=["mixed","known","exam"][i];
      return `<label><input type="radio" name="track" value="${value}" ${app.read("studyTrack","mixed")===value?"checked":""}><span>${label}</span></label>`;
    }).join("")}</div><p class="smallNote">方向决定今日推荐。熟词可直接开口，已有复习安排不变。</p>${controls}
    <p>每天想练多久？</p>
    <div class="goalOptions periods">${[3,5,10,15,30].map(n=>`<label><input type="radio" name="minutes" value="${n}" ${app.journal.minutes===n?"checked":""}><span>${n} 分钟</span></label>`).join("")}</div>
    <p>时间到会提醒休息。3 或 5 分钟按轻松模式复习，10 或 15 分钟为标准模式，30 分钟为加强模式。</p>
    <p>今天已学 ${done.length} 词。点「学完」才计入进度，每个词每天只计一次。按本机日期更新，达标后仍可继续学习。</p>
    <button class="primary" type="submit">保存目标</button></form>`);
}
function mistakes(pending=true) {
  const items=app.learning.entries(pending);
  const tabs=`<div class="switcher">
    <button data-act="mistakes" aria-pressed="${pending}">待复习 ${app.learning.entries().length}</button>
    <button data-act="corrected" aria-pressed="${!pending}">已订正 ${app.learning.entries(false).length}</button>
  </div>`;
  const body=items.map(({word,rows,last,count})=>{
    const index=app.words.indexOf(word);
    const date=new Date(last);
    const stamp=(date.getMonth()+1)+"月"+date.getDate()+"日";
    const kinds=rows.filter(r=>r.pending===pending).map(r=>quizEngine.labels[r.kind]).join("、");
    return `<article class="errorItem">
      <button class="entry" data-index="${index}"><img src="${app.plateURL(word)}" alt="" width="56" height="56">
      <span>${word.id}<small>${word.zh} · 累计错 ${count} 次</small></span>${app.icon("right")}</button>
      <div class="errorMeta"><span>${kinds}<small>上次答错 · ${stamp}</small></span>
      <button class="secondary" data-act="review" data-pending="${pending}" data-only="${word.id}">重练</button></div></article>`;
  }).join("");
  const empty=pending?"暂无待复习的单词。练习中答错的词会自动记在这里。":"每个出错的题型都答对一次，单词就会移到这里。";
  app.openModal("错词本",tabs+(body?body+`<button class="primary allReview" data-act="review" data-pending="${pending}">全部重练 ${app.icon("go")}</button>`:`<p>${empty}</p>`));
  app.watchRows(app.modal);
}
function dailySummary(){
  const {goal,done}=app.learning.state;
  const plan=app.journal.plan(app.memory.due().length,goal,done.length);
  const time=Math.floor(app.journal.seconds/60)+" 分 "+app.journal.seconds%60+" 秒";
  return `<button data-act="goal" class="pace"><span>今日练习 · ${time} / ${app.journal.minutes} 分钟</span>
    <span>${plan.left?("建议复习 "+plan.reviews+" 词 · 新学 "+plan.fresh+" 词"):"今天的时间到了，可以休息了"} ${app.icon("sliders")}</span></button>`;
}
Object.assign(app,{dateLabel, reminder, welcome, records, goalPanel, mistakes, dailySummary});
}
