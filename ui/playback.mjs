export function mount(app){
const {Language}=app;
function exampleButton(part, label) {
  const title="播放"+label+"（"+Language.accents[app.accent].name+"）";
  return `<button class="listen ${part}" data-play="${part}" data-example="${label}" aria-label="${title}" title="${title}">${app.icon("play")}</button>`;
}
function accentButtons() {
  const buttons = Object.entries(Language.accents).map(([key, a]) =>
    `<button class="listen accent" data-play="word" data-accent="${key}" aria-pressed="${key===app.accent}"
      aria-label="播放单词${a.name}" title="播放${a.name}，例句与听力同步切换">${app.icon("speaker")}${a.name}</button>`);
  return `<div class="accents" role="group" aria-label="选择并播放发音">${buttons.join("")}</div>`;
}
function selectAccent(key) {
  app.accent=Language.choice(key);
  if(app.repo&&!app.repo.writing)app.transact(()=>app.save("accent",key));else app.save("accent",app.accent);
  const a=Language.accents[app.accent];
  document.querySelectorAll("[data-accent]").forEach(el=>el.setAttribute("aria-pressed",el.dataset.accent===app.accent));
  const ipa=app.$("#ipa");
  if(ipa) {
    ipa.textContent="/"+app.words[app.index].ipa[app.accent]+"/";
    ipa.lang=a.lang;
  }
  document.querySelectorAll(".example .listen").forEach(el=>{
    el.title="播放"+el.dataset.example+"（"+a.name+"）";
    el.setAttribute("aria-label",el.title);
  });
}
app.playbackBlob=null; app.trackRequest=null;
function silence() {
  app.playback++;
  app.player.pause();
  app.player.onended = app.player.onerror = null;
  app.trackRequest?.abort();app.trackRequest=null;
  if(app.playbackBlob){URL.revokeObjectURL(app.playbackBlob);app.playbackBlob=null}
  if (app.active) {
    app.active.innerHTML = app.active.dataset.normal;
    app.active.setAttribute("aria-label", app.active.title);
    app.active.classList.remove("playing");
    app.active = null;
  }
}
async function play(b) {
  const repeat = app.active === b;
  silence();
  if (repeat) return;
  if(app.mode==="talk")app.training.replay();
  const token = app.playback;
  const q = app.mode === "quiz" ? app.questions[app.step] : app.mode==="paper" ? app.questions[b.dataset.row] : null;
  if (b.dataset.accent) selectAccent(b.dataset.accent);
  const source=b.dataset.trackId?app.words[app.positions.get(b.dataset.trackId)]:app.words[app.index];
  const track = b.dataset.play==="campus"?{src:Language.accents[app.accent].directory+b.dataset.clip+".mp3"}:Language.track(q ? q.word : source, b.dataset.play, app.accent);
  const fail = () => {
    if (token !== app.playback) return;
    silence();
    if(app.mode==="quiz"&&q?.kind===2&&!q.heard){
      app.$("#listenHint").innerHTML='未能播放，可以重试或 <button data-act="silentTask">换成释义拼写</button>';
    }
    app.toast("音频未能播放，请检查网络后重试。");
  };
  app.active = b;
  b.dataset.normal = b.innerHTML;
  b.querySelector("svg").outerHTML = app.icon("pause");
  b.classList.add("playing");
  b.setAttribute("aria-label","停止播放");
  app.player.src = track.src;
  app.player.playbackRate = (b.dataset.rate==="slow"||app.slow) ? 0.8 : 1;
  // Some mobile players reject a full 200 response to their range probe.
  // Retry just this small recording as a local Blob, never the whole pack.
  let retried=false;
  async function recover(error){
    if(token!==app.playback||retried)return;
    if(error?.name==="NotAllowedError"||typeof URL.createObjectURL!=="function")return fail();
    retried=true;
    app.player.onerror=null;
    const request=app.trackRequest=new AbortController();
    const timer=setTimeout(()=>request.abort(),15000);
    try{
      const r=await fetch(track.src,{signal:request.signal,redirect:"error"});
      if(r.status!==200||!/^audio\//i.test(r.headers.get("content-type")||""))return fail();
      const clip=await r.blob();
      if(token!==app.playback)return;
      app.playbackBlob=URL.createObjectURL(clip);
      app.player.src=app.playbackBlob;
      app.player.playbackRate=(b.dataset.rate==="slow"||app.slow)?0.8:1;
      app.player.onerror=fail;
      await start();
    }catch{fail()}
    finally{clearTimeout(timer);if(app.trackRequest===request)app.trackRequest=null}
  }
  app.player.onerror=recover;
  const exercise=app.speaking;
  app.player.onended = ()=>{
    if(token!==app.playback)return;
    silence();
    if(app.mode==="talk")app.training.heard();
    if(exercise&&app.speaking===exercise&&exercise.blind&&b.dataset.play===exercise.part){
      exercise.heard=true;
      for(const el of app.modal.querySelectorAll('[data-act="record"],[data-act="recognize"]'))el.disabled=false;
      app.$("#repeatGuide").textContent="现在试着复述。记不清可以再听一遍，也可以展开原句。";
    }
  };
  async function start(){
    await app.player.play();
    if (app.playback === token && q?.kind === 2 && !q.result) {
      q.heard = true;
      if(app.mode==="paper")return;
      app.$("#attempt").hidden=false;
      app.$("#listenHint").textContent = "写出听到的单词，可以重复播放。";
    }
  }
  try{await start()}catch(error){await recover(error)}
}
Object.assign(app,{exampleButton, accentButtons, selectAccent, silence, play});
}
