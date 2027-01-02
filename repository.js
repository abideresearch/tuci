// One database per installation path. Import the old origin-wide keys once, read-only.
// Every UI action is a synchronous reducer inside a serialized IDB read/write turn.
const Repository=(()=>{
  const allowed=/^tuci\.(?:v1\.(?:known|studyTrack|bookTab|saved|languageMode|chinese|slow|accent|(?:reading|nextPass|item|round|oral|transfer)\.[a-z0-9.-]+)|v2\.learning|v[45]\.review|v5\.(?:plan|events\.\d{4}-\d\d-\d\d(?:\.\d+)?))$/;
  function legacy(storage){
    const rows=new Map();
    if(storage)for(let i=0;i<storage.length;i++){
      const k=storage.key(i);
      if(allowed.test(k))rows.set(k,storage.getItem(k));
    }
    return rows;
  }
  const standard="toefl-academic";
  const reviewKey="tuci.v5.review",learnKey="tuci.v2.learning";
  // Logical legacy keys stay available to importers. Store schedules, error
  // histories and attempts as individually addressable IndexedDB records.
  function split(key,value){
    const out=new Map();
    if(key===reviewKey||key===learnKey||/\.events\.\d{4}-\d\d-\d\d\.\d+$/.test(key)){
      const doc=JSON.parse(value);
      const entries=key===learnKey?doc.history:doc;
      for(const [id,item] of Object.entries(entries||{}))out.set(key+"/"+id,JSON.stringify(item));
      if(key===learnKey)doc.history={};
      out.set(key,JSON.stringify(key===learnKey?doc:Array.isArray(doc)?[]:{}));
    }else out.set(key,value);
    return out;
  }
  function join(records){
    const rows=new Map(),parts=new Map();
    for(const [key,value] of records){
      const [base,id]=key.split("/");
      if(id===undefined){rows.set(key,value);continue}
      if(!parts.has(base))parts.set(base,Object.create(null));
      parts.get(base)[id]=JSON.parse(value);
    }
    for(const [base,entries] of parts){
      if(base===learnKey)rows.set(base,JSON.stringify({...JSON.parse(rows.get(base)),history:entries}));
      else rows.set(base,JSON.stringify(base===reviewKey?entries:Object.values(entries)));
    }
    return rows;
  }
  function create(factory,storage,name,course=standard){
    if(!/^[a-z][a-z0-9-]{0,63}$/.test(course))throw Error("Invalid course");
    const database=course===standard?name:name+":course:"+course;
    const seed=()=>course===standard?legacy(storage):new Map();
    let db,rows=new Map(),physical=new Map(),revision=-1,dirty=null,committed=null;
    // Hold individual review patches until an export or a legacy reader
    // actually needs the aggregate. Most actions only write one schedule.
    const patches=new Map();
    let changed;
    function materialize(){
      if(!patches.size)return;
      const all=JSON.parse(rows.get(reviewKey)||"{}");
      for(const [id,value] of patches)all[id]=JSON.parse(value);
      rows.set(reviewKey,JSON.stringify(all));
      patches.clear();
    }
    function getItem(k){
      if(k===reviewKey)materialize();
      return rows.get(k)??null;
    }
    function updateReviews(ids,data){
      if(db&&!dirty)throw Error("Write outside learning transaction");
      if(!rows.has(reviewKey))setItem(reviewKey,rows.get("tuci.v4.review")||"{}");
      for(const id of ids){
        patches.set(id,JSON.stringify(data[id]));
        changed?.add(id);
      }
    }
    function setItem(k,value){
      if(getItem(k)===value)return;
      if(db&&!dirty)throw Error("Write outside learning transaction");
      if(k===reviewKey)changed?.clear();
      rows.set(k,value);dirty?.add(k);
    }
    function open(){
      return new Promise((resolve,reject)=>{
        if(!factory)return reject(Error("Storage unavailable"));
        const req=factory.open(database,2);
        let blocked=false;
        req.onblocked=()=>{blocked=true;reject(Error("Close the old study window"))};
        req.onupgradeneeded=()=>{
          // Do not mutate v1 rows. A failed first transaction can be retried.
          req.result.createObjectStore("units",{keyPath:"key"});
        };
        req.onerror=()=>reject(req.error);
        req.onsuccess=()=>{
          if(blocked){req.result.close();return}
          db=req.result;db.onversionchange=()=>db.close();resolve();
        };
      });
    }
    function run(action,reload=()=>{}){
      return new Promise((resolve,reject)=>{
        const stores=db.objectStoreNames.contains("rows")?["units","rows"]:["units"];
        const tx=db.transaction(stores,"readwrite"),table=tx.objectStore("units");
        let error,result,base;
        const pending=new Map(),removed=new Set();
        const version=table.get("@revision");
        version.onsuccess=()=>{
          base=version.result?.value??0;
          if(base===revision)return apply();
          const source=base===0&&stores.length===2?tx.objectStore("rows"):table;
          const request=source.getAll();
          request.onsuccess=()=>apply(request.result);
        };
        function apply(snapshot){
          try{
            const migrate=base===0;
            if(snapshot){
              const raw=new Map(snapshot.filter(r=>r.key!=="@revision").map(r=>[r.key,r.value]));
              patches.clear();
              physical=migrate?new Map():raw;
              rows=migrate?(snapshot.length?raw:seed()):join(raw);
            }
            changed=new Set();
            dirty=new Set(migrate?rows.keys():[]);
            if(snapshot)reload();
            result=action();
            if(result?.then)throw Error("Async learning reducer");
            if(dirty.has(reviewKey))materialize();
            else for(const id of changed){
              const key=reviewKey+"/"+id,value=patches.get(id)??JSON.stringify(JSON.parse(rows.get(reviewKey))[id]);
              if(physical.get(key)!==value){
                table.put({key,value});pending.set(key,value);
              }
            }
            for(const key of dirty){
              const entries=split(key,rows.get(key));
              for(const [part,value] of entries)if(physical.get(part)!==value){
                table.put({key:part,value});pending.set(part,value);
              }
              if(key===reviewKey||key===learnKey||key.includes(".events.")){
                if(key.includes(".events.")){
                  // Event chunks have contiguous indices and at most 64 rows.
                  for(let i=entries.size-1;physical.has(key+"/"+i);i++){
                    table.delete(key+"/"+i);removed.add(key+"/"+i);
                  }
                  continue;
                }
                for(const part of physical.keys())if(part.startsWith(key+"/")&&!entries.has(part)){
                  table.delete(part);removed.add(part);
                }
              }
            }
            if(migrate||pending.size||removed.size)table.put({key:"@revision",value:++base});
          }catch(e){error=e;tx.abort()}
          finally{dirty=null;changed=null}
        }
        tx.oncomplete=()=>{
          for(const [k,v] of pending)physical.set(k,v);
          for(const k of removed)physical.delete(k);
          revision=base;committed=physical;resolve(result);
        };
        tx.onabort=()=>{patches.clear();revision=-1;rows=committed?join(committed):new Map();reject(error||tx.error||Error("Write aborted"))};
      });
    }
    function temporary(){patches.clear();db?.close();db=null;try{rows=committed?join(committed):seed()}catch{rows=new Map()}}
    return {course,getItem,setItem,updateReviews,open,run,temporary,get writing(){return !!dirty},close:()=>db?.close(),snapshot:()=>{materialize();return new Map(rows)}};
  }
  // Portable, additive backup. Never evaluate imported text or overwrite an existing schedule.
  function decode(text,course=standard){
    const doc=JSON.parse(text,(key,v)=>{
      if(["__proto__","constructor","prototype"].includes(key)||typeof v==="string"&&/[<>]/.test(v))throw Error("Unsafe value");
      return v;
    });
    if((doc?.course??standard)!==course||doc?.format!==(course===standard?"tuci-learning-1":"tuci-learning-2")||!doc.records?.["tuci.v2.learning"])throw Error("Unknown format");
    const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
    const id=x=>typeof x==="string"&&/^[a-z][a-z-]{0,63}$/.test(x)&&!Object.hasOwn(Object.prototype,x);
    const list=x=>Array.isArray(x)&&x.every(id);
    for(const [k,v] of Object.entries(doc.records)){
      if(!allowed.test(k))throw Error("Unknown key");
      let valid=false;
      if(k==="tuci.v2.learning")valid=obj(v)&&list(v.done)&&list(v.cycle)&&list(v.order)&&obj(v.history)&&
        Object.entries(v.history).every(([w,rs])=>id(w)&&Array.isArray(rs)&&rs.every(r=>r&&Number.isInteger(r.kind)&&r.kind>=0&&r.kind<9&&Number.isSafeInteger(r.count)&&r.count>0&&Number.isFinite(r.last)));
      else if(k.startsWith("tuci.v1.transfer.")){
        // 2.4.0 could save a rolled-back completion. Repair only a record
        // whose display and completion BOTH passed the original due time.
        if(obj(v)&&[v.start,v.shown,v.end].every(Number.isSafeInteger)&&
           v.end>=v.start+604800000&&v.end<v.shown)v.end=v.shown;
        valid=id(k.slice(17))&&obj(v)&&[v.typed,v.assisted].every(a=>a===undefined||typeof a==="boolean")&&Number.isSafeInteger(v.start)&&v.start>0&&
        Object.keys(v).every(f=>["start","shown","end","result","typed","assisted"].includes(f))&&
        (v.shown===undefined||Number.isSafeInteger(v.shown)&&v.shown>=v.start+604800000)&&
        (v.end===undefined?v.result===undefined:Number.isSafeInteger(v.end)&&v.end>=v.shown&&["help","again","clear"].includes(v.result));
      }else if(k.startsWith("tuci.v1.oral."))valid=id(k.slice(13))&&obj(v)&&Number.isSafeInteger(v.due)&&v.due>0&&Number.isInteger(v.step)&&v.step>=0&&v.step<=4;
      else if(k.endsWith(".review"))valid=obj(v)&&Object.entries(v).every(([w,r])=>id(w)&&Number.isFinite(r?.due)&&r.due>0);
      else if(k.endsWith(".plan"))valid=obj(v)&&obj(v.voice)&&Object.values(v.voice).every(Number.isSafeInteger);
      else if(k.includes(".events."))valid=k.split(".").length===4?Number.isSafeInteger(v)&&v>=0&&v<=10000:
        Array.isArray(v)&&v.length<=64&&v.every(e=>e&&Number.isFinite(e.time)&&
          (e.goal===undefined||["vocab","expression","exam"].includes(e.goal))&&
          (e.responseMode===undefined||["clip","self","text"].includes(e.responseMode))&&
          (e.assistSource===undefined||["draft","hint","model","recent","repeat","review"].includes(e.assistSource))&&
          (e.roundId===undefined||[e.roundId,e.attemptId].every(s=>typeof s==="string"&&/^[a-z0-9-]{1,80}$/.test(s)))&&
          (e.type==="draft"||e.type==="attempt"?
            typeof e.roundId==="string"&&(id(e.id)||/^campus-[1-5]-[1-7]$/.test(e.id))&&
            ["class","retell","frame","scene","week","minute","repeat","interview"].includes(e.part)&&
            (e.type==="draft"?e.responseMode==="text":["clip","self"].includes(e.responseMode))&&
            Number.isInteger(e.set)&&e.set>=0&&e.set<=5&&typeof e.assisted==="boolean"&&
            (e.part!=="frame"||Number.isInteger(e.frame)&&e.frame>=1&&e.frame<=30)&&
            Object.keys(e).every(k=>["id","part","set","frame","type","time","goal","assisted","responseMode","attemptId","roundId","assistSource"].includes(k)):
          e.type==="training"?
          ["again","clear"].includes(e.level)&&["clip","self"].includes(e.mode)&&typeof e.assisted==="boolean"&&
          (["class","retell","frame","scene","week","minute"].includes(e.part)?id(e.id)&&e.set===0&&
          (e.part!=="frame"||Number.isInteger(e.frame)&&e.frame>=1&&e.frame<=30):
            ["interview","repeat"].includes(e.part)&&Number.isInteger(e.set)&&e.set>=1&&e.set<=5&&
            typeof e.id==="string"&&e.id.startsWith("campus-"+e.set+"-")&&/^campus-[1-5]-[1-7]$/.test(e.id)):
          id(e.id)&&["answer","voice","learn","passage","describe"].includes(e.type)));
      else if(k==="tuci.v1.studyTrack")valid=["mixed","known","exam"].includes(v);
      else if(k==="tuci.v1.bookTab")valid=["learn","quiz","paper","pairTest"].includes(v);
      else if(k.endsWith(".saved")||k.endsWith(".known"))valid=list(v);
      else if(k.endsWith(".order"))valid=Array.isArray(v)&&v.length>0&&v.length<=9&&new Set(v).size===v.length&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=8);
      else if(/\.(slow|chinese)$/.test(k))valid=typeof v==="boolean";
      else if(/\.(accent|languageMode)$/.test(k))valid=["us","uk","assist","immerse","challenge"].includes(v);
      else valid=Number.isSafeInteger(v)&&v>=0;
      if(!valid)throw Error("Invalid record");
    }
    return doc.records;
  }
  function encode(rows,course=standard){
    const records=Object.fromEntries([...rows].filter(([key])=>allowed.test(key)).map(([k,v])=>[k,JSON.parse(v)]));
    return JSON.stringify({format:course===standard?"tuci-learning-1":"tuci-learning-2",course,records});
  }
  function merge(store,records){
    const union=(a,b)=>[...new Set([...a,...b])];
    const write=(k,v)=>store.setItem(k,JSON.stringify(v));
    const progress="tuci.v2.learning";
    for(const [k,v] of Object.entries({[progress]:records[progress],...records})){
      const old=JSON.parse(store.getItem(k));
      if(old===null&&!k.includes(".events.")){write(k,v);continue}
      if(k==="tuci.v2.learning"){
        const fresh=!(old.done?.length||old.cycle?.length||Object.keys(old.history||{}).length||
          store.getItem("tuci.v5.review")||store.getItem("tuci.v4.review"));
        if(fresh&&old.goal===3&&!old.random){
          old.goal=v.goal;old.order=v.order;old.random=v.random;old.current=v.current;
        }
        if(old.date===v.date)old.done=union(old.done||[],v.done);
        old.history??={};
        old.cycle=union(old.cycle||old.done||[],v.cycle);
        for(const [id,rows] of Object.entries(v.history)){
          const prior=old.history[id]??=[];
          for(const r of rows)if(!prior.some(p=>p.kind===r.kind))prior.push(r);
        }
        write(k,old);
      }else if(k.endsWith(".review"))write(k,{...v,...old});
      else if(k.startsWith("tuci.v1.transfer.")&&old.start===v.start&&!old.end&&(v.end||v.shown&&!old.shown||v.typed&&!old.typed)){
        const merged={...old,...v};
        if(old.typed||v.typed)merged.typed=true;
        if(old.assisted||v.assisted)merged.assisted=true;
        if(merged.end&&merged.assisted&&merged.result==="clear")merged.result="help";
        write(k,merged);
      }
      else if(k.endsWith(".saved")||k.endsWith(".known"))write(k,union(old,v));
      else if(k.endsWith(".plan"))write(k,{...old,voice:{...v.voice,...old.voice},spoken:{...v.spoken,...old.spoken}});
      else if(k.includes(".events.")&&Array.isArray(v)){
        const base=k.slice(0,k.lastIndexOf("."));
        let n=Number(store.getItem(base))||0;
        // A self-rating edits one speaking attempt. Keep the local copy on merge.
        const identity=e=>e.roundId&&e.type==="training"?"round:"+e.roundId:
          e.roundId?"attempt:"+e.attemptId:typeof e.attemptId==="string"&&["voice","describe"].includes(e.type)
          ?JSON.stringify([e.type,e.id,e.time,e.attemptId]):JSON.stringify(e);
        const known=new Set();
        for(let i=0;i<=n;i++)for(const e of JSON.parse(store.getItem(base+"."+i)||"[]"))known.add(identity(e));
        let chunk=JSON.parse(store.getItem(base+"."+n)||"[]");
        for(const e of v){
          if(known.has(identity(e)))continue;
          known.add(identity(e));
          if(chunk.length===64){write(base+"."+n,chunk);write(base,++n);chunk=[]}
          chunk.push(e);
        }
        write(base+"."+n,chunk);
      }
    }
  }
  function hasHistory(rows){
    for(const [key,value] of rows){
      if(!allowed.test(key))continue;
      const v=JSON.parse(value);
      if(/\.v1\.(oral|transfer|reading|item|round)\./.test(key))return true;
      if(Array.isArray(v)&&v.length)return true;
      if(key===learnKey&&(v.done?.length||v.cycle?.length||Object.keys(v.history||{}).length))return true;
      if(key.endsWith(".review")&&Object.keys(v).length)return true;
      if(key.endsWith(".plan")&&Object.keys(v.voice||{}).length)return true;
    }
    return false;
  }
  return {create,encode,decode,merge,hasHistory};
})();
if(typeof module!=="undefined")module.exports=Repository;
