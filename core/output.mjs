// Speaking practice has its own device-local clock, independent of the written FSRS cards.
export function mount(app){
  const gaps=[1,3,7,14,30],day=86400000;
  const key=id=>"tuci.v1.oral."+id;
  const get=id=>{
    const x=app.read("oral."+id,null);
    return x&&Number.isSafeInteger(x.due)&&Number.isInteger(x.step)&&gaps[x.step]?x:null;
  };
  function schedule(id,level,assisted=false,now=Date.now()){
    if(!app.positions.has(id))return;
    app.expression?.start(id,now);
    const old=get(id);
    // Early repetitions never push a due date further away. Struggling may shorten it.
    if(old&&(level==="tried"||old.due>now&&level==="clear"&&!assisted))return old;
    const advance=old&&now>=old.due&&level==="clear"&&!assisted;
    const step=advance?Math.min(old.step+1,gaps.length-1):0;
    const due=now+gaps[step]*day;
    const next={step,due:old&&old.due>now?Math.min(due,old.due):due};
    app.store.setItem(key(id),JSON.stringify(next));
    return next;
  }
  function queue(now=Date.now()){
    const all=[];
    for(const {id} of app.words){
      const s=get(id);
      if(s)all.push({id,...s});
    }
    all.sort((a,b)=>a.due-b.due);
    return {due:all.filter(x=>x.due<=now).map(x=>x.id),next:all.find(x=>x.due>now)?.due};
  }
  function stats(log=app.journal.week()){
    const entries=log.filter(e=>e.type==="training"&&["class","retell","repeat","interview","frame","scene","week","minute"].includes(e.part));
    const oral=log.filter(e=>e.type==="voice"||e.type==="describe"||e.type==="training");
    const review=entries.filter(e=>e.review);
    const independent=e=>!e.assisted&&e.level==="clear";
    const counts={};
    for(const k of ["repeat","interview","frame","scene","week","minute","retell","class"])counts[k]=entries.filter(e=>e.part===k).length;
    const last=new Map();
    for(const e of entries)last.set(e.part+"-"+e.id,e);
    const retry=Array.from(last.values()).reverse().find(e=>e.level==="again"&&e.part!=="week");
    return {counts,retry,total:entries.length,spoken:oral.length,days:new Set(oral.map(e=>app.Progress.calendar(new Date(e.time)))).size,
      clear:entries.filter(independent).length,hinted:entries.filter(e=>e.assisted).length,
      review:review.length,retained:review.filter(independent).length};
  }
  function encode(task){
    if(task.part==="minute")return "#minute";
    if(task.part==="frame")return "#frame="+task.frame;
    if(task.part==="week")return "#speak";
    return task.set?"#talk=set-"+task.set:"#talk="+task.part+"-"+task.ids.map(id=>app.positions.get(id)+1).join("-");
  }
  function parse(hash){
    if(hash==="#minute"&&app.positions.has("glacier"))return {part:"minute",ids:["glacier"]};
    if(/^#frame=([1-9]|[12][0-9]|30)$/.test(hash)){
      const frame=app.expression.frames[+hash.slice(7)-1];
      if(app.positions.has(frame.word))return {part:"frame",frame:frame.n,ids:[frame.word]};
    }
    if(/^#talk=set-[1-9]$/.test(hash)){
      const set=Number(hash.slice(-1));
      if(app.campus[set-1])return {set,part:app.campus[set-1][1]};
    }
    const m=/^#talk=(class|retell|scene)-([1-9]\d{0,4}(?:-[1-9]\d{0,4}){0,2})$/.exec(hash);
    if(!m)return;
    const ids=m[2].split("-").map(n=>app.words[Number(n)-1]?.id);
    if(ids.every(Boolean)&&new Set(ids).size===ids.length)return {part:m[1],ids};
  }
  function recentCue(id,now=Date.now()){
    const memory=app.memory?.get(id);
    const heard=app.journal.week().some(e=>e.id===id&&now-e.time<600000&&
      (e.type==="training"||e.type==="attempt"||e.type==="draft"||e.type==="describe"||e.type==="voice"));
    return heard||now-Math.max(memory?.seen||0,memory?.last||0,app.memory?.lastSeen?.(id)||0)<600000;
  }
  function record(task,at,level,assisted,recorded,now=Date.now(),meta={}){
    if(meta.roundId&&app.journal.week?.().some(e=>e.type==="training"&&e.roundId===meta.roundId))return null;
    const {part,set,ids}=task,id=set?"campus-"+set+"-"+(at+1):ids[at];
    const event={...meta,goal:set?"exam":"expression",type:"training",part,id,set:set||0,time:now,level,assisted:!!assisted,mode:recorded?"clip":"self"};
    if(part==="week"&&!app.expression.finish(id,level,assisted,now))return null;
    if(part==="frame")event.frame=task.frame;
    if(!set){
      event.review=part==="class"&&get(id)?.due<=now;
      // Listening gives away the word, so it cannot advance unaided recall.
      schedule(id,part==="class"?level:"tried",assisted,now);
    }
    app.journal.append(event);
    return event;
  }
  app.output={get,recentCue,schedule,queue,stats,parse,encode,record};
}
