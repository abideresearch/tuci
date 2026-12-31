// Learning records never leave this browser. Use calendar dates, not UTC timestamps, for the daily goal.
const Progress = (() => {
  function calendar(now) {
    return [now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
  }
  function create(words, storage, now = () => new Date(), random = Math.random, defaultGoal=3) {
    const ids = words.map(w=>w.id), key = "tuci.v2.learning";
    const known=new Set(ids);
    let persistent = !!storage, state;
    const read = () => {
      try { return JSON.parse(storage.getItem(key)) || {}; }
      catch { return {}; }
    };
    function restore() {
      const raw = read(), oldOrder = raw.order;
      const validOrder = Array.isArray(oldOrder) && oldOrder.length>0 && oldOrder.length<=ids.length &&
        new Set(oldOrder).size===oldOrder.length && oldOrder.every(id=>known.has(id));
      const ordered=new Set(validOrder?oldOrder:[]);
      const order = validOrder && raw.random===true
        ? oldOrder.concat(shuffled(ids.filter(id=>!ordered.has(id)))) : ids.slice();
      const cycle = Array.isArray(raw.cycle)?raw.cycle:raw.done;
      const history = {};
      for (const id of ids) {
        const rows = raw.history?.[id];
        if (!Array.isArray(rows)) continue;
        const kinds = new Set();
        history[id] = rows.filter(row=>{
          if (!row || !Number.isInteger(row.kind) || row.kind<0 || row.kind>=9 ||
            kinds.has(row.kind) || !Number.isSafeInteger(row.count) || row.count<1 ||
            !Number.isFinite(row.last) || !Number.isFinite(new Date(row.last).getTime())) return false;
          kinds.add(row.kind);
          return true;
        }).map(r=>({kind:r.kind,count:r.count,last:r.last,pending:r.pending!==false}));
      }
      const todayIds=new Set(Array.isArray(raw.done)?raw.done:[]),seen=new Set(Array.isArray(cycle)?cycle:[]);
      state = {
        goal: Number.isInteger(raw.goal)?Math.max(1,Math.min(ids.length,raw.goal)):Math.min(defaultGoal,ids.length),
        date:raw.date, done:ids.filter(id=>todayIds.has(id)),
        random:raw.random===true, order, cycle:ids.filter(id=>seen.has(id)),
        current:known.has(raw.current)?raw.current:ids[0],history
      };
      if(!rollover() && validOrder && oldOrder.length<ids.length)write();
    }
    function write(){
      try {
        const raw=read(),out={...state};
        // A smaller deck may filter the display, never discard other sets on disk.
        for(const field of ["cycle","done","order"]){
          if(field==="done"&&raw.date!==state.date)continue;
          const extra=Array.isArray(raw[field])?raw[field].filter(id=>typeof id==="string"&&!known.has(id)):[];
          if(extra.length&&new Set(extra).size===extra.length)out[field]=state[field].concat(extra);
        }
        out.history={...raw.history,...state.history};
        storage.setItem(key,JSON.stringify(out));persistent=true;
      }
      catch { persistent=false; }
    }
    function shuffled(copy){
      for(let i=copy.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [copy[i],copy[j]]=[copy[j],copy[i]];
      }
      return copy;
    }
    function reorder(){
      const copy=shuffled(ids.slice());
      if(ids.length>1 && copy[0]===state.current) [copy[0],copy[1]]=[copy[1],copy[0]];
      if(ids.length>2 && copy.every((id,i)=>state.order[i]===id)) [copy[1],copy[2]]=[copy[2],copy[1]];
      state.order=copy;
      state.current=copy[0];
    }
    function rollover() {
      const today=calendar(now());
      if (state.date===today) return false;
      state.date=today;
      const finished=state.done.includes(state.current);
      state.done=[];
      if(state.cycle.length===ids.length)state.cycle=[];
      if(state.random)reorder();
      if(finished||state.random){
        const pos=state.order.indexOf(state.current)+(state.random?0:1);
        const route=state.order.slice(pos).concat(state.order.slice(0,pos));
        state.current=route.find(id=>!state.cycle.includes(id))||route[0];
      }
      write();
      return true;
    }
    function choose(id){
      if(known.has(id)) {state.current=id;write()}
    }
    function mode(randomized) {
      state.random=randomized;
      if(randomized) reorder();
      else state.order=ids.slice();
      write();
    }
    function setGoal(n) {
      rollover();
      if(!Number.isInteger(n) || n<1 || n>ids.length) return false;
      state.goal=n;write();return true;
    }
    function complete(id) {
      rollover();
      const added=known.has(id)&&!state.done.includes(id);
      if(added)state.done.push(id);
      if(known.has(id)&&!state.cycle.includes(id))state.cycle.push(id);
      const pos=state.order.indexOf(id);
      const remaining=state.order.slice(pos+1).concat(state.order.slice(0,pos)).filter(w=>!state.done.includes(w));
      const next=remaining.find(w=>!state.cycle.includes(w))||remaining[0];
      const reached=added&&state.done.length===state.goal;
      write();
      return {added,reached,next};
    }
    function record(q){
      const id=q.word.id;
      if(!known.has(id)||!q.result) return;
      const rows=state.history[id] || [];
      let row=rows.find(r=>r.kind===q.kind);
      if(q.result.correct){
        if(q.result.eligibleForCorrection===false||q.result.assisted||q.result.method==="self") return;
        if(!row?.pending) return;
        row.pending=false;
      } else {
        if(!row) {row={kind:q.kind,count:0};rows.push(row)}
        row.last=now().getTime();row.count++;row.pending=true;
        state.history[id]=rows;
      }
      write();
    }
    function entries(pending=true) {
      return words.flatMap(word=>{
        const rows=state.history[word.id];
        if(!rows?.length || rows.some(r=>r.pending)!==pending) return [];
        return [{word,rows,last:Math.max(...rows.map(r=>r.last)),count:rows.reduce((n,r)=>n+r.count,0)}];
      }).sort((a,b)=>b.last-a.last);
    }
    function review(pending=true, only=null){
      return entries(pending).filter(({word})=>!only||word.id===only).flatMap(({word,rows})=>
        rows.filter(row=>row.pending===pending).map(row=>({word,kind:row.kind})));
    }
    restore();
    return {get state(){return state},get persistent(){return persistent},setGoal,complete,record,
      entries,review,mode,choose,rollover,restore,key};
  }
  return {create,calendar};
})();
if (typeof module!=="undefined") module.exports=Progress;
