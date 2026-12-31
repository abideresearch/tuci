// From repo root, after stage.cjs. Uses only the published course clips.
const fs=require("node:fs"),vm=require("node:vm"),cp=require("node:child_process");
const pack=require("../speech-pack.js"),Voice=require("../voice.js");
const words=require("../words.js"),full=process.argv.includes("--full");
const self={postMessage(data){self.reply=data}};
const cache={match:url=>new Response(fs.readFileSync("dist/"+url))};
vm.runInNewContext(fs.readFileSync("speech-worker.js","utf8"),{
  self,caches:{open:()=>cache},crypto:require("node:crypto").webcrypto,
  performance,ReadableStream,DecompressionStream,TextDecoder,WebAssembly,Uint8Array
});
(async()=>{
  const parts=pack.items.map(p=>({...p,url:p.name}));
  const rows={};
  for(const w of full?words:words.slice(0,2)){
    for(const part of ["word","daily","lecture"])for(const accent of ["us","uk"]){
      const name="audio/"+(accent==="uk"?"uk/":"")+w.id+"-"+part+".mp3";
      const raw=cp.execFileSync("ffmpeg",["-v","error","-i",name,"-ac","1","-ar","16000","-f","f32le","-"]);
      const pad=part==="word"?8000:0;
      const pcm=new Float32Array(raw.length/4+pad*2);
      new Uint8Array(pcm.buffer).set(raw,4*pad);
      await self.onmessage({data:{parts,pcm}});
      if(self.reply.failed)throw Error("Worker failed on "+name);
      const result=Voice.evaluate(w.id,part==="word"?w.id:w[part][0],self.reply.text);
      const row=rows[part+"-"+accent]??={clips:0,exact:0,target:0,empty:0};
      row.clips++;row.exact+=+result.exact;row.target+=+result.detected;row.empty+=+result.empty;
    }
  }
  console.log(JSON.stringify({course:"toefl-academic",model:pack.version,wordPaddingMsPerSide:500,words:full?words.length:2,rows},null,2));
  if(!Object.values(rows).some(r=>r.target))throw Error("No target words detected");
})().catch(e=>{console.error(e);process.exitCode=1});
