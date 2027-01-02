// Product rules use actual attempts. An illustration, a playback and an ASR hit
// cannot by themselves mark any skill as mastered.
export function mount(app){
  const names=["看懂","听懂","想起","拼对","说出","会用"];
  const brief=["看英文辨义","听音写词","无图回忆","完整拼写","看图或无图表达","新语境填词"];
  function profile(id){
    const skills=app.memory.get(id)?.skills||[];
    const spoken=app.journal.spoken(id);
    const status=k=>skills[k]||"未测";

    // Do not credit the same spelling question twice. Recall requires a delayed retrieval.
    const recall=app.memory.get(id)?.passes?"隔天答对":"待隔天测";
    const result=[status(0),status(2),recall,status(3),spoken,status(1)];
    return names.map((name,i)=>{
      const detail=result[i],solid=["隔天答对","独立答对","辨认正确","自评清楚"].includes(detail);
      return {name,detail,brief:brief[i],solid};
    });
  }
  function plan(){
    const {goal,done,cycle,order,current}=app.learning.state;
    const today=app.Progress.calendar(new Date());
    const events=app.journal.week().filter(e=>app.Progress.calendar(new Date(e.time))===today);
    const oral=new Set(events.filter(e=>["clip","self"].includes(e.mode)&&["describe","recall","class","retell","minute","week","scene","frame"].includes(e.part)).map(e=>e.id));
    const reviewed=new Set(events.filter(e=>e.session==="due"&&e.type==="answer").map(e=>e.id));
    const due=app.memory.due();
    const {left,fresh,reviews}=app.journal.plan(due.length,goal,done.length);
    const pos=Math.max(0,order.indexOf(current)),route=order.slice(pos).concat(order.slice(0,pos));
    const seen=new Set([...cycle,...done]),skip=new Set([...done,...(app.read?.('known',[])||[]),...due.map(w=>w.id)]);
    const candidates=route.filter(id=>!skip.has(id));
    const available=candidates.filter(id=>!seen.has(id)).concat(candidates.filter(id=>seen.has(id)));
    const count=Math.min(3,Math.max(0,goal-done.length),Math.max(1,fresh),available.length);
    const list=available.slice(0,count);
    const oralGoal=Math.min(2,goal);
    const retry=done.filter(id=>!oral.has(id)&&!skipDue(id)).slice(0,Math.max(0,oralGoal-oral.size));
    function skipDue(id){return app.memory.get(id)?.due<=Date.now()}
    const reviewCount=due.length?Math.max(1,reviews):0;
    return {left,goal,done,list,due,reviewCount,reviewed:reviewed.size,oral:oral.size,oralGoal,retry,
      minutes:Math.ceil((90*list.length+reviewCount*30+(!list.length?retry.length*45:0))/60)};
  }
  Object.assign(app,{profile,plan});
}
