// File API adapted from TinyASR web/index.html, Apache-2.0. See THIRD-PARTY-NOTICES.txt.
// This worker reads verified local assets only. No network, target text or answer hints.
"use strict";
let engine=null;
async function init({cacheName,parts}){
  const cache=await caches.open(cacheName);
  async function read(part){
    const response=await cache.match(part.url);
    if(!response)throw Error("Missing speech resource");
    const buf=await response.arrayBuffer();
    const digest=await crypto.subtle.digest("SHA-256",buf);
    if(buf.byteLength!==part.bytes||Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("")!==part.sha256){
      await cache.delete(part.url);
      throw Error("Corrupt speech resource");
    }
    return buf;
  }
  const wasm=await read(parts.find(p=>p.role==="runtime"));
  const {instance}=await WebAssembly.instantiate(wasm,{env:{now:()=>performance.now()/1000}});
  const x=instance.exports;
  if(x.tinyasr_version()!==10)throw Error("Unexpected ABI");
  const put=b=>{
    const p=x.tinyasr_alloc(b.byteLength);
    new Uint8Array(x.memory.buffer,p,b.byteLength).set(b);
    return [p,b.byteLength];
  };
  // Only one compressed chunk and the current output block need JS buffers.
  async function inflate(role,max){
    const list=parts.filter(p=>p.role===role);
    const stream=new ReadableStream({async pull(c){
      if(!list.length)return c.close();
      c.enqueue(new Uint8Array(await read(list.shift())));
    }}).pipeThrough(new DecompressionStream("gzip"));
    const reader=stream.getReader(),ptr=x.tinyasr_alloc(max);
    let length=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(length+value.length>max)throw Error("Unexpected model size");
      new Uint8Array(x.memory.buffer,ptr+length,value.length).set(value);
      length+=value.length;
    }
    if(length!==max)throw Error("Truncated model");
    return [ptr,length];
  }
  const model=await inflate("english",38257705),vad=await inflate("vad",2204103);
  const err=x.tinyasr_alloc(512),lang=put(new Uint8Array([101,110,0]));
  const m=x.tinyasr_load(...model,...vad,err,512);
  x.tinyasr_dealloc(...model);x.tinyasr_dealloc(...vad);
  if(!m)throw Error("Model initialization failed");
  const decoder=new TextDecoder();
  return pcm=>{
    const words=[];
    const f=x.tinyasr_file_new(m,lang[0],1,err,512);
    if(!f)throw Error("Session unavailable");
    function drain(){
      let p;
      while((p=x.tinyasr_file_next(f))){
        const b=new Uint8Array(x.memory.buffer,p);
        for(const word of JSON.parse(decoder.decode(b.subarray(0,b.indexOf(0)))))words.push(word.text);
      }
    }
    try{
      for(let i=0;i<pcm.length;i+=80000){
        const part=pcm.subarray(i,i+80000);
        const a=put(new Uint8Array(part.buffer,part.byteOffset,part.byteLength));
        try{x.tinyasr_file_push(f,a[0],part.length)}finally{x.tinyasr_dealloc(...a)}
        drain();
      }
      x.tinyasr_file_finish(f);drain();
      return words.join(" ").trim();
    }finally{x.tinyasr_file_free(f)}
  };
}
self.onmessage=async({data})=>{
  try{
    if(!engine)engine=await init(data);
    self.postMessage({text:engine(data.pcm)});
  }catch{self.postMessage({failed:true})}
};
