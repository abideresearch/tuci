export function mount(app){
const {Language}=app;
function refreshDay(){
  const changed=app.learning.rollover();
  if(changed&&!app.modal.open&&app.mode==="learn"&&!app.inPlace)app.index=app.currentIndex();
  if(!app.modal.open&&app.mode==="learn"&&!app.inPlace&&changed&&app.memory.due().length){app.render("home");return}
  if(changed&&app.mode==="home"&&!app.modal.open)app.render("home",false);
  if(changed&&app.mode==="records"&&!app.modal.open)app.records();
  if(!changed) return;
  if(app.mode==="learn"&&!app.inPlace&&!app.modal.open) app.render("learn",false);
  else app.meters();
}
window.addEventListener("storage",e=>{
  if(app.repo)return;
  if(e.key===app.journal.key){app.journal.refresh();return}
  if(e.key===app.memory.key){app.memory.restore();if(app.mode==="records")app.records();return}
  if(e.key!==app.learning.key) return;
  app.learning.restore();
  if(app.mode==="learn"&&!app.modal.open&&!app.inPlace) {app.index=app.currentIndex();app.render("learn",false)}
  else app.meters();
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&app.speaking)app.closePanel();app.lastTick=Date.now();if(!document.hidden&&app.readyForStudy)app.transact(refreshDay)});

app.touched=Date.now(); app.lastTick=app.touched;
for(const event of ["keydown","pointerdown","scroll"])document.addEventListener(event,()=>{app.touched=Date.now()},{passive:true});
function trackTime(){
  const now=Date.now(),elapsed=Math.floor((now-app.lastTick)/1000);
  app.lastTick=now;
  if(document.hidden||elapsed<=0||elapsed>15||now-app.touched>60000)return;
  if(app.journal.tick(elapsed))app.toast("今天的学习时间到了，可以放心休息。");
  if(app.mode==="records"&&!app.modal.open&&app.$(".pace")&&document.activeElement!==app.$(".pace"))app.$(".pace").outerHTML=app.dailySummary();
}
function startStudy(){
  app.index=app.currentIndex();
  app.languageMode=app.read("languageMode",app.read("chinese",true)?"assist":"immerse");
  app.chinese=app.languageMode==="assist";app.slow=app.read("slow",false);app.accent=Language.choice(app.read("accent",app.course.defaultAccent));
  if(!app.sharedStart()&&!app.entry())app.render("home",false);
  app.offerTransfer();
}
function enableStudy(){
  app.readyForStudy=true;
  if(app.repo)document.dispatchEvent(new Event("tuci:saved"));
  setInterval(()=>{if(!document.hidden)app.transact(trackTime)},5000);
  setInterval(()=>app.transact(refreshDay),60000);
  window.addEventListener("hashchange",()=>app.transact(()=>app.sharedStart()||app.entry()));
}
const brand=document.querySelector(".brand span");
if(brand)brand.textContent=app.course.title;
if(app.repo){
  app.repo.open().then(()=>app.repo.run(startStudy,app.reloadRecords)).catch(()=>{
    app.temporary=true;app.repo.temporary();app.reloadRecords();startStudy();
  }).finally(enableStudy);
}else{startStudy();enableStudy()}
Object.assign(app,{refreshDay, trackTime, startStudy, enableStudy});
}
