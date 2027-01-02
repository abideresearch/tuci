// The examples teach a move in conversation. A held-out question never appears here.
export function mount(app){
  const groups=["解释原因","举例说明","比较差异","判断证据","表达立场","课堂互动"];
  // Stable, one-based IDs. Each row connects an utterance, its function and a course word.
  const frames=[
    ["One reason is that","解释一个原因","erosion","Why does bare soil wash away so easily?","One reason is that bare soil lacks roots to hold it in place and prevent erosion."],
    ["This happens because","解释过程","condensation","Why does a cold window fog up?","This happens because condensation forms on the cold glass."],
    ["As a result","说明结果","flood","What happened after the river overflowed?","As a result, a flood damaged the crops."],
    ["This can lead to","推测后果","conflict","What if two groups need the same land?","This can lead to conflict over land."],
    ["If","提出条件","photosynthesis","What changes when a plant gets very little light?","If a plant gets less light, photosynthesis may slow down."],
    ["For example","给出实例","habitat","How can a city support wildlife?","For example, a pond can provide a habitat for frogs."],
    ["A good example is","点出典型现象","migration","Which animal journey happens every year?","A good example is the annual migration of whales."],
    ["In other words","换一种说法","gravity","What keeps our feet on the ground?","In other words, gravity pulls us toward Earth."],
    ["By this I mean","把概念说具体","access","What would a fair library service look like?","By this I mean that every student has access to books."],
    ["Imagine","引入具体场景","glacier","How could ice change the shape of a valley?","Imagine a glacier slowly scraping rock from a valley floor."],
    ["Compared with","比较两者","density","Why does ice float on liquid water?","Compared with liquid water, ice has a lower density."],
    ["Unlike","突出区别","iceberg","How does a floating mass of ice differ from a glacier?","Unlike a glacier, an iceberg floats in water."],
    ["Both","说出共同点","energy","What do sunlight and wind have in common?","Both sunlight and wind can supply energy."],
    ["The main difference is","找关键差异","method","How do interviews differ from surveys?","The main difference is the way each method collects information."],
    ["On the other hand","补充另一面","automation","What is a downside of letting machines do routine work?","On the other hand, automation can replace some jobs."],
    ["The data suggest that","谨慎解读","trend","Class sizes rose for five years. What might you infer?","The data suggest that this trend may continue."],
    ["Based on","说明依据","evidence","Why suspect that animals once lived here?","Based on the fossil evidence, large mammals once lived here."],
    ["This may explain why","提出解释","motivation","Students can choose their topics. Why do they write more?","This may explain why their motivation has increased."],
    ["We need to check whether","指出局限","sample","Can a study of ten people represent a whole city?","We need to check whether the sample represents the city."],
    ["The professor explains that","转述讲座","friction","What slows down a moving sled?","The professor explains that friction slows the sled down."],
    ["In my view","表达看法","priority","What should a new student focus on first?","In my view, finding a study routine is a priority."],
    ["I would prefer","表达偏好","lecture","Would you learn better in a talk or a workshop?","I would prefer a short lecture followed by discussion."],
    ["I see your point, but","礼貌保留意见","risk","Should a club spend all its savings on one event?","I see your point, but that would be a big risk."],
    ["I agree that","赞同并补充","comment","Should students get comments on a first draft?","I agree that a specific comment can improve a draft."],
    ["I would suggest","给出建议","strategy","How could a classmate prepare for a presentation?","I would suggest a simple strategy for practicing aloud."],
    ["Could you explain","请求解释","theory","Ask how an idea connects to the findings.","Could you explain how the theory fits the results?"],
    ["I was wondering whether","委婉提问","assignment","Ask if you can work in pairs on a paper.","I was wondering whether we could do this assignment in pairs."],
    ["Do you mean that","确认理解","project","Check if a group project has to be submitted today.","Do you mean that the project is due today?"],
    ["What would happen if","提出假设","pollination","Ask how losing bees might affect flowers.","What would happen if there were fewer bees to help with pollination?"],
    ["To sum up","总结发言","conservation","What is the main lesson of a talk on protecting forests?","To sum up, conservation protects both trees and wildlife."]
  ].map(([stem,tip,word,prompt,model],i)=>({stem,tip,word,prompt,model,group:Math.floor(i/5),n:i+1}));
  // Give learners a different situation before they try the course question.
  const examples=[
    "One reason is that the bus stops right outside my building.",
    "This happens because the door closes automatically.",
    "As a result, we missed the last train.",
    "This can lead to longer lines at the entrance.",
    "If it rains, we can practice indoors.",
    "For example, you can borrow a laptop at the library.",
    "A good example is the free lunch program at our school.",
    "In other words, we have one more week to finish.",
    "By this I mean that everyone gets a turn to speak.",
    "Imagine walking to class without your phone.",
    "Compared with my old room, this one gets more sunlight.",
    "Unlike my brother, I love waking up early.",
    "Both courses include a field trip.",
    "The main difference is how much time we spend outdoors.",
    "On the other hand, the later train costs less.",
    "The data suggest that more students are cycling to school.",
    "Based on the forecast, I would bring an umbrella.",
    "This may explain why the cafe is so quiet today.",
    "We need to check whether the library is open on Sundays.",
    "The professor explains that sleep helps us remember things.",
    "In my view, the park needs more benches.",
    "I would prefer a seat near the window.",
    "I see your point, but we only have ten minutes.",
    "I agree that the team needs a break.",
    "I would suggest taking a shorter route.",
    "Could you explain how to use this printer?",
    "I was wondering whether I could change seats.",
    "Do you mean that we can leave early?",
    "What would happen if we moved the meeting online?",
    "To sum up, we need more time and a bigger room."
  ];
  frames.forEach((f,i)=>f.example=examples[i]);
  const minuteLine="We could see a glacier between the peaks.";
  const day=86400000;
  const get=id=>app.read("transfer."+id,null);
  function start(id,time=Date.now()){
    if(!app.positions.has(id)||get(id))return;
    app.save("transfer."+id,{start:time});
  }
  function summary(now=Date.now()){
    const rows=app.words.map(w=>({id:w.id,t:get(w.id)})).filter(r=>r.t?.start>0).sort((a,b)=>a.t.start-b.t.start);
    const done=rows.filter(r=>r.t.end);
    const pending=rows.filter(r=>!r.t.end);
    const due=pending.filter(r=>r.t.start+7*day<=now).map(r=>r.id);
    const next=pending[due.length]?.t.start;
    return {due,typed:pending.filter(r=>r.t.typed&&due.includes(r.id)).length,
      supported:done.filter(r=>r.t.assisted??(r.t.result==="help")).length,
      started:rows.length,mature:done.length+due.length,done:done.length,next:next&&next+7*day,
      clear:done.filter(r=>r.t.result==="clear").length,helped:done.filter(r=>r.t.result==="help").length,
      again:done.filter(r=>r.t.result==="again").length};
  }
  // Reserve one first attempt per term across tabs and reloads. Reopening counts as support.
  function open(id,time=Date.now()){
    const state=get(id);
    if(!state||state.end||time-state.start<7*day)return null;
    const seen=!!state.shown;
    if(!seen)app.save("transfer."+id,{...state,shown:time});
    return {seen};
  }
  function finish(id,level,help,time=Date.now()){
    const state=get(id);
    if(!state?.shown||state.end||state.shown<state.start+7*day)return false;
    app.save("transfer."+id,{...state,assisted:!!help,end:Math.max(time,state.shown),result:level==="again"?"again":help?"help":"clear"});
    return true;
  }
  function framesFor(w){
    const pilot=app.speakingLab?.pilots[w.id];
    if(pilot)return pilot.frames.map(n=>frames[n-1]);
    const a=frames.find(f=>f.word===w.id);
    return [...new Set([a||frames[5],frames[3],frames[20],frames[5],frames[7]])].slice(0,3);
  }
  // Starter recognition only. Literal dictation and repeat scoring stay strict.
  function matchedLength(frame,words){
    if(!frame)return 0;
    const variants=[frame.stem];
    if(frame.stem.endsWith(" whether"))variants.push(frame.stem.replace(/whether$/,"if"));
    if(frame.n===16)variants.push("The data suggests","The data suggested");
    if(frame.n===20)variants.push("The professor explained");
    const haystack=" "+words.join(" ")+" ";
    for(const form of variants){
      const stem=app.Voice.normalized(form);
      if(haystack.includes(" "+stem.join(" ")+" "))return stem.length;
      if(stem[stem.length-1]==="that"&&
         haystack.includes(" "+stem.slice(0,-1).join(" ")+" "))return stem.length-1;
    }
    return 0;
  }
  function feedback(id,frame,text,source="voice"){
    const words=app.Voice.normalized(text);
    const draft=source==="draft";
    if(!words.length)return draft?"请先输入刚才说的英文句子。":"没有听清英语。可以再说一遍，或自己写下刚才说的话。";
    const entry=app.words[app.positions.get(id)];
    const match=app.Voice.evaluate(id,"",text,entry?.familyTerms||entry?.family);
    const hit=match.detected||match.variant;
    const family=match.related;
    const used=matchedLength(frame,words);
    const notes=[hit?"找到了 "+id+(match.variant?" 的词形。":"。"):family?
      (id==="welfare"||id==="transit"?"用到了关联表达 ":"用到了同词族的 ")+family+"，再试试用 "+id+" 造句。":"没找到 "+id+"，试着把它放进一句话里。"];
    if(frame&&!used)notes.push("试着用 “"+frame.stem+" …” 起句。");
    else if(words.length<4||used&&words.length<=used+1)notes.push("再加一个动作或结果，说清谁做了什么。");
    else notes.push(frame?"找到了练习句型。":(draft?"读一遍，":"回听时")+"检查主语和动作是否清楚。");
    return notes.join(" ");
  }
  app.expression={minuteLine,frames,groups,framesFor,feedback,start,summary,open,finish,get};
}
