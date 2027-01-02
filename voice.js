// Local playback and opt-in transcription are separate capture paths.
const Voice=(()=>{
  const tokens=text=>text.toLowerCase().replace(/[’']/g,"").match(/[a-z]+/g)||[];
  function compare(reference,heard){
    const a=tokens(reference),b=tokens(heard).slice(0,150);
    const d=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
    for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--){
      d[i][j]=a[i]===b[j]?d[i+1][j+1]+1:Math.max(d[i+1][j],d[i][j+1]);
    }
    let i=0,j=0;
    const missing=[],extra=[];
    while(i<a.length||j<b.length){
      if(i<a.length&&a[i]===b[j]){i++;j++}
      else if(i<a.length&&(j===b.length||d[i+1][j]>=d[i][j+1]))missing.push(a[i++]);
      else extra.push(b[j++]);
    }
    return {missing,extra,count:d[0][0],length:a.length,exact:!missing.length&&!extra.length};
  }
  // Match a conservative set of spelling and inflection variants for speech only.
  const equivalent=new Map();
  for(const pair of ["labor labour","color colour","behavior behaviour","analyze analyse","center centre","fiber fibre","meter metre","liter litre","defense defence","license licence","organization organisation","organize organise","recognize recognise","modeling modelling","gray grey"]){
    const [canonical,other]=pair.split(" ");
    if(pair.split(" ").length===2)equivalent.set(other,canonical);
  }
  const sounds=[["prey","pray"],["cell","sell"],["site","sight","cite"],["principle","principal"],["weather","whether"],["sea","see"],["role","roll"],["current","currant"],["sun","son"],["weight","wait"]];
  function normalized(text){
    return tokens(text.toLowerCase()
      // 'd may also mean had. Only expand unambiguous starter contexts.
      .replace(/\bi['’]d(?=\s+(?:prefer|suggest)\b)/g,"i would")
      .replace(/\b(can['’]t|cannot)\b/g,"can not")
      .replace(/\bwon['’]t\b/g,"will not").replace(/n['’]t\b/g," not")
      .replace(/['’]re\b/g," are").replace(/['’]ve\b/g," have")
      .replace(/['’]ll\b/g," will").replace(/\bi['’]m\b/g,"i am")
      .replace(/\b([a-z]+)is(e|es|ed|ing)\b/g,(word,stem,end)=>{
        const us=stem+"iz"+end;
        return verbs.has(stem+"ize")?us:word;
      })
      .replace(/\banalys(ed|ing)\b/g,"analyz$1")
      .replace(/\bwindow[ -]+sill\b/g,"windowsill")
      .replace(/\bbyproduct\b/g,"by product")
      .replace(/\b(under|sea)water\b/g,"$1 water")
      .replace(/\blifecycle\b/g,"life cycle")).map(t=>equivalent.get(t)||
        (t.endsWith("s")&&equivalent.has(t.slice(0,-1))?equivalent.get(t.slice(0,-1))+"s":t));
  }
  const forms=new Map(Object.entries({
    analysis:["analyses"],hypothesis:["hypotheses"],thesis:["theses"],criterion:["criteria"],
    phenomenon:["phenomena"],nucleus:["nuclei","nucleuses"],spectrum:["spectra","spectrums"],
    index:["indices","indexes","indexed","indexing"],symbiosis:["symbioses"],
    photosynthesis:[],species:[],research:["researches","researched","researching"],
    experiment:["experiments","experimented","experimenting"],survey:["surveys","surveyed","surveying"],
    sample:["samples","sampled","sampling"],
    design:["designs","designed","designing"],decline:["declines","declined","declining"],
    impact:["impacts","impacted","impacting"],flood:["floods","flooded","flooding"],
    shift:["shifts","shifted","shifting"],challenge:["challenges","challenged","challenging"]
  }));
  // Use the course's family entries, never an unrestricted prefix match.
  // Expand verb forms only for known verb lemmas, not for every suffix.
  const verbs=new Set(("photosynthesize pollinate erode germinate disperse decompose evaporate condense precipitate "+
    "fossilize migrate hibernate inhabit excavate gravitate magnetize deforest adapt compete respire circulate digest "+
    "conduct radiate reflect refract inscribe ruin irrigate transport innovate automate manufacture generate recycle "+
    "conserve restore observe vary measure analyze assume predict deviate categorize infer summarize conclude refer "+
    "cite publish assign illustrate respond prioritize participate equip communicate transmit construct consume "+
    "evolve survive distribute locate identify believe transform govern authorize regulate restrict invest subsidize "+
    "choose solve secure recover perceive motivate crater camouflage eclipse host fault terrace trade bias contrast "+
    "schedule process code network consent fund aid conflict").split(" "));
  const sForm=w=>/[^aeiou]y$/.test(w)?w.slice(0,-1)+"ies":w+(/(s|x|z|ch|sh)$/.test(w)?"es":"s");
  function variants(w){
    if(forms.has(w))return forms.get(w);
    const out=[sForm(w)];
    if(verbs.has(w)){
      if(w==="choose")return [...out,"chose","chosen","choosing"];
      const base=/^(infer|refer|equip|transmit)$/.test(w)?w+w.slice(-1):w;
      out.push(/[^aeiou]y$/.test(w)?w.slice(0,-1)+"ied":base+(/e$/.test(w)?"d":"ed"),
        base.replace(/e$/,"")+"ing");
    }
    return out;
  }
  function findRelated(family,answer){
    if(!family?.length)return null;
    const line=" "+answer.join(" ")+" ";
    for(const entry of family){
      const term=normalized(Array.isArray(entry)?entry[0]:entry).join(" ");
      if(!term)continue;
      if(line.includes(" "+term+" "))return term;
      if(verbs.has(term)){
        const other=variants(term).find(t=>answer.includes(t));
        if(other)return other;
      }
    }
    return null;
  }
  function evaluate(target,reference,heard,family=[]){
    const answer=normalized(heard),a=normalized(reference),word=normalized(target).join(" ");
    const alternates=variants(word);
    const variant=(forms.has(word)?tokens(heard):answer).some(t=>alternates.includes(t));
    const near=sounds.find(set=>set.includes(word)&&set.some(v=>v!==word&&answer.includes(v)));
    const result=compare(a.join(" "),answer.join(" "));
    const detected=(" "+answer.join(" ")+" ").includes(" "+word+" ");
    const related=detected||variant?null:findRelated(family,answer);
    return {...result,detected,related,empty:!answer.length,variant:!detected&&variant,
      ambiguous:!detected&&!!near,coverage:a.length?Math.round(result.count*100/a.length):null};
  }
  function create(host,notify){
    const Recognizer=host.SpeechRecognition||host.webkitSpeechRecognition;
    const local=!!(host.navigator?.mediaDevices?.getUserMedia&&host.MediaRecorder);
    let current=null,url=null,clip=null;
    function free(run){
      clearTimeout(run.timer);
      run.stream?.getTracks().forEach(track=>track.stop());
    }
    function discard(){
      if(url)host.URL.revokeObjectURL(url);
      url=null;clip=null;
    }
    function cancel(){
      const run=current;current=null;
      if(run){
        try{run.asr?.abort()}catch{}
        try{if(run.rec?.state==="recording")run.rec.stop()}catch{}
        free(run);
      }
      discard();
    }
    function finish(run,kind,value){
      free(run);
      if(run!==current)return;
      current=null;
      notify(kind,value);
    }
    function stop(){
      const run=current;
      if(!run)return;
      if(run.rec?.state==="recording"){
        run.rec.stop();free(run);
      }else if(run.asr){
        clearTimeout(run.timer);
        run.timer=setTimeout(()=>{finish(run,"error","未收到识别结果，请重试。");try{run.asr.abort()}catch{}},4000);
        try{run.asr.stop()}catch{finish(run,"error","请重新开始识别。")}
      }else if(!run.rec){cancel();notify("error","已取消录音。")}
    }
    async function record(limit){
      if(current||!local)return;
      const run=current={};
      notify("busy","请允许使用麦克风…");
      try{
        run.stream=await host.navigator.mediaDevices.getUserMedia({audio:true});
        if(run!==current){free(run);return}
        const rec=run.rec=new host.MediaRecorder(run.stream);
        const chunks=[];
        rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
        rec.onerror=()=>finish(run,"error","无法录音，请检查麦克风后再试。");
        rec.onstop=()=>{
          if(run!==current)return;
          if(!chunks.length)return finish(run,"error","没有录到声音，请再试一次。");
          const file=new Blob(chunks,{type:rec.mimeType||chunks[0].type});
          discard();clip=file;url=host.URL.createObjectURL(file);
          finish(run,"clip",url);
        };
        rec.start();
        run.timer=setTimeout(stop,limit);
        notify("busy","录音中 · 说完点停止");
      }catch(e){
        finish(run,"error",e.name==="NotAllowedError"?"未获得麦克风权限。可在浏览器设置中允许，或继续听示范。":"无法使用麦克风，试试用 Safari 或 Chrome 打开。");
      }
    }
    function recognize(lang,limit){
      if(current||!Recognizer)return;
      const run=current={};
      try{
        const asr=run.asr=new Recognizer();
        asr.lang=lang;asr.interimResults=false;asr.continuous=false;
        asr.onresult=e=>{
          const text=Array.from(e.results,r=>r[0].transcript).join(" ").trim();
          if(!text)return;
          finish(run,"text",text);
        };
        asr.onerror=e=>finish(run,"error",({"not-allowed":"未允许语音识别，可改用本机录音。",
          "no-speech":"没听清，请在安静的环境再试。","network":"识别服务未连接，请用本机录音。"})[e.error]||"识别暂不可用，可以自己回听。");
        asr.onend=()=>finish(run,"error","没有听清，请重读一次。");
        asr.start();
        run.timer=setTimeout(stop,limit);
        notify("busy","正在识别，请重新朗读…");
      }catch{finish(run,"error","识别服务不可用，请改用录音。")}
    }
    return {local,canRecognize:!!Recognizer,record,recognize,stop,cancel,get blob(){return clip},get busy(){return !!current}};
  }
  return {create,compare,evaluate,normalized,variants,irregularTerms:[...forms.keys()]};
})();
if(typeof module!=="undefined")module.exports=Voice;
