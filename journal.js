// Append-only, device-local practice events. Never store recordings, free text or transcripts.
const Journal=(()=>{
  function create(storage,now=()=>Date.now()){
    const key="tuci.v5.plan";
    let state={},persistent=!!storage;
    const today=()=>Progress.calendar(new Date(now()));
    const save=()=>{try{storage.setItem(key,JSON.stringify(state));persistent=true}catch{persistent=false}};
    function refresh(){
      try{state=JSON.parse(storage.getItem(key)??"null")||{}}catch{persistent=false}
      if(typeof state!=="object"||Array.isArray(state))state={};
      if(![3,5,10,15,30].includes(state.minutes))state.minutes=15;
      if(!state.voice||typeof state.voice!=="object")state.voice={};
      if(state.date!==today()||!Number.isFinite(state.seconds)){
        state.date=today();state.seconds=0;
      }
    }
    refresh();
    function append(e){
      e.goal??=["voice","describe","training"].includes(e.type)?"expression":"vocab";
      // Independent chunks keep the write cost bounded when the word list grows.
      try{
        if(e.roundId&&week().some(old=>old.type===e.type&&old.attemptId===e.attemptId||
          (e.type==="training"&&old.type==="training"&&old.roundId===e.roundId)))return false;
        const base="tuci.v5.events."+Progress.calendar(new Date(e.time));
        let n=Number(storage.getItem(base))||0;
        const items=JSON.parse(storage.getItem(base+"."+n)||"[]");
        if(items.length>=64){n++;items.length=0;storage.setItem(base,String(n))}
        items.push(e);storage.setItem(base+"."+n,JSON.stringify(items));persistent=true;
      }catch{persistent=false}
      if(e.type==="voice"){
        refresh();state.voice[e.id]=(Number(state.voice[e.id])||0)+1;save();
      }
    }
    function assess(event,level){
      if(!event?.attemptId||!["again","clear"].includes(level))return false;
      const base="tuci.v5.events."+Progress.calendar(new Date(event.time));
      for(let n=Math.min(200,Number(storage.getItem(base))||0);n>=0;n--){
        const key=base+"."+n,rows=JSON.parse(storage.getItem(key)||"[]");
        const found=rows.find(r=>r.attemptId===event.attemptId&&r.time===event.time&&r.id===event.id);
        if(!found)continue;
        found.selfAssessment=level;
        if(["describe","recall"].includes(found.part)&&found.mode==="clip"){
          refresh();
          state.spoken={...state.spoken,[found.id]:level};save();
        }
        storage.setItem(key,JSON.stringify(rows));
        return true;
      }
      return false;
    }
    function tick(seconds){
      refresh();const limit=state.minutes*60,previous=state.seconds;
      state.seconds+=seconds;save();return previous<limit&&state.seconds>=limit;
    }
    function set(minutes){refresh();if([3,5,10,15,30].includes(minutes))state.minutes=minutes;save()}
    function plan(due,goal,done){
      const left=Math.max(0,state.minutes*60-state.seconds);
      // 30 s per retrieval, 90 s per new word: planning estimates, never hard limits.
      const reviews=Math.min(3,due,Math.floor(left/30));
      return {left,reviews,
        fresh:Math.max(0,Math.min(goal-done,Math.floor((left-30*reviews)/90)))};
    }
    function week(){
      const events=[];
      for(let d=0;d<7;d++){
        const date=new Date(now());date.setDate(date.getDate()-d);
        const base="tuci.v5.events."+Progress.calendar(date);
        try{
          const n=Math.min(200,Number(storage.getItem(base))||0);
          for(let i=0;i<=n;i++){
            const rows=JSON.parse(storage.getItem(base+"."+i)||"[]");
            if(Array.isArray(rows))events.push(...rows.filter(r=>r&&Number.isFinite(r.time)));
          }
        }catch{}
      }
      return events.sort((a,b)=>a.time-b.time);
    }
    return {spoken:id=>({again:"想再练",clear:"自评清楚"})[state.spoken?.[id]]||"未自评",refresh,append,assess,tick,set,plan,key,week,get minutes(){return state.minutes},
      get seconds(){return state.seconds},voice:id=>Number(state.voice[id])||0,get persistent(){return persistent}};
  }
  return {create};
})();
if(typeof module!=="undefined")module.exports=Journal;
