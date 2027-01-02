// Classroom prompts never read the held-out transfer items.
export function mount(app){
  const structures=[
    ["现象 · 原因 · 结果","解释了原因和影响吗？","抓一个具体原因，讲清它怎样改变结果。",[1,2,3]],
    ["概念 · 例子 · 联系","听者能从例子理解你的意思吗？","挑一个细节，说明它为什么能支持你的解释。",[6,8,10]],
    ["共同点 · 差异 · 影响","说出了关键差别及其影响吗？","用同一标准比较两种选择。",[11,13,14]],
    ["主张 · 依据 · 局限","说清了立场和依据或局限吗？","如果理由已清楚，点出一个容易被忽略的群体或条件。",[17,19,16]],
    ["立场 · 理由 · 补充","给出了选择和具体理由吗？","想想谁会受影响，或把理由说得更简洁。",[21,22,25]],
    ["回应 · 说明 · 追问","回应了对方，并提出有用的追问吗？","借用题里的一个词开头，把追问说得更具体。",[26,27,28]]
  ];
  const rows=[
    ["bias","A tutor sees only the best essays first. How might that affect later grades?","第一批文章会不会改变评分尺度？","first impression · unfairly low","After reading the best essays","The first essays may create a bias that makes average work look weak."],
    ["consequence","What could happen if the library cut its weekend hours?","想想平日打工的学生。","work weekdays · study space","Students who work","One consequence is that students who work weekdays lose a quiet place to study."],
    ["context","When could “That’s great” sound like criticism?","想象打印机在交作业前坏了。","broken printer · tone of voice","Imagine saying it","If the printer breaks just before class, the context makes it sound sarcastic."],
    ["inference","A café turns up the lights and staff start stacking chairs. What does that tell you?","店员没有直接说出口的信息是什么？","closing soon · subtle signal","The stacked chairs suggest","My inference is that the café is about to close, so I should leave."],
    ["approach","How do flashcards and practice talks differ when you learn new words?","比较认出词和用词来解释。","recognize words · use them aloud","Both methods help","Both methods help, but a speaking approach makes me use words in real time."],
    ["alternative","What could replace a final exam, and what would change?","比较一次发挥与整学期的进步。","portfolio · show progress","Instead of one test","A portfolio is an alternative that shows progress over a whole semester."],
    ["evidence","Ten volunteers from one class want the library to open earlier. Should the university change its hours for everyone?","调查可能漏掉了谁？","one class · evening students","Before changing the hours","I’d wait because evidence from one class may not reflect what evening students need."],
    ["assumption","A professor links attendance to effort. What hidden premise is she relying on?","想想因照护家人而缺课的人。","miss class · care for family","She seems to think","Her assumption is that hard work always leads to good attendance, but family duties can get in the way."],
    ["criterion","What should matter most when grading a group project?","怎么让幕后工作也被看见？","individual contribution · shared notes","I would give the most weight to","My main criterion is individual contribution because shared notes show who did the work."],
    ["perspective","How might a commuter view an early class? Would you agree?","想想第一班车的时间。","early train · long commute","For someone who lives far away","From a commuter’s perspective, a later class is fairer. I agree because trains can be late."],
    ["debate","Your class disagrees about recording lectures. What would you ask both sides?","兼顾复习需要和发言隐私。","review a lecture · protect privacy","I understand both sides","I see both sides of this debate. Could we record the lecture but pause during discussion?"],
    ["conclusion","A classmate says an app improved grades. How would you question that claim?","还可能同时发生了什么变化？","extra tutoring · compare groups","Before we accept that","Before accepting that conclusion, I’d ask whether students also had extra tutoring."]
  ];
  const pilots=Object.fromEntries(rows.map(([id,prompt,idea,chunks,start,model],i)=>{
    const group=Math.floor(i/2),[chain,guide,tip,frames]=structures[group];
    return [id,{id,prompt,idea,chunks,start,model,group,chain,guide,tip,frames}];
  }));
  const uuid=()=>crypto.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
  const key=(task,at)=>task.set?"campus-"+task.set+"-"+(at+1):task.ids[at];
  const info=(task,at)=>({part:task.part,id:key(task,at),set:task.set||0,...(task.frame?{frame:task.frame}:{}),goal:task.set?"exam":"expression"});
  const slot=e=>[e.part,e.id,e.frame].join("/");
  function pending(log=app.journal.week()){
    const drafts=new Map();
    for(const e of log){
      if(e.type==="draft")drafts.set(slot(e),e);
      if(e.type==="training")drafts.delete(slot(e));
    }
    return [...drafts.values()].filter(e=>e.set?app.campus[e.set-1]?.[1]===e.part:
      app.positions.has(e.id)&&(e.part!=="week"||app.expression.summary().due.includes(e.id)));
  }
  function resume(e){
    if(!e)return null;
    if(e.set)return {part:e.part,set:e.set,at:Number(e.id.split("-")[2])-1};
    return {part:e.part,frame:e.frame,ids:[e.id]};
  }
  function known(){return app.read("known",[]).filter(id=>app.positions.has(id))}
  function toggle(id){
    const ids=new Set(known());
    if(ids.has(id))ids.delete(id);else ids.add(id);
    app.save("known",[...ids]);return ids.has(id);
  }
  // A conservative energy estimate. Never use the result to score or interrupt speech.
  function rhythm(samples,rate){
    const width=Math.round(rate*.02),rms=[];
    if(!width||samples.length<rate*1.5)return null;
    for(let i=0;i+width<=samples.length;i+=width){
      let sum=0;for(let j=i;j<i+width;j++)sum+=samples[j]*samples[j];
      rms.push(Math.sqrt(sum/width));
    }
    const sorted=rms.slice().sort((a,b)=>a-b),floor=sorted[Math.floor(.15*rms.length)],peak=sorted[Math.floor(.92*rms.length)];
    if(!Number.isFinite(peak)||peak<.008||peak<floor*4||floor>.04)return null;
    const threshold=Math.max(.005,floor*2.5,peak*.1);
    const spans=[];
    let start=-1;
    for(let i=0;i<=rms.length;i++){
      if(rms[i]>threshold){if(start<0)start=i;continue}
      if(start<0)continue;
      if(i-start>=4){
        const last=spans.at(-1);
        if(last&&start-last[1]<6)last[1]=i;else spans.push([start,i]);
      }
      start=-1;
    }
    const active=spans.reduce((n,[a,b])=>n+b-a,0);
    if(active<40)return null;
    const gaps=spans.slice(1).map(([a],i)=>a-spans[i][1]).filter(n=>n>=60);
    return {wait:spans[0][0]/50,active:active/50,pauses:gaps.length,longest:Math.max(0,...gaps)/50};
  }
  async function analyze(blob){
    try{
      const audio=await new OfflineAudioContext(1,1,16000).decodeAudioData(await blob.arrayBuffer());
      return rhythm(audio.getChannelData(0),audio.sampleRate);
    }catch{return null}
  }
  app.speakingLab={pilots,structures,uuid,info,known,toggle,pending,resume,rhythm,analyze};
}
