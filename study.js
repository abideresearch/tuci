// Tuci 2.5 composition root. A course owns content and storage identity.
// Each mount receives the session explicitly. No UI module starts a database.
const app={readyForStudy:false};
const components=[
  "core/catalog","core/session","core/speaking","ui/transfer","ui/playback","ui/card",
  "ui/directory","ui/records","ui/assessment","ui/dictation","core/speech","ui/oral",
  "ui/practice","ui/reading","core/campus","core/expression","core/output","core/coach","ui/expression","ui/training","ui/today","ui/navigation","ui/install","core/lifecycle"
];
function compose(target,catalog,modules){
  const {words,positions,library,course}=catalog;
  const Reading=readingEngine(library,words.filter(w=>w.title).map(w=>w.id));
  Reading.title=id=>words[positions.get(id)].title;
  Object.assign(target,{words,positions,course,catalog,Reading,
    Repository,DeckIndex,Progress,Journal,Memory,Language,Voice,SpeechPack,quizEngine,Sources});
  for(const mod of modules)mod.mount(target);
}
async function boot(){
  const release=document.documentElement.dataset.release;
  const [loader,...modules]=await Promise.all(components.map(name=>import("./"+name+".mjs?v="+release)));
  compose(app,loader.createCatalog(collection,release),modules);
}
boot().catch(error=>{
  console.error("Course startup",error);
  document.querySelector("#main").innerHTML='<div class="sheet"><p role="alert">图册暂时无法打开，请检查网络后再试。</p><p><a href="portal/">先打开轻量体验页</a></p><button class="primary" id="retryBoot">重新打开</button></div>';
  document.querySelector("#retryBoot").onclick=()=>location.reload();
});
