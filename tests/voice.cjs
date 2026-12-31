const assert=require("node:assert/strict"),Voice=require("../voice.js");
const compare=Voice.compare;
assert.equal(compare("Erosion.", "erosion!").exact,true);
assert.deepEqual(compare("Bees help with pollination.","Bees can help pollination").missing,["with"]);
assert.deepEqual(compare("A bee visits a flower","A bee visits the flower").extra,["the"]);
assert.equal(compare("the the","the").count,1);
assert.equal(compare("during photosynthesis","photosynthesis during").exact,false);
assert.equal(Voice.create({},()=>{}).local,false);
(async()=>{
 let stopped=false,freed=false,rec,asr;
 const events=[];
 const stream={getTracks:()=>[{stop(){stopped=true}}]};
 const host={
   navigator:{mediaDevices:{getUserMedia:async()=>stream}},
   MediaRecorder:class {
     constructor(){rec=this}
     start(){this.state="recording"}
     stop(){this.state="inactive";this.ondataavailable({data:new Blob(["test"])});this.onstop()}
   },
   SpeechRecognition:class {
     constructor(){asr=this}
     start(){}
     stop(){this.onend()}
     abort(){}
   },
   URL:{createObjectURL:()=>"blob:test",revokeObjectURL:()=>{freed=true}}
 };
 const capture=Voice.create(host,(...args)=>events.push(args));
 await capture.record(5000);assert.ok(capture.busy);
 capture.stop();assert.equal(stopped,true);
 assert.deepEqual(events.at(-1),["clip","blob:test"]);
 capture.recognize("en-GB",5000);
 assert.equal(asr.lang,"en-GB");
 asr.onresult({results:[[{transcript:"a bee"}]]});asr.onend();
 assert.deepEqual(events.at(-1),["text","a bee"]);
 assert.ok(capture.blob instanceof Blob);
 capture.cancel();assert.ok(freed);assert.equal(capture.blob,null);
 stopped=false;
 const request=capture.record(5000);capture.cancel();await request;
 assert.ok(stopped&&!capture.busy);
 host.navigator.mediaDevices.getUserMedia=async()=>{throw {name:"NotAllowedError"}};
 await capture.record(5000);assert.equal(events.at(-1)[0],"error");
 capture.recognize("en-US",5000);asr.onerror({error:"network"});
 assert.equal(events.at(-1)[0],"error");
 console.log("Passed transcript alignment, simulated audio capture, stop, cancel, permission denial and network fallback.");
})().catch(e=>{console.error(e);process.exitCode=1});
