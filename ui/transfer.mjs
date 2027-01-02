export function mount(app){
const {Repository, Progress}=app;
function exportBackup(){
  const text=Repository.encode(app.repo.snapshot(),app.course.id);
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));
  link.download="tuci-"+app.course.id+"-"+Progress.calendar(new Date())+".json";
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
// No data is embedded in links or sent to a server. Both pages pin the other
// origin and window. An explicit click on the old site authorizes a single copy.
app.transferWindow=null; app.transferTimer=undefined;
function transferHelp(){
  app.openModal("找回旧站记录",`<p>用以前学习时的浏览器打开旧站，点「复制到新站」。错词、收藏和复习计划会在本机合并。旧站保留原记录，两边以后各自保存。</p>
    <button class="primary wide" data-act="openLegacy">打开旧站</button>
    <p>打不开新窗口？在<a href="${app.legacySite}" rel="noopener" target="_blank">旧站</a>的「学习记录」导出备份，再回这里合并导入。</p>
    <button class="secondary" data-act="importBackup">合并导入</button>`);
}
function endTransfer(){
  clearTimeout(app.transferTimer);app.transferWindow=null;
}
function openLegacy(){
  if(!app.onCloud||app.temporary)return;
  endTransfer();
  app.transferWindow=window.open(app.legacySite+"#copy-tuci","_blank");
  if(!app.transferWindow)return app.toast("请允许弹出窗口，或使用导出备份。");
  app.transferTimer=setTimeout(endTransfer,180000);
}
function offerTransfer(){
  if(window.location?.href!==app.legacySite+"#copy-tuci"||!window.opener)return;
  const available=app.repo ? app.Repository.hasHistory(app.repo.snapshot()) : !!(app.saved.size||app.learning.state.cycle.length||app.learning.state.done.length||
    Object.keys(app.learning.state.history).length||app.words.some(w=>app.memory.get(w.id))||app.journal.week().length);
  app.openModal("图词 · 旧站记录",available&&!app.temporary?
    `<p>将本机学习进度、错词、收藏和复习记录复制到图词新站。已有的复习计划以新站为准。不会复制录音，也不会删除旧站记录。</p>
    <button class="primary wide" data-act="sendLegacy">复制到新站</button>
    <button class="secondary" data-act="close">取消</button>`:
    "<p>没有找到可迁移的记录。请确认你使用的是以前学习时的设备和浏览器。</p>");
}
function sendLegacy(){
  if(app.temporary||window.location?.href!==app.legacySite+"#copy-tuci"||!window.opener)return;
  window.opener.postMessage({type:"tuci:copy",payload:Repository.encode(app.repo.snapshot(),app.course.id)},new URL(app.cloudSite).origin);
  app.openModal("返回新站确认","<p>请回到新站查看合并结果。如果没有收到记录，可在这里导出备份。</p><button class='secondary' data-act='exportBackup'>导出备份</button>");
}
window.addEventListener("message",e=>{
  if(e.data?.type==="tuci:copied"&&window.location?.href===app.legacySite+"#copy-tuci"&&
    e.origin===new URL(app.cloudSite).origin&&e.source===window.opener&&window.opener){
    window.close();return;
  }
  if(!app.onCloud||app.temporary||!app.transferWindow||e.source!==app.transferWindow||
    e.origin!==new URL(app.legacySite).origin||e.data?.type!=="tuci:copy")return;
  endTransfer();
  if(!app.modal.open||!app.modal.querySelector('[data-act="openLegacy"]'))return;
  let records;
  try{
    const text=e.data.payload;
    if(typeof text!=="string"||text.length>32*1024*1024)throw Error();
    records=Repository.decode(text,app.course.id);
  }catch{return app.toast("无法核对旧站记录，请使用备份导入。")}
  app.transact(()=>{mergeRecords(records);return true}).then(ok=>{
    if(ok)e.source.postMessage({type:"tuci:copied"},e.origin);
  });
});
function mergeRecords(data){
  Repository.merge(app.repo,data);app.reloadRecords();app.index=app.currentIndex();
  if(app.modal.open)app.closePanel();
  app.render("records",false);
  app.toast("已合并学习记录，同项保留本机数据。");
}
function importBackup(){
  const input=document.createElement("input");
  input.type="file";input.accept=".json,application/json";
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    let data;
    try{
      if(file.size>32*1024*1024)throw Error();
      data=Repository.decode(await file.text(),app.course.id);
    }catch{return app.toast("无法读取这份图词备份，请检查文件。")}
    if(!window.confirm("合并这份备份？同一单词已有的复习计划和同题型错词记录将以本机为准。"))return;
    app.transact(()=>mergeRecords(data));
  };
  input.click();
}
Object.assign(app,{exportBackup, transferHelp, endTransfer, openLegacy, offerTransfer, sendLegacy, mergeRecords, importBackup});
}
