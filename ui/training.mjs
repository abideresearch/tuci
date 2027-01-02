export function mount(app){
  const {icon,output,expression,practiceLab,speakingLab:lab}=app;
  const {library,dueCard}=practiceLab;
  const labels={repeat:"原句复现",interview:"模拟访谈",retell:"听后转述",class:"课堂提问",minute:"一分钟开口",frame:"句型练习",scene:"换个场景说",week:"七天复测"};
  const goals={minute:"不看图，说出这个词和它的动作。",frame:"先读生活例句，再用同一个句型完成下面的课堂任务。",scene:"口头补出空缺的词，再加一句解释或例子。",week:"不看图，找回七天前练过的词。用完整的一句话回答问题。",repeat:"听完一句，尽量一字不漏地说回来。",interview:"先回答问题，再补充理由或例子。",retell:"听一段讲解，换种说法讲出关键意思。",class:"想起这个词，再用英语向同学解释它。"};
  let run=null,item=null,timer;
  const btn=(act,title,cls="secondary",attr="")=>`<button class="${cls}" data-act="${act}" ${attr}>${title}</button>`;
  const bar=title=>`<div class="pathTop">${btn("home",icon("left")+"返回学词","")}<span>${title}</span></div>`;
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
  function overview(log){
    const q=expression.summary(),s=output.stats(log);
    const n=type=>new Set(log.filter(e=>e.type===type).map(e=>[e.part,e.id,e.frame].join("/"))).size;
    return `<section class="overview25"><h2>近七天 · 从认识到表达</h2>
      <div class="talkNumbers">${[[n("learn"),"学过的词"],[n("draft"),"文字组织题"],[n("training"),"专项开口题"],[s.days,"开口天数"]].map(([v,k])=>`<div><b>${v}</b><span>${k}</span></div>`).join("")}</div>
      <p>口语专项按题去重。重说不增加题数，文字不计开口。</p>
      <h3>新情境首答 · 累计</h3><p>${q.clear} / ${q.mature} 道到期题无提示且自评说清</p>
      <p>无提示 ${q.done-q.supported}　有提示 ${q.supported}　仅文字 ${q.typed}　未答 ${q.due.length-q.typed}</p>
      ${q.due.length?btn("weekDue","开始七天复测"):""}${lab.pending(log).length?btn("resumeDraft","继续脱稿说"):""}</section>`;
  }
  function pilots(){
    const pending=lab.pending().at(-1);
    return `<section class="pilotMenu">
      <span class="talkTag">同题重说　/　12 个熟词</span><h2>挑一个眼熟的词，试着讲清楚</h2>
      <p>选一题，先说自己的想法。回听后再试，最多三遍。一句能讲清也很好。</p>
      ${pending?btn("resumeDraft","继续之前理过思路的题","primary"):""}
      <div class="pilotGrid">${lab.structures.map(([chain],i)=>`<div><small>${chain}</small>
        ${Object.values(lab.pilots).filter(p=>p.group===i&&app.positions.has(p.id)).map(p=>btn("pilot",p.id,"pilotWord",'data-id="'+p.id+'"')).join("")}</div>`).join("")}</div>
    </section>`;
  }
  function hub(){
    const q=output.queue(),ids=suggestions(),weekly=expression.summary();
    const topic=(k,i)=>`<button class="topic" data-act="campus" data-set="${i+1}"><span>${k[0]}<small>${k[2].length} ${k[1]==="repeat"?"句":"问"}</small></span>${icon("right")}</button>`;
    const group=(part,sub)=>`<article><span class="talkTag" lang="en">${sub}</span><h2>${labels[part]}</h2>
      <p>${goals[part]}</p>${app.campus.map((k,i)=>k[1]===part?topic(k,i):"").join("")}</article>`;
    app.main.innerHTML=bar("开口练习")+`<div class="talkHub">
      <div class="talkHead"><div><span class="talkTag">SPEAKING　/　01</span><h1>从单词到表达</h1><p>可以先自己说，也可以录音回听。每次只练一件事。</p></div>${btn("report","七天报告 "+icon("stats"))}</div>
      ${weekly.due.length?dueCard(weekly):""}
      ${q.due.length?entryCard(true):""}
      <div class="talkActions">${btn("minute","一分钟开口 · 先试一句","talkText")}</div>
      ${pilots()}
      ${practiceLab.tools()}
      <div class="talkSet"><div><h2>${app.memory.recent(app.learning.state.done).length?"最近学过":"开口体验"} · ${ids.length} 词</h2>
      <p>先听懂，再独立解释。需要时再看句型。</p></div>
      ${btn("classSet","课堂提问","primary")}${btn("retellSet","听后转述")}</div>
      <h2>托福口语专项</h2><p>原创分项练习，可重听、可查看提示。结果仅供自查。</p>
      <div class="talkGrid">${group("repeat","Listen and Repeat")}${group("interview","Take an Interview")}</div>
      <p class="talkFine">${q.next?"下次口语复习 · "+app.dateLabel(q.next):"在课堂提问里练过的词，明天再说一次。"}</p></div>`;
  }
  function stop(){
    clearInterval(timer);
    if(item){if(item.firstURL)URL.revokeObjectURL(item.firstURL);item.capture.cancel();item=null;app.speech?.dispose();app.player.removeAttribute?.("src")}
  }
  function open(task){
    if(app.modal.open)app.closePanel();
    if(!task||!task.set&&!task.ids?.length)return app.render("lab");
    run={task,phase:0,at:task.at||0,answers:[],total:task.set?app.campus[task.set-1][2].length:task.ids.length};
    app.render("talk");
  }
  function prep(){
    return run&&run.at<run.total&&!run.task.set&&!["minute","frame"].includes(run.task.part)?[run.task.ids[run.at]]:[];
  }
  function draw(){
    if(run.at>=run.total)return finish();
    const {task,at,total}=run,{part,set}=task;
    const group=app.campus[set-1],line=group?.[2][at],w=set?null:app.words[app.positions.get(task.ids[at])];
    const interview=part==="interview",repeat=part==="repeat",talk=part==="class";
    if(part==="minute"&&run.phase<2)return practiceLab.minute(run,w);
    const special=["minute","scene","frame","week"].includes(part);
    const custom=special?practiceLab.problem(w,task):null;
    const silent=talk||special;
    const test=part==="week"?expression.open(w.id):null;
    if(part==="week"&&!test)return app.render("report");
    const pilot=talk?lab.pilots[w.id]:null;
    const seconds=interview?45:repeat?15:60;
    const ref=pilot?pilot.model:custom?custom[1]:repeat?line:interview?line[3]:talk?w.discussion.sample:w.lecture[0];
    const starter=pilot?pilot.start+" …":custom?custom[2]:interview?line[2]:talk?"This is called … It means … For example, …":repeat?ref.split(" ").slice(0,2).join(" ")+" …":"The speaker explains that … One key point is …";
    const cue=pilot?pilot.idea+"　"+pilot.chunks:custom?custom[3]:interview?line[1]:talk?w.id+" · "+w.discussion.ask:repeat?"留意句子开头、单复数和介词。":"试着用上 "+w.id+"，说出讲解中的一条信息。";
    const x=item={ref,part,pilot,roundId:lab.uuid(),tries:0,base:seconds,heard:0,assisted:false,seconds,ready:silent,id:w?.id,frame:task.frame?expression.frames[task.frame-1]:null};
    const recent=(talk&&output.get(w.id)?.due<=Date.now()||part==="week"||part==="scene")&&output.recentCue(w.id);
    if(test?.seen||part==="minute"||part==="frame")x.assisted=true;
    const meta=lab.info(task,at);
    const warm=lab.pending().some(e=>e.id===meta.id&&e.part===part&&e.frame===meta.frame&&Date.now()-e.time<600000);
    if(recent||warm)x.assisted=true;
    if(x.assisted)x.source=warm?"draft":recent?"recent":"model";
    x.capture=app.Voice.create(window,(kind,v)=>capture(x,kind,v));
    const play=`<button class="talkListen" data-play="${set?"campus":"lecture"}" ${w?'data-track-id="'+w.id+'"':'data-clip="campus-'+set+'-'+(at+1)+'"'} title="听题">${icon("speaker")}听${interview?"问题":repeat?"原句":"讲解"} · ${app.Language.accents[app.accent].name}</button>`;
    const hints=(name,text,num)=>`<details class="talkHint"><summary>${num}　${name}</summary><p>${text}</p>${part==="week"&&num==="01"?"<small>试着把两处省略的意思说完整。也可以换自己的说法。</small>":""}</details>`;
    const guide=pilot?pilot.guide+" 一句讲清也算。":part==="frame"?"用上了句型和关键词吗？":part==="scene"?"说清了关键词和它的含义吗？":interview?"回答问题了吗？有没有具体例子？":repeat?"核对漏词、换词和语序。":"是否说出了目标词和主要意思？";
    app.main.innerHTML=`<div class="pathTop">${btn("lab",icon("left")+"开口练习","")}<span>${part==="minute"?"最后一步　3 / 3":(group?.[0]||labels[part])+"　"+(at+1)+" / "+total}</span></div>
      <section class="talkCard">
      <div class="talkProgress"><i style="width:${100*(at+1)/total}%"></i></div>
      <div class="talkHead"><h1>${labels[part]}</h1>${part==="week"?"":btn("sendTalk",icon("link")+"挑战朋友","talkText")}</div>
      <p>${pilot?"用自己的话回答。试着用上 "+w.id+"。":goals[part]}</p>
      <div class="roundBar"><b id="roundStep">第 1 遍</b>${!repeat&&!interview&&!test?'<label><input type="checkbox" id="pace25"> 限时 45 / 35 / 30 秒</label>':""}</div>
      ${x.frame?`<div class="frameModel"><span>${x.frame.tip}</span><strong lang="en">${x.frame.stem} …</strong><p lang="en">${x.frame.example}</p></div>`:""}
      <div class="talkStage">${pilot?`<p class="talkPrompt" lang="en">${pilot.prompt}</p>`:custom?`<p class="talkPrompt" lang="en">${custom[0]}</p>${part==="frame"?"<p>练习用词 · "+w.id+" · "+w.zh+"</p>":""}`:talk?`<p class="talkPrompt" lang="en">${w.definition}</p><p>What term fits this definition? Explain it to a classmate.</p>`:play+btn("swapTalk","切换为"+(app.accent==="us"?"英音":"美音"),"talkText")}
      <p id="listenState" role="status">${test?.seen?"这道题已打开过，本次按辅助练习记录。":warm?"十分钟内刚理过思路，本次按草稿热身记录。":recent?"刚练过这个词，本次按辅助练习记录。":x.assisted?"本轮有示范，按辅助练习记录。":silent?"先想一想，试着不看提示说一句。":"先完整听一遍。播放困难可以查看文字。"}</p>
      ${silent?"":`<details class="talkHint transcript"><summary>查看${interview?"问题":"原文"}</summary><p lang="en">${interview?line[0]:ref}</p></details>`}
      </div>
      <div class="talkHelp">
        ${hints("给个开头",starter,"01").replace("</details>",(repeat?"":btn("talkModel","再看一种说法","talkText")+'<p id="model25" lang="en" hidden>'+ref+'</p>')+"</details>")}
        ${hints("没思路",test?"先想题目描述的关系，再用自己的话解释。":pilot?cue:interview?"借用问题里的一个关键词起手，直接表态。"+cue:cue,"02")}
      </div>
      <div id="beforeTalk">
      <details id="quiet25"><summary>此刻不便出声？用文字组织</summary>
        <textarea maxlength="450" rows="3" lang="en" id="ideas25" aria-label="用文字组织英文" placeholder="Start with your own idea…"></textarea>
        <p>草稿只留在当前页面。稍后再来，试着脱稿说。</p>
        ${btn("saveDraft","稍后说出来")}${btn("warmTalk","现在脱稿说","talkText")}
      </details>
      <div class="talkActions">
      ${x.capture.local?btn("talkMic",icon("mic")+(repeat||interview?"录音 · "+seconds+" 秒内":"开始录音"),"primary",'id="talkMic"'):""}
      ${btn("talkStop","停止录音","primary",'id="talkStop" hidden')}
      ${btn("talkSaid","我已说完，去自评","secondary",'id="talkSaid"')}
      </div>
      </div><p class="talkFine" id="talkStatus" role="status">${x.capture.local?"录音仅供本机回听，最长 "+seconds+" 秒。离开本题即清除。":"当前浏览器无法录音，仍可开口练习和自评。"}</p>
      <section id="talkMark" hidden>
        <div class="talkActions">${btn("firstReplay",icon("play")+"回听首遍","secondary","hidden id=firstReplay")}${btn("talkReplay",icon("play")+"回听自己","secondary","hidden id=talkReplay")}
        ${btn("talkASR",repeat?"本机核对原句":"本机核对用词","secondary","hidden id=talkASR")}</div>
        <p id="talkText" aria-live="polite"></p>
        ${x.id?`<details class="checkDraft"><summary>写下刚才说的句子，检查用词</summary><textarea id="talkDraft" rows="3" maxlength="450" lang="en" aria-label="刚才说的英文" placeholder="Type your sentence here…"></textarea>${btn("checkDraft","检查这句话")}<p id="draftResult" role="status"></p><small>仅匹配文字，不评语法或发音。离开本题后清除。</small></details>`:""}
        <h2>${guide}</h2>
        <label id="checkFirst" hidden><input id="firstClear" type="checkbox"> 首遍已讲清，想换个说法</label>
        <p id="micro25"></p>
        <div id="pacePanel" hidden><label><input type="checkbox" id="rhythm25"> 开口节奏 · 本机估算</label>
          <p id="rhythmRead" role="status"></p></div>
        <p class="talkFine" id="talkNote"></p>
        <div class="talkActions">${btn("retryTalk","再说一遍","primary","id=retryTalk")}${btn("talkAgain","稍后复习")}${btn("talkClear","完成，下一题","secondary","id=talkClear")}</div>
      </section>
      <div class="talkFoot">${btn("talkSkip","跳过本题，不计练习 "+icon("right"),"talkText")}</div></section>`;
    for(const d of app.main.querySelectorAll?.(".talkHint")||[])d.addEventListener("toggle",()=>{
      if(item!==x||!d.open)return;
      x.assisted=true;if(!x.source)x.source="hint";
      if(d.classList.contains("transcript"))x.ready=true;
      controls(x);
    });
    app.$("#rhythm25").onchange=()=>readRhythm(x);
    app.$("#ideas25").oninput=e=>{x.wrote=!!e.target.value.trim()};
    controls(x);
  }
  function controls(x){
    const busy=x.capture.busy;
    for(const el of app.main.querySelectorAll?.("#talkMic,#talkSaid")||[])el.disabled=!x.ready||busy;
    for(const el of app.main.querySelectorAll?.(".talkListen,[data-act=swapTalk]")||[])el.disabled=busy;
    app.$("#quiet25").hidden=busy||x.tries>0;
    for(const b of app.main.querySelectorAll(".talkFoot button"))b.disabled=busy;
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
    if(x.finished)return;
    x.finished=true;
    if(x.wrote&&!x.draftLogged)keepDraft(x);
    x.tries++;
    const mode=x.clip?"clip":"self";
    x.usedHelp=x.assisted||!!app.main.querySelector?.(".talkHint[open]");
    const meta={roundId:x.roundId,attemptId:lab.uuid(),responseMode:mode};
    if(x.usedHelp)meta.assistSource=x.source||"hint";
    const event={...lab.info(run.task,run.at),...meta,type:"attempt",time:Date.now(),assisted:x.usedHelp};
    x.first??={meta,help:x.usedHelp,clip:!!x.clip};
    persist(()=>{app.journal.append(event);if(x.id)app.memory.exposeMany([x.id],true)});
    if(x.clip&&!x.firstURL){x.firstURL=URL.createObjectURL(x.capture.blob);x.firstBlob=x.capture.blob}
    app.$("#beforeTalk").hidden=true;
    app.$(".talkFoot").hidden=x.part!=="retell";
    app.$("#firstReplay").hidden=!(x.firstURL&&(!x.clip||x.firstBlob!==x.capture.blob));
    app.$("#talkReplay").innerHTML=icon("play")+(x.tries===1||!x.firstURL||x.firstBlob===x.capture.blob?"回听自己":"回听末遍");
    app.$("#retryTalk").hidden=x.tries>=3||x.part==="week";
    app.$("#checkFirst").hidden=x.tries!==1||x.part==="week";
    app.$("#talkClear").textContent=x.tries>1&&!x.first.confirmed?"结束，下一题":"完成，下一题";
    app.$("#pacePanel").hidden=!x.clip;
    app.$("#micro25").textContent=x.part==="week"?"只记录这次首答。":x.tries>=3?"听听首尾两遍。理由说清了吗？":x.pilot?.tip||
      (x.part==="repeat"?"留意原句中的小词和词尾。":"借题干的关键词开头。意思清楚就好，不必凑满时间。");
    if(x.clip&&app.$("#rhythm25").checked)readRhythm(x);
    if(app.$("#pace25"))app.$("#pace25").disabled=true;
    app.$("#talkMark").hidden=false;
    app.$("#talkSaid").hidden=true;
    app.$("#talkReplay").hidden=!x.clip;
    app.$("#talkASR").hidden=!(x.clip&&(x.part==="repeat"||x.id)&&app.speech?.state.ready);
    if(app.$("#talkDraft")){app.$("#talkDraft").value="";app.$("#draftResult").textContent=""}
    app.$("#talkNote").textContent=x.first.meta.assistSource==="draft"?"草稿热身开口 · 下次试试直接说。":x.tries>1?(x.first.confirmed?"已记录首遍说清，重说不重复计分。":"已记录重说，首遍仍留待巩固。"):(x.usedHelp?"本次有提示。":"本次无提示。")+"说清了就选完成。";
    app.$("#talkMark").scrollIntoView?.({block:"nearest"});
  }
  function persist(fn){
    if(app.repo&&!app.repo.writing&&!app.temporary)app.transact(fn);else fn();
  }
  function keepDraft(x){
    if(x.draftLogged)return;
    x.wrote=x.assisted=x.draftLogged=true;
    x.source="draft";
    const event={...lab.info(run.task,run.at),time:Date.now(),type:"draft",roundId:x.roundId,attemptId:lab.uuid(),assisted:true,assistSource:"draft",responseMode:"text"};
    persist(()=>{
      app.journal.append(event);
      if(event.part==="week"){
        const old=expression.get(event.id);
        if(old?.shown&&!old.end)app.save("transfer."+event.id,{...old,typed:true});
      }
    });
  }
  function retry(x){
    if(!x?.finished||x.tries>=3||x.part==="week")return;
    app.silence();
    if(x.tries===1)x.first.confirmed=app.$("#firstClear").checked;
    x.finished=false;x.clip=null;x.assisted=true;x.source="repeat";
    app.$("#roundStep").textContent="第 "+(x.tries+1)+" 遍";
    for(const d of app.main.querySelectorAll("details"))d.open=false;
    app.$("#beforeTalk").hidden=false;app.$("#talkMark").hidden=true;
    app.$("#talkSaid").hidden=false;app.$("#ideas25").value="";
    app.$("#listenState").textContent=app.$("#micro25").textContent;
    app.$("#talkStatus").textContent="原题再说一次，保留首遍回听。";
    controls(x);app.$(".talkStage").scrollIntoView({block:"center"});
  }
  async function readRhythm(x){
    const out=app.$("#rhythmRead"),blob=x.capture.blob;
    out.textContent="";
    if(!blob||!app.$("#rhythm25").checked)return;
    const fmt=(r,label)=>r?label+" · 等待约 "+r.wait.toFixed(1)+" 秒，有声约 "+r.active.toFixed(1)+" 秒，"+(r.pauses?"疑似长停顿 "+r.pauses+" 次（最长约 "+r.longest.toFixed(1)+" 秒）。":"未见明显长停顿。"):label+" · 声音不够清晰，建议回听。";
    const first=x.firstBlob&&x.firstBlob!==blob?fmt(await lab.analyze(x.firstBlob),"首遍"):"";
    const latest=fmt(await lab.analyze(blob),first?"末遍":"本遍");
    if(item===x&&x.capture.blob===blob&&app.$("#rhythm25").checked)
      out.textContent=[first,latest,"仅估算声音与间隔，不评发音或语法。"].filter(Boolean).join("\n");
  }
  function capture(x,kind,v){
    if(item!==x)return;
    clearInterval(timer);
    controls(x);
    const status=app.$("#talkStatus");
    if(kind==="busy"){
      app.$("#talkMark").hidden=true;
      status.textContent=v;
      if(v.startsWith("录音中")&&(app.$("#pace25")?.checked||["interview","repeat"].includes(x.part))){
        const end=Date.now()+x.seconds*1000;
        timer=setInterval(()=>{status.textContent="录音中 · 剩余 "+Math.max(0,Math.ceil((end-Date.now())/1000))+" 秒"},250);
      }
    }
    if(kind==="clip"){
      x.clip=v;
      status.textContent=x.id&&!app.speech?.state.ready?"录好了，可以回听。想自动核对用词，可在词卡的「跟读」里下载英语识别包。":"录好了。可以回听，或再录一次。";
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
      const {text,notice}=await app.speech.recognize(x.capture.blob,false,x);
      if(x!==item)return;
      if(notice){field.textContent=notice;return}
      if(x.id){
        field.textContent=(text?"本机听到 “"+text+"”。":"")+expression.feedback(x.id,x.frame,text)+" 识别可能有误，结果仅供核对。";
        return;
      }
      const result=app.Voice.compare(x.ref,text);
      field.textContent=text?"听到 “"+text+"”。"+(result.exact?"与原句文字一致。":"建议回听 "+(result.missing.slice(0,2).join("、")||"多出的词")+"。")+"识别可能有误，不评发音。":"没听清，请回听录音。";
    }catch{if(item===x)field.textContent="核对未完成，可以直接回听。"}
    finally{if(item===x)app.$("#talkASR").disabled=false}
  }
  function mark(level){
    if(!item||item.capture.busy||level!=="skip"&&app.$("#talkMark").hidden)return;
    const {task,at}=run;
    if(level!=="skip"){
      const first=item.first;
      const result=output.record(task,at,item.tries>1&&!first.confirmed?"again":level,first.help,first.clip,Date.now(),first.meta);
      if(result)run.answers.push(result);
      else app.toast("已保存首次复测，本次不重复计入。");
    }
    run.at++;
    app.render("talk");
  }
  function finish(){
    const {answers,task,total}=run;
    const clear=answers.filter(e=>e.level==="clear"&&!e.assisted).length;
    const retry=answers.filter(e=>e.level==="again").length;
    if(task.part==="minute"&&answers.length){
      const state=expression.get(task.ids[0]);
      const next=state?.start+7*86400000;
      const reminder=state?.end?"已完成七天复测。换一个词，再说一句。":!state?"明天再试着独立说。":next<=Date.now()?"七天复测已开放，去七天报告里看看。":
        "下次试试不看图说。复测时间 · "+new Date(next).toLocaleString("zh-CN",{month:"long",day:"numeric",hour:"2-digit",minute:"2-digit"});
      app.main.innerHTML=bar("一分钟开口")+`<section class="talkCard minuteDone"><span class="talkTag">03　/　完成开口练习</span>
        <h1>${retry?"已经开口了，再试一次。":"你说出了关于冰川的一句话。"}</h1>
        <p class="talkPrompt" lang="en">The glacier flows slowly down the valley.</p>
        <p>${reminder}</p>
        <div class="talkActions">${btn("goal","设置每日目标","primary")}${btn("frames","再练一个句型")}${btn("home","今日学习")}</div></section>`;
      return;
    }
    const note=retry?"下次先把意思说完整，再补一个细节。":clear<answers.length?"下次试试少看一个提示。":clear?"隔天再试，看看能否独立说出来。":"这次没有记录自评，随时可以回来。";
    app.main.innerHTML=bar(labels[task.part])+`<section class="talkCard"><span class="talkTag">SESSION REVIEW</span>
      <h1>这一轮，开口练了 ${answers.length} / ${total} 题</h1>
      <p>无提示且自评完成 ${clear} 题 · 想再练 ${retry} 题</p><p>${note}</p>
      ${!task.set&&answers.length?'<p class="talkFine">复习时间见七天报告，口语和拼写分别安排。</p>':""}
      <div class="talkActions">${btn("report","七天报告","primary")}${task.part==="week"?"":btn("sendTalk","分享这组题")+btn("restartTalk","重练本组")}${task.part==="frame"?btn("frames","换个句型"):""}${btn("lab","换组练习")}</div></section>`;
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
    const week=expression.summary();
    const action=week.due.length?"weekDue":q.due.length?"oralDue":s.retry?"weakTalk":"lab";
    const hint=week.due.length?"有 "+week.due.length+" 个词到了七天复测时间。趁还没看提示，先试一道新题。":q.due.length?"今天有 "+q.due.length+" 个词可以不看图再说一次。":s.retry?"上次有一道「"+labels[s.retry.part]+"」想再练，试试先说主句。":!s.total?"先试一组原句复现。听清之后，再用自己的话解释。":s.hinted?"下一轮先自己说一句，再打开提示。":"试着换一个例子，解释相同的意思。";
    app.main.innerHTML=bar("学习报告")+`<section class="talkHub">
      <div class="talkHead"><div><span class="talkTag">SPEAKING　/　07 DAYS</span><h1>这七天，开口了几次？</h1></div><div class="talkActions">${btn("shareReport","分享小结","primary")}${btn("records","全部学习记录","talkText")}</div></div>
      <div class="talkNumbers">${metric(s.days+" 天","开口天数")}${metric(s.spoken,"全部开口次数")}${metric(s.total,"专项自评题次")}${metric(s.clear,"无提示且自评完成")}</div>
      <div class="talkSet"><div><h2>下一步</h2><p>${hint}</p></div>${btn(action,week.due.length?"开始七天复测":q.due.length?"开口复习":s.retry?"重练这一组":"选一组练习","primary")}</div>
      <div class="talkGrid"><article><h2>口语专项</h2>
      ${Object.entries(labels).map(([k,v])=>`<div class="skill"><span>${v}</span><b>${s.counts[k]} 次</b></div>`).join("")}
      <p>辅助练习 ${s.hinted} 次</p></article>
      <article><h2>隔天还能说出来吗？</h2><p class="talkPrompt">${s.review?s.retained+" / "+s.review+" 次":"等待下一次复习"}</p>
      <p>课堂提问到期后，无提示且自评完成的次数。</p><p>${q.next?"下次口语复习 · "+app.dateLabel(q.next):q.due.length?"今天有口语复习。":"练过一个词后，次日再试。"}</p>
      <p>独立完成后间隔逐步延长，借助提示或想再练的词会提前复习。</p></article></div>
      <p class="talkFine">开口总数包括跟读、口述和专项练习。专项结果来自自评，不能换算成托福分数。报告仅保存在本浏览器。</p>
      ${practiceLab.retention()}${app.weeklyReport(log)}<div class="talkActions">${btn("lab","继续开口练习","primary")}${btn("invite","邀请朋友练访谈")}</div></section>`;
  }
  function route(hash){
    const task=output.parse(hash);
    if(!task&&!["#speak","#report","#frames"].includes(hash))return false;
    window.history?.replaceState(null,"",window.location.pathname+window.location.search);
    if(task)open(task);else app.render(hash==="#frames"?"frames":hash==="#speak"?"lab":"report");
    return true;
  }
  function action(b){
    const x=item;
    switch(b.dataset.act){
      case "pilot":if(lab.pilots[b.dataset.id]||app.positions.has(b.dataset.id))open({part:"class",ids:[b.dataset.id]});break;
      case "resumeDraft":open(lab.resume(lab.pending().at(-1)));break;
      case "knownWord":{
        const id=app.words[app.index].id;
        if(lab.toggle(id))open({part:"class",ids:[id]});else{app.mode==="deep"?app.deepWord():app.card();app.toast("已撤销熟词标记")}
        break;
      }
      case "retryTalk":retry(x);break;
      case "talkModel":if(x){app.$("#model25").hidden=false;x.source="model";x.assisted=true;b.hidden=true}break;
      case "warmTalk":case "saveDraft":
        if(!x||x.capture.busy||x.finished)break;
        if(!app.$("#ideas25").value.trim()){app.toast("先写下一个想法");break}
        keepDraft(x);app.$("#ideas25").value="";app.$("#quiet25").open=false;
        if(b.dataset.act==="saveDraft"){app.render("home");app.toast("已记下题号，草稿已清除。")}
        else app.$("#listenState").textContent="草稿已收起，试着用自己的话讲一遍。";
        break;
      case "minute":open(output.parse("#minute"));break;
      case "minuteNext":if(run?.task.part==="minute"&&run.phase<2){run.phase++;app.render("talk")}break;
      case "frames":app.render("frames");break;
      case "frameGroup":library(+b.dataset.group);break;
      case "frameTask":open(output.parse("#frame="+b.dataset.frame));break;
      case "checkDraft":if(x)app.$("#draftResult").textContent=expression.feedback(x.id,x.frame,app.$("#talkDraft").value,"draft");break;
      case "weekDue":open({part:"week",ids:expression.summary().due.slice(0,3)});break;
      case "sceneSet":open({part:"scene",ids:suggestions()});break;
      case "lab":app.render("lab");break;
      case "report":app.render("report");break;
      case "oralDue":open({part:"class",ids:output.queue().due.slice(0,3)});break;
      case "campus":open(output.parse("#talk=set-"+b.dataset.set));break;
      case "classSet":case "retellSet":open({part:b.dataset.act==="classSet"?"class":"retell",ids:suggestions()});break;
      case "wordTalk":open({part:["retell","scene"].includes(b.dataset.kind)?b.dataset.kind:"class",ids:[app.words[app.index].id]});break;
      case "talkSkip":mark("skip");break;
      case "talkAgain":mark("again");break;
      case "talkClear":mark("clear");break;
      case "swapTalk":app.silence();app.selectAccent(app.accent==="us"?"uk":"us");
        app.$(".talkListen").lastChild.textContent=({interview:"听问题",repeat:"听原句",retell:"听讲解"}[x.part]||"听题")+" · "+app.Language.accents[app.accent].name;
        b.textContent="切换为"+(app.accent==="us"?"英音":"美音");break;
      case "talkMic":
        if(x?.ready&&!x.finished){
          x.seconds=app.$("#pace25")?.checked?[45,35,30][x.tries]:x.base;
          if(x.wrote)keepDraft(x);
          app.$("#ideas25").value="";app.$("#quiet25").open=false;
          app.silence();app.$("#talkText").textContent="";x.capture.record(x.seconds*1000)}
        break;
      case "talkStop":x?.capture.stop();break;
      case "talkSaid":if(x?.ready&&!x.capture.busy)reveal(x);break;
      case "talkASR":if(x?.clip)check(x);break;
      case "firstReplay":case "talkReplay":{
        const src=b.dataset.act==="firstReplay"?x?.firstURL:x?.clip;
        if(src){app.silence();app.player.src=src;app.player.playbackRate=1;app.player.play().catch(()=>app.toast("未能回听，请重新录音。"))}
        break;
      }
      case "shareReport":shareReport();break;
      case "sendTalk":share(run.task);break;
      case "invite":share({set:3,part:"interview"});break;
      case "restartTalk":open(run.task);break;
      case "weakTalk":{
        const e=output.stats().retry;
        open(e?.frame?output.parse("#frame="+e.frame):e?.set?output.parse("#talk=set-"+e.set):e&&app.positions.has(e.id)?{part:e.part,ids:[e.id]}:null);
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
  app.training={overview,holding:()=>!!(item?.firstURL||item?.wrote||app.$("#talkDraft")?.value),hub,library,dueCard,entryCard,route,report,prep,stop,replay,heard,action,draw,current:()=>item};
}
