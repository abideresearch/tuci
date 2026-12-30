// The first check after studying is a product rule. FSRS handles graded retrieval.
const Memory=(()=>{
  const day=86400000, key="tuci.v5.review", previous="tuci.v4.review";
  const engines=new Map();
  const ready=(async()=>{
    if(typeof FSRS==="undefined")return;
    for(const minutes of [15,3,5,10,30]){
      const desiredRetention=minutes<=5?.85:minutes<=15?.90:.93;
      engines.set(minutes,await FSRS.DefaultScheduler({version:"FSRS-7",desiredRetention,
        learningSteps:["10m"],relearningSteps:["10m"],maximumInterval:90,enableFuzz:false,allowModelOverride:false}));
    }
  })().catch(()=>engines.clear());
  const statuses=["独立答对","提示后答对","辨认正确","隔天答对","自行核对","待复习"];
  const valid=t=>Number.isFinite(t)&&t>0&&t<8640000000000000;
  function restoreCard(c,id){
    if(!c||c.cardId!==id||![c.stability,c.stabilityFast,c.difficulty,c.reps,c.lapses].every(Number.isFinite))return null;
    const dueAt=new Date(c.dueAt),lastReviewAt=new Date(c.lastReviewAt);
    return valid(+dueAt)&&valid(+lastReviewAt)?{...c,dueAt,lastReviewAt}:null;
  }
  function create(deck,storage,now=()=>Date.now(),minutes=()=>15,log=()=>{}){
    let data={},persistent=!!storage;
    const viewed=new Map();
    const engine=()=>engines.get(minutes())||engines.get(15);
    function write(){
      try{storage.setItem(key,JSON.stringify(data))}catch{persistent=false}
    }
    function restore(){
      let raw;
      try{raw=JSON.parse(storage.getItem(key)??storage.getItem(previous)??"{}")}catch{persistent=false}
      data={};
      for(const {id} of deck){
        const r=raw?.[id];
        if(!valid(r?.due))continue;
        const num=n=>Number.isSafeInteger(n)&&n>=0?n:0;
        data[id]={due:r.due,last:num(r.last),seen:num(r.seen),learned:num(r.learned),
          passes:num(r.passes),card:restoreCard(r.card,id),
          skills:Array.from({length:9},(_,k)=>statuses.includes(r.skills?.[k])?r.skills[k]:"未测")};
      }
    }
    restore();
    function init(id){
      return data[id]??={due:now()+day,card:null,passes:0,last:0,seen:viewed.get(id)||0,learned:0,skills:Array(9).fill("未测")};
    }
    function expose(id){
      // Looking at a card never postpones an overdue review.
      viewed.set(id,now());
      if(data[id]){data[id].seen=now();write()}
    }
    function learn(id){
      const r=init(id);
      r.learned=now();expose(id);
      log({id,type:"learn",time:now()});
    }
    function recent(done=[]){
      const learned=deck.filter(w=>data[w.id]?.learned||done.includes(w.id));
      return learned.sort((a,b)=>(data[b.id]?.learned||0)-(data[a.id]?.learned||0)).slice(0,3);
    }
    function record(q,session="normal"){
      const t=now(),id=q.word.id,r=init(id),v=q.result;
      const recall=(q.kind===1||q.kind===3)&&["normal","paper","due","recent","transfer","challenge","light"].includes(session);
      const due=r.due<=t, clean=t-Math.max(r.last,r.seen)>=day;
      const delayed=due&&clean&&recall&&v.independent;
      const event={id,time:t,type:"answer",session,kind:q.kind,method:v.method,correct:v.correct,
        assisted:v.assisted,variant:q.variant,independent:v.independent,delayed};
      // A quick retry, recognition, dictation or a peek cannot inflate the memory estimate.
      if(recall&&(due||!r.card)&&(!v.independent||!r.seen||t-r.seen>=600000)){
        const grade=v.independent?3:1;
        const s=engine(),date=new Date(t);
        try{
          const card=r.card||s.newCard({now:date,cardId:id});
          const next=s.review({card,now:date,grade});
          if(!valid(+next.card.dueAt))throw Error("invalid interval");
          r.card=next.card;r.due=+r.card.dueAt;
          Object.assign(event,{grade,model:"FSRS-7",retention:s.config.desiredRetention[grade],due:r.due,revlog:next.revlog});
        }catch{
          r.due=t+day; event.model="fallback";
        }
      }else if(recall&&due&&v.independent){
        // The answer was just visible. Return later for a clean attempt.
        r.due=t+600000;
      }
      if(delayed)r.passes++;
      r.last=t;
      if(!recall||!v.independent)r.seen=t;
      r.skills[q.kind]=delayed?"隔天答对":v.correct?v.message:"待复习";
      v.delayed=delayed;
      write();log(event);
    }
    function due(){return deck.filter(w=>data[w.id]?.due<=now()).sort((a,b)=>data[a.id].due-data[b.id].due)}
    function next(){const times=Object.values(data).map(r=>r.due);return times.length?Math.min(...times):null}
    return {restore,learn,recent,record,expose,due,next,get:id=>data[id],get persistent(){return persistent},
      get model(){return engine()?"FSRS-7":"基础复习"},key};
  }
  return {create,ready};
})();
if(typeof module!=="undefined")module.exports=Memory;
