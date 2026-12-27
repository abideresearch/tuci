// One local schedule per word. A choice, a hint or a same-day retry never proves delayed recall.
const Memory = (()=>{
  const day=86400000, gaps=[1,3,7];
  const key="tuci.v4.review";
  function create(deck,storage,now=()=>Date.now()){
    let data={},persistent=!!storage;
    const entries=()=>Object.values(data);
    const write=()=>{try{storage.setItem(key,JSON.stringify(data))}catch{persistent=false}};
    function restore(){
      let raw;
      try{raw=JSON.parse(storage.getItem(key))}catch{persistent=false}
      data={};
      for(const {id} of deck){
        const r=raw?.[id];
        if(!Number.isFinite(r?.due)||!Number.isInteger(r.step)||r.step<0||r.step>3)continue;
        data[id]={step:r.step,due:r.due,last:Number(r.last)||0,seen:Number(r.seen)||0,
          passes:Number(r.passes)||0,skills:Array.from({length:7},(_,k)=>
            ["独立答对","提示后答对","辨认正确","隔天答对","自行核对","待复习"].includes(r.skills?.[k])?r.skills[k]:"未测")};
      }
    }
    restore();
    function init(id){
      return data[id]??={step:0,passes:0,due:now()+day,last:0,seen:0,skills:Array(7).fill("未测")};
    }
    function expose(id){
      const r=data[id];
      if(r){r.seen=now();r.due=Math.max(r.due,r.seen+day);write()}
    }
    function learn(id){
      init(id);expose(id);
    }
    function record(q){
      const t=now(),r=init(q.word.id),result=q.result;
      const due=r.due<=t;
      const delayed=due&&[1,2,3].includes(q.kind)&&result.independent&&t-Math.max(r.last,r.seen)>=day;
      if(delayed){
        r.step=Math.min(3,r.step+1);
        r.passes++;
        r.due=t+gaps[Math.min(r.step,2)]*day;
      }else if(!result.correct||result.assisted||due){
        if(!result.correct||result.assisted)r.step=0;
        r.due=t+day;
      }
      r.due=Math.max(r.due,t+day);
      r.last=t;
      r.skills[q.kind]=delayed?"隔天答对":result.correct?result.message:"待复习";
      result.delayed=delayed;
      write();
    }
    function due(){return deck.filter(w=>data[w.id]?.due<=now()).sort((a,b)=>data[a.id].due-data[b.id].due)}
    function next(){return entries().length?Math.min(...entries().map(r=>r.due)):null}
    return {restore,learn,record,expose,due,next,get:id=>data[id],get persistent(){return persistent},key};
  }
  return {create};
})();
if(typeof module!=="undefined")module.exports=Memory;
