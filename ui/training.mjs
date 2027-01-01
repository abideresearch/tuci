export function mount(app){
  const {icon,output}=app;
  const labels={repeat:"原句复现",interview:"模拟访谈",retell:"听后转述",class:"课堂提问"};
  const goals={repeat:"听完一句，尽量一字不漏地说回来。",interview:"先回答问题，再补充理由或例子。",retell:"听一段讲解，换种说法讲出关键意思。",class:"想起这个词，再用英语向同学解释它。"};
  let run=null,item=null,timer;
  const btn=(act,title,cls="secondary",attr="")=>`<button class="${cls}" data-act="${act}" ${attr}>${title}</button>`;
  const bar=title=>`<div class="pathTop">${btn("home",icon("left")+"今日学习","")}<span>${title}</span></div>`;
  function entryCard(inside=false){
    const n=output.queue().due.length;
    return `<section class="talkEntry"><div>${icon("mic")}<div><h2>${n?"有 "+n+" 个词，今天再说一次":"从单词到表达"}</h2>
      <p>${n?"先不看图和答案，一轮最多三个词。":"听后转述 · 课堂提问 · 托福口语专项"}</p></div></div>
      ${btn(n?"oralDue":"lab",n?"开口复习":"去练口语","primary")}
      ${inside?"":btn(n?"lab":"report",n?"其他练习":"七天报告","talkText")}</section>`;
  }
  function suggestions(){
    const recent=app.memory.recent(app.learning.state.done).map(w=>w.id);
    const ice=["glacier","iceberg","avalanche"];
    return recent.length?recent:ice.every(id=>app.positions.has(id))?ice:app.words.slice(0,3).map(w=>w.id);
  }
  function hub(){
    const q=output.queue(),ids=suggestions();
    const topic=(k,i)=>`<button class="topic" data-act="campus" data-set="${i+1}"><span>${k[0]}<small>${k[2].length} ${k[1]==="repeat"?"句":"问"}</small></span>${icon("right")}</button>`;
    const group=(part,sub)=>`<article><span class="talkTag" lang="en">${sub}</span><h2>${labels[part]}</h2>
      <p>${goals[part]}</p>${app.campus.map((k,i)=>k[1]===part?topic(k,i):"").join("")}</article>`;
    app.main.innerHTML=bar("开口练习")+`<div class="talkHub">
      <div class="talkHead"><div><span class="talkTag">SPEAKING　/　01</span><h1>从单词到表达</h1><p>可以先自己说，也可以录音回听。每次只练一件事。</p></div>${btn("report","七天报告 "+icon("stats"))}</div>
      ${q.due.length?entryCard(true):""}
      <div class="talkSet"><div><h2>${app.memory.recent(app.learning.state.done).length?"最近学过":"开口体验"} · ${ids.length} 词</h2>
      <p>先听懂，再独立解释。需要时再看句型。</p></div>
      ${btn("classSet","课堂提问","primary")}${btn("retellSet","听后转述")}</div>
      <h2>托福口语专项</h2><p>原创分项练习，可重听、可查看提示。结果仅供自查。</p>
      <div class="talkGrid">${group("repeat","Listen and Repeat")}${group("interview","Take an Interview")}</div>
      <p class="talkFine">${q.next?"下次口语复习 · "+app.dateLabel(q.next):"在课堂提问里练过的词，明天再说一次。"}</p></div>`;
  }
  function stop(){
    clearInterval(timer);
    if(item){item.capture.cancel();item=null;app.speech?.dispose();app.player.removeAttribute?.("src")}
  }
  function open(task){
    if(app.modal.open)app.closePanel();
    if(!task||!task.set&&!task.ids?.length)return app.render("lab");
    run={task,at:0,answers:[],total:task.set?app.campus[task.set-1][2].length:task.ids.length};
    app.render("talk");
  }
  function prep(){
    return run&&run.at<run.total&&!run.task.set?[run.task.ids[run.at]]:[];
  }
  function draw(){
    if(run.at>=run.total)return finish();
    const {task,at,total}=run,{part,set}=task;
    const group=app.campus[set-1],line=group?.[2][at],w=set?null:app.words[app.positions.get(task.ids[at])];
    const interview=part==="interview",repeat=part==="repeat",talk=part==="class";
    const seconds=interview?45:repeat?15:30;
    const ref=repeat?line:interview?line[3]:talk?w.discussion.sample:w.lecture[0];
    const starter=interview?line[2]:talk?"This is called … It means … For example, …":repeat?ref.split(" ").slice(0,2).join(" ")+" …":"The speaker explains that … One key point is …";
    const cue=interview?line[1]:talk?w.id+" · "+w.discussion.ask:repeat?"留意句子开头、单复数和介词。":"试着用上 "+w.id+"，说出讲解中的一条信息。";
    const x=item={ref,part,heard:0,assisted:false,seconds,ready:talk,id:w?.id};
    const recent=talk&&output.get(w.id)?.due<=Date.now()&&output.recentCue(w.id);
    if(recent)x.assisted=true;
    x.capture=app.Voice.create(window,(kind,v)=>capture(x,kind,v));
    const play=`<button class="talkListen" data-play="${set?"campus":"lecture"}" ${w?'data-track-id="'+w.id+'"':'data-clip="campus-'+set+'-'+(at+1)+'"'} title="听题">${icon("speaker")}听${interview?"问题":repeat?"原句":"讲解"} · ${app.Language.accents[app.accent].name}</button>`;
    const hints=(name,text,num)=>`<details class="talkHint"><summary>${num}　${name}</summary><p>${text}</p></details>`;
    const guide=interview?"回答问题了吗？有没有具体例子？":repeat?"核对漏词、换词和语序。":"是否说出了目标词和主要意思？";
    app.main.innerHTML=`<div class="pathTop">${btn("lab",icon("left")+"开口练习","")}<span>${group?.[0]||labels[part]}　${at+1} / ${total}</span></div>
      <section class="talkCard">
      <div class="talkProgress"><i style="width:${100*(at+1)/total}%"></i></div>
      <div class="talkHead"><h1>${labels[part]}</h1>${btn("sendTalk",icon("link")+"挑战朋友","talkText")}</div>
      <p>${goals[part]}</p>
      <div class="talkStage">${talk?`<p class="talkPrompt" lang="en">${w.definition}</p><p>What term fits this definition? Explain it to a classmate.</p>`:play+btn("swapTalk","切换为"+(app.accent==="us"?"英音":"美音"),"talkText")}
      <p id="listenState" role="status">${recent?"刚练过这个词，本次按辅助练习记录。":talk?"先想一想，试着不看提示说一句。":"先完整听一遍。播放困难可以查看文字。"}</p>
      ${talk?"":`<details class="talkHint transcript"><summary>查看${interview?"问题":"原文"}</summary><p lang="en">${interview?line[0]:ref}</p></details>`}
      </div>
      <div class="talkHelp">${hints("给我一个开头",starter,"01")}${hints(interview?"答题思路":talk?"看目标词和追问":"抓住重点",cue,"02")}
      ${repeat?"":hints(talk?"一种说法":interview?"参考回答":"核对原意",talk?ref:interview?ref:w.lecture[1],"03")}</div>
      <div class="talkActions">
      ${x.capture.local?btn("talkMic",icon("mic")+"录音 · "+seconds+" 秒内","primary",'id="talkMic"'):""}
      ${btn("talkStop","停止录音","primary",'id="talkStop" hidden')}
      ${btn("talkSaid","我已说完，去自评","secondary",'id="talkSaid"')}
      </div>
      <p class="talkFine" id="talkStatus" role="status">${x.capture.local?"可选录音，离开本题即清除。":"当前浏览器无法录音，仍可开口练习和自评。"}</p>
      <section id="talkMark" hidden>
        <div class="talkActions">${btn("talkReplay",icon("play")+"回听自己","secondary","hidden id=talkReplay")}
        ${btn("talkASR","本机核对原句","secondary","hidden id=talkASR")}</div>
        <p id="talkText" aria-live="polite"></p>
        <h2>${guide}</h2>
        <p class="talkPrompt" lang="en">${ref}</p>
        <p class="talkFine" id="talkNote"></p>
        <div class="talkActions">${btn("talkAgain","想再练")}${btn("talkClear",repeat?"我复现了原句":"我说清楚了","primary")}</div>
      </section>
      <div class="talkFoot">${btn("talkSkip","跳过本题，不计练习 "+icon("right"),"talkText")}</div></section>`;
    for(const d of app.main.querySelectorAll?.(".talkHint")||[])d.addEventListener("toggle",()=>{
      if(item!==x||!d.open)return;
      x.assisted=true;
      if(d.classList.contains("transcript"))x.ready=true;
      controls(x);
    });
    controls(x);
  }
  function controls(x){
    const busy=x.capture.busy;
    for(const el of app.main.querySelectorAll?.("#talkMic,#talkSaid")||[])el.disabled=!x.ready||busy;
    for(const el of app.main.querySelectorAll?.(".talkListen,[data-act=swapTalk]")||[])el.disabled=busy;
    app.$("#talkStop").hidden=!busy;
    if(app.$("#talkMic"))app.$("#talkMic").hidden=busy;
  }
  function replay(){
    if(item?.heard){
      item.assisted=true;
      app.$("#listenState").textContent="已选择重听，按辅助练习记录。";
    }
  }
  function heard(){
    if(!item)return;
    item.ready=true;item.heard++;
    if(item.heard>1)item.assisted=true;
    controls(item);
    app.$("#listenState").textContent=item.heard>1?"已重听，按辅助练习记录。":"轮到你了。先自己说，需要时再展开提示。";
  }
  function reveal(x){
    app.silence();
    x.usedHelp=x.assisted||!!app.main.querySelector?.(".talkHint[open]");
    app.$("#talkMark").hidden=false;
    app.$("#talkSaid").hidden=true;
    app.$("#talkReplay").hidden=!x.clip;
    app.$("#talkASR").hidden=!(x.clip&&x.part==="repeat"&&app.speech?.state.ready);
    app.$("#talkNote").textContent=(x.usedHelp?"这次有提示、重听或刚练过这个词。":"这次作答前没有展开提示。")+"选一次自评后进入下一题。";
    app.$("#talkMark").scrollIntoView?.({block:"nearest"});
    x.assisted=true;
    if(x.id)app.transact(()=>app.memory.exposeMany([x.id],true));
  }
  function capture(x,kind,v){
    if(item!==x)return;
    clearInterval(timer);
    controls(x);
    const status=app.$("#talkStatus");
    if(kind==="busy"){
      app.$("#talkMark").hidden=true;
      if(v.startsWith("录音中")){
        const end=Date.now()+x.seconds*1000;
        timer=setInterval(()=>{status.textContent="录音中 · 剩余 "+Math.max(0,Math.ceil((end-Date.now())/1000))+" 秒"},250);
      }
    }
    if(kind==="clip"){
      x.clip=v;
      status.textContent="录好了。可以回听，或再录一次。";
      reveal(x);
    }else{
      status.textContent=v;
      if(kind==="error")app.$("#talkSaid").hidden=false;
    }
  }
  async function check(x){
    const field=app.$("#talkText");
    field.textContent="正在本机核对…";
    app.$("#talkASR").disabled=true;
    try{
      const {text}=await app.speech.recognize(x.capture.blob,false,x);
      if(x!==item)return;
      const result=app.Voice.compare(x.ref,text);
      field.textContent=text?"听到 “"+text+"”。"+(result.exact?"与原句文字一致。":"建议回听 "+(result.missing.slice(0,2).join("、")||"多出的词")+"。")+"识别可能有误，不评发音。":"没听清，请回听录音。";
    }catch{if(item===x)field.textContent="核对未完成，可以直接回听。"}
    finally{if(item===x)app.$("#talkASR").disabled=false}
  }
  function mark(level){
    if(!item||item.capture.busy||level!=="skip"&&app.$("#talkMark").hidden)return;
    const {task,at}=run;
    if(level!=="skip")run.answers.push(output.record(task,at,level,item.usedHelp,!!item.clip));
    run.at++;
    app.render("talk");
  }
  function finish(){
    const {answers,task,total}=run;
    const clear=answers.filter(e=>e.level==="clear"&&!e.assisted).length;
    const retry=answers.filter(e=>e.level==="again").length;
    const note=retry?"下次先把意思说完整，再补一个细节。":clear<answers.length?"下次试试少看一个提示。":clear?"隔天再试，看看能否独立说出来。":"这次没有记录自评，随时可以回来。";
    app.main.innerHTML=bar(labels[task.part])+`<section class="talkCard"><span class="talkTag">SESSION REVIEW</span>
      <h1>这一轮，开口练了 ${answers.length} / ${total} 题</h1>
      <p>无提示且自评完成 ${clear} 题 · 想再练 ${retry} 题</p><p>${note}</p>
      ${!task.set&&answers.length?'<p class="talkFine">复习时间见七天报告，口语和拼写分别安排。</p>':""}
      <div class="talkActions">${btn("report","七天报告","primary")}${btn("sendTalk","分享这组题")}${btn("restartTalk","重练本组")}${btn("lab","换组练习")}</div></section>`;
  }
  function share(task){
    const link=app.course.origin+output.encode(task);
    app.openModal("邀请朋友一起开口",`<p>${labels[task.part]} · ${task.set?app.campus[task.set-1][2].length:task.ids.length} 题</p>
      <p class="smallNote">朋友打开同一组练习。链接只包含题组编号，不含录音、成绩或学习记录。</p>
      <input id="shareURL" class="shareURL" readonly aria-label="口语挑战链接" value="${link}">
      ${btn("copyURL","复制口语挑战链接","primary wide")}<p id="copied" role="status"></p>`);
  }
  function shareReport(){
    const s=output.stats();
    app.openModal("分享七天小结",`<p>预览后再复制。只包含汇总数字和练习入口，录音、错词和答题明细都留在本机。</p>
      <textarea id="shareURL" class="shareURL" rows="6" readonly aria-label="小结预览">图词 · 我的七天口语练习
最近七天我有 ${s.days} 天开口练英语。口语专项共练了 ${s.total} 题次，其中 ${s.clear} 次没看提示、没重听，自己觉得说清楚了。
一起来练英语 ${app.course.origin}#speak</textarea>
      ${btn("copyURL","复制小结","primary wide")}<p id="copied" role="status"></p>`);
  }
  function report(){
    const log=app.journal.week(),s=output.stats(log),q=output.queue();
    const metric=(n,title)=>`<div><b>${n}</b><span>${title}</span></div>`;
    const action=q.due.length?"oralDue":s.retry?"weakTalk":"lab";
    const hint=q.due.length?"今天有 "+q.due.length+" 个词可以不看图再说一次。":s.retry?"上次有一道「"+labels[s.retry.part]+"」想再练，试试先说主句。":!s.total?"先试一组原句复现。听清之后，再用自己的话解释。":s.hinted?"下一轮先自己说一句，再打开提示。":"试着换一个例子，解释相同的意思。";
    app.main.innerHTML=bar("学习报告")+`<section class="talkHub">
      <div class="talkHead"><div><span class="talkTag">SPEAKING　/　07 DAYS</span><h1>这七天，开口了几次？</h1></div><div class="talkActions">${btn("shareReport","分享小结","primary")}${btn("records","全部学习记录","talkText")}</div></div>
      <div class="talkNumbers">${metric(s.days+" 天","开口天数")}${metric(s.spoken,"全部开口次数")}${metric(s.total,"专项自评题次")}${metric(s.clear,"无提示且自评完成")}</div>
      <div class="talkSet"><div><h2>下一步</h2><p>${hint}</p></div>${btn(action,q.due.length?"开口复习":s.retry?"重练这一组":"选一组练习","primary")}</div>
      <div class="talkGrid"><article><h2>口语专项</h2>
      ${Object.entries(labels).map(([k,v])=>`<div class="skill"><span>${v}</span><b>${s.counts[k]} 次</b></div>`).join("")}
      <p>辅助练习 ${s.hinted} 次</p></article>
      <article><h2>隔天还能说出来吗？</h2><p class="talkPrompt">${s.review?s.retained+" / "+s.review+" 次":"等待下一次复习"}</p>
      <p>课堂提问到期后，无提示且自评完成的次数。</p><p>${q.next?"下次口语复习 · "+app.dateLabel(q.next):q.due.length?"今天有口语复习。":"练过一个词后，次日再试。"}</p>
      <p>独立完成后间隔逐步延长，借助提示或想再练的词会提前复习。</p></article></div>
      <p class="talkFine">开口总数包括跟读、口述和专项练习。专项结果来自自评，不能换算成托福分数。报告仅保存在本浏览器。</p>
      ${app.weeklyReport(log)}<div class="talkActions">${btn("lab","继续开口练习","primary")}${btn("invite","邀请朋友练访谈")}</div></section>`;
  }
  function route(hash){
    const task=output.parse(hash);
    if(!task&&!["#speak","#report"].includes(hash))return false;
    window.history?.replaceState(null,"",window.location.pathname+window.location.search);
    if(task)open(task);else app.render(hash==="#speak"?"lab":"report");
    return true;
  }
  function action(b){
    const x=item;
    switch(b.dataset.act){
      case "lab":app.render("lab");break;
      case "report":app.render("report");break;
      case "oralDue":open({part:"class",ids:output.queue().due.slice(0,3)});break;
      case "campus":open(output.parse("#talk=set-"+b.dataset.set));break;
      case "classSet":case "retellSet":open({part:b.dataset.act==="classSet"?"class":"retell",ids:suggestions()});break;
      case "wordTalk":open({part:b.dataset.kind==="retell"?"retell":"class",ids:[app.words[app.index].id]});break;
      case "talkSkip":mark("skip");break;
      case "talkAgain":mark("again");break;
      case "talkClear":mark("clear");break;
      case "swapTalk":app.silence();app.selectAccent(app.accent==="us"?"uk":"us");
        app.$(".talkListen").lastChild.textContent="听题 · "+app.Language.accents[app.accent].name;
        b.textContent="切换为"+(app.accent==="us"?"英音":"美音");break;
      case "talkMic":
        if(x?.ready){app.silence();app.$("#talkText").textContent="";x.capture.record(x.seconds*1000)}
        break;
      case "talkStop":x?.capture.stop();break;
      case "talkSaid":if(x?.ready&&!x.capture.busy)reveal(x);break;
      case "talkASR":if(x?.clip)check(x);break;
      case "talkReplay":if(x?.clip){app.silence();app.player.src=x.clip;app.player.playbackRate=1;app.player.play().catch(()=>app.toast("未能回听，请重新录音。"))}break;
      case "shareReport":shareReport();break;
      case "sendTalk":share(run.task);break;
      case "invite":share({set:3,part:"interview"});break;
      case "restartTalk":open(run.task);break;
      case "weakTalk":{
        const e=output.stats().retry;
        open(e?.set?output.parse("#talk=set-"+e.set):e&&app.positions.has(e.id)?{part:e.part,ids:[e.id]}:null);
        break;
      }
      default:return false;
    }
    return true;
  }
  function pause(){
    if(item?.capture.busy){item.capture.cancel();clearInterval(timer);controls(item);app.$("#talkStatus").textContent="已停止录音，回到本题可以重录。"}
  }
  window.addEventListener("pagehide",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
  app.training={hub,entryCard,route,report,prep,stop,replay,heard,action,draw,current:()=>item};
}
