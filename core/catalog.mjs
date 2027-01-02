// The synchronous directory and progress engine keep a stable object per sense.
// Hydration happens outside database transactions and is all-or-nothing per page.
export function createCatalog({course,catalog,groups,pages,starter},release,read=fetch){
  const positions=new Map(catalog.map((w,i)=>[w.id,i]));
  const library=Object.create(null),pending=new Map(),loaded=new Set();
  const pageOf=id=>Math.floor(positions.get(id)/course.packSize);
  async function download(n){
    const {file,sha}=pages[n];
    const timer=new AbortController(),deadline=setTimeout(()=>timer.abort(),18000);
    try{
      const r=await read(file+"?v="+release,{signal:timer.signal,redirect:"error",integrity:"sha256-"+btoa(sha.match(/../g).map(b=>String.fromCharCode(parseInt(b,16))).join(""))});
      if(!r.ok)throw Error("Content unavailable");
      const data=await r.json(),offset=n*course.packSize;
      if(data.course!==course.id||!Array.isArray(data.rows)||
        data.rows.length!==Math.min(course.packSize,catalog.length-offset)||
        data.rows.some(([w,p],i)=>w.id!==catalog[offset+i].id||!w.roots||p?.title!==catalog[offset+i].title))throw Error("Incompatible lesson pack");
      data.rows.forEach(([word,passage],i)=>{
        Object.assign(catalog[offset+i],word);
        if(passage)library[word.id]=passage;
      });
      loaded.add(n);
    }finally{clearTimeout(deadline)}
  }
  function need(ids){
    const missing=[...new Set(ids.map(pageOf))].filter(n=>!loaded.has(n));
    if(!missing.length)return null;
    return Promise.all(missing.map(n=>{
      if(!pending.has(n))pending.set(n,download(n).finally(()=>pending.delete(n)));
      return pending.get(n);
    }));
  }
  return {course,words:catalog,groups,positions,library,starter,need};
}
