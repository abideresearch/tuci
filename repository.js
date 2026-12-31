// One database per installation path. Import the old origin-wide keys once, read-only.
// Every UI action is a synchronous reducer inside a serialized IDB read/write turn.
const Repository=(()=>{
  const allowed=/^tuci\.(?:v1\.(?:saved|languageMode|chinese|slow|accent|(?:reading|nextPass|item|round)\.[a-z0-9.-]+)|v2\.learning|v[45]\.review|v5\.(?:plan|events\.\d{4}-\d\d-\d\d(?:\.\d+)?))$/;
  function legacy(storage){
    const rows=new Map();
    if(storage)for(let i=0;i<storage.length;i++){
      const k=storage.key(i);
      if(allowed.test(k))rows.set(k,storage.getItem(k));
    }
    return rows;
  }
  function create(factory,storage,name){
    let db,rows=new Map(),revision=-1,dirty=null;
    const getItem=k=>rows.get(k)??null;
    function setItem(k,value){
      if(getItem(k)===value)return;
      if(db&&!dirty)throw Error("Write outside learning transaction");
      rows.set(k,value);dirty?.add(k);
    }
    function open(){
      return new Promise((resolve,reject)=>{
        if(!factory||!storage)return reject(Error("Storage unavailable"));
        const req=factory.open(name,1);
        req.onupgradeneeded=()=>req.result.createObjectStore("rows",{keyPath:"key"});
        req.onerror=()=>reject(req.error);
        req.onsuccess=()=>{
          db=req.result;db.onversionchange=()=>db.close();
          resolve();
        };
      });
    }
    function run(action,reload=()=>{}){
      return new Promise((resolve,reject)=>{
        const tx=db.transaction("rows","readwrite"),table=tx.objectStore("rows");
        let error,result,base;
        const version=table.get("@revision");
        version.onsuccess=()=>{
          base=version.result?.value??0;
          if(base===revision)return apply();
          const snapshot=table.getAll();
          snapshot.onsuccess=()=>apply(snapshot.result);
        };
        function apply(snapshot){
          try{
            const migrate=base===0;
            if(snapshot)rows=migrate?legacy(storage):new Map(snapshot.filter(r=>r.key!=="@revision").map(r=>[r.key,r.value]));
            dirty=new Set(migrate?rows.keys():[]);
            if(snapshot)reload();
            result=action();
            if(result?.then)throw Error("Async learning reducer");
            for(const key of dirty)table.put({key,value:rows.get(key)});
            if(migrate||dirty.size)table.put({key:"@revision",value:++base});
          }catch(e){error=e;tx.abort()}
          finally{dirty=null}
        }
        tx.oncomplete=()=>{revision=base;resolve(result)};
        tx.onabort=()=>{revision=-1;reject(error||tx.error||Error("Write aborted"))};
      });
    }
    function temporary(){db?.close();db=null;try{rows=legacy(storage)}catch{rows=new Map()}}
    return {getItem,setItem,open,run,temporary,get writing(){return !!dirty},close:()=>db?.close(),snapshot:()=>new Map(rows)};
  }
  // Portable, additive backup. Never evaluate imported text or overwrite an existing schedule.
  function decode(text){
    const doc=JSON.parse(text,(key,v)=>{
      if(["__proto__","constructor","prototype"].includes(key)||typeof v==="string"&&/[<>]/.test(v))throw Error("Unsafe value");
      return v;
    });
    if(doc?.format!=="tuci-learning-1"||!doc.records?.["tuci.v2.learning"])throw Error("Unknown format");
    const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
    const id=x=>typeof x==="string"&&/^[a-z][a-z-]{0,63}$/.test(x)&&!Object.hasOwn(Object.prototype,x);
    const list=x=>Array.isArray(x)&&x.every(id);
    for(const [k,v] of Object.entries(doc.records)){
      if(!allowed.test(k))throw Error("Unknown key");
      let valid=false;
      if(k==="tuci.v2.learning")valid=obj(v)&&list(v.done)&&list(v.cycle)&&list(v.order)&&obj(v.history)&&
        Object.entries(v.history).every(([w,rs])=>id(w)&&Array.isArray(rs)&&rs.every(r=>r&&Number.isInteger(r.kind)&&r.kind>=0&&r.kind<9&&Number.isSafeInteger(r.count)&&r.count>0&&Number.isFinite(r.last)));
      else if(k.endsWith(".review"))valid=obj(v)&&Object.entries(v).every(([w,r])=>id(w)&&Number.isFinite(r?.due)&&r.due>0);
      else if(k.endsWith(".plan"))valid=obj(v)&&obj(v.voice)&&Object.values(v.voice).every(Number.isSafeInteger);
      else if(k.includes(".events."))valid=k.split(".").length===4?Number.isSafeInteger(v)&&v>=0&&v<=10000:
        Array.isArray(v)&&v.length<=64&&v.every(e=>id(e?.id)&&Number.isFinite(e.time)&&["answer","voice","learn","passage","describe"].includes(e.type));
      else if(k.endsWith(".saved"))valid=list(v);
      else if(k.endsWith(".order"))valid=Array.isArray(v)&&v.length===6&&v.every(Number.isInteger);
      else if(/\.(slow|chinese)$/.test(k))valid=typeof v==="boolean";
      else if(/\.(accent|languageMode)$/.test(k))valid=["us","uk","assist","immerse","challenge"].includes(v);
      else valid=Number.isSafeInteger(v)&&v>=0;
      if(!valid)throw Error("Invalid record");
    }
    return doc.records;
  }
  function encode(rows){
    const records=Object.fromEntries([...rows].filter(([key])=>allowed.test(key)).map(([k,v])=>[k,JSON.parse(v)]));
    return JSON.stringify({format:"tuci-learning-1",records});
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
      else if(k.endsWith(".saved"))write(k,union(old,v));
      else if(k.endsWith(".plan"))write(k,{...old,voice:{...v.voice,...old.voice}});
      else if(k.includes(".events.")&&Array.isArray(v)){
        const base=k.slice(0,k.lastIndexOf("."));
        let n=Number(store.getItem(base))||0;
        const known=new Set();
        for(let i=0;i<=n;i++)for(const e of JSON.parse(store.getItem(base+"."+i)||"[]"))known.add(JSON.stringify(e));
        let chunk=JSON.parse(store.getItem(base+"."+n)||"[]");
        for(const e of v){
          if(known.has(JSON.stringify(e)))continue;
          if(chunk.length===64){write(base+"."+n,chunk);write(base,++n);chunk=[]}
          chunk.push(e);
        }
        write(base+"."+n,chunk);
      }
    }
  }
  return {create,encode,decode,merge};
})();
if(typeof module!=="undefined")module.exports=Repository;
