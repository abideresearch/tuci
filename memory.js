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
    // A brief look must not create a written-review schedule. Keep only
    // the latest exposure per word locally and out of portable backups.
    const exposureKey="tuci.local.recent";
    function recentViews(){
      try{return JSON.parse(storage?.getItem(exposureKey)||"{}")}catch{return {}}
    }
    function lastSeen(id){
      return Math.max(recentViews()[id]||0,viewed.get(id)||0,peeks.get(id)||0,data[id]?.peek||0);
    }
    const engine=()=>engines.get(minutes())||engines.get(15);
    function write(ids){
      try{
        if(storage.updateReviews){storage.updateReviews(ids,data);persistent=true;return}
        const all=JSON.parse(storage.getItem(key)??storage.getItem(previous)??"{}")||{};
        for(const id of ids)all[id]=data[id];
        storage.setItem(key,JSON.stringify(all));persistent=true;
      }catch{persistent=false}
    }
    function restore(){
      let raw;
      try{raw=JSON.parse(storage.getItem(key)??storage.getItem(previous)??"{}")}catch{persistent=false}
      data={};
      for(const {id} of deck){
        const r=raw?.[id];
        if(!valid(r?.due))continue;
        const num=n=>Number.isSafeInteger(n)&&n>=0?n:0;
        data[id]={due:r.due,last:num(r.last),seen:num(r.seen),peek:num(r.peek),learned:num(r.learned),
          passes:num(r.passes),card:restoreCard(r.card,id),
          skills:Array.from({length:9},(_,k)=>statuses.includes(r.skills?.[k])?r.skills[k]:"未测")};
      }
    }
    restore();
    function init(id){
      return data[id]??={due:now()+day,card:null,passes:0,last:0,seen:viewed.get(id)||0,peek:peeks.get(id)||0,learned:0,skills:Array(9).fill("未测")};
    }
    const peeks=new Map();
    function exposeMany(ids,peek=false){
      const t=now(),changed=[],pending=[];
      for(const id of new Set(ids)){
        viewed.set(id,t);
        if(peek)peeks.set(id,t);
        if(data[id]){
          data[id].seen=t;
          if(peek)data[id].peek=t;
          changed.push(id);
        }else{
          // Only pending oral checks need durable cues for unlearned words.
          try{
            const r=JSON.parse(storage?.getItem("tuci.v1.transfer."+id)||"null");
            if(r&&!r.end)pending.push(id);
          }catch{persistent=false}
        }
      }
      if(pending.length){
        const recent=recentViews();
        for(const [id,time] of Object.entries(recent))if(t-time>=600000)delete recent[id];
        for(const id of pending)recent[id]=t;
        try{storage.setItem(exposureKey,JSON.stringify(recent))}catch{persistent=false}
      }
      if(changed.length)write(changed);
    }
    function expose(id){exposeMany([id])}
    function learn(id){
      const r=init(id);
      r.learned=now();expose(id);
      log({id,type:"learn",time:now()});
    }
    function recent(done=[]){
      const learned=deck.filter(w=>data[w.id]?.learned||done.includes(w.id));
      return learned.sort((a,b)=>(data[b.id]?.learned||0)-(data[a.id]?.learned||0)).slice(0,3);
    }
    function evaluate(q,session,r,t){
      const id=q.word.id,v=q.result;
      const recall=(q.kind===1||q.kind===3)&&["normal","paper","due","recent","transfer","challenge","light"].includes(session);
      const due=r.due<=t, clean=t-Math.max(r.last,r.seen)>=day;
      const peek=Math.max(r.peek||0,peeks.get(id)||0);
      const answerExposed=!!q.exposed||!!peek&&t-peek<600000;
      const hintUsed=!!q.hint||!!v.assisted;
      const assisted=hintUsed||answerExposed;
      const independent=v.correct&&!assisted&&v.method==="typed";
      const delayed=!!(due&&clean&&recall&&independent);
      const eligibleForCorrection=v.correct&&!assisted&&v.method!=="self"&&
        (independent||[0,5,8].includes(q.kind));
      const eligibleForScheduling=recall&&(
        (!v.correct&&(due||!r.card))||
        (due&&independent&&(!r.seen||t-r.seen>=600000)));
      return {recall,answerExposed,hintUsed,assisted,independent,delayed,eligibleForCorrection,eligibleForScheduling};
    }
    function record(q,session="normal"){
      const t=now(),id=q.word.id,r=init(id),v=q.result;
      const decision=evaluate(q,session,r,t);
      const {eligibleForScheduling,delayed,recall}=decision;
      Object.assign(v,decision);
      if(v.correct&&v.assisted&&v.method!=="self")v.message="提示后答对";
      const event={id,time:t,type:"answer",session,kind:q.kind,method:v.method,correct:v.correct,
        variant:q.variant,...decision};
      // A quick retry, recognition, dictation or a peek cannot inflate the memory estimate.
      if(eligibleForScheduling){
        const prior=r.due;
        const grade=v.independent?3:1;
        const s=engine(),date=new Date(t);
        try{
          const card=r.card||s.newCard({now:date,cardId:id});
          const next=s.review({card,now:date,grade});
          if(!valid(+next.card.dueAt))throw Error("invalid interval");
          r.card=next.card;r.due=+r.card.dueAt;
          Object.assign(event,{grade,model:"FSRS-7",retention:s.config.desiredRetention[grade],due:r.due,revlog:next.revlog});
        }catch{
          r.due=t+(v.correct?day:600000); event.model="fallback";
        }
        if(!v.correct&&prior>t&&prior<r.due){
          r.due=prior;
          if(r.card)r.card.dueAt=new Date(prior);
          event.due=prior;
        }
      }
      if(delayed)r.passes++;
      r.last=t;
      if(!recall||!v.independent)r.seen=t;
      r.skills[q.kind]=delayed?"隔天答对":v.correct?v.message:"待复习";
      write([id]);log(event);
    }
    function due(){return deck.filter(w=>data[w.id]?.due<=now()).sort((a,b)=>data[a.id].due-data[b.id].due)}
    function next(){const times=Object.values(data).map(r=>r.due);return times.length?Math.min(...times):null}
    return {restore,learn,recent,record,expose,exposeMany,due,next,get:id=>data[id],lastSeen,get persistent(){return persistent},
      get model(){return engine()?"FSRS-7":"基础复习"},key};
  }
  return {create,ready};
})();
if(typeof module!=="undefined")module.exports=Memory;
